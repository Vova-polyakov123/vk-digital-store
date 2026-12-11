import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const API_MODULES: Record<string, string> = {
  '/api/store': '/api/store.ts',
  '/api/create-payment': '/api/create-payment.ts',
  '/api/demo-pay': '/api/demo-pay.ts',
  '/api/download': '/api/download.ts',
  '/api/vk-pay-callback': '/api/vk-pay-callback.ts',
};

/**
 * Локальный адаптер Vercel Functions: Vite сам загружает TS-обработчики,
 * поэтому не нужен отдельный сервер и сохраняется тот же контракт запросов.
 */
function devApi(): Plugin {
  return {
    name: 'aurum-dev-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url || '/', 'http://localhost');
        const modulePath = API_MODULES[url.pathname];
        if (!modulePath) return next();

        try {
          const chunks: Buffer[] = [];
          for await (const chunk of req) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
          }
          const rawBody = Buffer.concat(chunks).toString('utf8');

          const request = req as typeof req & {
            body?: unknown;
            query?: Record<string, string>;
          };
          request.body = rawBody;
          request.query = Object.fromEntries(url.searchParams.entries());

          const response = res as typeof res & {
            status: (code: number) => typeof response;
            json: (data: unknown) => typeof response;
            redirect: (
              statusOrUrl: string | number,
              maybeUrl?: string,
            ) => typeof response;
          };
          response.status = (code: number) => {
            response.statusCode = code;
            return response;
          };
          response.json = (data: unknown) => {
            response.setHeader('Content-Type', 'application/json; charset=utf-8');
            response.end(JSON.stringify(data));
            return response;
          };
          response.redirect = (statusOrUrl: string | number, maybeUrl?: string) => {
            if (typeof statusOrUrl === 'number') {
              response.statusCode = statusOrUrl;
              if (maybeUrl) response.setHeader('Location', maybeUrl);
            } else {
              response.statusCode = 302;
              response.setHeader('Location', statusOrUrl);
            }
            response.end();
            return response;
          };

          const loaded = await server.ssrLoadModule(modulePath);
          const handler = loaded.default;
          if (typeof handler !== 'function') {
            response.status(500).json({ error: 'Обработчик API не найден.' });
            return;
          }
          await handler(request, response);
        } catch (error) {
          console.error('[dev-api]', error);
          if (!res.headersSent) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ error: 'Внутренняя ошибка локального API.' }));
          }
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  for (const [key, value] of Object.entries(env)) {
    if (process.env[key] === undefined) process.env[key] = value;
  }

  // Для Vercel/Netlify используем корень. Для GitHub Pages можно задать VITE_BASE=/repo-name/
  const base = env.VITE_BASE || '/';

  return {
    base,
    plugins: [react(), devApi()],
    build: {
      target: 'es2022',
      sourcemap: false,
      chunkSizeWarningLimit: 1200,
    },
  };
});
