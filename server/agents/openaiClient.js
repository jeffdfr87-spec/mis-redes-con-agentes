/**
 * Cliente universal compatible con el protocolo OpenAI (/chat/completions).
 * Soporta automáticamente:
 *  - OpenCode Zen (OPENCODE_API_KEY)
 *  - Groq gratis (GROQ_API_KEY)
 *  - OpenRouter gratis/pago (OPENROUTER_API_KEY)
 *  - OpenAI / ChatGPT (OPENAI_API_KEY)
 */

export function resolveExternalLLM() {
  const opencodeKey = (process.env.OPENCODE_API_KEY || '').trim();
  if (opencodeKey) {
    return {
      providerName: 'OpenCode Zen',
      apiKey: opencodeKey,
      baseUrl: (process.env.OPENCODE_BASE_URL || 'https://opencode.ai/zen/v1').replace(/\/$/, ''),
      model: (process.env.OPENCODE_MODEL || 'qwen/qwen3-coder-plus').trim()
    };
  }

  const groqKey = (process.env.GROQ_API_KEY || '').trim();
  if (groqKey) {
    return {
      providerName: 'Groq (Llama)',
      apiKey: groqKey,
      baseUrl: 'https://api.groq.com/openai/v1',
      model: (process.env.GROQ_MODEL || 'llama-3.3-70b-versatile').trim()
    };
  }

  const openrouterKey = (process.env.OPENROUTER_API_KEY || '').trim();
  if (openrouterKey) {
    return {
      providerName: 'OpenRouter',
      apiKey: openrouterKey,
      baseUrl: 'https://openrouter.ai/api/v1',
      model: (process.env.OPENROUTER_MODEL || 'meta-llama/llama-3.3-70b-instruct:free').trim()
    };
  }

  const openaiKey = (process.env.OPENAI_API_KEY || '').trim();
  if (openaiKey) {
    return {
      providerName: 'ChatGPT (OpenAI)',
      apiKey: openaiKey,
      baseUrl: (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, ''),
      model: (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim()
    };
  }

  return null;
}

export function isOpenAIConfigured() {
  return Boolean(resolveExternalLLM());
}

export function getExternalProviderName() {
  return resolveExternalLLM()?.providerName || null;
}

export async function generateOpenAIJSON({ systemInstruction, prompt, model }) {
  const cfg = resolveExternalLLM();
  if (!cfg) return null;

  const targetModel = model || cfg.model;

  try {
    const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: targetModel,
        temperature: 0.7,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemInstruction },
          { role: 'user', content: prompt }
        ]
      })
    });

    if (!res.ok) {
      const errText = await res.text();
      console.warn(`[${cfg.providerName}] Error HTTP:`, res.status, errText.slice(0, 200));
      return null;
    }

    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content?.trim();
    if (!content) return null;

    // Algunos modelos envuelven el JSON en ```json ... ```
    const cleaned = content.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    return JSON.parse(cleaned);
  } catch (err) {
    console.warn(`[${cfg.providerName}] Error al generar respuesta:`, err?.message || err);
    return null;
  }
}
