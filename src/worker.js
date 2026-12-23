// Serves the files in public/ straight from the Worker bundle (imported as text, see wrangler.jsonc).
import html from '../public/index.html';
import css from '../public/styles.css';
import din from '../public/din.js';
import gear from '../public/gear.js';
import app from '../public/app.js';

const FILES = {
  '/': [html, 'text/html'], '/index.html': [html, 'text/html'], '/styles.css': [css, 'text/css'],
  '/din.js': [din, 'text/javascript'], '/gear.js': [gear, 'text/javascript'], '/app.js': [app, 'text/javascript']
};
export default {
  fetch(req) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } });
    const f = FILES[new URL(req.url).pathname];
    if (!f) return new Response('Not found', { status: 404 });
    return new Response(req.method === 'HEAD' ? null : f[0], { headers: { 'content-type': f[1] + '; charset=utf-8', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' } });
  }
};
