import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import { WebSocketServer } from 'ws';
import { OfficeOrchestrator } from './agents/orchestrator.js';
import {
  getSocialStatus,
  listSocialPosts,
  publishSocialPost,
  updateSocialPost
} from './connectors/social.js';
import { isGeminiConfigured } from './agents/geminiClient.js';
import { getExternalProviderName, isOpenAIConfigured } from './agents/openaiClient.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

function broadcast(data) {
  const raw = JSON.stringify(data);
  for (const client of wss.clients) {
    if (client.readyState === 1) {
      client.send(raw);
    }
  }
}

const orchestrator = new OfficeOrchestrator(broadcast);

wss.on('connection', (ws) => {
  ws.send(
    JSON.stringify({
      type: 'office:init',
      payload: {
        ...orchestrator.getSnapshot(),
        socialStatus: getSocialStatus(),
        posts: listSocialPosts()
      }
    })
  );
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    geminiConfigured: isGeminiConfigured(),
    openaiConfigured: isOpenAIConfigured(),
    externalProvider: getExternalProviderName(),
    socialStatus: getSocialStatus()
  });
});

app.get('/api/office/state', (_req, res) => {
  res.json({
    ...orchestrator.getSnapshot(),
    socialStatus: getSocialStatus(),
    posts: listSocialPosts()
  });
});

app.post('/api/requests', async (req, res) => {
  const message = (req.body?.message || '').trim();
  if (!message) {
    return res.status(400).json({ ok: false, error: 'Debes escribir una solicitud.' });
  }
  if (orchestrator.isBusy) {
    return res.status(409).json({
      ok: false,
      error: 'El equipo ya está trabajando en una solicitud. Espera a que terminen.'
    });
  }

  // Iniciamos de forma asíncrona para responder rápido y transmitir por WebSocket
  orchestrator.handleUserRequest(message);
  res.json({ ok: true, message: 'Solicitud enviada a Sofía y el equipo.' });
});

app.get('/api/social/posts', (_req, res) => {
  res.json({ posts: listSocialPosts(), status: getSocialStatus() });
});

app.patch('/api/social/posts/:id', (req, res) => {
  const updated = updateSocialPost(req.params.id, req.body || {});
  if (!updated) {
    return res.status(404).json({ ok: false, error: 'Publicación no encontrada' });
  }
  broadcast({ type: 'social:post_updated', payload: updated });
  res.json({ ok: true, post: updated });
});

app.post('/api/social/posts/:id/publish', async (req, res) => {
  const result = await publishSocialPost(req.params.id);
  if (result.post) {
    broadcast({ type: 'social:post_updated', payload: result.post });
  }
  res.status(result.ok ? 200 : 400).json(result);
});

// En producción, servir el frontend compilado (client/dist) desde el mismo servidor
const clientDistPath = path.resolve(__dirname, '../client/dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/ws')) {
      return next();
    }
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

const PORT = Number(process.env.PORT) || 3001;
server.listen(PORT, () => {
  console.log(`[Server] Oficina Virtual 3D escuchando en http://localhost:${PORT}`);
  console.log(`[Server] Gemini API: ${isGeminiConfigured() ? 'ACTIVA' : 'Modo Simulación Inteligente'}`);
});
