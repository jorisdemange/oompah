/* Link between the player and a project folder served by `oompah`.
   - loads the newest version from the folder (no MIDI is built into the app)
   - follows the folder live: a version saved by the agent opens by itself, with a count of what changed
   - mirrors the singer's marks, edits and lyric changes into feedback.json for the agent
   - saves edits made in the player as the next version
   Without the server (the page opened as a file, or a static host) the player still works: open or drop a MIDI file. */
window.OOMPAH = (() => {
  let server = false, project = null, versions = [], head = null, headFeedback = null, lyrRev = 0, fbTimer = null, lyrTimer = null, lastFeedbackJSON = '';
  const loaded = new Map(); // file -> song
  const $ = (s) => document.querySelector(s);
  const toast = (msg, ms = 6000, action = null) => {
    const el = $('#toast'); if (!el) return;
    $('#toastMsg').textContent = msg; const b = $('#toastBtn'); b.hidden = !action;
    if (action) { b.textContent = action.label; b.onclick = () => { action.run(); toast.hide(); }; }
    el.hidden = false; void el.offsetWidth; el.classList.add('in');
    clearTimeout(toast.t); clearTimeout(toast.h);
    toast.hide = () => { clearTimeout(toast.t); el.classList.remove('in'); toast.h = setTimeout(() => { el.hidden = true; }, 250); };
    toast.t = setTimeout(toast.hide, ms);
  };
  const ascii = (n) => String(n).replace('♭', 'b').replace('♯', '#');
  const title = (file) => file.replace(/\.midi?$/i, '');
  // "Song v30.mid" -> { name: "Song", ver: "v30" }
  const splitName = (file) => { const m = title(file).match(/^(.*?)[\s_-](v\d+)$/i); return m ? { name: m[1], ver: m[2] } : { name: title(file), ver: null }; };
  // "Song v29" next to "Song v30" is just "v29"
  const shortTitle = (file, next) => { const a = splitName(file), b = splitName(next); return a.ver && a.name === b.name ? a.ver : title(file); };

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
    const m2 = splitName(file); s.name = m2.name; s.ver = m2.ver;
    s.midiIdx = m.tracks.map((t, i) => (t.notes.length ? i : -1)).filter((i) => i >= 0);
    const spec = lyricSpec(); if (spec) s.lyrSpec = spec;
    s.map = sectionMap(s.bars.length);
    return s;
  }
  /* the first version opened has nothing to compare with yet: read the one before it from the folder */
  async function comparePrevious(s) {
    const i = versions.findIndex((v) => v.file === s.file); if (i < 1) return;
    const prev = await loadVersion(versions[i - 1].file);
    if (!s.diff) P.setDiff(s, prev);
  }
  const newest = () => (versions.length ? versions[versions.length - 1].file : null);
  /* the folder is one song: every version is shown in the same place. `head` is the newest version opened so far,
     `loaded` keeps the versions already read, so going back and forth is instant and keeps their undo history */
  async function openVersion(file, announce) {
    if (P.song && P.song.file === head) feedbackPayload(); // remember what is waiting on it before leaving it
    const prev = announce && head !== file ? loaded.get(head) : null;
    const isNewest = file === newest(), oldHead = head; if (isNewest) head = file;
    let s = loaded.get(file);
    if (!s) {
      try { s = await loadVersion(file); } catch (e) { if (isNewest && head === file) head = oldHead; throw e; }
      loaded.set(file, s); s.lyrRev = lyrRev;
    } else if (s.lyrRev !== lyrRev) { s.lyrSpec = lyricSpec() || undefined; P.lyrInit(s); s.lyrRev = lyrRev; }
    s.older = !isNewest; // edits still waiting are carried into a new version, never back into an old one
    const live = !!prev; // compare files as saved, not as edited in memory
    if (live) { P.setDiff(s, prev); if (s.diff.items.length) P.setCompare(true); }
    const slot = P.songs.findIndex((x) => x.file);
    if (slot >= 0) P.putSong(slot, s); else { P.songs.push(s); P.switchTo(P.songs.length - 1); }
    changed(); // feedback now refers to this version; edits baked into it are no longer pending
    if (live) {
      const n = s.diff.items.length, v = { file: title(file), n, prev: shortTitle(prev.file, file) };
      if (n) toast(P.t('newVersion', v), 10000, { label: P.t('cmpShow'), run: () => P.cmpGo(1) }); else toast(P.t('sameNotes', v));
    } else if (!s.diff) comparePrevious(s).catch(() => { /* the older file is unreadable: nothing to compare */ });
  }

  /* feedback.json: what the singer marked or changed, for the agent */
  function feedbackPayload() {
    const s = P.song; if (!s) return null;
    const marks = P.marks.map((m, i) => ({ n: i + 1, text: m.text, comment: m.com || '' }));
    // looking at an older version, or another file, must not hide the edits waiting on the newest one (marks name their version)
    if (s.file !== head && headFeedback && (!s.file || !P.changes().length)) return { ...headFeedback, marks };
    if (!s.file) return null;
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
    const fb = { version: s.file, marks, edits, lyrics, ops };
    if (s.file === head) headFeedback = fb;
    return fb;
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
    const s = P.song; if (!s || !s.lyr) return;
    s.lyrRev = ++lyrRev; // lyrics belong to the project: other versions pick them up when they are opened
    lyrTimer = setTimeout(() => {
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
      [...loaded.keys()].forEach((f) => { if (f !== head && loaded.get(f) !== P.song) loaded.delete(f); });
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
    versions = j.versions || versions;
    try { localStorage.removeItem('edits:' + s.title); } catch (_) { /* ignore */ }
    P.emsg(P.t('savedAs', { file: title(j.file) }));
    await openVersion(j.file, true);
    loaded.delete(s.file); // its edits are in the new version now: opened again, it shows the file as saved
  }

  function listen() {
    const es = new EventSource('/api/events');
    es.addEventListener('versions', async (e) => {
      const d = JSON.parse(e.data); versions = d.versions || versions;
      const last = versions[versions.length - 1];
      versionUI();
      if (last && last.file !== head) { try { await openVersion(last.file, versions.some((v) => v.file === head)); } catch (err) { toast(String(err.message || err)); } }
    });
    es.addEventListener('feedback', (e) => { const d = JSON.parse(e.data); feedbackFromDisk(d.feedback);
      // agents file the feedback right after saving a version: keep "v30 opened · Show" on screen, it says more
      if (!($('#toast').classList.contains('in') && !$('#toastBtn').hidden)) toast(P.t('feedbackUpdated'), 3500); });
    es.addEventListener('project', (e) => {
      const d = JSON.parse(e.data); applyProject(d.project); lyrRev++;
      loaded.forEach((s) => { s.lyrSpec = lyricSpec() || undefined; s.map = sectionMap(s.bars.length); P.lyrInit(s); s.lyrRev = lyrRev; });
      versionUI(); P.update();
    });
  }

  /* the version tag under the title, and its menu: every version in the folder, newest first, with the agent's note */
  const menuOpen = () => !$('#verMenu').hidden;
  function versionUI() {
    const s = P.song, b = $('#verBtn'); b.hidden = !(s && s.file); if (b.hidden) { closeMenu(); return; }
    const v = s.ver || P.t('verOrig'); $('#verTxt').textContent = v; b.setAttribute('aria-label', P.t('verAria', { v }));
    b.classList.toggle('old', s.file !== newest());
    if (menuOpen()) renderMenu();
  }
  function when(ms) {
    const d = new Date(ms), today = d.toDateString() === new Date().toDateString();
    return d.toLocaleString(document.documentElement.lang, today ? { hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short' });
  }
  function renderMenu() {
    const m = $('#verMenu'), at = m.contains(document.activeElement) ? document.activeElement.dataset.file : null, base = splitName(newest() || '').name;
    m.innerHTML = versions.slice().reverse().map((v) => {
      const n = splitName(v.file), note = ((project && project.changelog) || []).filter((c) => c.version === v.file).map((c) => c.note).pop();
      return `<button role="menuitemradio" aria-checked="${v.file === P.song.file}" data-file="${P.esc(v.file)}"><b>${P.esc(n.ver && n.name === base ? n.ver : title(v.file))}</b><time>${P.esc(when(v.mtime))}</time>${note ? `<span>${P.esc(note)}</span>` : ''}</button>`;
    }).join('');
    if (at) [...m.children].find((x) => x.dataset.file === at)?.focus();
  }
  function openMenu() {
    const m = $('#verMenu'), b = $('#verBtn').getBoundingClientRect(); m.hidden = false; renderMenu();
    m.style.top = b.bottom + 6 + 'px'; m.style.left = Math.max(12, Math.min(b.left, innerWidth - m.offsetWidth - 12)) + 'px';
    $('#verBtn').setAttribute('aria-expanded', 'true');
    (m.querySelector('[aria-checked=true]') || m.firstElementChild)?.focus();
  }
  function closeMenu(refocus) { const m = $('#verMenu'); if (m.hidden) return; m.hidden = true; $('#verBtn').setAttribute('aria-expanded', 'false'); if (refocus) $('#verBtn').focus(); }
  function menuEvents() {
    $('#verBtn').onclick = () => (menuOpen() ? closeMenu() : openMenu());
    const m = $('#verMenu');
    m.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; closeMenu(e.detail === 0); if (b.dataset.file !== P.song.file) openVersion(b.dataset.file, false).catch((err) => toast(String(err.message || err))); };
    m.onkeydown = (e) => { // the player's own shortcuts (space, arrows, letters) stay out of the menu
      e.stopPropagation();
      const L = [...m.children], i = L.indexOf(document.activeElement), go = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: L.length - 1 }[e.key];
      if (go !== undefined) { e.preventDefault(); L[(go + L.length) % L.length].focus(); } else if (e.key === 'Escape') closeMenu(true); else if (e.key === 'Tab') closeMenu();
    };
    document.addEventListener('pointerdown', (e) => { if (menuOpen() && !e.target.closest('#verMenu,#verBtn')) closeMenu(); }, true);
    addEventListener('resize', () => closeMenu());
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
    menuEvents(); applyProject(st.project); versions = st.versions || [];
    if (versions.length) {
      try { await openVersion(versions[versions.length - 1].file, false); }
      catch (e) { P.songs.push(demoSong()); P.switchTo(0); toast(String(e.message || e)); }
    } else { P.songs.push(demoSong()); P.switchTo(0); toast(P.t('emptyFolder'), 10000); }
    if (st.feedback) feedbackFromDisk(st.feedback); else changed();
    listen();
  }

  return { boot, versionUI, changed, lyricsChanged, saveVersion, currentMidi, get linked() { return server; }, get project() { return project; } };
})();
