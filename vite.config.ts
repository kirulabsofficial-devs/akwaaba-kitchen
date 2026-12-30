import type { Plugin } from 'vite';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleChatRequest } from './api/chat.ts';

function readJsonBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, payload: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function localChatApiPlugin(): Plugin {
  const attach = (middlewares: {
    use: (
      path: string,
      handler: (req: IncomingMessage, res: ServerResponse, next: () => void) => void
    ) => void;
  }) => {
    middlewares.use('/api/chat', async (req, res, next) => {
      if (req.method === 'GET') {
        const hasLiveKey = Boolean(
          process.env.OPENAI_API_KEY ||
            process.env.GEMINI_API_KEY ||
            process.env.ANTHROPIC_API_KEY
        );
        sendJson(res, 200, { mode: hasLiveKey ? 'live' : 'demo' });
        return;
      }
      if (req.method !== 'POST') {
        next();
        return;
      }
      try {
        const body = await readJsonBody(req);
        const result = await handleChatRequest(body);
        sendJson(res, result.status, result.body);
      } catch {
        sendJson(res, 400, { error: 'Invalid request body' });
      }
    });
  };

  return {
    name: 'akwaaba-chat-api',
    configureServer(server) {
      attach(server.middlewares);
    },
    configurePreviewServer(server) {
      attach(server.middlewares);
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), localChatApiPlugin()],
  build: {
    target: 'es2022',
    sourcemap: false,
  },
});
