/* Link between the player and a project folder served by `oompah`.
   - loads the newest version from the folder (no MIDI is built into the app)
   - follows the folder live: a version saved by the agent opens by itself, with a count of what changed
   - mirrors the singer's marks, edits and lyric changes into feedback.json for the agent
   - saves edits made in the player as the next version
   Without the server (the page opened as a file, or a static host) the player still works: open or drop a MIDI file. */
window.OOMPAH = (() => {
  let server = false, project = null, versions = [], fbTimer = null, lyrTimer = null, lastFeedbackJSON = '';
  const $ = (s) => document.querySelector(s);
  const toast = (msg, ms = 6000) => {
    const el = $('#toast'); if (!el) return;
    el.textContent = msg; el.hidden = false; el.classList.add('in');
    clearTimeout(toast.t); toast.t = setTimeout(() => { el.classList.remove('in'); setTimeout(() => { el.hidden = true; }, 250); }, ms);
  };
  const ascii = (n) => String(n).replace('♭', 'b').replace('♯', '#');
  const title = (file) => file.replace(/\.midi?$/i, '');

  /* project.json -> what the player understands */
  function applyProject(p) {
    project = p || {};
    if (project.title) { document.title = project.title; const an = $('#aboutName'); if (an) an.textContent = project.title; }
    const L = project.lyrics;
    if (L && L.tokens) {
      const toks = {};
      Object.entries(L.tokens).forEach(([k, v]) => { toks[k] = { name: v.name || k, c: v.color || '#888', pick: v.pick !== false && v.name !== 'CLAP' }; });
      P.LYR = toks; P.LYR_DEFAULT = L.default || Object.keys(toks)[0];
    }
    renderLyricButtons();
  }
  function lyricSpec() {
    const L = project && project.lyrics; if (!L || !L.tokens) return null;
    return (L.spans || []).map((x) => { const [b1, t1] = String(x.from).split('.').map(Number), [b2, t2] = String(x.to).split('.').map(Number); return [x.token, b1, t1 || 1, b2, t2 || 9]; });
  }
  function sectionMap(nBars) {
    const S = (project && project.sections) || []; if (!S.length) return null;
    const B = [];
    for (let bar = 1; bar <= nBars; bar++) {
      const i = S.findIndex((x) => bar >= x.from && bar <= x.to); if (i < 0) { B.push(null); continue; }
      const sb = S[i].sourceBars; B.push([i, sb ? sb[0] + (bar - S[i].from) : null]);
    }
    return { L: S.map((x) => x.name), B };
  }
  function renderLyricButtons() {
    const row = $('.lyrrow'); if (!row) return;
    const toks = Object.entries(P.LYR).filter(([, v]) => v.pick !== false);
    row.querySelectorAll('button[data-l]').forEach((b) => b.remove());
    const keys = row.querySelector('[data-i18n="lyrKeys"]');
    toks.forEach(([k, v]) => {
      const b = document.createElement('button'); b.dataset.l = k; b.style.setProperty('--lc', v.c); b.textContent = v.name; b.disabled = true;
      b.onclick = () => { const e = new KeyboardEvent('keydown', { key: k.toLowerCase() }); document.dispatchEvent(e); };
      row.insertBefore(b, keys);
    });
    if (keys) keys.dataset.keys = toks.map(([k]) => k).join(', ');
    row.hidden = !toks.length;
  }

  /* build a song from a version file */
  async function loadVersion(file, { quiet = false } = {}) {
    const res = await fetch('/api/file/' + encodeURIComponent(file), { cache: 'no-store' });
    if (!res.ok) throw new Error(file + ': ' + res.status);
    const buf = await res.arrayBuffer();
    const m = new Midi(buf);
    const s = P.fromMidi(m, title(file));
    s.file = file; s.bytes = buf;
    s.midiIdx = m.tracks.map((t, i) => (t.notes.length ? i : -1)).filter((i) => i >= 0);
    const spec = lyricSpec(); if (spec) s.lyrSpec = spec;
    s.map = sectionMap(s.bars.length);
    return s;
  }
  // compare files as saved (orig), not as edited in memory
function noteKeys(s) { const k = new Set(); s.tracks.forEach((t) => (t.orig || t.notes).forEach((n) => k.add(t.name + '|' + n.p + '|' + n.t.toFixed(3)))); return k; }
  function countChanges(a, b) {
    const A = noteKeys(a), B = noteKeys(b); let n = 0;
    A.forEach((k) => { if (!B.has(k)) n++; }); B.forEach((k) => { if (!A.has(k)) n++; });
    return Math.ceil(n / 2) || (n ? 1 : 0);
  }
  async function openVersion(file, announce) {
    const existing = P.songs.findIndex((s) => s.file === file);
    if (existing >= 0) { P.switchTo(existing); return; }
    const prev = P.song;
    const s = await loadVersion(file);
    P.songs.push(s); P.switchTo(P.songs.length - 1);
    changed(); // feedback now refers to this version; edits baked into it are no longer pending
    if (announce && prev && prev.tracks) {
      const n = countChanges(prev, s);
      toast(P.t('newVersion', { file: title(file), n, prev: title(prev.file || prev.title || '') }));
    }
  }

  /* feedback.json: what the singer marked or changed, for the agent */
  function feedbackPayload() {
    const s = P.song; if (!s || !s.file) return null;
    const lines = s.tracks ? P.changes() : [];
    const edits = lines.filter((l) => !/^\s*Lyrics:/.test(l)).map((l) => ({ text: l.trim() }));
    const lyrics = lines.filter((l) => /^\s*Lyrics:/.test(l)).map((l) => ({ text: l.trim() }));
    const ops = [];
    s.tracks.forEach((tr) => {
      const cur = new Map(tr.notes.map((n) => [n.id, n]));
      (tr.orig || []).forEach((o) => {
        const n = cur.get(o.id);
        if (!n) ops.push({ op: 'delete', voice: tr.name, at: P.posOf(o.t), pitch: ascii(P.nn(o.p)) });
        else if (n.p !== o.p || Math.abs(n.t - o.t) > 1e-6) ops.push({ op: 'move', voice: tr.name, at: P.posOf(o.t), pitch: ascii(P.nn(o.p)), toAt: P.posOf(n.t), toPitch: ascii(P.nn(n.p)) });
      });
    });
    return {
      version: s.file,
      marks: P.marks.map((m, i) => ({ n: i + 1, text: m.text, comment: m.com || '' })),
      edits, lyrics, ops,
    };
  }
  function changed() {
    if (!server) return;
    clearTimeout(fbTimer);
    fbTimer = setTimeout(() => {
      const fb = feedbackPayload(); if (!fb) return;
      const j = JSON.stringify(fb); if (j === lastFeedbackJSON) return; lastFeedbackJSON = j;
      fetch('/api/feedback', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: j }).catch(() => {});
    }, 400);
  }
  function lyricsChanged() {
    if (!server) return;
    changed();
    clearTimeout(lyrTimer);
    lyrTimer = setTimeout(() => {
      const s = P.song; if (!s || !s.lyr) return;
      // the whole lyric line as spans that differ from the default token
      const spans = []; const B = s.beats; const d = project.lyrics && project.lyrics.default;
      for (let i = 0; i < B.length;) {
        const k = s.lyr[i]; if (k === d) { i++; continue; }
        let j = i; while (j + 1 < B.length && s.lyr[j + 1] === k) j++;
        spans.push({ token: k, from: `${B[i].bar}.${B[i].b}`, to: `${B[j].bar}.${B[j].b}` }); i = j + 1;
      }
      project.lyrics = { ...(project.lyrics || {}), spans };
      fetch('/api/lyrics', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ spans }) }).catch(() => {});
    }, 600);
  }
  function feedbackFromDisk(fb) {
    if (!fb) return;
    P.marks = (fb.marks || []).map((m) => ({ text: m.text, com: m.comment || '' }));
    try { localStorage.setItem('marks', JSON.stringify(P.marks)); } catch (_) { /* private mode */ }
    P.renderMarks();
    // edits filed away by the agent are baked into a version: stop carrying them forward
    if (!(fb.edits || []).length && !(fb.ops || []).length) {
      try { Object.keys(localStorage).filter((k) => k.startsWith('edits:') && (!P.song || k !== 'edits:' + P.song.title)).forEach((k) => localStorage.removeItem(k)); } catch (_) { /* ignore */ }
    }
    lastFeedbackJSON = JSON.stringify(feedbackPayload() || {});
  }

  /* the edited arrangement as MIDI: same file, same tempo map and track names, the notes as they are now */
  function currentMidi() {
    const s = P.song; if (!s || !s.bytes) return null;
    const m = new Midi(s.bytes);
    s.tracks.forEach((tr, i) => {
      const t = m.tracks[s.midiIdx ? s.midiIdx[i] : i]; if (!t) return;
      t.notes.length = 0;
      tr.notes.slice().sort((a, b) => a.t - b.t).forEach((n) => t.addNote({ midi: n.p, time: n.t, duration: n.d, velocity: n.v ?? 0.8 }));
    });
    return new Uint8Array(m.toArray());
  }
  async function saveVersion() {
    const s = P.song; if (!s) return;
    if (!P.changes().filter((l) => !/^\s*Lyrics:/.test(l)).length) { P.emsg(P.t('noChanges')); return; }
    const bytes = currentMidi();
    if (!server) { // no project folder: download the file instead
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bytes], { type: 'audio/midi' }));
      a.download = (s.title || 'arrangement') + ' (edited).mid'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); return;
    }
    const res = await fetch('/api/versions', { method: 'POST', body: bytes });
    const j = await res.json();
    if (!res.ok) { P.emsg(j.error || 'error'); return; }
    try { localStorage.removeItem('edits:' + s.title); } catch (_) { /* ignore */ }
    P.emsg(P.t('savedAs', { file: title(j.file) }));
    await openVersion(j.file, true);
  }

  function listen() {
    const es = new EventSource('/api/events');
    es.addEventListener('versions', async (e) => {
      const d = JSON.parse(e.data); versions = d.versions || versions;
      const last = versions[versions.length - 1];
      if (last && !P.songs.some((s) => s.file === last.file)) { try { await openVersion(last.file, true); } catch (err) { toast(String(err.message || err)); } }
    });
    es.addEventListener('feedback', (e) => { const d = JSON.parse(e.data); feedbackFromDisk(d.feedback); toast(P.t('feedbackUpdated'), 3500); });
    es.addEventListener('project', (e) => {
      const d = JSON.parse(e.data); applyProject(d.project);
      P.songs.forEach((s) => { if (!s.file) return; s.lyrSpec = lyricSpec() || undefined; s.map = sectionMap(s.bars.length); P.lyrInit(s); });
      P.update();
    });
  }

  function demoSong() { const s = P.demo(); s.title = P.t('demoTitle'); return s; }

  async function boot() {
    let st = null;
    if (location.protocol.startsWith('http')) {
      try { const r = await fetch('/api/project', { cache: 'no-store' }); if (r.ok) st = await r.json(); } catch (_) { /* no server */ }
    }
    const saveBtn = $('#esave'); if (saveBtn) saveBtn.onclick = () => saveVersion().catch((e) => P.emsg(String(e.message || e)));
    if (!st) { // standalone: demo until a file is opened
      document.body.classList.add('standalone');
      P.songs.push(demoSong()); P.switchTo(0); renderLyricButtons(); return;
    }
    server = true; document.body.classList.add('linked');
    applyProject(st.project); versions = st.versions || [];
    if (versions.length) {
      try { await openVersion(versions[versions.length - 1].file, false); }
      catch (e) { P.songs.push(demoSong()); P.switchTo(0); toast(String(e.message || e)); }
    } else { P.songs.push(demoSong()); P.switchTo(0); toast(P.t('emptyFolder'), 10000); }
    if (st.feedback) feedbackFromDisk(st.feedback); else changed();
    listen();
  }

  return { boot, changed, lyricsChanged, saveVersion, currentMidi, get linked() { return server; }, get project() { return project; } };
})();
