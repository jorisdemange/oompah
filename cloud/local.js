// The same storage on this computer, for tests and trying things out. Needs Node 22.13 or newer (it has SQLite built in).
//   node cloud/local.js [port]
import http from 'node:http';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker from './worker.js';

export function startStore(port = 0) {
  const db = new DatabaseSync(':memory:'); const all = new URL('./migrations/', import.meta.url); for (const f of fs.readdirSync(all).sort()) db.exec(fs.readFileSync(new URL(f, all), 'utf8'));
  const DB = { prepare: (sql) => ({ bind: (...a) => { const args = a.map((x) => (x instanceof ArrayBuffer ? new Uint8Array(x) : x)), s = db.prepare(sql); return { first: async () => s.get(...args) || null, run: async () => ({ meta: { changes: Number(s.run(...args).changes) } }) }; } }) };
  const server = http.createServer(async (q, r) => {
    const parts = []; for await (const c of q) parts.push(c);
    const res = await worker.fetch(new Request('http://localhost' + q.url, { method: q.method, headers: q.headers, body: ['GET', 'HEAD'].includes(q.method) || !parts.length ? undefined : Buffer.concat(parts) }), { DB });
    r.writeHead(res.status, Object.fromEntries(res.headers)); r.end(Buffer.from(await res.arrayBuffer()));
  });
  return new Promise((ok) => server.listen(port, '127.0.0.1', () => ok({ url: `http://localhost:${server.address().port}`, db, sweep: () => worker.scheduled(null, { DB }), close: () => { server.closeAllConnections(); server.close(); } })));
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop()) && process.argv[1].includes('cloud')) startStore(+(process.argv[2] || 4322)).then((s) => console.log(`Storage for shared songs at ${s.url} (in memory: gone when this stops)`));
