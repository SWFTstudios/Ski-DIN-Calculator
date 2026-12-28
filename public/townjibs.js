/* The furniture of a mountain town you can slide: stone steps, benches, window sills, balconies, awnings, wood piles and bars. Shapes come from town.js, helpers from
   signatures.js. `at(d, x, y)` is a spot in the world, `top(d)` what you ride and `floor(d, x)` the snow. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { paint, pole, print, sheet } from './signatures.js';
const SNOW = () => paint('#eef3fb', { shininess: 10 });
const stone = () => print('townstone', 512, 128, (x, W, H) => { x.fillStyle = '#6f6a62'; x.fillRect(0, 0, W, H); for (let r = 0; r < 3; r++) for (let i = -1; i < 8; i++) { const g = 138 + (i * 37 + r * 53 & 31); x.fillStyle = `rgb(${g + 6},${g},${g - 9})`; x.fillRect((i + r % 2 / 2) * W / 7 + 2, r * H / 3 + 2, W / 7 - 4, H / 3 - 4); } });
// A slab: its top, its two long edges and its ends, `thick` deep.
const slab = (f, at, top, w, thick, m, parent, step = .8) => { sheet(f.on, f.off, step, d => [at(d, -w, top(d) - .003), at(d, w, top(d) - .003)], m, parent); sheet(f.on, f.off, step, d => [at(d, -w, top(d) - thick), at(d, w, top(d) - thick)], m, parent); for (const s of [-1, 1]) sheet(f.on, f.off, step, d => [at(d, s * w, top(d)), at(d, s * w, top(d) - thick)], m, parent); for (const d of [f.on, f.off]) sheet(-w, w, w * 2, x => [at(d, x, top(d)), at(d, x, top(d) - thick)], m, parent); };
// A little snow left along both edges, where nobody has slid yet.
const rime = (f, at, top, w, parent, wide = .07) => { for (const s of [-1, 1]) sheet(f.on, f.off, .8, d => [at(d, s * w, top(d) + .004), at(d, s * (w - wide * (.6 + .4 * Math.sin(d * 2.3 + s))), top(d) + .004)], SNOW(), parent); };
const skirt = (f, at, top, floor, w, m, parent) => { const low = (d, x) => Math.min(top(d) - .1, floor(d, x)) - .3; for (let a = f.on; a < f.off - .05; a += 2) { const b = Math.min(f.off, a + 2); for (const s of [-1, 1]) sheet(a, b, .5, d => [at(d, s * w, top(d) - .05), at(d, s * w, low(d, s * w))], m, parent); } for (const d of [f.on, f.off]) sheet(-w, w, w * 2, x => [at(d, x, top(d) - .05), at(d, x, low(d, x))], m, parent); };
const DRAW = {
  step(f, at, top, floor, parent) { const w = f.w / 2; skirt(f, at, top, floor, w - .03, stone(), parent); slab(f, at, top, w, .09, paint('#c4beb2'), parent); rime(f, at, top, w, parent); },
  bench(f, at, top, floor, parent) {
    const w = f.w / 2, m = paint(f.colour, { shininess: 24 }), n = Math.max(2, Math.round(f.w / .2)), l = f.w / n; for (let i = 0; i < n; i++) { const a = -w + i * l + .012, b = a + l - .024; sheet(f.on, f.off, 1, d => [at(d, a, top(d) - .003), at(d, b, top(d) - .003)], m, parent); }
    for (const s of [-1, 1]) sheet(f.on, f.off, 1, d => [at(d, s * w, top(d)), at(d, s * w, top(d) - .08)], m, parent); for (const d of [f.on, f.off]) sheet(-w, w, w * 2, x => [at(d, x, top(d)), at(d, x, top(d) - .08)], m, parent);
    const dark = paint('#3a2618'); for (let d = f.on + .35; d < f.off; d += 1.5) for (const s of [-1, 1]) pole(at(d, s * (w - .09), top(d) - .04), at(d, s * (w - .05), floor(d, s * w) - .2), .05, dark, parent, .05, 6); rime(f, at, top, w, parent, .05);
  },
  sill(f, at, top, floor, parent) {
    const w = f.w / 2, box = f.colour === '#2f5a46'; slab(f, at, top, w, box ? .24 : .1, paint(box ? f.colour : '#c4beb2'), parent); rime(f, at, top, w, parent, .05);
    for (let d = f.on + .5; d < f.off; d += 1.25) { if (top(d) - floor(d, 0) > .7) for (const s of [-1, 1]) pole(at(d, s * w * .7, top(d) - .08), at(d, 0, top(d) - .42), .035, paint('#6f6a62'), parent, .035, 5); if (box) for (const s of [-1, 1]) for (const k of [0, .4]) { const b = new THREE.Mesh(new THREE.SphereGeometry(.05, 6, 5), paint('#c4392b')); b.position.copy(at(d + k, s * (w + .02), top(d) - .08)); parent.add(b); } }
  },
  balcony(f, at, top, floor, parent) {
    const w = f.w / 2, m = paint('#7a5434'), dark = paint(f.colour), n = Math.round((f.off - f.on) / .28), l = (f.off - f.on) / n; for (let i = 0; i < n; i++) sheet(f.on + i * l + .01, f.on + (i + 1) * l - .01, l, d => [at(d, -w, top(d) - .003), at(d, w, top(d) - .003)], m, parent);
    slab(f, at, d => top(d) - .02, w, .16, dark, parent); rime(f, at, top, w, parent);
    for (let d = f.on + .4; d < f.off; d += 2.3) for (const s of [-1, 1]) { pole(at(d, s * (w - .1), top(d) - .15), at(d, s * (w - .1), floor(d, s * w) - .3), .06, dark, parent, .06, 6); pole(at(d, s * (w - .1), top(d) - .6), at(Math.min(f.off, d + .5), s * (w - .1), top(d) - .15), .04, dark, parent, .04, 5); }
    for (const s of [-1, 1]) sheet(f.on, f.off, .25, d => [at(d, s * (w + .01), top(d) - .16), at(d, s * (w + .01), top(d) - .3 - .07 * Math.abs(Math.sin(d * 6)))], paint('#a8322a'), parent);
  },
  awning(f, at, top, floor, parent) {
    const w = f.w / 2, n = Math.round((f.off - f.on) / .5), l = (f.off - f.on) / n; for (let i = 0; i < n; i++) { const m = paint(i % 2 ? '#f3ead6' : f.colour, { shininess: 4 }), a = f.on + i * l, b = a + l; sheet(a, b, l, d => [at(d, -w, top(d) - .003), at(d, w, top(d) - .003)], m, parent); for (const s of [-1, 1]) sheet(a, b, l / 4, d => [at(d, s * w, top(d)), at(d, s * w, top(d) - .26 - .09 * Math.sin((d - a) / l * Math.PI))], m, parent); }
    const steel = paint('#2b333d', { shininess: 60 }); for (const s of [-1, 1]) { pole(at(f.on, s * w, top(f.on)), at(f.off, s * w, top(f.off)), .028, steel, parent); for (const d of [f.on + .1, f.off - .1]) pole(at(d, s * w, top(d)), at(d, s * w, floor(d, s * w) - .3), .04, steel, parent); } rime(f, at, top, w, parent);
  },
  logs(f, at, top, floor, parent) {
    const w = f.w / 2, bark = [paint('#5f422b'), paint('#6e4d33'), paint('#523824')], ends = print('logends', 512, 128, (x, W, H) => { x.fillStyle = '#2a1a10'; x.fillRect(0, 0, W, H); for (let r = 0; r < 4; r++) for (let i = -1; i < 17; i++) { const X = (i + r % 2 / 2 + .5) * W / 16, Y = (r + .5) * H / 4; x.fillStyle = ['#c79a66', '#b98a58', '#d3aa78'][(i + r * 2 + 3) % 3]; x.beginPath(); x.arc(X, Y, 14, 0, 7); x.fill(); x.strokeStyle = 'rgba(90,54,26,.7)'; x.lineWidth = 2; for (const q of [5, 9]) { x.beginPath(); x.arc(X, Y, q, 0, 7); x.stroke(); } } });
    skirt(f, at, top, floor, w, ends, parent); for (let d = f.on + .1, i = 0; d < f.off; d += .21, i++) pole(at(d, -w - .03, top(d) - .095), at(d, w + .03, top(d) - .095), .1, bark[i % 3], parent, .1, 7);
  },
  bar(f, at, top, floor, parent) { const w = f.w / 2, m = print('barfront', 256, 128, (x, W, H) => { x.fillStyle = '#4a2f1c'; x.fillRect(0, 0, W, H); for (let i = 0; i < 4; i++) { x.fillStyle = '#6e4a2e'; x.fillRect(i * W / 4 + 8, 22, W / 4 - 16, H - 40); x.fillStyle = '#5b3a26'; x.fillRect(i * W / 4 + 16, 32, W / 4 - 32, H - 60); } }); skirt(f, at, top, floor, w - .08, m, parent); slab(f, at, top, w, .1, paint('#8a5a34', { shininess: 90, specular: '#c9a070' }), parent);
    pole(at(f.on, -w - .05, floor(f.on, -w) + .25), at(f.off, -w - .05, floor(f.off, -w) + .25), .03, paint('#d8a21b', { shininess: 90 }), parent); }
};
export const drawTownThing = (f, at, top, floor, parent) => { if (!DRAW[f.look]) return false; DRAW[f.look](f, at, top, floor, parent); return true; };
