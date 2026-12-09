// Production server: serves dist/ and the /api/state endpoint.  Run: npm run build && npm start
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApiHandler } from './server/api.js';

const root = join(fileURLToPath(new URL('.', import.meta.url)), 'dist');
const api = createApiHandler({ url: process.env.SUPABASE_URL, key: process.env.SUPABASE_SECRET_KEY });
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.ico': 'image/x-icon' };

http.createServer((req, res) => api(req, res, async () => {
  const path = decodeURIComponent(req.url.split('?')[0]);
  const file = normalize(join(root, path === '/' ? 'index.html' : path));
  if (!file.startsWith(root)) { res.statusCode = 403; return res.end(); }
  try {
    const body = await readFile(file);
    res.setHeader('Content-Type', types[extname(file)] || 'application/octet-stream');
    res.end(body);
  } catch {
    res.statusCode = 404; res.end('Not found');
  }
})).listen(process.env.PORT || 4173, () => console.log('Flowlane on http://localhost:' + (process.env.PORT || 4173)));
