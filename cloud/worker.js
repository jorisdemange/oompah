// Shared songs, on Cloudflare: one locked file per link. The key that opens it is in the part of the link browsers never
// send, so nothing here can be read by whoever runs this. No accounts, no names, no logs.
//   PUT    /s/<id>   body = the locked song. The first one sets the update key (Authorization: Bearer <secret>); later ones need it.
//   GET    /s/<id>   the locked song. Opening it keeps it for another 90 days.
//   DELETE /s/<id>   stop sharing (needs the update key)
//   POST   /s/<id>/live?v=<visit>   "still here", once a minute; &new=1 the first time in this browser, &bye=1 when leaving
//   GET    /s/<id>/live   { live, total }, for the owner (needs the update key)
// Every night, what nobody opened for 90 days is deleted.
// On Cloudflare's free plan nothing can cost money: past a daily limit it answers with errors until midnight UTC. The limits
// here (size, number of songs, requests per address) keep one person from using it all up.
const DAY = 86400e3, KEEP = 90 * DAY, MAX = 1e5, SONGS = 1000; // a song is 2-10 KB; 1000 of the biggest take 100 of the free 500 MB
const HERE = 150e3, CROWD = 300; // live: heard from in the last 2.5 minutes; at most this many per song
const PAGES = /^(https:\/\/jorisdemange\.github\.io|https:\/\/oompah\.jorisdemange\.fr|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)$/;
const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('');

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '', ok = PAGES.test(origin);
    const headers = { 'Access-Control-Allow-Origin': ok ? origin : 'https://jorisdemange.github.io', Vary: 'Origin', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
    const reply = (status, body = null, more = {}) => new Response(body, { status, headers: { ...headers, ...more } });
    if (req.method === 'OPTIONS') return reply(204, null, { 'Access-Control-Allow-Methods': 'GET, PUT, DELETE', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '86400' });
    const [id, live] = (new URL(req.url).pathname.match(/^\/s\/([A-Za-z0-9]{12})(\/live)?$/) || []).slice(1);
    if (!id) return reply(404);
    const now = Date.now(), ip = req.headers.get('CF-Connecting-IP') || '';
    if (live) return viewers(req, env, { id, now, ip, ok, reply });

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
    if (env.LIMIT && !(await env.LIMIT.limit({ key: ip })).success) return reply(429);
    const owner = await sha(secret[1]);

    if (req.method === 'DELETE') {
      const { meta } = await env.DB.prepare('DELETE FROM songs WHERE id = ? AND owner = ?').bind(id, owner).run();
      return reply(meta.changes ? 204 : 404);
    }
    if (+req.headers.get('Content-Length') > MAX) return reply(413);
    const data = await req.arrayBuffer();
    if (data.byteLength > MAX) return reply(413);
    if (data.byteLength < 28) return reply(400); // shorter than an empty locked file
    const { room } = await env.DB.prepare('SELECT EXISTS (SELECT 1 FROM songs WHERE id = ?1) OR (SELECT count(*) FROM songs) < ?2 room').bind(id, SONGS).first();
    if (!room) return reply(507); // full: links already made keep working
    const { meta } = await env.DB.prepare('INSERT INTO songs (id, data, owner, expires) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (id) DO UPDATE SET data = ?2, expires = ?4 WHERE owner = ?3').bind(id, data, owner, now + KEEP).run();
    return reply(meta.changes ? 204 : 403);
  },
  async scheduled(event, env) {
    await env.DB.prepare('DELETE FROM songs WHERE expires <= ?').bind(Date.now()).run();
    await env.DB.prepare('DELETE FROM live WHERE seen <= ?').bind(Date.now() - HERE).run();
  },
};

async function viewers(req, env, { id, now, ip, ok, reply }) {
  if (req.method === 'GET') {
    const secret = (req.headers.get('Authorization') || '').match(/^Bearer ([A-Za-z0-9]{22})$/); if (!secret) return reply(401);
    const row = await env.DB.prepare('SELECT views total, (SELECT count(*) FROM live WHERE id = ?1 AND seen > ?2) live FROM songs WHERE id = ?1 AND owner = ?3 AND expires > ?4').bind(id, now - HERE, await sha(secret[1]), now).first();
    return row ? reply(200, JSON.stringify({ live: row.live, total: row.total }), { 'Content-Type': 'application/json' }) : reply(404);
  }
  if (req.method !== 'POST') return reply(405);
  if (!ok) return reply(403);
  const q = new URL(req.url).searchParams, visit = q.get('v') || ''; if (!/^[A-Za-z0-9]{12}$/.test(visit)) return reply(400);
  if (env.LIVE && !(await env.LIVE.limit({ key: ip })).success) return reply(429); // its own limit: a whole choir can be on one WiFi
  if (q.get('bye')) { await env.DB.prepare('DELETE FROM live WHERE id = ? AND visit = ?').bind(id, visit).run(); return reply(204); }
  const { meta } = await env.DB.prepare('INSERT INTO live (id, visit, seen) SELECT ?1, ?2, ?3 WHERE EXISTS (SELECT 1 FROM songs WHERE id = ?1 AND expires > ?3) AND (SELECT count(*) FROM live WHERE id = ?1 AND visit <> ?2) < ?4 ON CONFLICT (id, visit) DO UPDATE SET seen = ?3').bind(id, visit, now, CROWD).run();
  if (!meta.changes) return reply(404);
  if (q.get('new')) await env.DB.prepare('UPDATE songs SET views = views + 1 WHERE id = ?').bind(id).run();
  return reply(204);
}
