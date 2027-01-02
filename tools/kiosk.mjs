/* Brings the KIOSK clothing line into the wardrobe: node tools/kiosk.mjs <folder of the onlyatthekiosk-website repo> (needs Playwright and internet for the lettering).
   It reads the shop's own list (js/kiosk-content.js) and draws each piece's real print with the shop's own artwork (js/kiosk-mockups.js).
   Writes public/kiosk.js (the list) and public/kiosk.webp (the prints). Then run: node tools/thumbs.mjs --kiosk, for the pictures on the rack.
   .github/workflows/kiosk.yml does all of this every day and opens a pull request when the shop has something new. */
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright'), shop = path.resolve(process.argv[2] || '../onlyatthekiosk-website'), out = path.join(import.meta.dirname, '../public');
const TYPES = { tee: 'top', hoodie: 'top', crew: 'top', longsleeve: 'top', cap: 'hat', beanie: 'hat', chain: 'neck' }, CELL = 256, COLS = 4;
const page = `<!doctype html><meta charset=utf-8><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Pinyon+Script&family=Homemade+Apple&family=IM+Fell+English:ital@0;1&family=Mrs+Saint+Delafield&family=Instrument+Serif:ital@0;1&display=block">
<style>@font-face{font-family:'General Sans';src:url(/fonts/GeneralSans-Variable.ttf);font-weight:200 700}@font-face{font-family:'General Sans';font-style:italic;src:url(/fonts/GeneralSans-VariableItalic.ttf);font-weight:200 700}
body{margin:0;background:none}#s{position:relative;width:${CELL * 2 * COLS}px}#s div{position:absolute;width:${CELL}px;height:${CELL}px;overflow:hidden}#s svg{position:absolute;width:${400 * CELL / 200}px;left:${-100 * CELL / 200}px;top:${-100 * CELL / 200}px}</style><div id=s></div><script src="/js/kiosk-content.js"></script><script src="/js/kiosk-mockups.js"></script>`;
const server = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u === '/') { r.setHeader('content-type', 'text/html'); return r.end(page); } try { const b = fs.readFileSync(path.join(shop, path.normalize(u))); if (u.endsWith('.js')) r.setHeader('content-type', 'text/javascript; charset=utf-8'); r.end(b); } catch { r.statusCode = 404; r.end(); } }).listen(0, '127.0.0.1');
await new Promise(r => server.once('listening', r));
const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.error(e.message));
await p.goto(`http://127.0.0.1:${server.address().port}/`);
const { items, cells } = await p.evaluate(async ([TYPES, CELL, COLS]) => {
  const items = {}, s = document.getElementById('s'); let cells = 0;
  for (const o of KIOSK_CONTENT.products) {
    const m = o.mockup, slot = TYPES[m?.type]; if (!slot || (o.store || 'kiosk') !== 'kiosk' || o.category === 'hunt' || o.id === 'acc-bracelet') continue; // finds are pickup only, and a bracelet hides under a glove
    items[o.id] = { name: o.title, slot, type: m.type, back: slot === 'top' && !!(m.chest && (m.quote || m.backPrint)), soon: o.status !== 'available', ways: o.colorways.map(c => {
      const w = { name: c.name, color: c.garment, ink: c.ink, ...(c.rib ? { rib: c.rib } : {}), ...(o.status === 'available' && c.status && c.status !== 'available' ? { soon: true } : {}) }; if (slot !== 'top') return w;
      w.cell = cells++; const spec = { ...m, ...c.mockup };
      for (const side of ['front', 'back']) {
        if (side === 'back' && !spec.backPrint && !(spec.chest && spec.quote)) continue;
        const d = document.createElement('div'); d.style.left = (w.cell % COLS * 2 + (side === 'back')) * CELL + 'px'; d.style.top = Math.floor(w.cell / COLS) * CELL + 'px';
        d.innerHTML = KioskMockup.render({ ...m, side }, c); if (m.type === 'hoodie') d.firstChild.style.marginTop = -35 * CELL / 200 + 'px'; /* clear of the front pocket and the hood */ s.append(d);
        for (const e of [...d.firstChild.children]) if (e.tagName !== 'defs' && !(e.tagName === 'g' && /^translate/.test(e.getAttribute('transform') || ''))) e.remove(); // only the print is left
      }
      return w; }) };
  }
  s.style.height = Math.ceil(cells / COLS) * CELL + 'px'; await document.fonts.ready; await Promise.all([...document.fonts].map(f => f.load().catch(() => {}))); await new Promise(r => setTimeout(r, 1500));
  return { items, cells };
}, [TYPES, CELL, COLS]);
const png = await p.locator('#s').screenshot({ omitBackground: true });
const webp = await p.evaluate(async src => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', .86); }, 'data:image/png;base64,' + png.toString('base64'));
fs.writeFileSync(path.join(out, 'kiosk.webp'), Buffer.from(webp.split(',')[1], 'base64'));
fs.writeFileSync(path.join(out, 'kiosk.js'), `/* The KIOSK clothing line (onlyatthekiosk.com), as the wardrobe shows it. Made by tools/kiosk.mjs from the shop's own list, so change it there.
   \`cell\` is where a colour's print sits in kiosk.webp, front and back side by side. \`soon\` is only the fallback: the shop says live what is on sale (/api/kiosk). */
const KIOSK = {
  shop: 'https://onlyatthekiosk.com', SLOTS: { ktop: 'top', khat: 'hat', kneck: 'neck' },
  items: {
${Object.entries(items).map(([k, v]) => `    '${k}': ${JSON.stringify(v)}`).join(',\n')}
  }
};
if (typeof module !== 'undefined') module.exports = KIOSK;
`);
console.log(Object.keys(items).length, 'pieces,', cells, 'prints,', fs.statSync(path.join(out, 'kiosk.webp')).size, 'bytes'); await b.close(); server.close();
