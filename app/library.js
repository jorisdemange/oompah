/* Songs kept in this browser, for when there is no `oompah` server: the website on a phone, or a link sent to a friend.
   It answers the same requests as server/server.js, so link.js and songs.js don't need to know which one they talk to.
   IndexedDB, one record per song: { id, project, feedback, updated, versions: [{ file, bytes, mtime, size, from }] }.
   A song from someone else's link also has `from` { id, key }; one shared from here has `share` { id, key, secret, file, sum }. */
window.LIBRARY = (() => {
  let db = null; const memory = new Map(); // private windows can refuse storage: the song still plays, until the page closes
  const open = () => new Promise((ok) => { try { const r = indexedDB.open('oompah', 1); r.onupgradeneeded = () => r.result.createObjectStore('songs', { keyPath: 'id' }); r.onsuccess = () => { db = r.result; ok(); }; r.onerror = r.onblocked = () => ok(); } catch (_) { ok(); } });
  const ready = open();
  const run = (mode, f) => new Promise((ok, no) => { const t = db.transaction('songs', mode), r = f(t.objectStore('songs')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error || new Error('storage')); });
  const get = async (id) => { await ready; return db ? run('readonly', (s) => s.get(id)) : memory.get(id); };
  const put = async (s) => { await ready; s.updated = Date.now(); return db ? run('readwrite', (o) => o.put(s)) : memory.set(s.id, s); };
  const all = async () => { await ready; return (db ? await run('readonly', (s) => s.getAll()) : [...memory.values()]).sort((a, b) => b.updated - a.updated); };
  const del = async (id) => { await ready; return db ? run('readwrite', (s) => s.delete(id)) : memory.delete(id); };
  let cur; const current = () => { if (cur === undefined) try { cur = localStorage.getItem('song'); } catch (_) { cur = null; } return cur; };
  const setCurrent = (id) => { cur = id; try { id ? localStorage.setItem('song', id) : localStorage.removeItem('song'); } catch (_) { /* private window */ } };

  const number = (f) => { const m = f.match(/[\s_-]v(\d+)\.midi?$/i); return m ? +m[1] : null; };
  const list = (s) => s.versions.map(({ bytes, ...v }) => v);
  const reply = (body, status = 200) => ({ ok: status < 300, status, json: async () => body, arrayBuffer: async () => body });

  /** Add a song. The same `id` twice (a link opened again) is the same song, with whatever was changed since. */
  async function add({ id, name, bytes, project = {} }) {
    id = id || 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    if (!await get(id)) {
      const base = name.replace(/\.midi?$/i, ''), file = number(name) !== null ? name : `${base} v1.mid`, title = project.title || base.replace(/[\s_-]v\d+$/i, '');
      await put({ id, project: { ...project, title, versionPrefix: file.replace(/[\s_-]v\d+\.midi?$/i, '') }, feedback: null, versions: [{ file, bytes, mtime: Date.now(), size: bytes.byteLength }] });
      try { navigator.storage?.persist?.(); } catch (_) { /* only a request */ }
    }
    setCurrent(id); return id;
  }
  /** A song shared by someone, as it is now: added the first time, brought up to date after. Returns what is new. */
  async function join(from, { name, bytes, project }) {
    const id = 'o' + from.id, s = await get(id), version = { file: number(name) !== null ? name : `${name.replace(/\.midi?$/i, '')} v1.mid`, bytes, mtime: Date.now(), size: bytes.byteLength };
    const last = s && s.versions[s.versions.length - 1], same = (a, b) => a.byteLength === b.byteLength && new Uint8Array(a).every((x, i) => x === new Uint8Array(b)[i]);
    const isNew = !s || last.file !== version.file || !same(last.bytes, bytes);
    if (s && !isNew && JSON.stringify(s.shared) === JSON.stringify(project)) { setCurrent(id); return { id }; }
    const base = version.file.replace(/[\s_-]v\d+\.midi?$/i, ''), next = s || { id, versions: [], feedback: null };
    if (isNew) { if (last) version.from = last.file; next.versions = [...next.versions.filter((v) => v.file !== version.file), version]; next.feedback = null; }
    const mine = s && s.shared && s.project.title !== s.shared.title ? { title: s.project.title } : {}; // renamed here: that name stays, for voices too
    const theirs = (s && s.shared && s.shared.voiceNames) || {}, own = Object.entries((s && s.project.voiceNames) || {}).filter(([k, v]) => theirs[k] !== v); if (own.length) mine.voiceNames = { ...project.voiceNames, ...Object.fromEntries(own) };
    await put({ ...next, from, shared: project, project: { ...project, ...mine, versionPrefix: base } });
    setCurrent(id); return { id, version: s && isNew ? version.file : null, updated: !!s };
  }
  async function api(path, { method = 'GET', body } = {}) {
    const url = new URL(path, 'http://x'), p = url.pathname, id = current(), s = id ? await get(id) : null, json = () => JSON.parse(body);
    if (p === '/api/project') return reply(s ? { id, where: null, agent: null, project: s.project, versions: list(s), feedback: s.feedback, share: s.share || null, from: s.from || null } : { id: null, where: null, agent: null, project: null, versions: [], feedback: null });
    if (p === '/api/songs' && method === 'GET') return reply({ songs: (await all()).map((x) => ({ id: x.id, title: x.project.title, versions: x.versions.length })), home: null });
    if (p === '/api/songs') return reply({ id: await add({ name: url.searchParams.get('name'), bytes: body }) });
    if (p === '/api/songs/demo') {
      const at = (f) => fetch('demo/' + f).then((r) => { if (!r.ok) throw new Error('demo: ' + r.status); return r; });
      const { file, project } = await at('song.json').then((r) => r.json()), bytes = await at('song.mid').then((r) => r.arrayBuffer());
      return reply({ id: await add({ id: 'demo', name: file, bytes, project }) });
    }
    if (p === '/api/songs/open') { const x = json().id; if (!await get(x)) return reply({ error: 'no such song' }, 404); setCurrent(x); return reply({}); }
    if (p === '/api/songs/remove') { const x = json().id; await del(x); if (x === id) setCurrent(null); return reply({}); }
    if (!s) return reply({ error: 'no song' }, 404);
    if (p.startsWith('/api/file/')) { const v = s.versions.find((x) => x.file === decodeURIComponent(p.slice(10))); return v ? reply(v.bytes) : reply({ error: 'no such file' }, 404); }
    if (p === '/api/versions') {
      const n = Math.max(0, ...s.versions.map((v) => number(v.file) || 0)) + 1, file = `${s.project.versionPrefix || s.project.title} v${n}.mid`;
      s.versions.push({ file, bytes: body.buffer.slice(body.byteOffset, body.byteOffset + body.byteLength), mtime: Date.now(), size: body.byteLength, from: url.searchParams.get('from') || undefined });
      await put(s); return reply({ file, versions: list(s) });
    }
    if (p === '/api/share') { s.share = json(); await put(s); return reply({ ok: true }); }
    if (p === '/api/feedback') { s.feedback = json(); await put(s); return reply({ ok: true }); }
    if (p === '/api/title') { s.project.title = json().title; await put(s); return reply({ ok: true }); }
    if (p === '/api/voices') { s.project.voiceNames = json().names; await put(s); return reply({ ok: true }); }
    if (p === '/api/lyrics') { s.project.lyrics = { ...(s.project.lyrics || {}), spans: json().spans }; await put(s); return reply({ ok: true }); }
    return reply({ error: 'not found' }, 404);
  }
  return { api, add, join };
})();
