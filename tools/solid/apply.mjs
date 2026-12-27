// Writes fitted grabs into public/rider.js. node tools/solid/apply.mjs ski a.json b.json ...
import fs from 'node:fs'; const F = new URL('../../public/rider.js', import.meta.url), [, , sport, ...files] = process.argv; let s = fs.readFileSync(F, 'utf8');
const n = v => String(+(+v).toFixed(3)).replace(/^(-?)0\./, '$1.').replace(/^-0$/, '0'), arr = a => '[' + a.map(n).join(', ') + ']';
const legs = o => o.B ? `B: ${arr(o.B)}` : `L: ${arr(o.L)}, R: ${arr(o.R)}`, pose = o => ['cr', 'lean', 'tilt', 'twist', 'hips'].map(k => `${k}: ${n(o[k] || 0)}`).join(', ') + `, open: ${arr(o.open)}, ` + legs(o) + ['pole', 'poleL'].map(k => o[k] ? `, ${k}: ${arr(o[k])}` : '').join('');
for (const f of files) { const { id, g } = JSON.parse(fs.readFileSync(f)), from = s.indexOf(`\n  ${sport}: {`, s.indexOf('const GRABS')), a = s.indexOf(`\n    ${id}:`, from) + 1, keys = ['hr', 'hl', 'front', 'back', 'arm'].filter(k => g[k]).map(k => `${k}: ${Array.isArray(g[k]) && typeof g[k][0] === 'string' ? `['${g[k][0]}', ${g[k].slice(1).map(n).join(', ')}]` : arr(g[k])}`);
  let b = s.indexOf('\n', a); while (/^\n {6}/.test(s.slice(b, b + 7))) b = s.indexOf('\n', b + 1);
  const comma = s.slice(a, b).trimEnd().endsWith(',') ? ',' : '';
  const text = `    ${(id + ':').padEnd(9)} { ${g.wring ? 'wring: 1, ' : ''}name: '${g.name}', pts: ${g.pts}, ${pose(g)}${g.free ? `, free: ${n(g.free)}` : ''}${keys.length ? ', ' + keys.join(', ') : ''}` + (g.by ? `,\n      by: { ${legs(g.by)}, open: ${arr(g.by.open)}, hand: ${arr(g.by.hand)} }` : '') + (g.tw ? `,\n      tw: { ${pose(g.tw)} }` : '') + ' }' + comma;
  s = s.slice(0, a) + text + s.slice(b); console.log(id, 'written'); }
fs.writeFileSync(F, s);
