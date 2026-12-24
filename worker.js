// Cloudflare entry point. Sends the bare domain to www, then hands everything else to the site.
import site from './.open-next/worker.js';
import {api} from './lib/mp/room.js';
export {Room,Lobby} from './lib/mp/room.js';
export * from './.open-next/worker.js';
export default {
  async fetch(request, env, ctx) {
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
    return site.fetch(request, env, ctx);
  },
};
