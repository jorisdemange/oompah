/* Songs kept in this browser, for when there is no `oompah` server: the website on a phone, or a link sent to a friend.
   It answers the same requests as server/server.js, so link.js and songs.js don't need to know which one they talk to.
   IndexedDB, one record per song: { id, project, feedback, updated, versions: [{ file, bytes, mtime, size, from }] }.
   `gone`: deleted, but still possible to undo.
   A song from someone else's link also has `from` { code, id, key }; one shared from here has `share` { code, id, key, secret, file, sum }. */
window.LIBRARY = (() => {
  let db = null; const memory = new Map(); // private windows can refuse storage: the song still plays, until the page closes
  const open = (v) => new Promise((ok) => {
    try {
      const r = indexedDB.open('oompah', v);
      r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('songs')) r.result.createObjectStore('songs', { keyPath: 'id' }); };
      r.onsuccess = () => { const d = r.result; if (!d.objectStoreNames.contains('songs')) { d.close(); open(d.version + 1).then(ok); return; } d.onversionchange = () => d.close(); db = d; ok(); };
      r.onerror = r.onblocked = () => ok();
    } catch (_) { ok(); }
  });
  const ready = open();
  const once = (mode, f) => new Promise((ok, no) => { const t = db.transaction('songs', mode), r = f(t.objectStore('songs')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error || new Error('storage')); });
  /* The browser can close the storage under an open page, or even empty it (low on space, "clear site data"). Then it is opened
     again, and the song on screen put back if it is gone: what the singer is looking at must not be lost. */
  let last = null, again = null;
  const reopen = async () => {
    db = null; await open(); if (!last) return; if (!db) { memory.set(last.id, last); return; }
    if (!await once('readonly', (o) => o.get(last.id))) { await once('readwrite', (o) => o.put(last)); setCurrent(last.id); }
  };
  const run = async (mode, f) => {
    try { return await once(mode, f); } catch (e) {
      if (e.name === 'QuotaExceededError') throw e;
      again = again || reopen().finally(() => { again = null; }); await again; if (!db) throw e; return once(mode, f);
    }
  };
  const raw = async (id) => { await ready; return db ? run('readonly', (s) => s.get(id)) : memory.get(id); };
  const get = async (id) => { const s = await raw(id); if (s && !s.gone && id === current()) last = s; return s && !s.gone ? s : undefined; };
  const put = async (s, touch = true) => { await ready; if (touch) s.updated = Date.now(); if (last && last.id === s.id) last = s.gone ? null : s; return db ? run('readwrite', (o) => o.put(s)) : memory.set(s.id, s); };
  const all = async () => { await ready; return (db ? await run('readonly', (s) => s.getAll()) : [...memory.values()]).sort((a, b) => b.updated - a.updated); };
  const del = async (id) => { await ready; return db ? run('readwrite', (s) => s.delete(id)) : memory.delete(id); };
  /* deleting: a song is only marked at first, so it can come back. A little later it goes for good, and its link with it:
     the key that stops the link is in the song. Without a network, that waits for the next visit. */
  const UNDO = 12000;
  async function sweep() {
    for (const { id, gone } of await all()) if (gone && Date.now() - gone >= UNDO) {
      const s = await raw(id); if (!s || !s.gone) continue;
      try { if (s.share) await SHARE.stop(s.share); } catch (_) { continue; }
      if ((await raw(id))?.gone) await del(id);
    }
  }
  const sweepSoon = () => setTimeout(() => sweep().catch(() => {}), UNDO + 500);
  const seen = new Map(); // what a singer recognises a song by, read once per version
  const details = (s) => { const v = s.versions[s.versions.length - 1], k = s.id + v.file + v.mtime; if (!seen.has(k)) try { const m = new Midi(v.bytes); seen.set(k, { voices: m.tracks.filter((x) => x.notes.length && x.channel !== 9).length, seconds: Math.round(m.duration), file: v.file }); } catch (_) { seen.set(k, {}); } return seen.get(k); };
  let cur = null; const current = () => cur, setCurrent = (id) => { cur = id; }; // this page's song: which one it is, is in its address (address.js)

  const number = (f) => { const m = f.match(/[\s_-]v(\d+)\.midi?$/i); return m ? +m[1] : null; };
  const list = (s) => s.versions.map(({ bytes, ...v }) => v);
  const reply = (body, status = 200) => ({ ok: status < 300, status, json: async () => body, arrayBuffer: async () => body });

  /** Add a song. The same `id` twice (a link opened again) is the same song, with whatever was changed since. */
  async function add({ id, name, bytes, project = {} }) {
    id = id || 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    if (!await get(id)) {
      const base = name.replace(/\.midi?$/i, ''), file = number(name) !== null ? name : `${base} v1.mid`, title = project.title || base.replace(/[\s_-]v\d+$/i, '');
      await put({ id, project: { ...project, title, versionPrefix: file.replace(/[\s_-]v\d+\.midi?$/i, '') }, feedback: null, versions: [{ file, bytes, mtime: Date.now(), size: bytes.byteLength }], opened: Date.now() });
      try { navigator.storage?.persist?.(); } catch (_) { /* only a request */ }
    }
    setCurrent(id); return id;
  }
  /** A song shared by someone, as it is now: added the first time, brought up to date after. Returns what is new.
   *  `away`: it is not being opened, the home page only looks. What is new is remembered, for its badge, until it is opened. */
  async function join(from, { name, bytes, project }, away) {
    const id = 'o' + from.id, s = await get(id), version = { file: number(name) !== null ? name : `${name.replace(/\.midi?$/i, '')} v1.mid`, bytes, mtime: Date.now(), size: bytes.byteLength };
    const last = s && s.versions[s.versions.length - 1], same = (a, b) => a.byteLength === b.byteLength && new Uint8Array(a).every((x, i) => x === new Uint8Array(b)[i]);
    const isNew = !s || last.file !== version.file || !same(last.bytes, bytes);
    if (s && !isNew && JSON.stringify(s.shared) === JSON.stringify(project)) { if (away) return { id }; setCurrent(id); s.opened = Date.now(); delete s.fresh; await put(s, false); return { id }; }
    const base = version.file.replace(/[\s_-]v\d+\.midi?$/i, ''), next = s || { id, versions: [], feedback: null };
    if (isNew) { if (last) version.from = last.file; next.versions = [...next.versions.filter((v) => v.file !== version.file), version]; next.feedback = null; }
    const mine = s && s.shared && s.project.title !== s.shared.title ? { title: s.project.title } : {}; // renamed here: that name stays, for voices too
    const theirs = (s && s.shared && s.shared.voiceNames) || {}, own = Object.entries((s && s.project.voiceNames) || {}).filter(([k, v]) => theirs[k] !== v); if (own.length) mine.voiceNames = { ...project.voiceNames, ...Object.fromEntries(own) };
    const now = { ...next, from, shared: project, project: { ...project, ...mine, versionPrefix: base } };
    if (away) { if (isNew) now.fresh = version.file; } else { now.opened = Date.now(); delete now.fresh; }
    await put(now); if (!away) setCurrent(id); return { id, version: s && isNew ? version.file : null, updated: !!s };
  }
  /** From the home page: did the songs from someone's link change? One small request each, at most once a minute, three at a time. */
  async function look(changed) {
    const due = (await all()).filter((s) => !s.gone && s.from && s.from.code && Date.now() - (s.looked || 0) > 60000);
    const one = async () => {
      for (let s; (s = due.shift());) try {
        const got = await SHARE.get(s.from), now = await get(s.id); if (!now) continue;
        const r = await join(s.from, got, true), done = await get(s.id); if (done) { done.looked = Date.now(); await put(done, false); } if (r.updated) changed();
      } catch (_) { /* offline, or no longer shared: it stays as it is here */ }
    };
    await Promise.all([one(), one(), one()]);
  }
  /** The demo, from the website's own files: every version of it. */
  async function demo() {
    const at = (f) => fetch('demo/' + f).then((r) => { if (!r.ok) throw new Error('demo: ' + r.status); return r; });
    const { versions, project } = await at('song.json').then((r) => r.json()), mtime = Date.now();
    return { id: 'demo', project, feedback: null, versions: await Promise.all(versions.map(async (v) => { const bytes = await at(v.at).then((r) => r.arrayBuffer()); return { file: v.file, bytes, mtime, size: bytes.byteLength }; })) };
  }
  let offered; const offer = async () => { offered = offered || await fetch('demo/song.json').then((r) => r.json()).then((d) => ({ title: d.project.title, file: d.project.demo, voices: d.voices, seconds: d.seconds })).catch(() => null); return offered; };
  /** Loaded when the demo had a single version, v29: it gets today's versions if nothing was done with it, else it stays as it is. */
  async function renewDemo(s) {
    const old = s.versions[0].file; if (number(old) !== 29) return;
    const f = s.feedback, used = s.versions.length > 1 || s.share || s.project.voiceNames || (f && ['marks', 'edits', 'lyrics', 'ops'].some((k) => f[k] && f[k].length));
    if (!used) try { const d = await demo(); s.versions = d.versions; s.project = d.project; s.feedback = null; await put(s, false); return; } catch (_) { /* offline: next time */ }
    if (s.project.demo) return;
    s.project.demo = old; if (!/^DEMO: /.test(s.project.title)) s.project.title = 'DEMO: ' + s.project.title; await put(s, false);
  }
  async function api(path, { method = 'GET', body } = {}) {
    const url = new URL(path, 'http://x'), p = url.pathname, id = current(), s = id ? await get(id) : null, json = () => JSON.parse(body);
    if (s && id === 'demo' && p === '/api/project') await renewDemo(s);
    if (p === '/api/project') return reply(s ? { id, where: null, agent: null, project: s.project, versions: list(s), feedback: s.feedback, share: s.share || null, from: s.from && s.from.code ? s.from : null } : { id: null, where: null, agent: null, project: null, versions: [], feedback: null });
    if (p === '/api/songs' && method === 'GET') {
      const here = (await all()).filter((x) => !x.gone).map((x) => ({ id: x.id, title: x.project.title, shared: !!(x.share && x.share.file), sharing: x.share && x.share.file, from: !!x.from, code: (x.from && x.from.code) || undefined, demo: x.id === 'demo', fresh: x.fresh, opened: x.opened || x.updated, ...details(x) }));
      return reply({ songs: here.sort((a, b) => b.opened - a.opened), demo: here.some((x) => x.demo) ? null : await offer(), home: null });
    }
    if (p === '/api/songs') return reply({ id: await add({ name: url.searchParams.get('name'), bytes: body }) });
    if (p === '/api/songs/demo') {
      const d = await get('demo') || await demo(); d.opened = Date.now(); await put(d, false); setCurrent('demo'); return reply({ id: 'demo' });
    }
    if (p === '/api/songs/open') { const x = json().id, o = await get(x); if (!o) return reply({ error: 'no such song' }, 404); const { fresh } = o; delete o.fresh; o.opened = Date.now(); await put(o, false); setCurrent(x); return reply({ id: x, fresh }); }
    if (p === '/api/songs/remove') { const x = json().id, g = await get(x); if (g) { g.gone = Date.now(); await put(g, false); sweepSoon(); } if (x === id) setCurrent(null); return reply({}); }
    if (p === '/api/songs/restore') { const g = await raw(json().id); if (!g) return reply({ error: 'no such song' }, 404); delete g.gone; await put(g, false); return reply({}); }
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
  sweepSoon(); return { api, add, join, look, sweep };
})();
