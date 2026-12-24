/* The songs menu, the first screen, sharing, and choosing folders. Talks to the server or to library.js through `api`,
   and to the player through window.P and window.OOMPAH. Changing song reloads the page: nothing of one can end up in another. */
window.SONGS = (() => {
  const $ = (s, in_ = document) => in_.querySelector(s), t = (k, v) => P.t(k, v), esc = (s) => P.esc(s);
  let paste = null, api = null, st = {}, home = null, songs = [];
  const toast = (...a) => OOMPAH.toast(...a), say = (e) => toast(String(e.message || e), 8000);
  const quiet = () => $('#toast').classList.remove('in'); // a message must not cover what is being opened
  const later = (msg) => { try { sessionStorage.setItem('hello', msg); } catch (_) { /* no message, then */ } };
  const post = async (path, body) => { const r = await api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) }), j = await r.json(); if (!r.ok) throw new Error(j.error); return j; };
  const restart = () => { try { history.replaceState(null, '', location.pathname + location.search); } catch (_) { /* file:// */ } location.reload(); };
  const flush = () => OOMPAH.flush(); // what was just typed is saved before leaving

  async function openSong(id) { await flush(); await post('/api/songs/open', { id }); restart(); }
  async function importFile(f) {
    if (!f) return;
    try {
      const bytes = await f.arrayBuffer(); P.fromMidi(new Midi(bytes), f.name); // says so here if it isn't a MIDI file, or has no notes
      await flush();
      const r = await api('/api/songs?name=' + encodeURIComponent(f.name), { method: 'POST', body: bytes }), j = await r.json(); if (!r.ok) throw new Error(j.error);
      if (j.where) later(t('songIn', { where: j.where })); restart();
    } catch (e) { toast(t('readErr') + ' ' + (e.message || e), 8000); }
  }
  async function loadDemo() { await flush(); const j = await post('/api/songs/demo'); if (j.where) later(t('songIn', { where: j.where })); restart(); }

  // while a dialog is open, keys are its own: Escape closes it wherever the focus went, and the player's shortcuts wait
  const keys = (d, shut) => window.addEventListener('keydown', (e) => { if (!P.isOpen(d)) return; e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); shut(); } }, true);

  /* sharing: one link per song, made once. It opens the version shared last, until the owner shares another or stops */
  const what = () => { const s = P.song; return { name: s.file, bytes: s.bytes, project: OOMPAH.project }; };
  const label = (file) => (file && (file.match(/[\s_-](v\d+)\.midi?$/i) || [])[1]) || t('verOrig');
  const keep = async (sh) => { const r = await api('/api/share', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(sh) }); if (!r.ok) throw new Error('share'); st.share = sh; };
  const shSay = (key, v) => { $('#shNote').textContent = key ? t(key, v) : ''; };
  const why = (e) => shSay(e.status === 0 ? 'shOffline' : e.status === 413 ? 'shBig' : e.status === 507 ? 'shFull' : e.status === 429 ? 'shBusy' : e.status === 403 ? 'shNotYours' : 'shFailed');
  async function send() { // the first time, or a newer version
    const packed = await SHARE.pack(what()), first = !st.share, sh = st.share || SHARE.fresh();
    if (first) await keep(sh); // before sending: a link whose update key was lost could never be changed
    await SHARE.put(sh, packed); await keep({ ...sh, file: P.song.file, sum: await SHARE.sum(packed) });
  }
  async function drawShare(busy) {
    const mine = st.share && st.share.file ? st.share : null, sh = mine || st.from, now = label(P.song.file);
    const changed = !!mine && !busy && await SHARE.sum(await SHARE.pack(what())) !== mine.sum;
    $('#shBody').hidden = !sh; $('#shText').textContent = busy && !sh ? t('shMaking') : !sh ? '' : mine ? t('shMine', { v: label(mine.file) }) : t('shTheirs');
    if (sh) $('#shLink').value = SHARE.link(sh);
    $('#shSend').hidden = !navigator.share; $('#shNew').hidden = !changed; $('#shStop').hidden = !mine; delete $('#shStop').dataset.sure; $('#shStop').textContent = t('shStop');
    if (changed) { const other = mine.file !== P.song.file; $('#shNewTxt').textContent = other ? t('shDiffers', { v: now }) : t('shWords'); $('#shUpdate').textContent = other ? t('shUpdate', { v: now }) : t('shUpdateSame'); }
    $('#shEdits').hidden = !(mine && P.changes().length); $('#shRetry').hidden = !!sh || busy;
  }
  async function trySend(done) { shSay(null); for (const b of ['#shUpdate', '#shRetry']) $(b).disabled = true; try { await drawShare(true); await send(); await drawShare(); if (done) shSay(done, { v: label(P.song.file) }); } catch (e) { await drawShare(); why(e); } finally { for (const b of ['#shUpdate', '#shRetry']) $(b).disabled = false; } }
  async function share() { quiet(); shSay(null); await flush(); let had = (st.share && st.share.file) || st.from;
    if (st.share && had && await SHARE.gone(st.share)) { had = null; st.share.file = null; } // expired: the same link comes back to life
    await drawShare(!had); VIEWERS.look(); P.sheet('#sharing', true); $('#sharing').focus({ preventScroll: true }); if (!had) { await trySend(); VIEWERS.look(); } }
  function shareEvents() {
    const d = $('#sharing'), shut = () => { P.sheet('#sharing', false); $('#shareBtn').focus({ preventScroll: true }); };
    if (st.from) VIEWERS.singer(st.from); else VIEWERS.owner(() => (st.share && st.share.file ? st.share : null));
    $('#shareBtn').hidden = !st.id; $('#shareBtn').onclick = () => share().catch(say);
    $('#shClose').onclick = shut; $('#shLink').onclick = (e) => e.target.select();
    $('#shCopy').onclick = async () => { try { await navigator.clipboard.writeText($('#shLink').value); shSay('copied'); } catch (_) { $('#shLink').focus(); $('#shLink').select(); shSay('shSelect'); } };
    $('#shSend').onclick = () => navigator.share({ title: OOMPAH.project.title, url: $('#shLink').value }).catch(() => {});
    $('#shUpdate').onclick = () => trySend('shUpdated'); $('#shRetry').onclick = () => trySend();
    $('#shStop').onclick = async (e) => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = t('shSure'); shSay('shStopWarn'); return; } try { await SHARE.stop(st.share); await keep(null); VIEWERS.look(); await drawShare(); $('#shRetry').hidden = true; shSay('shStopped'); } catch (x) { why(x); } };
    keys(d, shut);
    $('#scrim').addEventListener('click', () => { if (P.isOpen(d)) shut(); });
  }
  /* a link pasted in the installed app, where tapping one opens the browser instead */
  function pasteEvents() {
    const d = $('#pasting'), shut = () => { P.sheet('#pasting', false); btn().focus({ preventScroll: true }); }, say = (m) => { $('#paNote').textContent = m || ''; };
    paste = () => { quiet(); $('#paLink').value = ''; say(); P.sheet('#pasting', true); $('#paLink').focus({ preventScroll: true }); };
    $('#paClose').onclick = $('#paCancel').onclick = shut; keys(d, shut); $('#scrim').addEventListener('click', () => { if (P.isOpen(d)) shut(); });
    $('#paForm').onsubmit = async (e) => {
      e.preventDefault(); const l = SHARE.inLink(($('#paLink').value.match(/#[os]=\S*/) || [''])[0]); if (!l || l.broken) { say(t('paNotLink')); return; }
      const b = $('#paOk'); b.disabled = true; say(t('paOpening')); try { await flush(); const wrong = await OOMPAH.enter(l); if (wrong) say(wrong); else restart(); } catch (x) { say(String(x.message || x)); } finally { b.disabled = false; }
    };
  }
  /* putting Oompah on the Home Screen: the browser asks, or (iPhone, iPad) we say how */
  const install = () => { if (INSTALL.how() === 'ask') return INSTALL.prompt(); quiet(); P.sheet('#installing', true); $('#installing').focus({ preventScroll: true }); };
  function installEvents() { const d = $('#installing'), shut = () => { P.sheet('#installing', false); btn().focus({ preventScroll: true }); }; $('#inClose').onclick = $('#inOk').onclick = shut; keys(d, shut); $('#scrim').addEventListener('click', () => { if (P.isOpen(d)) shut(); }); }
  /* the title: click it, type, Enter or click elsewhere to keep it, Escape to leave it as it was */
  function titleEvents() {
    const h = $('#ftitle'), b = $('#titleBtn'), i = $('#titleIn');
    const done = (save, back) => { if (i.hidden) return; const v = i.value.trim().replace(/\s+/g, ' '); i.hidden = true; h.hidden = false; if (back) b.focus({ preventScroll: true }); if (save && v && v !== OOMPAH.project.title) OOMPAH.rename(v).catch(say); };
    b.onclick = () => { i.value = OOMPAH.project.title; h.hidden = true; i.hidden = false; i.focus(); i.select(); };
    i.onblur = () => done(true); i.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); done(true, true); } else if (e.key === 'Escape') done(false, true); };
  }
  function download() {
    const s = P.song, name = `${OOMPAH.project.title.replace(/[\\/:*?"<>|]/g, '-')}${s.ver ? ' ' + s.ver : ''}`, edited = P.changes().some((l) => !/^\s*Lyrics:/.test(l)), a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([edited ? OOMPAH.currentMidi() : s.bytes], { type: 'audio/midi' })); a.download = `${name}${edited ? ' (edited)' : ''}.mid`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  /* the menu */
  const btn = () => $('#songsBtn'), box = () => $('#songMenu'), isOpen = () => !box().hidden;
  function close(refocus) { if (!isOpen()) return; box().hidden = true; btn().setAttribute('aria-expanded', 'false'); if (refocus) btn().focus(); }
  async function refresh() { const r = await api('/api/songs'), j = await r.json(); songs = j.songs; home = j.home; }
  const item = (act, label, sub = '') => `<button role="menuitem" data-act="${act}"><b>${esc(label)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</button>`;
  function render() {
    const folder = !!st.where, has = !!st.id;
    const row = (s) => `<div class="songrow${s.id === st.id ? ' on' : ''}"><button role="menuitemradio" aria-checked="${s.id === st.id}" data-id="${esc(s.id)}"><b>${esc(s.title)}</b><span>${esc(s.where || t('nVersions', { n: s.versions }))}</span></button>${s.id === st.id && folder ? '' : `<button class="x" data-del="${esc(s.id)}" aria-label="${esc(t(folder ? 'songForget' : 'songDelete', { s: s.title }))}" title="${esc(t(folder ? 'songForget' : 'songDelete', { s: s.title }))}">×</button>`}</div>`;
    box().innerHTML = (songs.length ? `<h3>${esc(t('songs'))}</h3><div class="songlist">${songs.map(row).join('')}</div><hr>` : '')
      + item('import', t('importMidi')) + (!folder && INSTALL.installed ? item('paste', t('paste')) : '') + (folder ? item('folder', t('openFolder')) : '') + (songs.some((s) => s.id === 'demo' || /oompah-demo$/.test(s.id)) ? '' : item('demo', t('loadDemo')))
      + (has ? '<hr>' + item('download', t('downloadMidi')) + (folder ? item('reveal', t('reveal')) : '') : '')
      + (!folder && INSTALL.how() ? '<hr>' + item('install', t(INSTALL.how() === 'steps' ? 'installPhone' : 'install')) : '')
      + `<p>${folder ? `${esc(t('newSongsIn', { where: home.where }))} <button data-act="home" class="linkish">${esc(t('change'))}</button>` : esc(t(INSTALL.installed ? 'inApp' : 'inBrowser'))}</p>`;
  }
  async function toggle() {
    if (isOpen()) { close(); return; }
    quiet(); await refresh(); const m = box(), b = btn().getBoundingClientRect(); m.hidden = false; render();
    m.style.top = b.bottom + 6 + 'px'; m.style.maxHeight = innerHeight - b.bottom - 18 + 'px'; m.style.left = Math.max(12, Math.min(b.right - m.offsetWidth, innerWidth - m.offsetWidth - 12)) + 'px';
    btn().setAttribute('aria-expanded', 'true'); (m.querySelector('[aria-checked=true]') || m.querySelector('button')).focus();
  }
  const acts = { install: () => install(), paste: () => paste(), import: () => $('#file').click(), demo: loadDemo, download, reveal: () => post('/api/reveal'), folder: () => choose('open'), home: () => choose('home') };
  async function onClick(e) {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.del) { // a second click for real: in the browser there is no way back
      if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = t(st.where ? 'sureForget' : 'sureDelete'); return; }
      await post('/api/songs/remove', { id: b.dataset.del }); if (b.dataset.del === st.id) { restart(); return; }
      await refresh(); render(); (box().querySelector('button')).focus(); return;
    }
    close(e.detail === 0);
    if (b.dataset.id) { if (b.dataset.id !== st.id) await openSong(b.dataset.id); return; }
    await acts[b.dataset.act]();
  }

  /* choosing a folder: to open a song, or for new songs to go in */
  let mode = 'open', at = null;
  async function choose(m) { quiet(); mode = m; $('#fdTitle').textContent = t(m === 'open' ? 'openFolder' : 'homeTitle'); $('#fdHint').textContent = t(m === 'open' ? 'openHint' : 'homeHint'); await go(home ? home.path : ''); P.sheet('#folders', true); $('#folders').focus({ preventScroll: true }); }
  const closeFolders = () => { P.sheet('#folders', false); btn().focus({ preventScroll: true }); };
  async function go(p) {
    const r = await api('/api/folders?path=' + encodeURIComponent(p || '')), j = await r.json(); if (!r.ok) { say(new Error(j.error)); return; }
    at = j; $('#fdPath').textContent = j.where; $('#fdUp').disabled = !j.parent;
    $('#fdList').innerHTML = j.folders.map((f) => `<li><button data-path="${esc(f.path)}"${f.song ? ' data-song' : ''}><b>${esc(f.name)}</b>${f.song ? `<span>${esc(t('aSong'))}</span>` : ''}</button></li>`).join('') || `<li class="none">${esc(t('noFolders'))}</li>`;
    $('#fdList').scrollTop = 0; $('#fdOk').textContent = t(mode === 'open' ? 'openThis' : 'useThis'); $('#fdOk').disabled = mode === 'open' && !j.song;
  }
  function folderEvents() {
    $('#fdUp').onclick = () => go(at.parent).catch(say); $('#fdClose').onclick = $('#fdCancel').onclick = closeFolders;
    $('#fdList').onclick = (e) => { const b = e.target.closest('button'); if (b) (mode === 'open' && 'song' in b.dataset ? openSong(b.dataset.path) : go(b.dataset.path)).catch(say); };
    $('#fdOk').onclick = async () => { try { if (mode === 'open') { await openSong(at.path); return; } await post('/api/songs/home', { path: at.path }); await refresh(); places(); closeFolders(); toast(t('newSongsIn', { where: home.where }), 5000); } catch (e) { say(e); } };
    keys($('#folders'), closeFolders);
    $('#scrim').addEventListener('click', () => { if (P.isOpen($('#folders'))) closeFolders(); });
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
  const places = () => { $('#emWhere').innerHTML = st.where ? `${esc(t('newSongsIn', { where: home ? home.where : '' }))} <button class="linkish" id="emHome">${esc(t('change'))}</button>` : esc(t(INSTALL.installed ? 'inApp' : 'inBrowser')); if (st.where) $('#emHome').onclick = () => choose('home').catch(say); };

  /** `state` is what /api/project answered. */
  async function init(call, state) {
    api = call; st = state; $('#songsBtn').onclick = () => toggle().catch(say);
    $('#file').onchange = (e) => { importFile(e.target.files[0]); e.target.value = ''; };
    $('#emImport').onclick = () => $('#file').click(); $('#emDemo').onclick = () => loadDemo().catch(say);
    box().onclick = (e) => onClick(e).catch(say);
    box().onkeydown = (e) => {
      e.stopPropagation(); const L = [...box().querySelectorAll('button')], i = L.indexOf(document.activeElement), to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: L.length - 1 }[e.key];
      if (to !== undefined) { e.preventDefault(); L[(to + L.length) % L.length].focus(); } else if (e.key === 'Escape') close(true); else if (e.key === 'Tab') close();
    };
    document.addEventListener('pointerdown', (e) => { if (isOpen() && !e.target.closest('#songMenu,#songsBtn')) close(); }, true); addEventListener('resize', () => close());
    folderEvents(); titleEvents(); shareEvents(); if (!st.where) { noAgent(); pasteEvents(); installEvents(); $('#emPaste').hidden = !INSTALL.installed; $('#emPaste').onclick = () => paste(); } await refresh(); empty(!st.id);
    try { const m = sessionStorage.getItem('hello'); if (m) { sessionStorage.removeItem('hello'); toast(m, 8000); } } catch (_) { /* none */ }
    if (!st.where && st.id && $('#toast').hidden && INSTALL.hint()) toast(t('installHint'), 15000, { label: t(INSTALL.how() === 'steps' ? 'installHow' : 'installDo'), run: () => install() });
  }
  /** The first screen: no song yet. */
  function empty(on) { document.body.classList.toggle('empty', on); $('#empty').hidden = !on; if (on) places(); }
  // without a song, the player's shortcuts have nothing to act on
  window.addEventListener('keydown', (e) => { if (document.body.classList.contains('empty') && !e.target.closest?.('#songMenu,#folders,#keysheet') && !['Tab', 'Enter', ' ', 'Escape', '?'].includes(e.key)) e.stopImmediatePropagation(); else if (document.body.classList.contains('empty') && e.key === ' ') e.stopImmediatePropagation(); }, true);
  return { init, importFile, empty, lang: () => { VIEWERS.lang(); if (!$('#empty').hidden) places(); } };
})();
