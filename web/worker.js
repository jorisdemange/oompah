// Cloudflare serves the files by itself; only addresses that are not a file come here: folders ('/' and '/demo/'), as GitHub Pages does.
export default {
  async fetch(req, env) {
    const u = new URL(req.url), file = (path) => env.ASSETS.fetch(new Request(new URL(path, u), req));
    if (u.pathname.endsWith('/')) return file(u.pathname + 'index.html');
    if (u.pathname === '/demo') return Response.redirect(new URL('/demo/' + u.search, u).href, 301);
    return new Response('Not found', { status: 404 });
  },
};
