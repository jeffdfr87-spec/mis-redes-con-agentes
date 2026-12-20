/**
 * Cliente ligero para OpenAI (ChatGPT) usando fetch nativo de Node.
 * Se activa automáticamente cuando OPENAI_API_KEY está configurada en el entorno.
 */

export function isOpenAIConfigured() {
  return Boolean((process.env.OPENAI_API_KEY || '').trim());
}

export async function generateOpenAIJSON({ systemInstruction, prompt, model }) {
  const apiKey = (process.env.OPENAI_API_KEY || '').trim();
  if (!apiKey) return null;

  const targetModel = model || process.env.OPENAI_MODEL || 'gpt-4o-mini';

  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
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
      console.warn('[OpenAI] Error HTTP:', res.status, errText.slice(0, 200));
      return null;
    }

    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content?.trim();
    if (!content) return null;
    return JSON.parse(content);
  } catch (err) {
    console.warn('[OpenAI] Error al generar respuesta:', err?.message || err);
    return null;
  }
}
