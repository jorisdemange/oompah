/* A song inside a link. Everything after # stays in the browser: nothing is uploaded, no server sees the song.
   #s=1<data>: "1" is the format, <data> is base64url( deflate( 4 bytes: length of the JSON | JSON | the MIDI file ) ).
   The JSON holds what a singer needs besides the notes: title, version, lyrics, sections. */
window.SHARE = (() => {
  const SITE = 'https://jorisdemange.github.io/oompah/', MAX = 5e6;
  const local = () => !location.protocol.startsWith('http') || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const through = async (stream, bytes, max = Infinity) => {
    const r = new Blob([bytes]).stream().pipeThrough(stream).getReader(), parts = []; let n = 0;
    for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > max) { r.cancel(); throw new Error('too large'); } parts.push(value); }
    return new Uint8Array(await new Blob(parts).arrayBuffer());
  };
  async function pack({ name, bytes, project }) {
    const { title, lyrics, sections } = project || {}, json = new TextEncoder().encode(JSON.stringify({ name, title, lyrics: lyrics || undefined, sections: sections && sections.length ? sections : undefined }));
    const all = new Uint8Array(4 + json.length + bytes.byteLength);
    new DataView(all.buffer).setUint32(0, json.length); all.set(json, 4); all.set(new Uint8Array(bytes), 4 + json.length);
    const z = await through(new CompressionStream('deflate-raw'), all); let s = ''; z.forEach((b) => { s += String.fromCharCode(b); });
    return '1' + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  async function unpack(data) {
    if (data[0] !== '1') throw new Error('unknown format');
    const z = Uint8Array.from(atob(data.slice(1).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)), all = await through(new DecompressionStream('deflate-raw'), z, MAX);
    const n = new DataView(all.buffer).getUint32(0), j = JSON.parse(new TextDecoder().decode(all.subarray(4, 4 + n))), midi = all.slice(4 + n);
    if (String.fromCharCode(...midi.subarray(0, 4)) !== 'MThd') throw new Error('not a song');
    // someone else wrote this: keep only what is expected, as the type that is expected
    const str = (x, max = 120) => String(x ?? '').slice(0, max), bar = (x) => (Number.isFinite(+x) ? +x : 1), project = { title: str(j.title) || 'Song' };
    if (Array.isArray(j.sections)) project.sections = j.sections.slice(0, 500).map((s) => ({ name: str(s.name), from: bar(s.from), to: bar(s.to), ...(Array.isArray(s.sourceBars) ? { sourceBars: s.sourceBars.slice(0, 2).map(bar) } : {}) }));
    if (j.lyrics && j.lyrics.tokens) {
      project.lyrics = { tokens: {}, default: str(j.lyrics.default, 1), spans: (Array.isArray(j.lyrics.spans) ? j.lyrics.spans : []).slice(0, 5000).map((s) => ({ token: str(s.token, 1), from: str(s.from, 12), to: str(s.to, 12) })) };
      Object.entries(j.lyrics.tokens).slice(0, 60).forEach(([k, v]) => { project.lyrics.tokens[str(k, 1)] = { name: str(v && v.name, 40), color: /^#[0-9a-f]{3,8}$/i.test(v && v.color) ? v.color : '#888888', ...(v && v.pick === false ? { pick: false } : {}) }; });
      const known = (k) => Object.hasOwn(project.lyrics.tokens, k); project.lyrics.spans = project.lyrics.spans.filter((s) => known(s.token));
      if (!known(project.lyrics.default)) project.lyrics.default = Object.keys(project.lyrics.tokens)[0];
      if (!project.lyrics.default) delete project.lyrics;
    }
    let h = 5381, g = 52711; for (let i = 0; i < data.length; i++) { h = (h * 33) ^ data.charCodeAt(i); g = (g * 31) ^ data.charCodeAt(i); h |= 0; g |= 0; }
    return { id: 'l' + (h >>> 0).toString(36) + (g >>> 0).toString(36), name: str(j.name).replace(/[\\/]/g, '-') || project.title + ' v1.mid', bytes: midi.buffer, project };
  }
  const inLink = () => (location.hash.match(/^#s=([\w-]+)/) || [])[1] || null;
  const link = async (song) => (local() ? SITE : location.origin + location.pathname) + '#s=' + await pack(song);
  return { link, unpack, inLink };
})();
