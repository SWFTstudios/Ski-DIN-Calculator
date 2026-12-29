/* Draws every nation's flag into one picture, public/flags.webp, and writes the list, `CODES` in public/flags.js, in the same order.
     npm pack flag-icons && tar xzf flag-icons-*.tgz && node tools/flags.mjs package
   The flags are flag-icons by Panayiotis Lipiridis (MIT licence, github.com/lipis/flag-icons). Which places are in: every one with a country code and people
   living there, so all members of the UN and the territories too, and England, Scotland and Wales, which ski under their own. */
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'), from = path.resolve(process.argv[2] || 'package'), out = path.join(import.meta.dirname, '../public');
const W = 128, H = 96, COLS = 16, EMPTY = ['aq', 'bv', 'hm', 'tf', 'um', 'gs', 'io', 'cp', 'dg', 'ic', 'eu', 'un', 'xx', 'pc'];
const codes = fs.readdirSync(path.join(from, 'flags/4x3')).map(f => f.replace('.svg', '')).filter(c => /^[a-z]{2}$/.test(c) && !EMPTY.includes(c) || ['gb-eng', 'gb-sct', 'gb-wls'].includes(c)).sort();
const rows = Math.ceil(codes.length / COLS), b = await chromium.launch(), p = await b.newPage();
const svgs = codes.map(c => 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(from, `flags/4x3/${c}.svg`)).toString('base64'));
const url = await p.evaluate(async ([svgs, W, H, COLS, rows]) => {
  const c = document.createElement('canvas'); c.width = W * COLS; c.height = H * rows; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
  for (const [i, s] of svgs.entries()) { const m = new Image(); m.src = s; await m.decode(); g.drawImage(m, i % COLS * W, Math.floor(i / COLS) * H, W, H); }
  return c.toDataURL('image/webp', .86);
}, [svgs, W, H, COLS, rows]);
await b.close(); fs.writeFileSync(path.join(out, 'flags.webp'), Buffer.from(url.split(',')[1], 'base64'));
const js = path.join(out, 'flags.js'); if (fs.existsSync(js)) fs.writeFileSync(js, fs.readFileSync(js, 'utf8').replace(/CODES = '[^']*'/, `CODES = '${codes.join(' ')}'`));
console.log(codes.length, 'flags,', rows, 'rows,', fs.statSync(path.join(out, 'flags.webp')).size, 'bytes');
