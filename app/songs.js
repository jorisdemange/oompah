/* The songs menu, what the home page's buttons do (home.js draws it), sharing, and where songs are. Talks to the server or to library.js through `api`,
   and to the player through window.P and window.OOMPAH. Changing song reloads the page: nothing of one can end up in another. */
window.SONGS = (() => {
  const $ = (s, in_ = document) => in_.querySelector(s), t = (k, v) => P.t(k, v), esc = (s) => P.esc(s);
  let paste = null, demo = null, former = null, api = null, st = {}, home = null, songs = [];
  const toast = (...a) => OOMPAH.toast(...a), say = (e) => toast(String(e.message || e), 8000);
  const quiet = () => OOMPAH.toast.hide?.(); // a message must not cover what is being opened
  const later = (msg, undo) => { try { sessionStorage.setItem('hello', msg); if (undo) sessionStorage.setItem('undo', JSON.stringify(undo)); } catch (_) { /* no message, then */ } };
  const post = async (path, body) => { const r = await api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) }), j = await r.json(); if (!r.ok) throw new Error(j.error); return j; };
    const flush = () => OOMPAH.flush(); // what was just typed is saved before leaving

  const restart = (id) => ADDRESS.go(id || null); // a song, or the home page
  async function openSong(id) { await flush(); restart(id); } // the page that starts there opens it (link.js)
  const goHome = async () => { await flush(); restart(); };
  async function importFile(f) {
    if (!f) return;
    try {
      const bytes = await f.arrayBuffer(); if (String.fromCharCode(...new Uint8Array(bytes, 0, Math.min(4, bytes.byteLength))) !== 'MThd') { toast(t('notMidi', { f: f.name }), 8000); return; }
      P.fromMidi(new Midi(bytes), f.name); // says so here if it isn't a MIDI file, or has no notes
      await flush();
      const r = await api('/api/songs?name=' + encodeURIComponent(f.name), { method: 'POST', body: bytes }), j = await r.json(); if (!r.ok) throw new Error(j.error);
      if (j.where) later(t('songIn', { where: j.where })); restart(j.id);
    } catch (e) { toast(t('readErr') + ' ' + (e.message || e), 8000); }
  }
  async function loadDemo() { await flush(); const j = await post('/api/songs/demo'); if (j.where) later(t('songIn', { where: j.where })); restart(j.id); }

  // while a dialog is open, keys are its own: Escape closes it wherever the focus went, and the player's shortcuts wait
  const keys = (d, shut) => window.addEventListener('keydown', (e) => { if (!P.isOpen(d)) return; e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); shut(); } }, true);

  /* sharing: one link per song, made once. It opens the version shared last, until the owner shares another or stops */
  const what = () => { const s = P.song; return { name: s.file, bytes: s.bytes, project: OOMPAH.project }; };
  const label = (file) => (file && (file.match(/[\s_-](v\d+)\.midi?$/i) || [])[1]) || t('verOrig');
  const keep = async (sh) => { const r = await api('/api/share', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(sh) }); if (!r.ok) throw new Error('share'); st.share = sh; };
  const shSay = (key, v) => { $('#shNote').textContent = key ? t(key, v) : ''; };
  const why = (e) => shSay(e.status === 0 ? 'shOffline' : e.status === 413 ? 'shBig' : e.status === 507 ? 'shFull' : e.status === 429 ? 'shBusy' : e.status === 403 ? 'shNotYours' : 'shFailed');
  async function send() { // the first time, or a newer version
    const packed = await SHARE.pack(what()), first = !st.share, sh = st.share || await SHARE.fresh();
    if (first) await keep(sh); // before sending: a link whose update key was lost could never be changed
    await SHARE.put(sh, packed); await keep({ ...sh, file: P.song.file, sum: await SHARE.sum(packed) }); if (former) { SHARE.stop(former).catch(() => {}); former = null; }
  }
  const nth = (f) => +(String(f).match(/v(\d+)\.midi?$/i) || [])[1], isDemo = () => nth(P.song.file) <= nth(OOMPAH.project.demo); // the versions it came with: one saved since is the singer's own
  async function drawShare(busy) {
    const mine = st.share && st.share.file ? st.share : null, sh = mine || st.from || (isDemo() ? { demo: true } : null), now = label(P.song.file);
    const changed = !!mine && !busy && await SHARE.sum(await SHARE.pack(what())) !== mine.sum;
    $('#shBody').hidden = !sh; $('#shText').textContent = busy && !sh ? t('shMaking') : !sh ? '' : mine ? t('shMine', { v: label(mine.file) }) : sh.demo ? t('shDemo') : t('shTheirs');
    if (sh) { $('#shLink').value = SHARE.link(sh); $('#shCode').hidden = !sh.code; $('#shCodeTxt').textContent = sh.code || ''; $('#shCodeHint').textContent = t('shCodeHint', { site: SHARE.link({ code: '' }).replace(/^https?:\/\/|\/?#$/g, '') }); }
    $('#shSend').hidden = !navigator.share; $('#shNew').hidden = !changed; $('#shStop').hidden = !mine; delete $('#shStop').dataset.sure; $('#shStop').textContent = t('shStop');
    if (changed) { const other = mine.file !== P.song.file; $('#shNewTxt').textContent = other ? t('shDiffers', { v: now }) : t('shWords'); $('#shUpdate').textContent = other ? t('shUpdate', { v: now }) : t('shUpdateSame'); }
    $('#shEdits').hidden = !(mine && P.changes().length); $('#shRetry').hidden = !!sh || busy;
  }
  async function trySend(done) { shSay(null); for (const b of ['#shUpdate', '#shRetry']) $(b).disabled = true; try { await drawShare(true); await send(); await drawShare(); if (done) shSay(done, { v: label(P.song.file) }); } catch (e) { await drawShare(); why(e); } finally { for (const b of ['#shUpdate', '#shRetry']) $(b).disabled = false; } }
  async function share() { quiet(); shSay(null); await flush(); let had = (st.share && st.share.file) || st.from || isDemo();
    if (st.share && st.share.file && await SHARE.gone(st.share)) { had = null; st.share.file = null; } // expired: the same link comes back to life
    await drawShare(!had); VIEWERS.look(); P.sheet('#sharing', true); $('#sharing').focus({ preventScroll: true }); if (!had) { await trySend(); VIEWERS.look(); } }
  function shareEvents() {
    const d = $('#sharing'), shut = () => { P.sheet('#sharing', false); $('#shareBtn').focus({ preventScroll: true }); };
    if (st.share && !st.share.code) { former = st.share; st.share = null; } // a link from before the codes: sharing again makes a code, and takes the old one down
    if (st.from) VIEWERS.singer(st.from); else VIEWERS.owner(() => (st.share && st.share.file ? st.share : null));
    $('#shareBtn').hidden = !st.id; $('#shareBtn').onclick = () => share().catch(say);
    $('#shClose').onclick = shut; $('#shLink').onclick = (e) => e.target.select();
    $('#shCopy').onclick = async () => { try { await navigator.clipboard.writeText($('#shLink').value); shSay('copied'); } catch (_) { $('#shLink').focus(); $('#shLink').select(); shSay('shSelect'); } };
    $('#shCodeBtn').onclick = async () => { try { await navigator.clipboard.writeText($('#shCodeTxt').textContent); shSay('copied'); } catch (_) { /* it can be read aloud */ } };
    $('#shSend').onclick = () => navigator.share({ title: OOMPAH.project.title, url: $('#shLink').value }).catch(() => {});
    $('#shUpdate').onclick = () => trySend('shUpdated'); $('#shRetry').onclick = () => trySend();
    $('#shStop').onclick = async (e) => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = t('shSure'); shSay('shStopWarn'); return; } try { await SHARE.stop(st.share); await keep(null); VIEWERS.look(); await drawShare(); $('#shRetry').hidden = true; shSay('shStopped'); } catch (x) { why(x); } };
    keys(d, shut);
    $('#scrim').addEventListener('click', () => { if (P.isOpen(d)) shut(); });
  }
  /* a code typed letter by letter, or a link pasted (in the installed app, tapping a link opens the browser instead).
     One real field, invisible, lies over the ten boxes: pasting, phone keyboards and screen readers work as usual */
  function pasteEvents() {
    const d = $('#pasting'), f = $('#paLink'), ok = $('#paOk'), boxes = [...d.querySelectorAll('.otp i')], shut = () => { P.sheet('#pasting', false); (st.id ? btn() : $('#hPaste')).focus({ preventScroll: true }); };
    const say = (m) => { $('#paNote').textContent = m || ''; $('#paCode').classList.toggle('bad', !!m); f.setAttribute('aria-invalid', !!m); };
    const pickBox = (i) => { const n = f.value.length; i = Math.max(0, Math.min(i, n, 9)); f.setSelectionRange(i, Math.min(i + 1, n)); };
    const draw = () => {
      const n = f.value.length, on = document.activeElement === f; if (on && f.selectionStart === f.selectionEnd && f.selectionStart < n) pickBox(f.selectionStart); // on a letter: the next one typed replaces it
      const from = Math.min(f.selectionStart, 9), to = Math.max(from + 1, f.selectionEnd);
      boxes.forEach((b, i) => { b.textContent = f.value[i] || ''; b.classList.toggle('on', on && i >= from && i < to); }); ok.disabled = !!SHARE.find(f.value).broken;
    };
    if (st.where) $('#paText').dataset.i18n = 'paTextWeb'; $('#paText').textContent = t(st.where ? 'paTextWeb' : 'paText');
    paste = () => { quiet(); f.value = ''; say(); P.sheet('#pasting', true); f.focus({ preventScroll: true }); draw(); };
    $('#paClose').onclick = $('#paCancel').onclick = shut; keys(d, shut); $('#scrim').addEventListener('click', () => { if (P.isOpen(d)) shut(); });
    f.oninput = () => {
      const raw = f.value, l = raw.length > 10 ? SHARE.find(raw) : {}, demo = l.demo; let v = raw.toLowerCase().replace(/[^a-z]/g, '').slice(0, 10), cut = false;
      if (l.code) v = l.code.replace(/-/g, ''); else if (demo) v = 'demo'; else if (/[#/:]/.test(raw)) { v = ''; cut = true; } // a link with a piece missing
      if (v !== raw) f.value = v; say(cut && t('paNotLink')); draw(); if (v.length === 10 || demo) $('#paForm').requestSubmit();
    };
    document.addEventListener('selectionchange', () => { if (document.activeElement === f) draw(); }); f.onfocus = f.onblur = f.onselect = draw;
    f.onclick = (e) => { const i = boxes.findIndex((b) => e.clientX < b.getBoundingClientRect().right); pickBox(i < 0 ? 9 : i); draw(); };
    f.onkeydown = (e) => { const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (by && !e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); const at = f.selectionStart + by; if (at >= f.value.length) f.setSelectionRange(f.value.length, f.value.length); else pickBox(at); draw(); } };
    let busy = false;
    $('#paForm').onsubmit = async (e) => {
      e.preventDefault(); if (busy) return; const l = SHARE.find(f.value); if (l.broken) { say(t('paNotLink')); return; }
      if (st.where) { window.open(SHARE.link(l), '_blank', 'noopener'); shut(); return; } // on a computer: the website keeps songs from others up to date
      busy = ok.disabled = true; say(); $('#paNote').textContent = t('paOpening');
      try { await flush(); const [wrong, id] = await OOMPAH.enter(l); if (wrong) say(wrong); else restart(id); } catch (x) { say(String(x.message || x)); } finally { busy = ok.disabled = false; }
    };
  }
  /* putting Oompah on the Home Screen: the browser asks, or (iPhone, iPad) we say how */
  const install = () => { if (INSTALL.how() === 'ask') return INSTALL.prompt(); quiet(); P.sheet('#installing', true); $('#installing').focus({ preventScroll: true }); };
  function installEvents() { const d = $('#installing'), shut = () => { P.sheet('#installing', false); (st.id ? btn() : $('#hPaste')).focus({ preventScroll: true }); }; $('#inClose').onclick = $('#inOk').onclick = shut; keys(d, shut); $('#scrim').addEventListener('click', () => { if (P.isOpen(d)) shut(); }); }
  /* the title: click it, type, Enter or click elsewhere to keep it, Escape to leave it as it was */
  function titleEvents() {
    const h = $('#ftitle'), b = $('#titleBtn'), i = $('#titleIn');
    const done = (save, back) => { if (i.hidden) return; const v = i.value.trim().replace(/\s+/g, ' '); i.hidden = true; h.hidden = false; if (back) b.focus({ preventScroll: true }); if (save && v && v !== OOMPAH.project.title) OOMPAH.rename(v).catch(say); };
    b.onclick = () => { i.value = OOMPAH.project.title; h.hidden = true; i.hidden = false; i.focus(); i.select(); };
    i.onblur = () => done(true); i.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); done(true, true); } else if (e.key === 'Escape') done(false, true); };
  }
  function download() {
    const s = P.song, name = `${OOMPAH.project.title.replace(/: /g, ' - ').replace(/[\\/:*?"<>|]/g, '-')}${s.ver ? ' ' + s.ver : ''}`, edited = P.changes().some((l) => !/^\s*Lyrics:/.test(l)), a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([edited ? OOMPAH.currentMidi() : s.bytes], { type: 'audio/midi' })); a.download = `${name}${edited ? ' (edited)' : ''}.mid`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  /* the menu */
  const btn = () => $('#songsBtn'), box = () => $('#songMenu'), isOpen = () => !box().hidden;
  function close(refocus) { if (!isOpen()) return; box().hidden = true; btn().setAttribute('aria-expanded', 'false'); if (refocus) btn().focus(); }
  async function refresh() { const r = await api('/api/songs'), j = await r.json(); const { own, shared } = HOME.split(j.songs); songs = [...own, ...shared]; demo = j.demo; home = j.home; if (!st.id) HOME.show(j.songs, demo, home && home.where); }
  const icon = (d) => `<i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg></i>`;
  const ICONS = {
    back: 'M19 12H5M11 6l-6 6 6 6',
    import: 'M14 3v5h5M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8zM12 18v-6M9.5 14.5 12 12l2.5 2.5', folder: 'M6 14l1.5-2.9A2 2 0 0 1 9.2 10H20a2 2 0 0 1 1.9 2.5l-1.5 6a2 2 0 0 1-1.9 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.7.9l.8 1.2a2 2 0 0 0 1.7.9H18a2 2 0 0 1 2 2v2',
    paste: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7', demo: 'M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0M21 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
    download: 'M12 3v12M7 10l5 5 5-5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3', reveal: 'M15 3h6v6M21 3l-9 9M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5', install: 'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM12 18h.01',
    remove: 'M18 6 6 18M6 6l12 12', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
  };
  const item = (act, label) => `<button role="menuitem" data-act="${act}">${icon(ICONS[act])}<b>${esc(label)}</b></button>`;
  const twins = (s) => songs.some((x) => x !== s && x.title === s.title && !x.from === !s.from); // under the same heading
  /** What tells songs apart: voices, length, version; first the folder's name, or the day it was opened, if two have the same title. */
  const about = (s) => [twins(s) && (s.folder || HOME.when(s.opened)), s.voices && t('nVoices', { n: s.voices }), s.seconds && `${Math.floor(s.seconds / 60)}:${String(s.seconds % 60).padStart(2, '0')}`, s.fresh ? t('newV', { v: label(s.fresh) }) : s.file && label(s.file)].filter(Boolean).join(' · ');
  function render() {
    const folder = !!st.where, has = !!st.id, gone = (s) => esc(t(folder ? 'songForget' : 'songDelete', { s: s.title }));
    const row = (s) => `<div class="songrow"><button role="menuitemradio" aria-checked="${s.id === st.id}" data-id="${esc(s.id)}"${s.where ? ` title="${esc(s.where)}"` : ''}><i>${s.id === st.id ? OOMPAH.CHECK : ''}</i><b>${esc(s.title)}</b><span>${esc(about(s))}</span></button>${s.id === st.id && folder ? '' : `<button class="x${folder ? '' : ' danger'}" data-del="${esc(s.id)}" aria-label="${gone(s)}" title="${gone(s)}">${icon(ICONS[folder ? 'remove' : 'trash'])}</button>`}</div>`;
    const { own, shared } = HOME.split(songs), part = (title, l) => (l.length ? `<div role="group" aria-label="${esc(t(title))}"><h3>${esc(t(title))}</h3>${l.map(row).join('')}</div>` : ''); // as on the home page
    box().innerHTML = item('back', t('backHome')) + '<hr>' + (songs.length ? `<div class="songlist">${part('yourSongs', own) + part('sharedWithYou', shared)}</div><hr>` : '')
      + item('import', t('importMidi')) + item('paste', t('paste')) + (folder ? item('folder', t('openFolder')) : '') + (songs.some((s) => s.demo) ? '' : item('demo', t('loadDemo')))
      + (has ? `<hr><h3>${esc(t('thisSong'))}</h3>` + item('download', t('downloadMidi')) + (folder ? item('reveal', t('reveal')) : '') : '')
      + (!folder && INSTALL.how() ? '<hr>' + item('install', t(INSTALL.how() === 'steps' ? 'installPhone' : 'install')) : '')
      + `<hr><p>${folder ? `${esc(t('newSongsIn', { where: home.where }))} <button data-act="home" class="linkish">${esc(t('change'))}</button>` : esc(t(INSTALL.installed ? 'inApp' : 'inBrowser'))}</p>`;
  }
  async function toggle(byKey) {
    if (isOpen()) { close(); return; }
    quiet(); await refresh(); const m = box(), b = btn().getBoundingClientRect(); m.hidden = false; render();
    m.style.top = b.bottom + 6 + 'px'; m.style.maxHeight = innerHeight - b.bottom - 18 + 'px'; m.style.left = Math.max(12, Math.min(b.right - m.offsetWidth, innerWidth - m.offsetWidth - 12)) + 'px';
    btn().setAttribute('aria-expanded', 'true'); (byKey ? m.querySelector('[aria-checked=true]') || m.querySelector('button') : m).focus({ preventScroll: true });
  }
  const acts = { back: goHome, install: () => install(), paste: () => paste(), import: () => $('#file').click(), demo: loadDemo, download, reveal: () => post('/api/reveal'), folder: () => pick('open'), home: () => pick('home') };
  async function onClick(e) {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.del) { await remove(b.dataset.del); return; }
    close(e.detail === 0);
    if (b.dataset.id) { if (b.dataset.id !== st.id) await openSong(b.dataset.id); return; }
    await acts[b.dataset.act]();
  }

  /* taking a song away: at once, with a few seconds to change your mind */
  const undoing = (u) => ({ label: t('undo'), run: async () => { try { await post('/api/songs/restore', u); if (u.open) { await openSong(u.id); return; } if (isOpen()) { await refresh(); render(); box().focus(); } } catch (e) { say(e); } } });
  async function remove(id) {
    const s = songs.find((x) => x.id === id), n = songs.indexOf(s), msg = t(st.where ? 'songOff' : s.shared ? 'songGoneLink' : 'songGone', { s: s.title });
    if (id === st.id) await flush();
    const { at } = await post('/api/songs/remove', { id }), u = { id, at, open: id === st.id }; if (u.open) { later(msg, u); restart(); return; }
    await refresh(); render(); const L = box().querySelectorAll('.songrow'); (L[Math.min(n, L.length - 1)] || box()).querySelector('button').focus(); toast(msg, 8000, undoing(u));
  }

  /* choosing a folder, to open a song or for new songs to go in: the computer's own window, which only the server can open */
  async function pick(what) {
    toast(t('picking'), 600000); let j;
    try { j = await post('/api/songs/pick', { title: t(what === 'open' ? 'openHint' : 'homeTitle'), button: t(what === 'open' ? 'open' : 'pickThis') }); }
    catch (e) { say(/no folder window/.test(e.message) ? t('noPicker') : e); return; }
    quiet(); if (!j.path) return;
    if (what === 'open') { if (j.song) await openSong(j.path); else toast(t('notASong', { where: j.where }), 8000); return; }
    await post('/api/songs/home', { path: j.path }); await refresh(); toast(t('newSongsIn', { where: home.where }), 5000);
  }
  /* the website has no agent: Edit is grey, and says where editing happens */
  function noAgent() {
    const b = $('#editBtn'), d = $('#agentinfo'), shut = () => { P.sheet('#agentinfo', false); b.focus({ preventScroll: true }); };
    b.dataset.i18nTitle = 'aiTitle'; b.title = t('aiTitle'); b.setAttribute('aria-haspopup', 'dialog'); b.removeAttribute('aria-pressed');
    b.onclick = () => { P.sheet('#agentinfo', true); d.focus({ preventScroll: true }); };
    $('#aiClose').onclick = $('#aiCancel').onclick = $('#aiGo').onclick = shut;
    keys(d, shut);
    $('#scrim').addEventListener('click', () => { if (P.isOpen(d)) shut(); });
  }

  /** `state` is what /api/project answered. */
  async function init(call, state) {
    api = call; st = state; $('#songsBtn').onclick = (e) => toggle(e.detail === 0).catch(say);
    $('#file').onchange = (e) => { importFile(e.target.files[0]); e.target.value = ''; };
    
    box().onclick = (e) => onClick(e).catch(say);
    OOMPAH.menuKeys(box(), close);
    document.addEventListener('pointerdown', (e) => { if (isOpen() && !e.target.closest('#songMenu,#songsBtn,#toast')) close(); }, true); addEventListener('resize', () => close());
    titleEvents(); shareEvents(); pasteEvents(); if (!st.where) { noAgent(); installEvents(); } homeEvents(); await refresh();
    try { const m = sessionStorage.getItem('hello'); const u = JSON.parse(sessionStorage.getItem('undo') || 'null'); if (m) { sessionStorage.removeItem('hello'); sessionStorage.removeItem('undo'); toast(m, 8000, u && undoing(u)); } } catch (_) { /* none */ }
    if (!st.where && st.id && $('#toast').hidden && INSTALL.hint()) toast(t('installHint'), 15000, { label: t(INSTALL.how() === 'steps' ? 'installHow' : 'installDo'), run: () => install() });
  }
  /** No song open: the home page. */
  function homeEvents() {
    const on = !st.id; document.body.classList.toggle('empty', on); $('#homepage').hidden = !on; PALETTE.home(on); placeMore(); if (!on) return;
    const open = (e) => { const b = e.target.closest('button[data-id]'); if (b) (b.dataset.id ? openSong(b.dataset.id) : loadDemo()).catch(say); };
    $('#hMain').onclick = open; $('#hList').onclick = open; $('#hPaste').onclick = () => paste(); $('#hImport').onclick = () => $('#file').click();
    $('#hHome').onclick = () => pick('home').catch(say); $('#hFolder').onclick = () => pick('open').catch(say);
    if (st.where) addEventListener('focus', () => refresh().catch(() => {})); // songs can be added or changed outside, by an agent
    else { const look = () => LIBRARY.look(() => refresh()).catch(() => {}); look(); document.addEventListener('visibilitychange', () => { if (!document.hidden) look(); }); }
  }
  // without a song, the player's shortcuts have nothing to act on
  window.addEventListener('keydown', (e) => { if (document.body.classList.contains('empty') && !e.target.closest?.('#songMenu,#keysheet') && !['Tab', 'Enter', ' ', 'Escape', '?'].includes(e.key)) e.stopImmediatePropagation(); else if (document.body.classList.contains('empty') && e.key === ' ') e.stopImmediatePropagation(); }, true);
  return { init, importFile, refresh, lang: () => { VIEWERS.lang(); HOME.lang(); } };
})();
