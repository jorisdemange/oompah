/* The website as an app: on the Home Screen, and working offline (sw.js, written by scripts/build-site.js).
   Only on the website: with the `oompah` server, the player is on the singer's own computer already.
   On iPhone the installed app keeps its own songs, apart from Safari's, and links open in Safari. So there:
   - no manifest: the Home Screen then keeps the page's address, link included, and the app opens on that song the first time;
   - "Open a shared song" in the songs menu brings in the others. */
window.INSTALL = (() => {
  const apple = 'standalone' in navigator, touch = matchMedia('(pointer:coarse)').matches;
  const installed = navigator.standalone === true || matchMedia('(display-mode:standalone)').matches;
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (_) { /* private window */ } return null; };
  let ask = null, touched = false; // ask: Chrome's own install question, when it offers one
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ask = e; });
  addEventListener('appinstalled', () => { ask = null; });
  for (const k of ['pointerdown', 'keydown']) addEventListener(k, () => { touched = true; }, { capture: true, once: true });

  /** The link the app was put on the Home Screen with is in its address at every start: it counts once. */
  const seen = (l) => apple && installed && !!l && !l.broken && store('startLink') === (l.code || l.id);
  const opened = (l) => { if (apple && installed && !store('startLink')) store('startLink', l.code || l.id); };

  function init(from) {
    if (!location.protocol.startsWith('http')) return;
    if (!apple) { const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; document.head.append(l); }
    else if (!installed && from && !location.hash) try { history.replaceState(null, '', SHARE.link(from)); } catch (_) { /* the app starts empty, then */ }
    if (!('serviceWorker' in navigator)) return;
    // a newer Oompah is fetched whole behind the scenes; it shows at once if nobody touched anything yet, else at the next opening
    const had = !!navigator.serviceWorker.controller; let done = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !done) SPLASH.over.then(() => { if (touched || done) return; done = true; try { sessionStorage.setItem('splash', 'next'); } catch (_) { /* it plays again, then */ } location.reload(); }); });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => {
      document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
    }).catch(() => { /* no offline use, everything else works */ });
  }
  /** How it can be installed here: 'ask' (the browser does it), 'steps' (iPhone, iPad: by hand), or null. */
  const how = () => (installed ? null : ask ? 'ask' : apple && touch ? 'steps' : null);
  const prompt = async () => { const e = ask; ask = null; await e.prompt(); };
  /** Once, and not the first time someone comes: they are back to rehearse. */
  function hint() {
    if (!touch || !how() || store('installHint')) return false;
    const day = new Date().toDateString(), first = store('firstDay'); if (!first) store('firstDay', day);
    if (!first || first === day) return false;
    store('installHint', '1'); return true;
  }
  return { init, how, prompt, hint, seen, opened, installed };
})();
