// Cloudflare serves the files by itself; only addresses that are not a file come here: folders ('/', '/demo/', '/brand/'), as GitHub Pages does.
export default {
  async fetch(req, env) {
    const u = new URL(req.url), file = (path) => env.ASSETS.fetch(new Request(new URL(path, u), req));
    if (u.protocol === 'http:' && u.hostname === 'oompah.jorisdemange.fr') { u.protocol = 'https:'; return Response.redirect(u.href, 301); } // sharing and offline need https
    if (u.pathname.endsWith('/')) return file(u.pathname + 'index.html');
    if (u.pathname === '/demo' || u.pathname === '/brand') return Response.redirect(new URL(u.pathname + '/' + u.search, u).href, 301);
    return new Response('Not found', { status: 404 });
  },
};
