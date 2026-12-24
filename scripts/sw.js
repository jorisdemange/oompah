/* Oompah offline. Written into the website by scripts/build-site.js, which fills in FILES and VERSION: any change to the
   website makes a new version. All files of a version are fetched together and checked, so versions never mix; if one is
   missing or not the right one yet, the version before stays and this is tried again later. */
const VERSION = '__VERSION__', FILES = __FILES__;
const NAME = 'oompah-' + VERSION, HOME = new URL('./', self.location).href;

// "I'm leaving" (viewers.js) is sent while the page closes, and dies if it has to wait for this file: POST goes straight out
self.addEventListener('install', (e) => { try { e.addRoutes({ condition: { requestMethod: 'POST' }, source: 'network' }).catch(() => {}); } catch (_) { /* Safari, Firefox: gone after 2.5 minutes at worst */ } });
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(NAME);
  try { await c.addAll(Object.entries(FILES).map(([f, integrity]) => new Request(new URL(f, HOME), { cache: 'reload', integrity }))); }
  catch (x) { await caches.delete(NAME); throw x; }
  await self.skipWaiting(); // pages load all their code at the start: replacing the files under an open one is safe
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('oompah-') && k !== NAME) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(HOME)) return; // shared songs: straight to their storage
  if (u.href.startsWith(HOME + 'api/')) { e.respondWith(new Response(null, { status: 404 })); return; } // no server here: don't wait for a weak network to say so
  if (u.pathname.endsWith('/index.html')) u.pathname = u.pathname.slice(0, -10);
  e.respondWith((async () => (await (await caches.open(NAME)).match(u.origin + u.pathname)) || fetch(e.request))());
});
