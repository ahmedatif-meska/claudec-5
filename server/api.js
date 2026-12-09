import { createClient } from '@supabase/supabase-js';

const ROW_ID = 'default';
const MAX_BYTES = 5 * 1024 * 1024;

/** Connect-style middleware serving GET/PUT /api/state backed by Supabase (secret key stays server-side). */
export function createApiHandler({ url, key }) {
  const sb = url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null;

  const send = (res, code, body) => {
    res.statusCode = code;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(body));
  };

  const readBody = req => new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > MAX_BYTES) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });

  return async (req, res, next) => {
    if (req.url.split('?')[0] !== '/api/state') return next();
    if (!sb) return send(res, 503, { error: 'Supabase is not configured on the server' });
    try {
      if (req.method === 'GET') {
        const { data, error } = await sb.from('app_state').select('data').eq('id', ROW_ID).maybeSingle();
        if (error) return send(res, 502, { error: error.message });
        return send(res, 200, { data: data ? data.data : null });
      }
      if (req.method === 'PUT') {
        const body = JSON.parse(await readBody(req));
        if (!body || typeof body.data !== 'object' || body.data === null) return send(res, 400, { error: 'data must be an object' });
        const { error } = await sb.from('app_state').upsert({ id: ROW_ID, data: body.data, updated_at: new Date().toISOString() });
        if (error) return send(res, 502, { error: error.message });
        return send(res, 200, { ok: true });
      }
      res.setHeader('Allow', 'GET, PUT');
      return send(res, 405, { error: 'method not allowed' });
    } catch (e) {
      return send(res, 400, { error: e.message });
    }
  };
}
