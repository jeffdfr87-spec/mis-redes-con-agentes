import { AGENTS, getAgentById } from './registry.js';
import { generateStructuredJSON, isGeminiConfigured } from './geminiClient.js';
import {
  generateOpenAIJSON,
  getExternalProviderName,
  isOpenAIConfigured
} from './openaiClient.js';
import { createSocialPost } from '../connectors/social.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export class OfficeOrchestrator {
  constructor(broadcast) {
    this.broadcast = broadcast;
    this.isBusy = false;
    this.tasks = [];
    this.logs = [];
    this.agentStates = new Map();

    for (const agent of AGENTS) {
      this.agentStates.set(agent.id, {
        ...agent,
        status: 'idle', // idle | thinking | working | walking | blocked | consulting | done
        position: [...agent.deskPosition],
        targetPosition: [...agent.deskPosition],
        rotation: agent.seatRotation,
        bubble: '',
        bubbleType: 'info', // info | question | answer | blocked | success
        talkingTo: null,
        currentTask: 'Disponible en su estación'
      });
    }

    this.ambientRunning = false;
    this.startAmbientLife();
  }

  getSnapshot() {
    return {
      isBusy: this.isBusy,
      geminiConfigured: isGeminiConfigured(),
      openaiConfigured: isOpenAIConfigured(),
      externalProvider: getExternalProviderName(),
      agents: Array.from(this.agentStates.values()),
      tasks: this.tasks.slice(0, 10),
      logs: this.logs.slice(0, 60)
    };
  }

  emitEvent(type, payload) {
    this.broadcast({ type, payload, timestamp: new Date().toISOString() });
  }

  addLog(entry) {
    const logItem = {
      id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      ...entry
    };
    this.logs.unshift(logItem);
    if (this.logs.length > 100) this.logs.pop();
    this.emitEvent('office:log', logItem);
    return logItem;
  }

  updateAgent(agentId, patch) {
    const current = this.agentStates.get(agentId);
    if (!current) return null;
    const updated = { ...current, ...patch };
    this.agentStates.set(agentId, updated);
    this.emitEvent('agent:update', updated);
    return updated;
  }

  /**
   * Mueve un agente desde su posición actual hasta cerca del escritorio del compañero
   * y calcula la orientación para que se miren frente a frente.
   */
  async walkToAgent(fromId, toId, reasonText) {
    const fromAgent = this.agentStates.get(fromId);
    const toAgent = getAgentById(toId);
    if (!fromAgent || !toAgent) return;

    const dx = fromAgent.deskPosition[0] - toAgent.deskPosition[0];
    const dz = fromAgent.deskPosition[2] - toAgent.deskPosition[2];
    const dist = Math.hypot(dx, dz) || 1;
    // Posición justo frente al escritorio del compañero (a 1.45 unidades)
    const meetX = toAgent.deskPosition[0] + (dx / dist) * 1.45;
    const meetZ = toAgent.deskPosition[2] + (dz / dist) * 1.45;

    const moveMs = Math.max(1400, Math.min(2800, Math.round(dist * 320)));

    this.updateAgent(fromId, {
      status: 'walking',
      targetPosition: [meetX, 0, meetZ],
      bubble: reasonText,
      bubbleType: 'question',
      talkingTo: toId,
      currentTask: `Caminando hacia ${toAgent.name}`
    });

    await sleep(moveMs);

    this.updateAgent(fromId, {
      position: [meetX, 0, meetZ],
      status: 'consulting',
      currentTask: `Consultando con ${toAgent.name}`
    });
  }

  async returnToDesk(agentId) {
    const agent = this.agentStates.get(agentId);
    if (!agent) return;

    const dx = agent.position[0] - agent.deskPosition[0];
    const dz = agent.position[2] - agent.deskPosition[2];
    const dist = Math.hypot(dx, dz);
    const moveMs = Math.max(1200, Math.min(2600, Math.round(dist * 320)));

    this.updateAgent(agentId, {
      status: 'walking',
      targetPosition: [...agent.deskPosition],
      talkingTo: null,
      bubble: 'Regresando a mi escritorio con la solución',
      bubbleType: 'info',
      currentTask: 'Volviendo a su estación'
    });

    await sleep(moveMs);

    this.updateAgent(agentId, {
      position: [...agent.deskPosition],
      rotation: agent.seatRotation,
      status: 'working'
    });
  }

  async consultPeer({ requesterId, helperId, blockerReason, question, fallbackAnswer }) {
    const requester = getAgentById(requesterId);
    const helper = getAgentById(helperId);

    // 1. El agente detecta el bloqueo en su escritorio
    this.updateAgent(requesterId, {
      status: 'blocked',
      bubble: `Bloqueado: ${blockerReason}`,
      bubbleType: 'blocked',
      currentTask: `Bloqueado — necesita ayuda de ${helper.name}`
    });

    this.addLog({
      kind: 'blocked',
      agentId: requesterId,
      targetAgentId: helperId,
      title: `${requester.name} se bloqueó`,
      message: `${blockerReason}. Irá a consultar a ${helper.name} (${helper.shortRole}).`
    });

    await sleep(1300);

    // 2. Camina hasta el escritorio del compañero
    await this.walkToAgent(requesterId, helperId, `Voy donde ${helper.name}...`);

    // 3. Hace la pregunta
    this.updateAgent(requesterId, {
      status: 'consulting',
      bubble: question,
      bubbleType: 'question',
      talkingTo: helperId
    });
    this.updateAgent(helperId, {
      status: 'thinking',
      bubble: 'Analizando tu consulta...',
      bubbleType: 'info',
      talkingTo: requesterId,
      currentTask: `Ayudando a ${requester.name}`
    });

    this.addLog({
      kind: 'consultation',
      agentId: requesterId,
      targetAgentId: helperId,
      title: `${requester.name} → ${helper.name}`,
      message: question
    });

    // Generar respuesta real con OpenAI (ChatGPT) o Gemini según el proveedor del agente
    let answer = fallbackAnswer;
    const consultPrompt = `${requester.name} (${requester.role}) está bloqueado y te pregunta: "${question}". Responde en JSON con {"answer": "respuesta concreta y útil en máximo 28 palabras"}.`;
    let aiResp = null;

    if (helper.provider === 'openai') {
      aiResp = await generateOpenAIJSON({
        systemInstruction: helper.systemPrompt,
        prompt: consultPrompt
      });
    }
    if (!aiResp) {
      aiResp = await generateStructuredJSON({
        systemInstruction: helper.systemPrompt,
        prompt: consultPrompt
      });
    }

    if (aiResp?.answer) {
      answer = aiResp.answer;
    } else {
      await sleep(1400);
    }

    // 4. El compañero responde
    this.updateAgent(helperId, {
      status: 'consulting',
      bubble: answer,
      bubbleType: 'answer',
      talkingTo: requesterId
    });

    this.addLog({
      kind: 'resolution',
      agentId: helperId,
      targetAgentId: requesterId,
      title: `${helper.name} respondió a ${requester.name}`,
      message: answer
    });

    await sleep(2200);

    // 5. El compañero vuelve a su tarea y el solicitante regresa a su escritorio
    this.updateAgent(helperId, {
      status: 'idle',
      bubble: '',
      talkingTo: null,
      currentTask: 'Disponible en su estación'
    });

    await this.returnToDesk(requesterId);
    return answer;
  }

  /**
   * Planifica la ejecución usando Gemini o genera un plan inteligente adaptado al prompt.
   */
  async buildExecutionPlan(userRequest) {
    const aiPlan = await generateStructuredJSON({
      systemInstruction:
        'Eres Sofía, Directora de Estrategia de una agencia de redes sociales (Instagram y TikTok). Coordina a tu equipo: Mateo (Instagram), Valentina (TikTok), Lucas (Creativo Visual), Elena (Analista). Responde siempre en español.',
      prompt: `Solicitud del usuario: "${userRequest}".
Devuelve un JSON válido con esta estructura exacta:
{
  "summary": "Resumen estratégico corto (máx 25 palabras)",
  "includeInstagram": true,
  "includeTikTok": true,
  "igBlocker": {
    "helperId": "creative",
    "reason": "Necesita dirección visual para el post",
    "question": "Pregunta concreta de Mateo a Lucas sobre el concepto visual",
    "fallbackAnswer": "Respuesta corta de Lucas"
  },
  "ttBlocker": {
    "helperId": "analyst",
    "reason": "Necesita validar hook y horario viral",
    "question": "Pregunta concreta de Valentina a Elena sobre tendencia/horario",
    "fallbackAnswer": "Respuesta corta de Elena"
  },
  "instagramPost": {
    "title": "Título interno del post",
    "format": "Carrusel / Reel",
    "caption": "Caption atractivo listo para publicar en Instagram",
    "visualPrompt": "Descripción visual para la imagen/portada",
    "imagePromptEn": "Detailed English image generation prompt for this Instagram post, photorealistic, high quality, no text",
    "hashtags": ["#tag1", "#tag2", "#tag3", "#tag4"],
    "scheduledTime": "Hoy 19:30"
  },
  "tiktokPost": {
    "title": "Título corto del TikTok",
    "format": "Video Corto (30s)",
    "caption": "Descripción corta con CTA para TikTok",
    "script": "Hook (0-3s): ... | Desarrollo: ... | CTA: ...",
    "imagePromptEn": "Detailed English vertical cover image prompt for this TikTok video, cinematic lighting, no text",
    "hashtags": ["#tiktok", "#parati", "#tendencia"],
    "scheduledTime": "Hoy 20:15"
  },
  "finalReport": "Mensaje final de Sofía al usuario explicando lo creado"
}`
    });

    if (aiPlan && aiPlan.summary) {
      return aiPlan;
    }

    // Motor de simulación inteligente adaptado al texto de la solicitud
    const cleanTopic = userRequest.trim();
    const lower = cleanTopic.toLowerCase();
    const onlyIg = lower.includes('instagram') && !lower.includes('tiktok');
    const onlyTt = lower.includes('tiktok') && !lower.includes('instagram');

    const includeInstagram = !onlyTt;
    const includeTikTok = !onlyIg;

    const shortTopic = cleanTopic.length > 65 ? `${cleanTopic.slice(0, 62)}...` : cleanTopic;

    return {
      summary: `Plan coordinado para "${shortTopic}" con foco en alto alcance y conversión.`,
      includeInstagram,
      includeTikTok,
      igBlocker: {
        helperId: 'creative',
        reason: 'Falta definir la estética y portada del carrusel',
        question: `Lucas, para "${shortTopic}", ¿qué estilo visual recomiendas para frenar el scroll en IG?`,
        fallbackAnswer:
          'Usa portada limpia con contraste alto, tipografía bold en 4 palabras y fotografía cálida en primer plano.'
      },
      ttBlocker: {
        helperId: 'analyst',
        reason: 'Necesita confirmar el mejor horario y hook de retención',
        question: `Elena, ¿qué hook y hora funcionan mejor hoy en TikTok para "${shortTopic}"?`,
        fallbackAnswer:
          'Abre con una pregunta directa en los primeros 2 segundos y publica a las 20:15 para máximo pico.'
      },
      instagramPost: {
        title: `Instagram: ${shortTopic}`,
        format: 'Carrusel + Reel',
        caption: `✨ ${cleanTopic}\n\nPreparamos esta guía rápida para que aproveches cada detalle sin complicarte.\n\n👉 Desliza para ver el paso a paso y guarda este post para tenerlo a mano.\n¿Qué parte te gustaría que profundicemos en comentarios?`,
        visualPrompt:
          'Fotografía editorial moderna, iluminación suave de estudio, paleta cálida con acentos vibrantes, texto titular minimalista y limpio.',
        hashtags: ['#InstagramTips', '#ContenidoDigital', '#EstrategiaSocial', '#Comunidad'],
        scheduledTime: 'Hoy 19:30'
      },
      tiktokPost: {
        title: `TikTok: ${shortTopic}`,
        format: 'Video Corto (25-35s)',
        caption: `Lo que nadie te cuenta sobre ${shortTopic} 👀 Guárdalo antes de que se pierda.`,
        script:
          'Hook (0-3s): "¿Sabías este truco clave?" | Desarrollo (3-22s): Muestra 3 pasos rápidos con cortes dinámicos y texto en pantalla | CTA (22-30s): "Comenta INFO y te comparto la guía".',
        hashtags: ['#TikTokTips', '#ParaTi', '#AprendeEnTikTok', '#Tendencias'],
        scheduledTime: 'Hoy 20:15'
      },
      finalReport: `Equipo coordinado con éxito. ${
        includeInstagram ? 'Mateo preparó la propuesta de Instagram con dirección visual de Lucas. ' : ''
      }${
        includeTikTok ? 'Valentina diseñó el guion de TikTok optimizado con datos de Elena. ' : ''
      }Ya tienes los borradores listos en la pestaña Redes Sociales para revisar o publicar.`
    };
  }

  async handleUserRequest(userRequest) {
    if (this.isBusy) {
      return { ok: false, error: 'El equipo ya está resolviendo una solicitud. Espera unos segundos a que terminen.' };
    }

    this.isBusy = true;
    const taskId = `task_${Date.now()}`;
    const task = {
      id: taskId,
      request: userRequest,
      status: 'running',
      createdAt: new Date().toISOString(),
      createdPosts: []
    };
    this.tasks.unshift(task);
    this.emitEvent('task:update', task);

    try {
      // Paso 1: Sofía analiza la solicitud
      this.updateAgent('strategist', {
        status: 'thinking',
        bubble: 'Analizando tu solicitud y armando el plan...',
        bubbleType: 'info',
        currentTask: 'Planificando estrategia'
      });
      this.addLog({
        kind: 'start',
        agentId: 'strategist',
        title: 'Nueva solicitud recibida',
        message: `Sofía está analizando: "${userRequest}"`
      });

      const plan = await this.buildExecutionPlan(userRequest);

      this.updateAgent('strategist', {
        status: 'working',
        bubble: plan.summary,
        bubbleType: 'success',
        currentTask: 'Delegando tareas al equipo'
      });
      this.addLog({
        kind: 'plan',
        agentId: 'strategist',
        title: 'Estrategia definida por Sofía',
        message: plan.summary
      });

      await sleep(1600);

      // Paso 2: Trabajo en Instagram (Mateo) con consulta a Lucas si hay bloqueo
      if (plan.includeInstagram) {
        this.updateAgent('content_ig', {
          status: 'working',
          bubble: 'Redactando concepto para Instagram...',
          bubbleType: 'info',
          currentTask: 'Creando contenido de Instagram'
        });
        await sleep(1400);

        const visualTip = await this.consultPeer({
          requesterId: 'content_ig',
          helperId: plan.igBlocker?.helperId || 'creative',
          blockerReason: plan.igBlocker?.reason || 'Necesita concepto visual',
          question: plan.igBlocker?.question || '¿Qué línea visual funciona mejor?',
          fallbackAnswer:
            plan.igBlocker?.fallbackAnswer || 'Usa estética limpia de alto contraste y 1 mensaje claro.'
        });

        this.updateAgent('content_ig', {
          status: 'working',
          bubble: 'Integrando dirección visual y cerrando caption IG...',
          bubbleType: 'info',
          currentTask: 'Finalizando post de Instagram'
        });
        await sleep(1500);

        const igImagePrompt =
          plan.instagramPost.imagePromptEn ||
          plan.instagramPost.visualPrompt ||
          userRequest;
        const igMediaUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(
          igImagePrompt
        )}?width=800&height=800&nologo=true&seed=${Date.now() % 10000}`;

        const igPost = createSocialPost({
          platform: 'instagram',
          format: plan.instagramPost.format,
          title: plan.instagramPost.title,
          caption: plan.instagramPost.caption,
          visualPrompt: `${plan.instagramPost.visualPrompt} (${visualTip})`,
          mediaUrl: igMediaUrl,
          hashtags: plan.instagramPost.hashtags,
          scheduledTime: plan.instagramPost.scheduledTime,
          authorAgentId: 'content_ig'
        });

        task.createdPosts.push(igPost);
        this.emitEvent('social:post_created', igPost);

        this.updateAgent('content_ig', {
          status: 'done',
          bubble: '¡Borrador de Instagram listo!',
          bubbleType: 'success',
          currentTask: 'Post de Instagram completado'
        });
        this.addLog({
          kind: 'deliverable',
          agentId: 'content_ig',
          title: 'Entregable Instagram listo',
          message: `Mateo creó "${igPost.title}" (${igPost.scheduledTime}).`
        });
      }

      // Paso 3: Trabajo en TikTok (Valentina) con consulta a Elena si hay bloqueo
      if (plan.includeTikTok) {
        this.updateAgent('content_tt', {
          status: 'working',
          bubble: 'Estructurando guion viral para TikTok...',
          bubbleType: 'info',
          currentTask: 'Creando guion de TikTok'
        });
        await sleep(1300);

        const dataTip = await this.consultPeer({
          requesterId: 'content_tt',
          helperId: plan.ttBlocker?.helperId || 'analyst',
          blockerReason: plan.ttBlocker?.reason || 'Necesita datos de audiencia',
          question: plan.ttBlocker?.question || '¿Qué horario y hook recomiendas?',
          fallbackAnswer:
            plan.ttBlocker?.fallbackAnswer || 'Abre con hook de curiosidad y publica a las 20:15.'
        });

        this.updateAgent('content_tt', {
          status: 'working',
          bubble: 'Ajustando hook y ritmo con datos de Elena...',
          bubbleType: 'info',
          currentTask: 'Finalizando guion de TikTok'
        });
        await sleep(1500);

        const ttImagePrompt =
          plan.tiktokPost.imagePromptEn ||
          plan.tiktokPost.title ||
          userRequest;
        const ttMediaUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(
          ttImagePrompt
        )}?width=720&height=1280&nologo=true&seed=${(Date.now() + 7) % 10000}`;

        const ttPost = createSocialPost({
          platform: 'tiktok',
          format: plan.tiktokPost.format,
          title: plan.tiktokPost.title,
          caption: plan.tiktokPost.caption,
          script: `${plan.tiktokPost.script}\n[Nota Analítica: ${dataTip}]`,
          mediaUrl: ttMediaUrl,
          hashtags: plan.tiktokPost.hashtags,
          scheduledTime: plan.tiktokPost.scheduledTime,
          authorAgentId: 'content_tt'
        });

        task.createdPosts.push(ttPost);
        this.emitEvent('social:post_created', ttPost);

        this.updateAgent('content_tt', {
          status: 'done',
          bubble: '¡Guion de TikTok listo!',
          bubbleType: 'success',
          currentTask: 'Guion de TikTok completado'
        });
        this.addLog({
          kind: 'deliverable',
          agentId: 'content_tt',
          title: 'Entregable TikTok listo',
          message: `Valentina creó "${ttPost.title}" (${ttPost.scheduledTime}).`
        });
      }

      // Paso 4: Colaboración con Alex (ChatGPT) para potenciar hooks y cierre
      const gptLeadId = plan.includeTikTok ? 'content_tt' : 'content_ig';
      const gptBoost = await this.consultPeer({
        requesterId: gptLeadId,
        helperId: 'openai_collab',
        blockerReason: 'Buscando un hook y CTA más persuasivo con ChatGPT',
        question: `Alex, ¿qué frase de cierre o hook viral de alto impacto recomiendas para "${userRequest.slice(0, 70)}"?`,
        fallbackAnswer:
          'Cierra con una pregunta que invite a opinar y promete un recurso extra en comentarios.'
      });

      this.addLog({
        kind: 'resolution',
        agentId: 'openai_collab',
        targetAgentId: gptLeadId,
        title: 'Aporte de Alex (ChatGPT)',
        message: gptBoost
      });

      this.updateAgent(gptLeadId, {
        status: 'done',
        bubble: '¡Copy potenciado con ChatGPT!',
        bubbleType: 'success',
        currentTask: 'Listo con aporte de ChatGPT'
      });

      // Paso 5: Sofía aprueba y cierra
      await sleep(1000);
      this.updateAgent('strategist', {
        status: 'done',
        bubble: '¡Aprobado! Todo listo para revisar o publicar.',
        bubbleType: 'success',
        currentTask: 'Campaña aprobada'
      });

      task.status = 'completed';
      task.report = plan.finalReport;
      this.emitEvent('task:update', task);

      this.addLog({
        kind: 'completed',
        agentId: 'strategist',
        title: 'Solicitud completada',
        message: plan.finalReport
      });

      // Reset suave a idle tras unos segundos para que las burbujas no tapen por siempre
      setTimeout(() => {
        for (const agent of AGENTS) {
          const st = this.agentStates.get(agent.id);
          if (st && st.status === 'done') {
            this.updateAgent(agent.id, {
              status: 'idle',
              bubble: '',
              currentTask: 'Disponible en su estación'
            });
          }
        }
      }, 6500);

      return { ok: true, task };
    } catch (err) {
      task.status = 'error';
      task.error = err.message;
      this.emitEvent('task:update', task);
      return { ok: false, error: err.message };
    } finally {
      this.isBusy = false;
    }
  }

  /**
   * Ciclo de vida automática ambiental: mantiene la oficina viva cuando no hay
   * una solicitud del usuario en ejecución (tecleando, revisando métricas y
   * haciendo consultas breves entre escritorios).
   */
  startAmbientLife() {
    if (this.ambientRunning) return;
    this.ambientRunning = true;

    const ambientTasks = {
      strategist: [
        'Revisando calendario editorial de la semana',
        'Evaluando objetivos de alcance IG y TikTok',
        'Monitoreando actividad del equipo'
      ],
      content_ig: [
        'Respondiendo comentarios recientes en IG',
        'Probando ideas de captions para carruseles',
        'Revisando guardados del último Reel'
      ],
      content_tt: [
        'Explorando audios virales en TikTok',
        'Ajustando hooks de primeros 3 segundos',
        'Analizando retención de videos cortos'
      ],
      creative: [
        'Bocetando portadas de alto contraste',
        'Probando paletas visuales para Reels',
        'Preparando prompts visuales de campaña'
      ],
      analyst: [
        'Midiendo horas pico de audiencia',
        'Comparando CTR de hashtags recientes',
        'Actualizando reporte de tendencias'
      ],
      openai_collab: [
        'Optimizando hooks virales con ChatGPT',
        'Redactando variaciones A/B de copy',
        'Buscando ángulos persuasivos para el equipo'
      ]
    };

    const ambientChats = [
      {
        from: 'content_ig',
        to: 'openai_collab',
        q: 'Alex, ¿cómo hacemos más irresistible este inicio de caption?',
        a: 'Abre con un contraste fuerte en la primera línea.'
      },
      {
        from: 'content_ig',
        to: 'analyst',
        q: 'Elena, ¿subió el alcance de los carruseles hoy?',
        a: 'Sí Mateo, +18% entre las 19:00 y 21:00.'
      },
      {
        from: 'content_tt',
        to: 'creative',
        q: 'Lucas, ¿qué fondo recomiendas para el próximo TikTok?',
        a: 'Luz cálida lateral y subtítulos grandes centrados.'
      },
      {
        from: 'strategist',
        to: 'content_ig',
        q: 'Mateo, ¿cómo va la cola de publicaciones de IG?',
        a: 'Todo al día Sofía, listo para nuevas campañas.'
      },
      {
        from: 'creative',
        to: 'content_tt',
        q: 'Valentina, ¿te sirvió la portada minimalista?',
        a: 'Mucho, mejoró la retención en los primeros 3s.'
      }
    ];

    const loop = async () => {
      while (this.ambientRunning) {
        await sleep(4200);
        if (this.isBusy) continue;

        try {
          const doWalkChat = Math.random() < 0.38;

          if (doWalkChat) {
            const chat = ambientChats[Math.floor(Math.random() * ambientChats.length)];
            const fromAg = getAgentById(chat.from);
            const toAg = getAgentById(chat.to);
            if (!fromAg || !toAg || this.isBusy) continue;

            await this.walkToAgent(chat.from, chat.to, chat.q);
            if (this.isBusy) continue;

            this.updateAgent(chat.to, {
              status: 'consulting',
              bubble: chat.a,
              bubbleType: 'answer',
              talkingTo: chat.from,
              currentTask: `Conversando con ${fromAg.name}`
            });
            await sleep(2400);
            if (this.isBusy) continue;

            this.updateAgent(chat.to, {
              status: 'working',
              bubble: '',
              talkingTo: null,
              currentTask: ambientTasks[chat.to][0]
            });

            await this.returnToDesk(chat.from);
            if (this.isBusy) continue;

            this.updateAgent(chat.from, {
              status: 'idle',
              bubble: '',
              talkingTo: null,
              currentTask: 'Disponible en su estación'
            });
          } else {
            // Varios agentes se ven tecleando / analizando en sus escritorios
            const randomAgent = AGENTS[Math.floor(Math.random() * AGENTS.length)];
            const lines = ambientTasks[randomAgent.id] || ['Trabajando en su estación'];
            const line = lines[Math.floor(Math.random() * lines.length)];

            this.updateAgent(randomAgent.id, {
              status: Math.random() < 0.65 ? 'working' : 'thinking',
              bubble: line,
              bubbleType: 'info',
              currentTask: line
            });

            await sleep(3200);
            if (this.isBusy) continue;

            this.updateAgent(randomAgent.id, {
              status: 'idle',
              bubble: '',
              currentTask: 'Disponible en su estación'
            });
          }
        } catch {
          // Ignorar errores transitorios del ciclo ambiental
        }
      }
    };

    loop();
  }
}
