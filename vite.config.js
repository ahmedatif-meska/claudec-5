import { defineConfig, loadEnv } from 'vite';
import { createApiHandler } from './server/api.js';

// Serves /api/state from the dev and preview servers, using server-only env vars.
function flowlaneApi(mode) {
  const env = loadEnv(mode, process.cwd(), '');
  const handler = createApiHandler({ url: env.SUPABASE_URL, key: env.SUPABASE_SECRET_KEY });
  return {
    name: 'flowlane-api',
    // Braces matter: a returned value from these hooks is treated as a post-hook function.
    configureServer(s) { s.middlewares.use(handler); },
    configurePreviewServer(s) { s.middlewares.use(handler); },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [flowlaneApi(mode)],
}));
