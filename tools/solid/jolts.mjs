// The worst snap of each joint in each move: node tools/solid/jolts.mjs [id ...]. See jolts() in measure.mjs.
import { check, jolts } from './measure.mjs'; import { MOVES } from '../../public/movelist.js';
const want = process.argv.slice(2); for (const m of MOVES) { if (want.length && !want.some(w => m.id === w || w.endsWith('*') && m.id.startsWith(w.slice(0, -1)))) continue;
  const f = jolts(), top = {}; await check(m, {}, (t, c, r) => { const o = f(r); for (const k in o) if (!(top[k]?.[0] >= o[k])) top[k] = [o[k], t]; });
  console.log(m.id.padEnd(22) + Object.entries(top).map(([k, [d, t]]) => `${k} ${d.toFixed(1)}@${t.toFixed(2)}`).join('  ')); }
