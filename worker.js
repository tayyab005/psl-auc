// Cloudflare entry point. Sends the bare domain to www, then hands everything else to the site.
import site from './.open-next/worker.js';
import {api} from './lib/mp/room.js';
export {Room,Lobby} from './lib/mp/room.js';
export * from './.open-next/worker.js';
/* the test site asks search engines to leave it alone */
const hidden = (res) => {
  if (res.status === 101) return res; // a multiplayer socket must be passed on untouched
  const copy = new Response(res.body, res);
  copy.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return copy;
};
export default {
  async fetch(request, env, ctx) {
    const res = await handle(request, env, ctx);
    return env.STAGING ? hidden(res) : res;
  },
};
async function handle(request, env, ctx) {
    const url = new URL(request.url);
    if (url.hostname === 'pslfanzone.online') {
      url.hostname = 'www.pslfanzone.online';
      url.protocol = 'https:';
      url.port = '';
      return Response.redirect(url.toString(), 308);
    }
    if (url.pathname.startsWith('/api/mp/')) return api(request, env);
    // the auction game is a plain file; asked for here so the redirect above covers it too
    if (url.pathname === '/auction-room') return env.ASSETS.fetch(new Request(new URL('/auction.html' + url.search, url), request));
    // on the test site every request comes here first, so plain files are handed out as usual
    if (env.STAGING) { const file = await env.ASSETS.fetch(request.clone()); if (file.status !== 404) return file; }
    return site.fetch(request, env, ctx);
}
