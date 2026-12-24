/* Who else has a shared song open. A singer's page says "still here" once a minute while it is on screen or playing, with a
   random number made for that visit only; the owner's page asks how many there are. Counts, never who.
   Cloudflare's free plan allows 100,000 requests a day: one a minute per open page leaves room for 1,600 hours a day. */
window.VIEWERS = (() => {
  const $ = (s) => document.querySelector(s), EVERY = 60000;
  let share = () => null, now = null, asked = 0;
  function draw() {
    const n = now ? now.live : 0, b = $('#shLive'), btn = $('#shareBtn');
    b.hidden = !n; b.textContent = n > 99 ? '99+' : n;
    btn.setAttribute('aria-label', P.t('shTitle') + (n ? ' · ' + P.t('vwLive', { n }) : ''));
    $('#shView').hidden = !now; $('#shView').classList.toggle('on', !!n);
    $('#shView').textContent = !now ? '' : now.total || n ? P.t('vwLine', { n, m: now.total }) : P.t('vwNone');
  }
  /** The owner's side: ask again now. */
  async function look() {
    const sh = share(), turn = ++asked; if (!sh) { now = null; draw(); return; }
    let got = now; try { got = await SHARE.viewers(sh); got.total = Math.max(got.total, got.live); } catch (_) { got = null; } // offline: no number rather than an old one
    if (turn === asked) { now = got; draw(); }
  }
  function owner(mine) {
    share = mine; look(); setInterval(() => { if (!document.hidden) look(); }, EVERY);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) look(); });
  }
  /** The singer's side. */
  function singer(from) {
    const kept = () => { try { const v = sessionStorage.getItem('visit') || SHARE.visit(); sessionStorage.setItem('visit', v); return v; } catch (_) { return SHARE.visit(); } }; // reloading is the same visit
    const visit = kept(), counted = () => { try { return JSON.parse(localStorage.getItem('counted')) || []; } catch (_) { return []; } };
    let on = false, over = false;
    const here = async () => {
      if (over || (document.hidden && !P.playing)) { leave(); return; }
      const first = !counted().includes(from.id); on = true;
      try { await SHARE.here(from, visit, first ? '&new=1' : ''); if (first) localStorage.setItem('counted', JSON.stringify([...counted(), from.id].slice(-200))); }
      catch (e) { if (e.status >= 400 && e.status < 500 && e.status !== 429) over = true; } // no longer shared
    };
    const leave = () => { if (on) { on = false; SHARE.bye(from, visit); } };
    here(); setInterval(here, EVERY);
    document.addEventListener('visibilitychange', here); addEventListener('pagehide', leave); addEventListener('pageshow', (e) => { if (e.persisted) here(); });
  }
  return { owner, singer, look, lang: draw };
})();
