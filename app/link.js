/* Link between the player and a song: a project folder served by `oompah`, or one kept in this browser (library.js).
   - loads the newest version from the folder (no MIDI is built into the app)
   - follows the folder live: a version saved by the agent opens by itself, with a count of what changed
   - mirrors the singer's marks, edits and lyric changes into feedback.json for the agent
   - saves edits made in the player as the next version
   Both answer the same requests, through `api`. Without the server there is no agent: no Send button, no live changes. */
window.OOMPAH = (() => {
  let server = false, linked = false, ns = '', api = null, shared = null, // server: an `oompah` server is there; linked: a song is open
     folder = '', project = null, versions = [], head = null, held = null, base = null, lyrRev = 0, agent = null, given = new Set(), fbTimer = null, lyrTimer = null, lastFeedbackJSON = '';
  const loaded = new Map(); // file -> song
  const $ = (s, in_ = document) => in_.querySelector(s);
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
    renderLyricButtons(); P.showTitle(); let renamed = false; loaded.forEach((s) => { if (voiceNames(s) && s === P.song) renamed = true; }); if (renamed) P.renderTracks();
  }
  /** What the singer calls each voice (project.json voiceNames), on the names from the file. Returns whether any changed. */
  function voiceNames(s) { const N = (project && project.voiceNames) || {}; let new_ = false; s.tracks.forEach((t) => { const n = (Object.hasOwn(N, t.key) && N[t.key]) || t.src; if (t.name !== n) { t.name = n; new_ = true; } }); return new_; }
  /** Name a voice; an empty name goes back to the one in the file. The MIDI files are not touched. */
  let naming = Promise.resolve(); // one at a time: each save starts from the names the one before left
  function nameVoice(i, name) { const s = P.song, job = naming.then(() => saveName(s, s.tracks[i], name)); naming = job.catch(() => {}); return job; }
  async function saveName(s, t, name) {
    if (!s.file) { t.name = name || t.src; return; }
    const names = { ...(project.voiceNames || {}) }; if (name && name !== t.src) names[t.key] = name; else delete names[t.key];
    const r = await api('/api/voices', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ names }) });
    if (!r.ok) throw new Error((await r.json()).error); t.name = names[t.key] || t.src; applyProject({ ...project, voiceNames: names });
  }
  /** A new title for the song. Its files keep their names. */
  async function rename(title) {
    const r = await api('/api/title', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title }) });
    if (!r.ok) throw new Error((await r.json()).error); applyProject({ ...project, title }); ADDRESS.show({ id: ns.trim(), from: shared }, title);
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
    row.hidden = true; // shown when lyrics are selected
  }

  /* build a song from a version file */
  async function loadVersion(file, { quiet = false } = {}) {
    const res = await api('/api/file/' + encodeURIComponent(file), { cache: 'no-store' });
    if (!res.ok) throw new Error(file + ': ' + res.status);
    const buf = await res.arrayBuffer();
    const m = new Midi(buf);
    const s = P.fromMidi(m, title(file));
    s.file = file; s.bytes = buf;
    const m2 = splitName(file); s.name = m2.name; s.ver = m2.ver;
    s.midiIdx = m.tracks.map((t, i) => (t.notes.length ? i : -1)).filter((i) => i >= 0);
    const spec = lyricSpec(); if (spec) s.lyrSpec = spec;
    s.map = sectionMap(s.bars.length); voiceNames(s);
    return s;
  }
  /* the first version opened has nothing to compare with yet: read the one before it from the folder */
  async function comparePrevious(s) {
    const from = madeFrom(s.file); if (!from) return;
    const prev = await loadVersion(from);
    if (!s.diff) P.setDiff(s, prev);
  }
  // the version a file was made from: the one before it, unless the singer had gone back to an older one
  function madeFrom(file) {
    const i = versions.findIndex((v) => v.file === file), v = versions[i];
    return v && v.from && versions.some((x) => x.file === v.from) ? v.from : i > 0 ? versions[i - 1].file : null;
  }
  const newest = () => (versions.length ? versions[versions.length - 1].file : null);
  /* the folder is one song: every version is shown in the same place. `head` is the newest version opened so far,
     `loaded` keeps the versions already read, so going back and forth is instant and keeps their undo history */
  async function openVersion(file, announce) {
    P.closeRecap();
    feedbackPayload(); // remember what is waiting on this version before leaving it
    const from = announce && head !== file ? madeFrom(file) : null, prev = from ? loaded.get(from) || await loadVersion(from).catch(() => null) : null;
    const isNewest = file === newest(), oldHead = head; if (isNewest) head = file;
    let s = loaded.get(file);
    if (!s) {
      try { s = await loadVersion(file); } catch (e) { if (isNewest && head === file) head = oldHead; throw e; }
      loaded.set(file, s); s.lyrRev = lyrRev;
    } else if (s.lyrRev !== lyrRev) { s.lyrSpec = lyricSpec() || undefined; P.lyrInit(s); s.lyrRev = lyrRev; }
    // edits still waiting are carried into a version that just arrived, never into one the singer only goes to look at
    s.older = !isNewest || (oldHead === file && !!held && held.version !== file);
    const live = !!prev; // compare files as saved, not as edited in memory
    if (live) { P.setDiff(s, prev); if (s.diff.items.length) P.setCompare(true); }
    const slot = P.songs.findIndex((x) => x.file);
    if (slot >= 0) P.putSong(slot, s); else { P.songs.push(s); P.switchTo(P.songs.length - 1); }
    if (isNewest && oldHead !== file) { held = null; base = null; } // a new version: edits baked into it are no longer pending
    changed();
    if (live) {
      const n = s.diff.items.length, v = { file: title(file), n, prev: shortTitle(prev.file, file) };
      if (n) toast(P.t('newVersion', v), 10000, { label: P.t('cmpShow'), run: () => P.cmpGo(1) }); else toast(P.t('sameNotes', v));
    } else if (!s.diff) comparePrevious(s).catch(() => { /* the older file is unreadable: nothing to compare */ });
  }

  /* feedback.json: what the singer marked or changed, for the agent.
     `version` is the one to build on: where the edits were made (`held`: they are kept in mind while another version is on
     screen), or, with comments only, the older version they were written on (`base`), else the newest. `newest` lets the CLI
     see that an older one was meant, until the next version is saved. */
  function feedbackPayload() {
    const s = P.song; if (!s || (!s.file && !head)) return null;
    if (s.file) {
      const lines = P.changes(), lyric = (l) => /^\s*Lyrics:/.test(l), text = (l) => ({ text: l.trim() }), ops = [];
      s.tracks.forEach((tr) => {
        const cur = new Map(tr.notes.map((n) => [n.id, n]));
        (tr.orig || []).forEach((o) => {
          const n = cur.get(o.id);
          if (!n) ops.push({ op: 'delete', voice: tr.src, at: P.posOf(o.t), pitch: ascii(P.nn(o.p)) });
          else if (n.p !== o.p || Math.abs(n.t - o.t) > 1e-6) ops.push({ op: 'move', voice: tr.src, at: P.posOf(o.t), pitch: ascii(P.nn(o.p)), toAt: P.posOf(n.t), toPitch: ascii(P.nn(n.p)) });
        });
      });
      if (lines.length) held = { version: s.file, edits: lines.filter((l) => !lyric(l)).map(text), lyrics: lines.filter(lyric).map(text), ops };
      else if (held && held.version === s.file) held = null;
    }
    const { version, edits, lyrics, ops } = held || { version: base || head || s.file, edits: [], lyrics: [], ops: [] };
    return { version, newest: newest(), marks: P.marks.map((m, i) => ({ n: i + 1, text: m.text, comment: m.com || '' })), edits, lyrics, ops };
  }
  function commented() { const f = P.song && P.song.file; if (f) base = f === newest() ? null : f; } // written on an older version: build on that one
  /* "Send to agent": straight to an agent running `oompah wait`; with none listening, a message to paste that starts one */
  const askAgent = () => P.t('askAgent', { dir: folder });
  const items = (fb) => (fb ? [...fb.marks, ...fb.edits, ...fb.lyrics].map((x) => x.text + '\n' + (x.comment || '')) : []);
  const waiting = () => items(feedbackPayload()).filter((x) => agent !== 'working' || !given.has(x)).length; // not sent yet
  function agentUI() {
    if (!server || !linked) return;
    document.body.dataset.agent = agent || '';
    const b = $('#sendBtn'), n = waiting(), busy = agent === 'working' && !n; b.hidden = false;
    b.classList.toggle('due', n > 0); $('.slbl', b).textContent = P.t(busy ? 'working' : 'send');
    const c = $('.sn', b); c.hidden = !n; c.textContent = n;
    b.title = P.t(n ? 'sendAria' : busy ? 'workingAria' : 'sendIdle', { n }); b.setAttribute('aria-label', b.title);
    P.drawRecap();
  }
  // Send opens a recap first: what goes, from which version, with a way to remove things
  async function review() {
    if ($('#mcom').value.trim()) P.addMark(); // a comment typed but not added yet
    const fb = feedbackPayload();
    if (!fb || !(fb.marks.length || fb.edits.length || fb.lyrics.length)) { toast(P.t('sendNone'), 5000); return; }
    if (!waiting()) { toast(P.t('workingAria'), 4000); return; }
    if (P.song.file !== fb.version) await openVersion(fb.version, false); // the recap is about what is on screen
    P.openRecap({ base: shortTitle(fb.version, newest()), older: fb.version !== newest(), skip: (k) => agent === 'working' && given.has(k), agent: () => agent, send: () => sendFeedback().catch((e) => toast(String(e.message || e))) });
  }
  async function sendFeedback() {
    const fb = feedbackPayload(), body = JSON.stringify(fb), post = (url, method) => fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body });
    clearTimeout(fbTimer); lastFeedbackJSON = body;
    if (!agent) { P.copyText(askAgent(), () => toast(P.t('noAgent'), 8000)); await post('/api/feedback', 'PUT'); return; }
    const busy = agent === 'working', r = await post('/api/send', 'POST');
    if (r.status === 409) return; // the agent just changed the feedback: the player shows it now
    if (!r.ok) throw new Error((await r.json()).error);
    toast(P.t(busy ? 'sentLater' : 'sentNow'), 5000);
    given = new Set(items(fb)); agent = 'working';
    agentUI();
  }
  function changed() {
    if (!linked) return;
    agentUI();
    clearTimeout(fbTimer); fbTimer = setTimeout(saveFeedback, 400);
  }
  async function saveFeedback() {
    clearTimeout(fbTimer);
    const fb = feedbackPayload(); if (!fb) return;
    const j = JSON.stringify(fb); if (j === lastFeedbackJSON) return; lastFeedbackJSON = j;
    await api('/api/feedback', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: j }).catch(() => {});
  }
  async function flush() { if (!linked) return; await saveFeedback(); if (lyrTimer) await saveLyrics(); }
  function lyricsChanged() {
    if (!linked) return;
    changed();
    clearTimeout(lyrTimer);
    const s = P.song; if (!s || !s.lyr) return;
    s.lyrRev = ++lyrRev; // lyrics belong to the project: other versions pick them up when they are opened
    lyrTimer = setTimeout(saveLyrics, 600);
  }
  async function saveLyrics() {
    clearTimeout(lyrTimer); lyrTimer = null;
    // the whole lyric line as spans that differ from the default token
    const s = P.song; if (!s || !s.lyr) return;
    const spans = []; const B = s.beats; const d = project.lyrics && project.lyrics.default;
    for (let i = 0; i < B.length;) {
      const k = s.lyr[i]; if (k === d) { i++; continue; }
      let j = i; while (j + 1 < B.length && s.lyr[j + 1] === k) j++;
      spans.push({ token: k, from: `${B[i].bar}.${B[i].b}`, to: `${B[j].bar}.${B[j].b}` }); i = j + 1;
    }
    project.lyrics = { ...(project.lyrics || {}), spans };
    await api('/api/lyrics', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ spans }) }).catch(() => {});
  }
  function feedbackFromDisk(fb) {
    if (!fb) return;
    P.closeRecap();
    P.marks = (fb.marks || []).map((m) => ({ text: m.text, com: m.comment || '' }));
    try { localStorage.setItem('marks', JSON.stringify(P.marks)); } catch (_) { /* private mode */ }
    P.renderMarks();
    // edits filed away by the agent are baked into a version: stop carrying them forward
    if (!(fb.edits || []).length && !(fb.ops || []).length) {
      if (held && P.song && held.version !== P.song.file) held = null;
      [...loaded.keys()].forEach((f) => { if (f !== head && loaded.get(f) !== P.song) loaded.delete(f); });
      try { Object.keys(localStorage).filter((k) => k.startsWith('edits:' + ns) && (!P.song || k !== 'edits:' + ns + P.song.title)).forEach((k) => localStorage.removeItem(k)); } catch (_) { /* ignore */ }
    }
    lastFeedbackJSON = JSON.stringify(feedbackPayload() || {});
    agentUI();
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
    if (!s.file) return;
    const res = await api('/api/versions?from=' + encodeURIComponent(s.file || ''), { method: 'POST', body: bytes });
    const j = await res.json();
    if (!res.ok) { P.emsg(j.error || 'error'); return; }
    versions = j.versions || versions;
    try { localStorage.removeItem('edits:' + ns + s.title); } catch (_) { /* ignore */ }
    P.emsg(P.t('savedAs', { file: title(j.file) }));
    await openVersion(j.file, true);
    loaded.delete(s.file); // its edits are in the new version now: opened again, it shows the file as saved
  }

  function listen() {
    const es = new EventSource('/api/events');
    es.addEventListener('song', (e) => { if (atHome) SONGS.refresh(); else ADDRESS.go(JSON.parse(e.data).id); }); // another song was opened
    for (const k of ['versions', 'project', 'feedback']) es.addEventListener(k, (e) => { if (atHome) { e.stopImmediatePropagation(); SONGS.refresh(); } });
    es.addEventListener('versions', async (e) => {
      const d = JSON.parse(e.data); versions = d.versions || versions;
      const last = versions[versions.length - 1];
      versionUI();
      if (!linked && last) { SPLASH.away(() => location.reload()); return; } // the folder's first song
      if (last && last.file !== head) { try { await openVersion(last.file, versions.some((v) => v.file === head)); } catch (err) { toast(String(err.message || err)); } }
    });
    es.addEventListener('feedback', (e) => { const d = JSON.parse(e.data); feedbackFromDisk(d.feedback);
      // agents file the feedback right after saving a version: keep "v30 opened · Show" on screen, it says more
      if (!($('#toast').classList.contains('in') && !$('#toastBtn').hidden)) toast(P.t('feedbackUpdated'), 3500); });
    es.addEventListener('agent', (e) => {
      const now = JSON.parse(e.data).agent;
      if (now === 'working' && agent !== 'working') given = new Set(items(feedbackPayload())); // sent from another tab
      agent = now; agentUI();
    });
    es.addEventListener('project', (e) => {
      const d = JSON.parse(e.data); applyProject(d.project); lyrRev++;
      loaded.forEach((s) => { s.lyrSpec = lyricSpec() || undefined; s.map = sectionMap(s.bars.length); P.lyrInit(s); s.lyrRev = lyrRev; });
      versionUI(); P.update();
    });
  }

  /* the version tag under the title, and its menu: every version in the folder, newest first, with the agent's note */
  /* How menus behave (Songs, versions). While one is open all keys are its own, wherever the focus went: arrows, Home, End, or
     the first letters of an item; right and left between a song and its remove button; Delete; Escape. One highlight, the
     focus: it follows the mouse too. */
  function menuKeys(m, shut) {
    let typed = '', last = 0;
    window.addEventListener('keydown', (e) => {
      if (m.hidden || e.metaKey || e.ctrlKey || e.altKey) return; e.stopPropagation();
      const L = [...m.querySelectorAll('button:not(.x)')], f = document.activeElement, row = f.closest('.songrow'), on = L.indexOf(row ? row.firstElementChild : f), i = on < 0 ? L.findIndex((b) => b.getAttribute('aria-checked') === 'true') : on, x = row && row.querySelector('.x'), k = e.key;
      const go = (n) => { e.preventDefault(); if (L.length) L[(n + L.length) % L.length].focus(); };
      if (k === 'ArrowDown') go(i + 1); else if (k === 'ArrowUp') go(i < 0 ? -1 : i - 1); else if (k === 'Home') go(0); else if (k === 'End') go(-1);
      else if (k === 'ArrowRight' && x) x.focus(); else if (k === 'ArrowLeft' && row) L[i].focus();
      else if ((k === 'Delete' || k === 'Backspace') && x) { e.preventDefault(); x.click(); }
      else if (k === 'Enter' || (k === ' ' && !typed)) { e.preventDefault(); if (!e.repeat && m.contains(f) && f !== m) f.click(); }
      else if (k === 'Escape') { e.preventDefault(); shut(true); } else if (k === 'Tab') shut();
      else if (k.length === 1) {
        e.preventDefault(); typed = Date.now() - last > 700 ? k : typed + k; last = Date.now(); const q = typed.toLowerCase(), same = [...q].every((c) => c === q[0]), n = L.length;
        for (let s = 0; s < n; s++) { const b = L[(Math.max(i, 0) + s + (same ? 1 : 0)) % n]; if (b.textContent.trim().toLowerCase().startsWith(same ? q[0] : q)) { b.focus(); break; } }
      }
      if (k !== ' ' && k.length > 1) typed = '';
    }, true);
    m.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const b = e.target.closest('button') || m; if (b !== document.activeElement) b.focus({ preventScroll: true }); });
  }
  const menuOpen = () => !$('#verMenu').hidden;
  function versionUI() {
    agentUI();
    const s = P.song, b = $('#verBtn'); b.hidden = !(s && s.file); if (b.hidden) { closeMenu(); return; }
    const v = s.ver || P.t('verOrig'); $('#verTxt').textContent = v; b.setAttribute('aria-label', P.t('verAria', { v }));
    b.classList.toggle('old', s.file !== newest());
    if (menuOpen()) renderMenu();
  }
  function when(ms) {
    const d = new Date(ms), today = d.toDateString() === new Date().toDateString();
    return d.toLocaleString(document.documentElement.lang, today ? { hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short' });
  }
  const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
  function renderMenu() {
    const nth = (f) => +(String(f).match(/v(\d+)\.midi?$/i) || [])[1], came = (f) => nth(f) <= nth(project && project.demo); // came with the demo: its time only says when that was loaded
    const m = $('#verMenu'), at = m.contains(document.activeElement) ? document.activeElement.dataset.file : null, base = splitName(newest() || '').name;
    m.innerHTML = versions.slice().reverse().map((v) => {
      const n = splitName(v.file), note = ((project && project.changelog) || []).filter((c) => c.version === v.file).map((c) => c.note).pop();
      const i = versions.indexOf(v), skipped = v.from && i > 0 && v.from !== versions[i - 1].file; // made from an older version
      return `<button role="menuitemradio" aria-checked="${v.file === P.song.file}" data-file="${P.esc(v.file)}"><i>${v.file === P.song.file ? CHECK : ''}</i><b>${P.esc(n.ver && n.name === base ? n.ver : title(v.file))}</b>${came(v.file) ? '' : `<time>${P.esc(when(v.mtime))}</time>`}${note || skipped ? `<span>${P.esc([skipped && P.t('verFrom', { v: shortTitle(v.from, v.file) }), note].filter(Boolean).join(' · '))}</span>` : ''}</button>`;
    }).join('');
    if (at) [...m.children].find((x) => x.dataset.file === at)?.focus();
  }
  function openMenu(byKey) {
    const m = $('#verMenu'), b = $('#verBtn').getBoundingClientRect(); m.hidden = false; renderMenu();
    m.style.top = b.bottom + 6 + 'px'; m.style.left = Math.max(12, Math.min(b.left, innerWidth - m.offsetWidth - 12)) + 'px';
    $('#verBtn').setAttribute('aria-expanded', 'true');
    (byKey && (m.querySelector('[aria-checked=true]') || m.firstElementChild) || m).focus();
  }
  function closeMenu(refocus) { const m = $('#verMenu'); if (m.hidden) return; m.hidden = true; $('#verBtn').setAttribute('aria-expanded', 'false'); if (refocus) $('#verBtn').focus(); }
  function menuEvents() {
    $('#verBtn').onclick = (e) => (menuOpen() ? closeMenu() : openMenu(e.detail === 0));
    const m = $('#verMenu');
    m.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; closeMenu(e.detail === 0); if (b.dataset.file !== P.song.file) openVersion(b.dataset.file, false).catch((err) => toast(String(err.message || err))); };
    menuKeys(m, closeMenu);
    document.addEventListener('pointerdown', (e) => { if (menuOpen() && !e.target.closest('#verMenu,#verBtn')) closeMenu(); }, true);
    addEventListener('resize', () => closeMenu());
  }

  // with nothing open, a silent song keeps the player's code going behind the first screen
  function blank() { P.songs.push(P.blank()); P.switchTo(0); renderLyricButtons(); }

  /* a song someone shared: the version they shared last, at each opening and when coming back to the page */
  let news = null, atHome = false; // atHome: the home page was asked for, whatever song the server has open
  const name = (file) => splitName(file).ver || title(file);
  async function latest(from, ms = 15000) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), ms);
    try { const r = await LIBRARY.join(from, await SHARE.get(from, stop.signal)); if (r.version) news = name(r.version); return r; } finally { clearTimeout(t); }
  }
  /** Open the song of a link or code. Returns [what went wrong, in words, or null; the song's id]. */
  async function enter(l) {
    try {
      if (l.broken) throw new Error('cut short');
      if (l.demo) await LIBRARY.api('/api/songs/demo', { method: 'POST' }); else { l = await SHARE.whole(l.code); await latest(l); }
      INSTALL.opened(l); return [null, l.demo ? 'demo' : 'o' + l.id];
    } catch (e) { // a song opened here before still opens, as it was
      const had = l.id && (await api('/api/songs/open', { method: 'POST', body: JSON.stringify({ id: 'o' + l.id }) })).ok;
      return !had || e.status === undefined ? [P.t(e.status === 404 ? 'linkGone' : e.status === undefined ? 'badLink' : 'linkOffline')] : [null, 'o' + l.id];
    }
  }
  function lookAgain(from) {
    let last = Date.now();
    document.addEventListener('visibilitychange', async () => {
      if (document.hidden || Date.now() - last < 60000) return; last = Date.now();
      try { const r = await latest(from); if (r.updated) toast(P.t('newWaiting', { v: news || '' }), 20000, { label: P.t('open'), run: () => SPLASH.away(() => location.reload()) }); } catch (_) { /* offline or stopped: nothing to say */ }
    });
  }

  async function boot() {
    let st = null, problem = null;
    if (location.protocol.startsWith('http')) {
      try { const r = await fetch('api/project', { cache: 'no-store' }); if (r.ok) st = await r.json(); } catch (_) { /* no server: the website */ }
    }
    server = !!(st && 'versions' in st); api = server ? fetch.bind(window) : LIBRARY.api;
    ADDRESS.web = !server;
    // which song, if any: the address says (address.js)
    const look = async () => (await api('/api/project')).json(), open = async (id) => { const r = await api('/api/songs/open', { method: 'POST', body: JSON.stringify({ id }) }); return r.ok ? r.json() : null; };
    let ask = ADDRESS.asked(); if (!server && INSTALL.seen(ask)) ask = null;
    if (ask && ask.my) { const s = ADDRESS.find((await (await api('/api/songs')).json()).songs, ask.my); if (s) ask = { song: s.id }; else { problem = P.t('notHere'); ask = { home: true }; } }
    if (ask && ask.song && !(server && ask.song === st.id)) { const r = await open(ask.song); if (!r) ask = { home: true }; else { if (r.fresh) news = name(r.fresh); if (server) st = await look(); } }
    if (!server) {
      if (ask && !ask.song && !ask.home) [problem] = await enter(ask);
      st = await look();
      if (ask && ask.song && st.from) { await latest(st.from, 4000).catch(() => { /* offline: practise with what is here */ }); st = await look(); }
    }
    atHome = !!(ask && ask.home); if (atHome) st = { ...st, id: null, project: null, versions: [], feedback: null, share: null, agent: null };
    linked = !!st.id; shared = st.from || null; ns = linked ? st.id + '\n' : ''; folder = st.dir || ''; agent = st.agent; versions = st.versions || [];
    document.body.classList.add(server ? 'linked' : 'website');
    $('#esave').onclick = () => saveVersion().catch((e) => P.emsg(String(e.message || e)));
    $('#sendBtn').onclick = () => review().catch((e) => toast(String(e.message || e)));
    menuEvents(); applyProject(st.project);
    P.marks = ((st.feedback && st.feedback.marks) || []).map((m) => ({ text: m.text, com: m.comment || '' })); // this song's, not the last one's
    if (linked) {
      // back where the singer was: on an older version if that is where the unsent feedback was made
      const f = st.feedback, back = f && f.newest === newest() && f.version !== newest() && versions.some((v) => v.file === f.version) && ['marks', 'edits', 'lyrics'].some((k) => (f[k] || []).length);
      if (back) { head = newest(); base = f.version; }
      try { await openVersion(back ? f.version : newest(), false); }
      catch (e) { linked = false; blank(); problem = String(e.message || e); }
    } else blank();
    if (st.feedback) feedbackFromDisk(st.feedback); else changed();
    given = new Set(items(feedbackPayload())); agentUI(); // reloaded while the agent works: what is there was sent
    ADDRESS.show(linked ? st : null, (st.project && st.project.title) || st.name); ADDRESS.follow(linked ? st.id : null, flush);
    await SONGS.init(api, st);
    if (problem) toast(problem, 10000); else if (news) toast(P.t('newShared', { v: news }), 8000);
    if (st.from) lookAgain(st.from);
    if (!server) INSTALL.init();
    if (server) listen();
  }

  return { boot, enter, rename, nameVoice, menuKeys, CHECK, toast, flush, versionUI, changed, commented, lyricsChanged, saveVersion, currentMidi, get linked() { return linked; }, get ns() { return ns; }, get project() { return project; } };
})();
