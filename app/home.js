/* The home page: where Oompah starts, and what lists the songs. Joris's design: the notes of a tune across the top with the three
   walking on them (walk.js, tune.js), the name under them, one main button, two others, and the songs.
   First visit: the main button is the demo. Later: the song opened last, and the songs slide over the notes like frosted glass.
   HOME.show(songs, demo, acts) draws the list; songs.js says what the buttons do. */
window.HOME = (() => {
  const $ = (s) => document.querySelector(s), box = $('#homepage'), side = $('#hSide'), roll = $('#hRoll'), cv = roll.querySelector('canvas'), cx = cv.getContext('2d'), halo = roll.querySelector('.halo'), crew = roll.querySelector('.crew');
  $('#hName').innerHTML = SPLASH.name();
  const BPM = 170, JUMP = .85, VOICE = [1, 4, 3, 6]; // the colours of the four voices, from the top line down
  let on = false, drawn = '', beat = 0, last = 0, W, H, G, M, colour = [], data = null;

  /* the walk */
  const paint = () => { const s = getComputedStyle($('#hProbe')); colour = VOICE.map((v) => { $('#hProbe').style.color = `var(--v${v})`; return s.color; }); };
  function fit() {
    W = roll.clientWidth; H = roll.clientHeight; if (!W || !H) { M = null; return; }
    const top = parseFloat(getComputedStyle(roll).paddingTop) || 0, h = H - top, name = $('#hName').getBoundingClientRect().left - box.getBoundingClientRect().left;
    const low = W < 900 ? 14 : 18, zone = h * (W < 900 ? .38 : .42), row = zone / (TUNE.high - TUNE.low + 1), U = Math.max(.05, (h - zone - low - 10) / 520), r = devicePixelRatio || 1;
    G = { U, row, X: name + 338 * U, base: H - low - row * 1.1, jump: JUMP, taste: { over: .12, climb: .2, flat: .7, same: .3 } }; M = WALK.make(TUNE, G);
    cv.width = Math.round(W * r); cv.height = Math.round(H * r);
  }
  function draw(d = 0) {
    if (!M) return; beat += BPM / 60 * d;
    const t = beat % TUNE.end, F = M.frame(beat), P = M.P, r = devicePixelRatio || 1, h = Math.max(4.5, Math.min(13, G.row * 2.5)), lo = t - G.X / P - 1, hi = t + (W - G.X) / P + 1;
    cx.setTransform(r, 0, 0, r, 0, 0); cx.clearRect(0, 0, W, H);
    for (const lap of [-1, 0, 1]) for (const o of TUNE.notes) {
      const a = o.a + lap * TUNE.end, b = o.b + lap * TUNE.end; if (b < lo || a > hi) continue;
      const x = G.X + (a - t) * P, y = M.top(o.m) + (F.press.get(o.i) || 0), w = Math.max(4, (b - a) * P - 3), R = Math.min(h, w) / 2; // a note goes down under a foot
      cx.fillStyle = colour[o.v]; cx.beginPath(); cx.moveTo(x + R, y); cx.arcTo(x + w, y, x + w, y + h, R); cx.arcTo(x + w, y + h, x, y + h, R); cx.arcTo(x, y + h, x, y, R); cx.arcTo(x, y, x + w, y, R); cx.fill();
    }
    halo.innerHTML = crew.innerHTML = F.h; // halo: the yellow outline of the three on a dark page
  }
  const calm = matchMedia('(prefers-reduced-motion:reduce)'), waiting = () => document.querySelector('.scrim.in:not(.plain)'); // under a blurred veil, they wait
  function frame(now) { if (!on || calm.matches) { last = 0; return; } const d = Math.min(.05, (now - (last || now)) / 1000); last = now; if (!waiting()) draw(d); requestAnimationFrame(frame); }
  function start() {
    paint(); fit(); draw(); requestAnimationFrame(frame);
    new ResizeObserver(() => { fit(); draw(); }).observe(roll); document.fonts?.ready.then(() => { fit(); draw(); });
    const again = () => { paint(); draw(); }; new MutationObserver(again).observe(document.documentElement, { attributeFilter: ['data-palette', 'data-theme'] }); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', again);
    calm.addEventListener('change', () => { if (!calm.matches) requestAnimationFrame(frame); });
    // only the right side moves on a computer: its glass gets an edge and a shadow as it leaves its place, and the two buttons stay at the top
    const f = () => { side.style.setProperty('--up', Math.min(1, side.scrollTop / 50)); side.classList.toggle('stuck', side.scrollTop >= side.querySelector('.h-gap').offsetHeight - 1 && side.scrollTop > 0); }; side.addEventListener('scroll', f, { passive: true }); f();
  }

  /* the songs */
  const t = (k, v) => P.t(k, v), esc = (s) => P.esc(s), name = (s) => (s.demo ? s.title.replace(/^DEMO: /, '') : s.title);
  const version = (f) => { const m = String(f || '').match(/[\s_-]v(\d+)\.midi?$/i); return m ? 'V' + m[1] : ''; };
  function when(ts) {
    if (!ts) return ''; const day = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), d = new Date(ts), now = new Date(), ago = Math.round((day(now) - day(d)) / 864e5), lang = document.documentElement.lang === 'fr' ? 'fr' : 'en-GB';
    if (ago < 2) { const s = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' }).format(-Math.max(0, ago), 'day'); return s[0].toUpperCase() + s.slice(1); }
    return new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short', ...(d.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }) }).format(d);
  }
  const LINK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>';
  function row(s) {
    const v = version(s.file), voices = s.voices ? t('nVoices', { n: s.voices }) : '', long = s.seconds ? `${Math.floor(s.seconds / 60)}:${String(s.seconds % 60).padStart(2, '0')}` : '', day = when(s.opened);
    const sharing = s.sharing ? `<span class="h-tag sh">${LINK}${esc(t('sharingV', { v: version(s.sharing) }).trim())}</span>` : '', twin = s.folder && data.songs.some((x) => x !== s && name(x) === name(s));
    return `<li><button class="h-row" data-id="${esc(s.id || '')}"${s.where ? ` title="${esc(s.where)}"` : ''}><span class="t"><b>${esc(name(s))}${twin ? ` (${esc(s.folder)})` : ''}</b>${s.fresh ? `<span class="h-tag new">${esc(t('newV', { v: version(s.fresh) }).trim())}</span>` : v ? `<span class="h-tag">${v}</span>` : ''}${s.demo ? `<span class="h-tag">${esc(t('demoTag'))}</span>` : ''}${sharing}</span>`
      + `<span class="vo">${esc(voices)}</span><span class="le">${long}</span><span class="d">${esc(day)}</span><span class="m">${sharing}${esc([voices, long, day && day.toLocaleLowerCase()].filter(Boolean).join(', '))}</span></button></li>`;
  }
  const section = (title, songs, none) => `<section><h2>${esc(t(title))}</h2>${songs.length ? `<ul>${songs.map(row).join('')}</ul>` : ''}${songs.every((s) => s.demo) ? `<p>${esc(t(none))}</p>` : ''}</section>`; // the demo alone doesn't fill it
  /** The two kinds of songs, here and in the Songs menu: one's own, and those from someone else (the demo too). */
  const split = (songs) => ({ own: songs.filter((s) => !s.demo && !s.from), shared: songs.filter((s) => s.demo || s.from) });
  function list() {
    const { songs, demo, where } = data, first = !songs.length, { own, shared } = split(songs), newest = songs[0];
    if (demo && !first) shared.push({ ...demo, demo: true });
    box.classList.toggle('new', first); box.classList.toggle('back', !first);
    $('#hMain span').textContent = first ? 'Symphonie en Jean majeur' : name(newest); $('#hMain').dataset.id = first ? '' : newest.id;
    (first ? side : $('#hLeft'))[first ? 'prepend' : 'append']($('#hMain')); // first visit: on the right, above the two others
    const html = first ? '' : section('yourSongs', own, 'yoursNone') + section('sharedWithYou', shared, 'sharedNone'); // as soon as there is a song, both
    if (html !== drawn) $('#hList').innerHTML = drawn = html; // the same list stays in place: a click on it, or the keyboard's place, is not lost
    $('#hWhere').hidden = !where; if (where) $('#hWhere span').textContent = t('newSongsIn', { where });
    if (on) { fit(); draw(); }
  }
  function show(songs, demo, where) { data = { songs, demo, where }; list(); if (!on) { on = true; start(); } }
  return { show, split, when, lang: () => { if (data) list(); } };
})();
