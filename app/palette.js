// The singer's theme: Bourdon (`clock` here, its first name), Forest or Plum, remembered on this device. Loaded before the page is drawn, so it never flashes.
// The colours are at the top of styles.css; here are only the page backgrounds (light, dark), for the bars of the phone and browser.
window.PALETTE = (() => {
  const PAGE = { clock: ['#E6E7E4', '#141414', '#F8F9F6'], forest: ['#EDE8D8', '#10261F', '#F9F6EA'], plum: ['#F1EAEE', '#1F0B26', '#FFFFFF'] }; // light, dark, light on the home page
  let now = 'clock', home = false; try { const v = localStorage.getItem('palette'); if (Object.hasOwn(PAGE, v)) now = v; } catch (_) { /* private window */ }
  const show = () => { document.documentElement.dataset.palette = now; document.querySelectorAll('meta[name=theme-color]').forEach((m, i) => { m.content = PAGE[now][home && !i ? 2 : i]; }); };
  show();
  return { get now() { return now; }, home(v) { home = v; if (v) window.SPLASH?.over.then(show); }, set(p) { now = p; show(); try { localStorage.setItem('palette', p); } catch (_) { /* private window */ } } };
})();
