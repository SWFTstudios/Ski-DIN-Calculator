/* Which requests the app answers itself. The game keeps the website's own address, so sign-in, saves, links and riding online work as they do in a browser,
   but its files come from inside the app. Only the account and online parts (/api/) and films in the website's store go out to the internet. */
const { join, normalize, sep, extname } = require('node:path');
const { readFile } = require('node:fs/promises');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg' };
const PAGES = { '/': 'index.html', '/play': 'index.html', '/library': 'library.html' };
const HEAD = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
exports.makeServe = ({ www, host, app, net }) => async req => {
  const u = new URL(req.url);
  if (u.hostname !== host || u.protocol !== 'https:') return net(req);
  if (u.pathname === '/api/live') return new Response('', { status: 404, headers: HEAD }); // new versions come as a new app
  if (u.pathname.startsWith('/api/')) return net(req);
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('', { status: 405, headers: HEAD });
  let path; try { path = normalize(join(www, PAGES[u.pathname] || decodeURIComponent(u.pathname))); } catch { return new Response('', { status: 400, headers: HEAD }); }
  if (!path.startsWith(www + sep)) return new Response('', { status: 404, headers: HEAD });
  let body; try { body = await readFile(path); } catch { return u.pathname.startsWith('/media/') ? net(req) : new Response('Not found', { status: 404, headers: HEAD }); }
  if (u.pathname === '/shell.js') body = `window.STEEZ_APP='${app}';\n${body}`;
  return new Response(body, { headers: { ...HEAD, 'content-type': TYPES[extname(path)] || 'application/octet-stream' } });
};
