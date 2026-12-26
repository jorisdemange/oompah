/* Sharing a song: a code of ten letters, easy to say and to type, like Google Meet's: …/oompah/#jkt-zoyy-kom
   The song is locked in this browser (AES-GCM) and kept at WHERE.store under an id. Both the id and the key come from the code
   (`whole`), by a sum that is slow on purpose: trying codes one by one against the storage would take far too long. The code is
   in the part of the address that browsers don't send, and the storage only ever sees the id. Whoever holds the update key
   (`secret`, kept with the song on the owner's side only) can replace the song or stop sharing: the code stays the same.
   What is locked: deflate( 4 bytes: length of the JSON | JSON | the MIDI file ), the JSON holding what a singer needs
   besides the notes: title, version, names of the voices, lyrics, sections.
   The demo has a link of its own, …/oompah/demo/: a real page (scripts/share/previews.js), so that messages show its picture. It leads to #demo. */
window.SHARE = (() => {
  const MAX = 5e6;
  const through = async (stream, bytes, max = Infinity) => {
    const r = new Blob([bytes]).stream().pipeThrough(stream).getReader(), parts = []; let n = 0;
    for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > max) { r.cancel(); throw new Error('too large'); } parts.push(value); }
    return new Uint8Array(await new Blob(parts).arrayBuffer());
  };
  async function pack({ name, bytes, project }) {
    const { title, lyrics, sections, voiceNames } = project || {}, json = new TextEncoder().encode(JSON.stringify({ name, title, voiceNames: Object.keys(voiceNames || {}).length ? voiceNames : undefined, lyrics: lyrics || undefined, sections: sections && sections.length ? sections : undefined }));
    const all = new Uint8Array(4 + json.length + bytes.byteLength);
    new DataView(all.buffer).setUint32(0, json.length); all.set(json, 4); all.set(new Uint8Array(bytes), 4 + json.length);
    return through(new CompressionStream('deflate-raw'), all);
  }
  async function unpack(z) {
    const all = await through(new DecompressionStream('deflate-raw'), z, MAX);
    const n = new DataView(all.buffer).getUint32(0), j = JSON.parse(new TextDecoder().decode(all.subarray(4, 4 + n))), midi = all.slice(4 + n);
    if (String.fromCharCode(...midi.subarray(0, 4)) !== 'MThd') throw new Error('not a song');
    // someone else wrote this: keep only what is expected, as the type that is expected
    const str = (x, max = 120) => String(x ?? '').slice(0, max), bar = (x) => (Number.isFinite(+x) ? +x : 1), project = { title: str(j.title) || 'Song' };
    if (j.voiceNames && typeof j.voiceNames === 'object') project.voiceNames = Object.fromEntries(Object.entries(j.voiceNames).slice(0, 60).map(([k, v]) => [str(k), str(v, 60)]));
    if (Array.isArray(j.sections)) project.sections = j.sections.slice(0, 500).map((s) => ({ name: str(s.name), from: bar(s.from), to: bar(s.to), ...(Array.isArray(s.sourceBars) ? { sourceBars: s.sourceBars.slice(0, 2).map(bar) } : {}) }));
    if (j.lyrics && j.lyrics.tokens) {
      project.lyrics = { tokens: {}, default: str(j.lyrics.default, 1), spans: (Array.isArray(j.lyrics.spans) ? j.lyrics.spans : []).slice(0, 5000).map((s) => ({ token: str(s.token, 1), from: str(s.from, 12), to: str(s.to, 12) })) };
      Object.entries(j.lyrics.tokens).slice(0, 60).forEach(([k, v]) => { project.lyrics.tokens[str(k, 1)] = { name: str(v && v.name, 40), color: /^#[0-9a-f]{3,8}$/i.test(v && v.color) ? v.color : '#888888', ...(v && v.pick === false ? { pick: false } : {}) }; });
      const known = (k) => Object.hasOwn(project.lyrics.tokens, k); project.lyrics.spans = project.lyrics.spans.filter((s) => known(s.token));
      if (!known(project.lyrics.default)) project.lyrics.default = Object.keys(project.lyrics.tokens)[0];
      if (!project.lyrics.default) delete project.lyrics;
    }
    return { name: str(j.name).replace(/[\\/]/g, '-') || project.title + ' v1.mid', bytes: midi.buffer, project };
  }
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', spoken = 'abcdefghjkmnopqrstuvwxyz'; // codes have no i or l: they look alike
  const random = (n, from = letters) => { const top = 256 - 256 % from.length; let r = ''; while (r.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n))) if (b < top && r.length < n) r += from[b % from.length]; return r; };
  const dashes = (c) => `${c.slice(0, 3)}-${c.slice(3, 7)}-${c.slice(7)}`;
  /** Where the song of a code is kept, and what opens it: { code, id, key }. Half a second on a phone. */
  async function whole(code) {
    const text = new TextEncoder(), bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-512', salt: text.encode('oompah song'), iterations: 500000 }, await crypto.subtle.importKey('raw', text.encode(code), 'PBKDF2', false, ['deriveBits']), 512), b = [...new Uint8Array(bits)];
    return { code, id: b.slice(32, 44).map((x) => letters[x % 62]).join(''), key: b.slice(0, 32).map((x) => x.toString(16).padStart(2, '0')).join('') };
  }
  const digest = async (x) => new Uint8Array(await crypto.subtle.digest('SHA-256', typeof x === 'string' ? new TextEncoder().encode(x) : x));
  const lock = async (sh) => [{ name: 'AES-GCM', additionalData: new TextEncoder().encode(sh.id) }, await crypto.subtle.importKey('raw', await digest(sh.key), 'AES-GCM', false, ['encrypt', 'decrypt'])];
  async function call(sh, init = {}) { // errors carry `status`: 0 when the storage can't be reached
    let r; try { r = await fetch(`${WHERE.store}/s/${sh.id}${init.at || ''}`, { cache: 'no-store', ...init, headers: sh.secret ? { Authorization: 'Bearer ' + sh.secret } : {} }); } catch (_) { r = { ok: false, status: 0 }; }
    if (!r.ok) throw Object.assign(new Error('sharing: ' + r.status), { status: r.status }); return r;
  }
  const fresh = async () => ({ ...await whole(dashes(random(10, spoken))), secret: random(22) });
  async function put(sh, packed) {
    const [how, key] = await lock(sh), iv = crypto.getRandomValues(new Uint8Array(12)), data = await crypto.subtle.encrypt({ ...how, iv }, key, packed);
    await call(sh, { method: 'PUT', body: new Blob([iv, data]) });
  }
  async function get({ id, key: k }, signal) {
    const all = new Uint8Array(await (await call({ id }, { signal })).arrayBuffer()), [how, key] = await lock({ id, key: k });
    return unpack(new Uint8Array(await crypto.subtle.decrypt({ ...how, iv: all.subarray(0, 12) }, key, all.subarray(12))));
  }
  /** Whether the storage no longer has it. Unsure (offline, slow) counts as no. */
  async function gone({ id }) { const c = new AbortController(), t = setTimeout(() => c.abort(), 3000); try { await call({ id }, { signal: c.signal }); return false; } catch (e) { return e.status === 404; } finally { clearTimeout(t); } }
  const stop = (sh) => call(sh, { method: 'DELETE' }).catch((e) => { if (e.status !== 404) throw e; }); // already gone is fine
  // who has it open: see viewers.js. No headers and no body, so the browser doesn't ask for permission first (one request, not two)
  const visit = () => random(12), stillHere = ({ id }, v, more) => call({ id }, { method: 'POST', at: `/live?v=${v}${more}` });
  const bye = ({ id }, v) => navigator.sendBeacon(`${WHERE.store}/s/${id}/live?v=${v}&bye=1`); // the one kind of request that survives closing the page
  const viewers = async ({ id, secret }) => (await call({ id, secret }, { at: '/live' })).json();
  const sum = async (packed) => [...(await digest(packed)).subarray(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('');
  // from the website, its own address; from a computer, the website's
  const here = () => (document.body.classList.contains('website') && location.protocol.startsWith('http') ? location.origin + location.pathname : WHERE.site);
  const link = (sh) => here() + (sh.demo ? 'demo/' : '#' + sh.code);
  /** What an address asks for: { demo } | { code } | { broken } | null. Capitals, and no dashes, are fine. */
  function inLink(hash = location.hash) {
    if (/^#demo\b/i.test(hash)) return { id: 'demo', demo: true }; // part of the website: nothing stored, nothing that expires
    const m = hash.match(/^#([a-z]{3})-?([a-z]{4})-?([a-z]{3})(?![\w=-])/i);
    return m ? { code: m.slice(1).join('-').toLowerCase() } : hash.length > 1 ? { broken: true } : null;
  }
  /** The same in what someone typed or pasted: a code, a link, or a message with one of them in it. */
  function find(text) {
    const x = text.replace(/[\u2010-\u2015\u2212]/g, '-').trim(), at = x.match(/#[\w=.-]+/); if (at) return inLink(at[0]);
    const all = x.replace(/[\s-]/g, ''), one = x.match(/\b[a-z]{3}-[a-z]{4}-[a-z]{3}\b/i); if (/^demo$/i.test(all) || /\/demo\/?(?=[\s?]|$)/i.test(x)) return inLink('#demo');
    return /^[a-z]{10}$/i.test(all) ? inLink('#' + all) : one ? inLink('#' + one[0]) : { broken: true };
  }
  return { pack, fresh, whole, find, put, get, gone, stop, visit, here: stillHere, bye, viewers, sum, link, inLink };
})();
