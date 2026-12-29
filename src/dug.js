// What one rider may tell their group about a booter or a trail they dug. The same rules as `clean` in public/dig.js, which the phones use; test/dig.test.mjs holds them together.
const ID = /^[a-z0-9]{6,12}$/, num = (v, most = 1e5) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < most, cm = v => Math.round(v * 100) / 100;
export const FULL = 30, LONG = 70;
export function site(o) {
  if (!o || typeof o !== 'object' || typeof o.id !== 'string' || !ID.test(o.id)) return null;
  if (o.k === 'booter') return num(o.s) && num(o.x) && num(o.way, 7) && Number.isInteger(o.n) && o.n > 0 && o.n <= FULL ? { id: o.id, k: 'booter', s: cm(o.s), x: cm(o.x), way: Math.round(o.way * 1e3) / 1e3, n: o.n } : null;
  if (o.k !== 'trail' || !Array.isArray(o.p) || o.p.length < 2 || o.p.length > LONG || !o.p.every((q, i) => Array.isArray(q) && num(q[0]) && num(q[1]) && (!i || Math.hypot(q[0] - o.p[i - 1][0], q[1] - o.p[i - 1][1]) < 4.8))) return null;
  return { id: o.id, k: 'trail', p: o.p.map(q => [cm(q[0]), cm(q[1])]) };
}
// `run` is checked by the room. Gives back what is passed on, or null.
export function dug(d) {
  if (typeof d.gone === 'string') return ID.test(d.gone) ? { gone: d.gone } : null;
  const o = site(d.site); return o ? { site: o, add: Number.isInteger(d.add) && d.add > 0 ? Math.min(4, d.add) : 0 } : null;
}
