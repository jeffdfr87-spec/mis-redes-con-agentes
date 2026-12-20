import { GoogleGenAI } from '@google/genai';

let cachedClient = null;
let cachedKey = null;

function getClient() {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;
  if (cachedClient && cachedKey === apiKey) return cachedClient;
  cachedKey = apiKey;
  cachedClient = new GoogleGenAI({ apiKey });
  return cachedClient;
}

export function isGeminiConfigured() {
  return Boolean((process.env.GEMINI_API_KEY || '').trim());
}

/**
 * Llama a Gemini esperando una respuesta JSON. Si no hay API key o falla la red,
 * devuelve null para que el orquestador use el motor de simulación inteligente.
 */
export async function generateStructuredJSON({ systemInstruction, prompt, model }) {
  const client = getClient();
  if (!client) return null;

  const targetModel = model || process.env.GEMINI_MODEL || 'gemini-2.5-flash';

  try {
    const response = await client.models.generateContent({
      model: targetModel,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        temperature: 0.7
      }
    });

    const text = response?.text?.trim();
    if (!text) return null;
    return JSON.parse(text);
  } catch (err) {
    console.warn('[Gemini] Error al generar respuesta, usando respaldo:', err?.message || err);
    return null;
  }
}
