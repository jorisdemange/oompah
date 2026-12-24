// The singer's theme: Clock, Forest or Plum, remembered on this device. Loaded before the page is drawn, so it never flashes.
// The colours are at the top of styles.css; here are only the page backgrounds (light, dark), for the bars of the phone and browser.
window.PALETTE = (() => {
  const PAGE = { clock: ['#E6E7E4', '#141414'], forest: ['#EDE8D8', '#10261F'], plum: ['#F1EAEE', '#1F0B26'] };
  let now = 'clock'; try { const v = localStorage.getItem('palette'); if (Object.hasOwn(PAGE, v)) now = v; } catch (_) { /* private window */ }
  const show = () => { document.documentElement.dataset.palette = now; document.querySelectorAll('meta[name=theme-color]').forEach((m, i) => { m.content = PAGE[now][i]; }); };
  show();
  return { get now() { return now; }, set(p) { now = p; show(); try { localStorage.setItem('palette', p); } catch (_) { /* private window */ } } };
})();
