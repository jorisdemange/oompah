/* What the address asks for, and changing it. Every opening of a song or of the home page is a real page load at its own address:
     …/#jkt-zoyy-kom   a song someone shared        …/#demo   the demo
     …/#my/evening-song   a song of this device: works here only        …/   the home page
   With the `oompah` server, the bare address is the folder it was started with (that is what the command opens), #home the home page.
   The id of the song is kept with the address in the browser's history, so reloading and Back need no guessing; a new tab or a
   bookmark has only the address, and finds the song by its title. */
window.ADDRESS = (() => {
  const path = () => location.pathname + location.search;
  const slug = (title) => String(title || '').replace(/^DEMO: /, '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'song';
  const put = (how, state, url) => { try { history[how](state, '', url); } catch (_) { /* opened as a file, in a browser that forbids it */ } };
  let web = true;

  /** { song } | { home } | { my } | what a link asks for (see share.js) | null */
  function asked() {
    const s = history.state || {}, h = location.hash; if (s.song) return { song: s.song }; if (s.home) return { home: true };
    if (/^#home$/i.test(h)) return { home: true };
    if (h.startsWith('#my/')) { try { return { my: decodeURIComponent(h.slice(4)) }; } catch (_) { return { my: h.slice(4) }; } }
    return SHARE.inLink(h);
  }
  /** The song a #my/ address means. Two with the same title: the one opened last. */
  const find = (songs, my) => songs.find((s) => slug(s.title) === slug(my));
  /** Once the page shows it: the address says so. `s`: what /api/project answered, or null for the home page. */
  function show(s, title) {
    if (!s) { const h = asked(); if (web || (h && !h.song)) put('replaceState', { home: true }, path() + (web ? '' : '#home')); return; }
    put('replaceState', { song: s.id }, web && s.id === 'demo' ? '#demo' : web && s.from ? '#' + s.from.code : '#my/' + encodeURIComponent(slug(title)));
  }
  /** Leave for a song, or for the home page (null). The page starts again there, so nothing of one song can end up in another. */
  function go(id) {
    const s = history.state || {}; if (!(id ? s.song === id : s.home)) put('pushState', id ? { song: id } : { home: true }, path() + (id || web ? '' : '#home'));
    SPLASH.away(() => location.reload());
  }
  /** Back, Forward, or an address typed over this one: start again there. `id`: the song on screen, or null. */
  function follow(id, before) {
    addEventListener('popstate', async () => {
      const a = asked(); if (id ? a && a.song === id : a ? a.home : web) return;
      await before(); SPLASH.away(() => location.reload());
    });
  }
  return { asked, find, show, go, follow, set web(v) { web = v; } };
})();
