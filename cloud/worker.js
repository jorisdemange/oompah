// Shared songs, on Cloudflare: one locked file per link. The key that opens it is in the part of the link browsers never
// send, so nothing here can be read by whoever runs this. No accounts, no names, no logs.
//   PUT    /s/<id>   body = the locked song. The first one sets the update key (Authorization: Bearer <secret>); later ones need it.
//   GET    /s/<id>   the locked song. Opening it keeps it for another 90 days.
//   DELETE /s/<id>   stop sharing (needs the update key)
// Every night, what nobody opened for 90 days is deleted.
const DAY = 86400e3, KEEP = 90 * DAY, MAX = 1e6;
const PAGES = /^(https:\/\/jorisdemange\.github\.io|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/;
const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('');

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '', ok = PAGES.test(origin);
    const headers = { 'Access-Control-Allow-Origin': ok ? origin : 'https://jorisdemange.github.io', Vary: 'Origin', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
    const reply = (status, body = null, more = {}) => new Response(body, { status, headers: { ...headers, ...more } });
    if (req.method === 'OPTIONS') return reply(204, null, { 'Access-Control-Allow-Methods': 'GET, PUT, DELETE', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '86400' });
    const id = (new URL(req.url).pathname.match(/^\/s\/([A-Za-z0-9]{12})$/) || [])[1];
    if (!id) return reply(404);
    const now = Date.now();

    if (req.method === 'GET') {
      const row = await env.DB.prepare('SELECT data, expires FROM songs WHERE id = ? AND expires > ?').bind(id, now).first();
      if (!row) return reply(404);
      if (row.expires < now + KEEP - DAY) await env.DB.prepare('UPDATE songs SET expires = ? WHERE id = ?').bind(now + KEEP, id).run(); // once a day at most
      return reply(200, new Uint8Array(row.data), { 'Content-Type': 'application/octet-stream' });
    }

    if (req.method !== 'PUT' && req.method !== 'DELETE') return reply(405);
    if (!ok) return reply(403);
    const secret = (req.headers.get('Authorization') || '').match(/^Bearer ([A-Za-z0-9]{22})$/);
    if (!secret) return reply(401);
    if (env.LIMIT && !(await env.LIMIT.limit({ key: req.headers.get('CF-Connecting-IP') || '' })).success) return reply(429);
    const owner = await sha(secret[1]);

    if (req.method === 'DELETE') {
      const { meta } = await env.DB.prepare('DELETE FROM songs WHERE id = ? AND owner = ?').bind(id, owner).run();
      return reply(meta.changes ? 204 : 404);
    }
    if (+req.headers.get('Content-Length') > MAX) return reply(413);
    const data = await req.arrayBuffer();
    if (data.byteLength > MAX) return reply(413);
    if (data.byteLength < 28) return reply(400); // shorter than an empty locked file
    const { meta } = await env.DB.prepare('INSERT INTO songs (id, data, owner, expires) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (id) DO UPDATE SET data = ?2, expires = ?4 WHERE owner = ?3').bind(id, data, owner, now + KEEP).run();
    return reply(meta.changes ? 204 : 403);
  },
  async scheduled(event, env) { await env.DB.prepare('DELETE FROM songs WHERE expires <= ?').bind(Date.now()).run(); },
};
