/* What the room inside a lodge looks like, and the door you go in by. inside.js says what stands where; this draws it with the same scanned boards and
   stone as the outside (scans.js). A room is only made when you come near its door, a little at a time, and only drawn from close by.
   Nothing in here is lit while you play: how much every lamp, the fire and the windows give each corner is worked out once, when the room is made. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { RICH } from './rich.js';
import { SURFACES, slot } from './scans.js';
import { STYLES } from './village.js';
import { flameMat, pierced, pour } from './villageview.js';
import { ART, FREE, rackCard } from './shopview.js';
import { DOOR, KIT, bay, frontGap, panes, roomsOf } from './inside.js';
const pi = Math.PI, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), WARM = '#ffcf90', IRON = '#23262b', STEEL = '#a9b0b8', SHOW = 38, MAKE = 60;
const roll = (i, k = 0) => { const n = Math.sin(i * 127.1 + k * 311.7 + 4.2) * 43758.5453; return n - Math.floor(n); }, pick = (l, i) => l[Math.floor(roll(i, 5) * l.length)];

/* ---------- light and materials ---------- */
// day: the light that comes in by the windows at this hour. lamps: how bright the lamps look next to it.
const HOUR = { day: { value: new THREE.Color(1, 1, 1) }, lamps_: { value: 1 } };
let skins = null;
function skin() {
  if (skins) return skins;
  const make = kind => { const own = SURFACES[kind], m = new THREE.MeshBasicMaterial({ vertexColors: true });
    m.onBeforeCompile = s => { Object.assign(s.uniforms, HOUR, own ? slot(kind) : {});
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 lamp;varying vec4 vLamp;varying vec2 vWall;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLamp=lamp*vec4(2.,2.,2.,2.);vWall=uv;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vLamp;varying vec2 vWall;uniform vec3 day;uniform float lamps_;${own ? 'uniform sampler2D scan,relief;uniform float here;' : ''}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\n${own ? `vec2 st=vWall*vec2(1.,-1.)/${own.toFixed(2)};vec3 r_=texture2D(relief,st).xyz;diffuseColor.rgb*=texture2D(scan,st).rgb*2.*mix(1.,.55+.55*r_.z+.35*(r_.x+r_.y-1.),here);` : ''}
          diffuseColor.rgb*=vLamp.rgb*lamps_+vLamp.a*day;`); };
    m.customProgramCacheKey = () => 'indoors ' + kind; return m; };
  skins = Object.fromEntries(['wood', 'clap', 'log', 'stone', 'deck', 'plain'].map(k => [k, make(k)])); skins.beam = skins.wood; skins.lit = new THREE.MeshBasicMaterial({ vertexColors: true }); return skins;
}
const clear = new THREE.MeshBasicMaterial({ color: '#c4d8ea', transparent: true, opacity: .13, depthWrite: false, side: THREE.DoubleSide });

/* ---------- shapes ---------- */
// A cushion: a box with soft edges.
const pad = (w, h, d, soft = .32) => { const g = new THREE.SphereGeometry(1, 14, 10).toNonIndexed(), p = g.attributes.position, f = v => Math.sign(v) * Math.abs(v) ** soft; for (let i = 0; i < p.count; i++) p.setXYZ(i, f(p.getX(i)) * w / 2, f(p.getY(i)) * h / 2, f(p.getZ(i)) * d / 2); g.computeVertexNormals(); return { p: p.array, n: g.attributes.normal.array }; };
// A flat sheet, as a floor or as a ceiling.
const lay = (g, up) => { const p = [], n = []; for (let i = 0; i < g.p.length; i += 3) { p.push(g.p[i], 0, up ? -g.p[i + 1] : g.p[i + 1]); n.push(0, up ? 1 : -1, 0); } return { p, n }; };
const card = (w, h, draw, px = 512) => { const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); draw(c.getContext('2d'), c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t })); m.sign = t; return m; };
const words = (x, text, at, y, size, most = 1e9, w = 700) => { do x.font = `${w} ${size}px Saira, system-ui, sans-serif`; while (x.measureText(text).width > most && (size -= 2) > 8); x.fillText(text, at, y); };
const nameplate = (text, sub, back = '#1c2433', ink = '#ffffff') => (x, W, H) => { x.fillStyle = back; x.fillRect(0, 0, W, H); x.strokeStyle = ink; x.globalAlpha = .5; x.lineWidth = 4; x.strokeRect(10, 10, W - 20, H - 20); x.globalAlpha = 1; x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'; words(x, text, W / 2, H * (sub ? .4 : .54), H * (sub ? .42 : .6), W - 60); if (sub) words(x, sub, W / 2, H * .77, H * .2, W - 60, 500); };
const menu = food => (x, W, H) => { x.fillStyle = '#1e2422'; x.fillRect(0, 0, W, H); x.fillStyle = '#f3ecd8'; x.textBaseline = 'middle'; x.textAlign = 'center'; words(x, 'HOT FOOD', W / 2, H * .15, H * .15); x.textAlign = 'left'; const rows = [[food[0].toUpperCase() + food.slice(1).toLowerCase(), ''], ['Hot chocolate', 'free'], ['Soup of the day', ''], ['Apple cake', '']]; rows.forEach(([a, b], i) => { const y = H * (.36 + i * .17); x.fillStyle = i ? '#d9d3c2' : '#ffd36b'; words(x, a, W * .08, y, H * .105, W * .6, 500); if (b) { x.textAlign = 'right'; words(x, b, W * .92, y, H * .1, 200, 500); x.textAlign = 'left'; } }); };
// A trail map in the way of the painted ones: one big hill, its trails and lifts, and a key.
const trailmap = name => (x, W, H) => {
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#8fc4ea'); g.addColorStop(1, '#e9f4fb'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const top = [[0, .62], [.14, .4], [.26, .47], [.45, .14], [.6, .32], [.72, .22], [.88, .46], [1, .4]]; x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(0, H); top.forEach(([a, b]) => x.lineTo(a * W, b * H)); x.lineTo(W, H); x.fill();
  for (let i = 0; i < 260; i++) { const a = roll(i, 1), b = .5 + .45 * roll(i, 2); x.fillStyle = roll(i, 3) < .5 ? '#2f5b47' : '#3f7059'; x.beginPath(); x.moveTo(a * W, b * H - 13); x.lineTo(a * W + 5, b * H); x.lineTo(a * W - 5, b * H); x.fill(); }
  ['#2f9e44', '#1c6fd0', '#17191d', '#1c6fd0', '#2f9e44', '#17191d'].forEach((c, i) => { x.strokeStyle = c; x.lineWidth = 6; x.beginPath(); const from = i < 3 ? [.45, .16] : [.72, .24]; x.moveTo(from[0] * W, from[1] * H); let a = from[0]; for (let k = 1; k <= 6; k++) { const y = from[1] + (.93 - from[1]) * k / 6; a += (i % 3 - 1) * .035 + (roll(i, k) - .5) * .08; x.quadraticCurveTo((a + .02 * (k % 2 ? 1 : -1)) * W, (y - .05) * H, a * W, y * H); } x.stroke(); });
  x.strokeStyle = '#c8372a'; x.lineWidth = 3; for (const [a, b, c, d] of [[.36, .9, .44, .17], [.8, .9, .72, .25]]) { x.beginPath(); x.moveTo(a * W, b * H); x.lineTo(c * W, d * H); x.stroke(); }
  x.fillStyle = '#173a8f'; x.fillRect(0, 0, W, H * .1); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; words(x, name + ' TRAIL MAP', W / 2, H * .053, H * .062, W - 40); x.strokeStyle = '#4a2f1e'; x.lineWidth = 14; x.strokeRect(0, 0, W, H);
};

/* ---------- one room ---------- */
function* build(r, group, flame) {
  const { S, p } = r, style = STYLES[r.b.style], F = S.floor, suns = [], flames = [], dark = parseInt(style.trim.slice(1, 3), 16) < 128, trim = dark ? style.trim : '#6d4a30', timber = '#8a5f3d', cards = [];
  const boxes = r.pieces.flatMap(q => { const k = KIT[q.kind](q).size; return k ? [[q.x, q.z, k[0] / 2, k[1] / 2, Math.cos(q.turn), Math.sin(q.turn)]] : []; });
  // Daylight at a corner, and how open it is there: darker by the skirting, in the corners and under the furniture.
  const light = (x, y, z, nx, ny, nz) => {
    let day = .07 + .05 * ny; for (const [a, b, c, u, w, size] of suns) { const dx = a - x, dy = b - y, dz = c - z, d = Math.hypot(dx, dy, dz) + .01, on = (dx * nx + dy * ny + dz * nz) / d, out = (dx * u + dz * w) / d; if (on > -.2 && out > 0) day += size * (.2 + on) * out / (d * d + 1.6) * .36; }
    let k = 1; const h = y - F, side = Math.abs(ny) < .6; if (side) k *= .58 + .42 * clamp(h / .55); if (ny < -.6 && h < 2.4) k *= .5; if (Math.abs(nx) < .7) k *= .66 + .34 * clamp((S.X - Math.abs(x)) / .7); if (Math.abs(nz) < .7 && z < 0) k *= .66 + .34 * clamp((S.Z + z) / .7); if (S.high - y < .8 && side) k *= .75 + .25 * clamp((S.high - y) / .8);
    if (ny > .7 && h < .06) for (const [a, b, w, d, c, s] of boxes) { const e = x - a, f = z - b, u = Math.max(Math.abs(e * c - f * s) - w, Math.abs(e * s + f * c) - d); if (u < .5) k *= .5 + .5 * clamp((u + .12) / .6); }
    return [day * k / 2, k];
  };
  const P = pour(light), { box, rod, ball, cone, at, dot, lamp, sheet } = P, soft = (col, w, h, d, x, y, z, turn = 0, s) => at(x, y, z, turn, () => sheet('plain', pad(w, h, d, s), col));
  const hang = (m, x, y, z, turn = 0) => { m.position.copy(P.spot(x, y, z)); m.rotation.y = turn; cards.push(m); }; let facing = 0;
  const wood = (c, ...a) => box('wood', c, ...a), glow = (x, y, z, size = .09) => dot(new THREE.Color(WARM).multiplyScalar(1.5), size, x, y, z);

  /* ---------- walls, floor and ceiling ---------- */
  const inner = { wood: '#b58a62', clap: '#d9cdb6', log: '#a67d57' }[style.wall], glassAt = [], T = .3;
  // One wall, `D` metres out along `turn`, with its windows and the wood that lines them.
  const wall = (W, D, turn, list, holes = [], y0 = F, y1 = S.high) => at(0, 0, 0, turn, () => {
    const cut = [...list.map(q => [-q.x - q.w / 2, -q.x + q.w / 2, q.y - q.h / 2, q.y + q.h / 2]), ...holes]; at(0, 0, D, pi, () => sheet(style.wall, pierced(W, y0, y1, cut, 1.05, [[-W / 2 + .35, W / 2 - .35], [y0 + .3, y0 + .8, y1 - .5]]), inner));
    for (const q of list) { const z = D + T / 2 - .01, c = P.spot(q.x, q.y, D); suns.push([c.x, c.y, c.z, Math.sin(turn), Math.cos(turn), q.w * q.h * 1.15]);
      for (const k of [-1, 1]) box('beam', trim, .07, q.h + .14, T + .06, q.x + k * (q.w / 2 + .03), q.y, z); box('beam', trim, q.w + .2, .07, T + .06, q.x, q.y + q.h / 2 + .03, z); box('beam', trim, q.w + .3, .06, T + .22, q.x, q.y - q.h / 2 - .03, z - .06); }
    box('beam', trim, W, .16, .04, 0, y0 + .08, D - .02); });
  const rows = p.store ? 0 : Math.min(p.floors, 2), side = 2 * S.Z, long = 2 * S.X; P.foot = 0;
  wall(long, S.Z, pi, panes(p.w, rows)); wall(side, S.X, pi / 2, panes(p.d, rows)); wall(side, S.X, -pi / 2, panes(p.d, rows));
  if (S.big) {
    const D = S.door - .16; wall(long, S.Z, 0, panes(p.w, rows, true, frontGap(p)), [[-S.G, S.G, F, S.high]]); wall(2 * S.G, D, 0, bay(p).filter(q => q.k < 2), [[-DOOR.out, DOOR.out, F, S.top]]);
    for (const k of [-1, 1]) at(k * S.G, 0, (S.Z + D) / 2, -k * pi / 2, () => sheet(style.wall, pierced(D - S.Z, F, S.high), inner));
    box('beam', trim, 2 * S.G + .5, .42, .3, 0, S.high - .2, S.Z); for (const k of [-1, 1]) box('beam', trim, .34, S.high - F, .34, k * (S.G + .05), (S.high + F) / 2, S.Z);
    at(0, F + .015, (S.Z + D) / 2, 0, () => sheet('wood', lay(pierced(2 * S.G, -(D - S.Z) / 2, (D - S.Z) / 2, [], .5), true), '#8d6847')); at(0, S.high, (S.Z + D) / 2, 0, () => sheet('wood', lay(pierced(2 * S.G, -(D - S.Z) / 2, (D - S.Z) / 2), false), '#a98158'));
  } else wall(long, S.Z, 0, panes(p.w, 1, true, frontGap(p)), [[-DOOR.out, DOOR.out, F, S.top]]);
  suns.push([0, 1.7, S.door, 0, 1, 3]);
  at(0, F + .015, 0, 0, () => sheet('wood', lay(pierced(long, -S.Z, S.Z, [], .5), true), '#8d6847')); at(0, S.high, 0, 0, () => sheet('wood', lay(pierced(long, -S.Z, S.Z, [], 1.7), false), '#a98158'));
  for (let i = 0, n = Math.max(2, Math.round(long / 3.6)); i <= n; i++) { const x = -S.X + long * i / n; box('beam', timber, .26, S.big ? .42 : .24, side, x, S.high - (S.big ? .2 : .12), 0); if (S.big) for (const k of [-1, 1]) { box('beam', timber, .22, S.high - F, .22, x, (S.high + F) / 2, k * (S.Z - .08)); box('beam', timber, .18, 1.5, .18, x, S.high - .75, k * (S.Z - .55), 0, k * .8); } }
  if (S.big) box('beam', timber, long, .4, .3, 0, S.high - .55, 0);
  // The door frame, a mat, and the way out.
  at(0, 0, S.door - (S.big ? .16 : .3), 0, () => { for (const k of [-1, 1]) box('beam', trim, .16, S.top - F, .2, k * (DOOR.out + .06), (S.top + F) / 2, 0); box('beam', trim, 2.4, .18, .2, 0, S.top + .07, 0); });
  box('plain', '#2c2f33', 1.9, .02, 1, 0, F + .03, S.door - .95); yield;

  /* ---------- furniture ---------- */
  const CLOTH = ['#7b3527', '#2f4a5c', '#4c5b3d', '#8a6a3c'], JACKET = ['#d6452b', '#1f5fbf', '#f0b429', '#2c8c6a', '#e9e4d8', '#7c4fb0', '#22262e'], sofa = pick(CLOTH, p.u + p.w);
  const mug = (x, y, z, c = '#f2efe6') => { rod('plain', c, .042, .095, x, y + .048, z); rod('plain', '#4a2c1a', .036, .004, x, y + .096, z); }, plate = (x, y, z, i) => { rod('plain', '#f4f1e8', .12, .016, x, y + .01, z); ball('plain', pick(['#c98a3d', '#b8552d', '#d9b25a', '#7f9a4a'], i), .07, .035, .06, x, y + .03, z); };
  const jacket = (x, y, z, c, turn = 0) => at(x, y, z, turn, () => { soft(c, .5, .72, .2, 0, -.36, .1, 0, .5); for (const k of [-1, 1]) at(k * .27, -.38, .1, 0, () => sheet('plain', pad(.14, .66, .15, .6), c)); ball('plain', '#1d2025', .1, .07, .08, 0, -.02, .1); });
  const ski = (x, y, z, i, lean = -.12) => { const c = pick(['#d8462f', '#1d5fb8', '#efb52b', '#23a36b', '#e8ebee', '#20252c', '#8e44ad', '#f07aa8'], i); if (roll(i, 9) < .3) { box('plain', c, .27, 1.5, .03, x, y + .78, z, 0, lean); for (const k of [.55, 1.02]) box('plain', '#15181c', .2, .12, .08, x, y + k, z + .04, 0, lean); } else for (const k of [-.06, .06]) { box('plain', c, .1, 1.72, .025, x + k, y + .88, z, 0, lean); box('plain', '#15181c', .07, .3, .07, x + k, y + .85, z + .035, 0, lean); } };
  const pendant = (x, y, z, col = '#2b3a33', reach = 4.4, k = .85) => { rod('plain', '#17191c', .008, S.high - y - .1, x, (S.high + y + .1) / 2, z); cone('plain', col, .23, .2, x, y + .06, z, 12); glow(x, y - .05, z, .075); lamp(x, y - .15, z, reach, WARM, k); };
  // A wheel of bulbs on chains.
  const wheel = (x, z, y = 4) => { const R = .95, n = 10; for (let i = 0; i < n; i++) { const a = i / n * 2 * pi, b = (i + 1) / n * 2 * pi; at(x + Math.sin((a + b) / 2) * R * .95, y, z + Math.cos((a + b) / 2) * R * .95, (a + b) / 2, () => box('beam', '#5b3d28', .62, .1, .1, 0, 0, 0)); const X = x + Math.sin(a) * R, Z = z + Math.cos(a) * R; rod('plain', '#efe3c4', .025, .12, X, y + .1, Z); glow(X, y + .21, Z, .055); } for (let i = 0; i < 3; i++) at(x, y, z, i * pi / 3, () => box('beam', '#5b3d28', 1.8, .06, .07, 0, 0, 0)); rod('plain', '#17191c', .012, S.high - y, x, (S.high + y) / 2, z); lamp(x, y + .1, z, 9.5, WARM, .95); };
  const DRAW = {
    hearth(q) {
      const big = q.w > 2, w = q.w, d = q.d, top = S.high - F, open = big ? 1.5 : 1, tall = big ? 1.15 : .85, z = d / 2, s = style.stone, col = (a, b, c, ...o) => box('stone', s, a, b, c, ...o); col(w + .1, .26, d + .7, 0, F + .13, .3); // the slab you warm your feet on
      const pier = (w - open) / 2; for (const k of [-1, 1]) col(pier, tall + .3, d, k * (open + pier) / 2, F + .26 + (tall + .3) / 2, 0); col(w, .55, d, 0, F + .56 + tall + .02, 0); col(w * .8, top - tall - .85, d * .84, 0, F + (top + tall + .85) / 2, 0);
      box('plain', '#1a1411', open, tall + .3, .05, 0, F + .26 + tall / 2, z - (big ? .36 : .27)); box('beam', '#6b4529', w + .35, .17, .42, 0, F + tall + .9, z + .08); // the mantelpiece
      for (const [a, b] of [[-.22, .1], [.2, -.12], [0, .02]]) rod('beam', '#3a2618', .075, open * .62, a * .5, F + .36 + Math.abs(a) * .1 + (a ? 0 : .13), z - .14, b, 0, pi / 2); box('plain', '#ff7a2a', open * .5, .02, .18, 0, F + .285, z - .15);
      const c = P.spot(0, F + .3, z - .12); flames.push([c.x, c.y, c.z, facing + q.turn, open * .8, tall * .95]); lamp(0, F + .8, z + .45, big ? 7.5 : 5, '#ff9a4e', 1.5); lamp(0, F + .5, z - .02, 1.5, '#ff7a30', 2.2);
      for (const k of [-1, 1]) box('plain', k > 0 ? '#c8372a' : '#e0a326', .085, big ? 1.9 : 1.5, .02, 0, F + tall + (big ? 2.05 : 1.65), d * .42 + .05, 0, 0, k * .5); // old skis, crossed
      for (const [i, x] of [-.42, .3, .44].entries()) i ? mug(x * w, F + tall + .985, z + .08, i > 1 ? '#c8372d' : '#2d5fa8') : (rod('plain', '#7c5a2c', .09, .2, x * w, F + tall + 1.08, z + .08), glow(x * w, F + tall + 1.24, z + .08, .04));
      at(w / 2 + .4, F, z - .1, .2, () => { for (let i = 0; i < 9; i++) rod('beam', '#7c5637', .075, .44, (i % 3 - 1) * .16 + (i > 5 ? .02 : 0), .09 + (i / 3 | 0) * .14, 0, 0, pi / 2); });
      if (big) { const g = pick(['#6d2f27', '#2f4657', '#5a4a30'], p.w); at(0, F + .02, z + 2.05, 0, () => { box('plain', g, 3.6, .02, 2.3, 0, 0, 0); box('plain', '#d8c7a0', 3.3, .022, 2, 0, .001, 0); box('plain', g, 3.1, .024, 1.8, 0, .002, 0); for (let i = -2; i < 3; i++) box('plain', '#d8c7a0', .24, .026, .24, i * .6, .003, 0, pi / 4); }); wood('#6a4830', 1.05, .07, .55, 0, F + .42, z + 1.72); for (const a of [-.45, .45]) for (const b of [-.2, .2]) box('beam', '#5b3d28', .07, .38, .07, a, F + .2, z + 1.72 + b); mug(-.25, F + .455, z + 1.65); mug(.3, F + .455, z + 1.8, '#39424f'); }
    },
    sofa(q) { const w = q.n * .68; soft(sofa, w + .46, .34, .88, 0, F + .22, 0); soft(sofa, w + .46, .72, .26, 0, F + .5, -.36); for (const k of [-1, 1]) soft(sofa, .24, .56, .88, k * (w / 2 + .14), F + .34, 0); const pale = new THREE.Color(sofa).lerp(new THREE.Color('#d9b48a'), .22); for (let i = 0; i < q.n; i++) { soft(pale, .66, .17, .64, (i - (q.n - 1) / 2) * .68, F + .39, .08, 0, .4); soft(pale, .62, .42, .18, (i - (q.n - 1) / 2) * .68, F + .66, -.2, 0, .45); } soft('#d8b25a', .4, .38, .14, w / 2 - .12, F + .66, -.04, -.5, .55); },
    chair() { soft(sofa, .9, .34, .86, 0, F + .22, 0); soft(sofa, .9, .78, .26, 0, F + .54, -.35); for (const k of [-1, 1]) soft(sofa, .2, .54, .82, k * .36, F + .33, 0); soft('#b9925f', .54, .16, .6, 0, F + .4, .07, 0, .4); },
    table(q) {
      const w = q.long, y = F + .74; wood('#a97a4c', w, .07, .84, 0, y, 0); for (const k of [-1, 1]) { box('beam', '#6b472c', .09, .72, .09, k * (w / 2 - .28), F + .36, .22, 0, .3); box('beam', '#6b472c', .09, .72, .09, k * (w / 2 - .28), F + .36, -.22, 0, -.3); wood('#9a6d43', w, .055, .32, 0, F + .43, k * .74); for (const e of [-1, 1]) box('beam', '#6b472c', .07, .4, .24, e * (w / 2 - .3), F + .2, k * .74); }
      for (let i = 0; i < q.n; i++) { const n = q.n / 2, x = (i % n - (n - 1) / 2) * .72, k = i < n ? 1 : -1, a = i * 7 + q.x * 3 + q.z; if (roll(a) < .7) plate(x, y + .035, k * .24, a); if (roll(a, 2) < .7) mug(x + .2, y + .035, k * .2, pick(['#f2f0ea', '#c8372d', '#2d5fa8', '#39424f'], a)); } rod('plain', '#b8322a', .03, .16, .06, y + .115, 0); rod('plain', '#e2b13c', .03, .15, -.04, y + .11, .02); box('plain', '#ddd6c6', .1, .11, .07, .2, y + .09, 0);
      if (S.big && q.z > 2) pendant(0, 2.75, 0, '#7a2f24', 4, .7); if (!S.big) pendant(0, 2.45, 0, '#7a2f24', 4, .8);
    },
    kitchen(q) {
      const w = q.long, d = q.deep, z = d / 2 - .32, y = F + 1.02, back = -d / 2; wood('#96683f', w, 1, .5, 0, F + .5, z - .04); for (let i = 0; i <= Math.round(w / .9); i++) box('beam', trim, .06, 1, .54, -w / 2 + i * w / Math.round(w / .9), F + .5, z - .04); box('plain', '#d9d2c4', w + .1, .07, .68, 0, y, z);
      // The till, the cake case, trays and a stack of cups.
      const till = w / 2 - 1.1; box('plain', '#23272d', .34, .1, .3, till + .5, y + .08, z); box('plain', '#30363e', .36, .26, .04, till + .5, y + .28, z + .02, 0, -.35); box('plain', '#7fb4d6', .3, .2, .01, till + .5, y + .285, z - .005, 0, -.35); const c = Math.min(1.7, w * .3), cx = till - 1 - c / 2; box('plain', '#efe9da', c, .05, .46, cx, y + .06, z); box('plain', '#cfd6dc', c, .03, .4, cx, y + .5, z - .02); for (const k of [-1, 1]) box('plain', '#8d96a1', .03, .46, .44, cx + k * c / 2, y + .28, z);
      for (let i = 0; i < 8; i++) { const a = cx + ((i % 4) - 1.5) * c / 4.6; ball('plain', pick(['#c98a3d', '#7a4a2a', '#e8c98a', '#b8552d'], i + w), .085, .05, .075, a, y + .13, z + (i > 3 ? -.1 : .1)); } for (let i = 0; i < 6; i++) rod('plain', '#f2f0ea', .042, .1, -w / 2 + .3 + (i % 3) * .1, y + .085 + (i > 2 ? .1 : 0), z - .05);
      // Stoves and pots along the back, a hood over them, and shelves of plates.
      wood('#8a5f3b', w, .06, .3, 0, F + 2.05, back + .16); const n = Math.max(2, Math.floor(w / 1.3)); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w / n, W = w / n - .06, stove = i % 3 === 1; box('plain', STEEL, W, .92, .68, x, F + .46, back + .36); box('plain', stove ? '#1a1c1f' : '#c9ced4', W, .04, .7, x, F + .94, back + .36);
        if (stove) { box('plain', '#17191c', W * .72, .38, .02, x, F + .45, back + .71); box('plain', '#ff9d45', W * .6, .16, .024, x, F + .45, back + .712); rod('plain', '#7c848d', .035, W * .7, x, F + .72, back + .74, 0, 0, pi / 2); rod('plain', '#8f979f', .17, .26, x - .22, F + 1.09, back + .34); rod('plain', '#b5552d', .15, .02, x - .22, F + 1.215, back + .34); rod('plain', '#2b2e33', .16, .06, x + .24, F + .99, back + .42); rod('plain', '#2b2e33', .018, .34, x + .24, F + 1, back + .7, 0, pi / 2); }
        else { for (let k = 0; k < 4; k++) rod('plain', '#f0ece0', .13, .02, x - .2, F + .97 + k * .024, back + .3); box('plain', '#b98a58', .4, .03, .26, x + .24, F + .975, back + .4, .2); ball('plain', pick(['#c8372a', '#5f8f3d', '#e2a23a'], i), .06, .055, .06, x + .2, F + 1.04, back + .38); } for (let k = 0; k < 5; k++) rod('plain', pick(['#f2f0ea', '#c8372d', '#2d5fa8', '#e2b13c'], i * 5 + k), .05, .12, x + (k - 2) * .16, F + 2.14, back + .16); }
      if (S.big) { box('plain', STEEL, 1.5, .5, .8, 0, F + 2.75, back + .42); box('plain', STEEL, .5, S.high - F - 3, .4, 0, (S.high + F + 3) / 2, back + .3); hang(card(Math.min(2.6, w * .4), 1.3, menu(q.food)), w * .28, F + 3, back + .09); hang(card(Math.min(2.4, w * .36), .6, nameplate(q.food, '', '#c8452f')), -w * .3, F + 3.1, back + .09); } else hang(card(1.3, .65, menu(q.food)), 0, F + 2.55, back + .06);
      for (let i = 0, m = Math.max(2, Math.round(w / 2)); i < m; i++) pendant((i - (m - 1) / 2) * w / m, S.big ? 2.9 : 2.5, z, '#c9a24a', 3.6, .75); lamp(0, F + 2.2, back + .8, 3.4, '#fff0d8', .8);
    },
    bar(q) {
      const w = q.long, z = .5, y = F + 1.08; wood('#5f3f2a', w, 1.05, .46, 0, F + .52, z); box('plain', '#3a2618', w + .12, .07, .62, 0, y, z + .03); rod('plain', '#b08a45', .022, w, 0, F + .2, z + .34, 0, 0, pi / 2);
      for (let i = 0; i < q.n; i++) { const x = (i - (q.n - 1) / 2) * .85; rod('plain', IRON, .025, .56, x, F + .3, 1.28); rod('plain', IRON, .19, .03, x, F + .03, 1.28); rod('plain', '#6d3326', .19, .07, x, F + .58, 1.28); if (roll(i, 4) < .7) mug(x + .15, y + .035, z + .12, pick(['#f2f0ea', '#2d5fa8', '#c8372d'], i)); }
      for (const [k, h] of [1.25, 1.75, 2.25].entries()) { wood('#7a5234', w * .9, .05, .26, 0, F + h, -.76); for (let i = 0; i < w * 4; i++) { const x = -w * .43 + i * w * .86 / (w * 4 - 1), c = pick(['#7a4a2a', '#c98a3d', '#8a2f3a', '#3f6b4a', '#d9c39a', '#4a6b8a'], i * 3 + k); if (roll(i, k) < .15) continue; k ? (rod('plain', c, .04, .2, x, F + h + .12, -.76), rod('plain', c, .016, .1, x, F + h + .26, -.76)) : rod('plain', pick(['#f2f0ea', '#c8372d', '#2d5fa8'], i), .045, .1, x, F + h + .075, -.76); } }
      box('plain', STEEL, .7, .44, .4, -w * .3, y + .26, z - .05); for (const k of [-.18, 0, .18]) rod('plain', '#2b2e33', .025, .12, -w * .3 + k, y + .14, z + .2); hang(card(3, .62, nameplate('COCOA BAR', '', '#5a2f22', '#ffe2b0')), 0, F + 2.95, -.82); for (const k of [-1.6, 0, 1.6]) pendant(k, 2.75, z, '#7a2f24', 3.6, .75); lamp(0, F + 2.6, -.4, 3, '#ffd9a0', .6);
    },
    shop(q) {
      const w = q.long, d = q.deep, z = d / 2 - .3, back = -d / 2, y = F + 1; wood('#7f5a3b', w - (S.big ? .9 : .1), .96, .5, S.big ? .1 : 0, F + .48, z - .02); box('plain', '#e3dccb', w - (S.big ? .8 : 0), .06, .62, S.big ? .1 : 0, y, z); const n = Math.floor(w / .36); for (let i = 0; i < n; i++) ski((i - (n - 1) / 2) * w / n, F + .06, back + .3, i * 3 + p.w, -.09); wood('#6b472c', w, .08, .14, 0, F + 1.25, back + .12); wood('#6b472c', w, .1, .5, 0, F + .05, back + .3);
      for (const [i, x] of [-.34, -.1, .3].entries()) { ball('plain', pick(['#1b1d21', '#f0f0ee', '#b8322a', '#2f5c8f'], i + p.w), .125, .11, .15, x * w, y + .12, z + .05); box('plain', '#4aa3df', .17, .07, .03, x * w, y + .13, z + .19); }
      if (S.big) { wood('#6b472c', w, .05, .34, 0, F + 2.15, back + .2); for (let i = 0; i < 6; i++) ball('plain', pick(JACKET, i * 5 + 2), .13, .12, .15, (i - 2.5) * w / 6.6, F + 2.29, back + .22); rod('plain', STEEL, .02, w * .92, 0, F + 3.55, back + .3, 0, 0, pi / 2); for (let i = 0; i < 7; i++) jacket((i - 3) * w / 7.4, F + 3.5, back + .2, pick(JACKET, i * 3 + p.w)); hang(card(2.7, .8, nameplate('SECOND CHAIR', 'Gear bought, sold and waxed by Sal', '#173a8f')), 0, F + 4.15, back + .1); for (const k of [-1.2, 1.2]) pendant(k, 2.9, z, '#173a8f', 4, .9); lamp(0, F + 3.4, back + 1.3, 4, '#fff0d8', 1); } else { hang(card(1.4, .45, nameplate('SECOND CHAIR', '', '#173a8f')), 0, F + 2.3, back + .06); lamp(0, F + 2.1, .2, 3.2, '#fff0d8', .9); }
    },
    tall() { rod('wood', '#a97a4c', .42, .06, 0, F + 1.06, 0); rod('plain', IRON, .04, 1, 0, F + .54, 0); rod('plain', IRON, .26, .04, 0, F + .04, 0); mug(.15, F + 1.09, .12); mug(-.18, F + 1.09, .05, '#2d5fa8'); },
    football(q) { box('wood', '#7a4a2a', 1.5, .3, .84, 0, F + .78, 0); box('plain', '#2f8a4a', 1.3, .01, .64, 0, F + .935, 0); for (const k of [-1, 1]) for (const e of [-1, 1]) box('beam', '#5b3d28', .09, .66, .09, k * .66, F + .33, e * .34); for (let i = 0; i < 6; i++) { const x = (i - 2.5) * .22; rod('plain', STEEL, .012, 1.24, x, F + 1, 0, 0, pi / 2); for (const k of [-.2, 0, .2]) { box('plain', i % 2 ? '#c8372a' : '#1f5fbf', .035, .13, .05, x, F + .99, k); } rod('plain', '#17191c', .025, .12, x, F + 1, (i % 2 ? 1 : -1) * .64, 0, pi / 2); } pendant(0, 2.5, 0, '#2b3a33', 3.6, .8); },
    bench() { wood('#9a6d43', 1.8, .06, .4, 0, F + .43, 0); for (const k of [-1, 1]) box('beam', '#6b472c', .08, .4, .34, k * .75, F + .2, 0); for (let i = 0; i < 4; i++) at((i - 1.5) * .4, F, .02, .1 * (i % 2), () => { for (const k of [-.07, .07]) { box('plain', pick(['#24272d', '#e8e8e6', '#c23b2c'], i), .1, .28, .14, k, .16, 0); box('plain', '#17191c', .1, .08, .28, k, .05, .05); } }); wood('#6b472c', 1.9, .12, .04, 0, F + 1.85, -.26); for (let i = 0; i < 5; i++) if (roll(i, 13) < .8) jacket((i - 2) * .38, F + 1.8, -.26, pick(JACKET, i * 7 + 1)); },
    // Yours: turned down, with a lamp by the pillow and your bag at the foot of it. Low, so it never comes between you and the camera.
    bunk() {
      for (const [x, h] of [[-1, 1.05], [1, .72]]) { for (const z of [-.44, .44]) box('beam', '#6b472c', .1, h, .1, x, F + h / 2, z); wood('#8a5f3b', .05, h - .35, .84, x, F + (h + .2) / 2, 0); }
      for (const z of [-.44, .44]) wood('#8a5f3b', 1.95, .18, .05, 0, F + .34, z); soft('#e9e4d8', 1.9, .2, .84, 0, F + .47, 0, 0, .25);
      soft('#b8402f', 1.3, .15, .92, .28, F + .58, 0, 0, .3); for (const x of [.05, .55]) soft('#f1e3c4', .1, .155, .925, x, F + .582, 0, 0, .3); soft('#efe9da', .26, .17, .9, -.42, F + .59, 0, 0, .35); soft('#f7f3ea', .4, .18, .62, -.72, F + .63, 0, 0, .5);
      wood('#6b472c', .3, .04, .4, -1.2, F + .74, -.2); glow(-1.2, F + .92, -.2, .06, 1); lamp(-1.1, F + 1, 0, 2.2, '#ffc27a', .9);
      soft('#2c6b5a', .34, .42, .24, .8, F + .22, .7, .3, .5); box('plain', '#17191c', .2, .04, .02, .84, F + .4, .82, .3);
    },
    shelf(q) { const w = q.long; for (const h of [.35, .95, 1.55, 2.15]) { wood('#7a5234', w, .05, .4, 0, F + h, -.04); for (let i = 0, n = Math.floor(w / .42); i < n; i++) { const x = (i - (n - 1) / 2) * w / n, k = i * 5 + h * 9; if (h < 1) for (const e of [-.07, .07]) { box('plain', pick(['#24272d', '#e8e8e6', '#c23b2c', '#39424f'], k), .1, .3, .14, x + e, F + h + .19, -.07); box('plain', '#17191c', .1, .08, .28, x + e, F + h + .07, 0); } else ball('plain', pick(['#1b1d21', '#f0f0ee', '#b8322a', '#2f5c8f', '#e0a326'], k), .13, .115, .155, x, F + h + .13, -.02); } } for (const k of [-1, 1]) box('beam', '#5b3d28', .07, 2.3, .42, k * w / 2, F + 1.15, -.04); lamp(0, F + 2.5, .7, 3, '#fff0d8', .6); },
    /* ---- Second Chair, the shop. What is for sale is a real thing you can take a closer look at (shopview.js); here are only the shelves. ---- */
    till(q) {
      const w = q.long, d = q.deep, z = d / 2 - .3, back = -d / 2, y = F + 1; wood('#7f5a3b', w, .96, .5, 0, F + .48, z - .02); for (let i = 0; i <= 6; i++) box('beam', '#5b3d28', .05, .96, .53, (i / 6 - .5) * w, F + .48, z - .02); box('plain', '#e3dccb', w + .12, .06, .66, 0, y, z);
      box('plain', '#23272d', .34, .1, .3, .45, y + .08, z); box('plain', '#30363e', .36, .26, .04, .45, y + .28, z + .02, 0, -.35); box('plain', '#7fb4d6', .3, .2, .01, .45, y + .285, z - .005, 0, -.35); mug(.95, y + .03, z - .1, '#c8372d'); rod('plain', '#b08a45', .05, .03, 1.25, y + .05, z + .1); ball('plain', '#d9b25a', .045, .03, .045, 1.25, y + .08, z + .1); // a till, a mug and a bell
      // The glass case with the phones, lit from inside.
      box('plain', '#efe9da', 1.02, .05, .46, -1.25, y + .055, z); for (const k of [-1, 1]) for (const e of [-1, 1]) box('plain', '#8d96a1', .025, .3, .025, -1.25 + k * .5, y + .2, z + e * .22); box('plain', '#cfd6dc', 1.04, .02, .04, -1.25, y + .35, z - .22); lamp(-1.25, y + .32, z, 1.1, '#fff6e4', 1.3);
      FREE.phones.forEach((c, i) => { const x = -1.25 + (i - 1) * .3; box('plain', '#d8cfba', .16, .03, .2, x, y + .095, z, 0, .35); i ? (box('plain', c, .085, .175, .014, x, y + .165, z + .03, 0, -.9), box('plain', '#7fc4ea', .074, .155, .004, x, y + .173, z + .035, 0, -.9)) : (box('plain', c, .09, .1, .025, x, y + .14, z + .03, 0, -.9), box('plain', c, .09, .1, .014, x, y + .2, z - .05, 0, -.25), box('plain', '#7fc4ea', .07, .07, .004, x, y + .203, z - .04, 0, -.25)); });
      // Behind Sal: the bench where boards are waxed, tins, tools on a board and boots.
      wood('#6b472c', w, .07, .5, 0, F + .9, back + .28); for (const k of [-1, 0, 1]) box('beam', '#5b3d28', .08, .9, .44, k * (w / 2 - .06), F + .45, back + .28); box('plain', '#c8432f', 1.5, .025, .26, -.7, F + 1.02, back + .3); for (const k of [-.55, .55]) box('plain', IRON, .1, .1, .2, -.7 + k, F + .97, back + .3); box('plain', '#aeb6bd', .17, .1, .11, -.2, F + 1.09, back + .3); box('beam', '#2b2e33', .05, .06, .13, -.2, F + 1.17, back + .3);
      for (let i = 0; i < 9; i++) { rod('plain', pick(['#f2c230', '#2d8fd0', '#d84a7a', '#3fa56a', '#f2f0ea'], i), .05, .09, .55 + (i % 5) * .14, F + .98 + (i > 4 ? .09 : 0), back + .2); } for (let i = 0; i < 8; i++) for (const k of [-.06, .06]) { const x = -w / 2 + .3 + i * .46; box('plain', pick(['#24272d', '#e8e8e6', '#c23b2c', '#39424f'], i), .095, .28, .14, x + k, F + .25, back + .22); box('plain', '#17191c', .095, .08, .28, x + k, F + .14, back + .28); }
      hang(ART(1.95, .49, 1), 0, F + 2.45, back + .06); wood('#8a6a48', 1.5, .62, .04, 1.05, F + 1.7, back + .03); for (let i = 0; i < 7; i++) { const x = .45 + i * .2; rod('beam', '#a5542f', .018, .16, x, F + 1.85, back + .08); box('plain', STEEL, i % 2 ? .05 : .03, .22, .015, x, F + 1.66, back + .08); }
      for (const k of [-1.25, .2, 1.4]) pendant(k, 2.55, z - .1, '#173a8f', 3.6, .85); lamp(0, F + 2.3, back + .9, 3.4, '#fff0d8', .8);
    },
    dummy(q) { wood('#8a5f3b', .8, .12, .7, 0, F + .06, 0); box('plain', '#2b2118', .84, .03, .74, 0, F + .015, 0); hang(rackCard(q.ware), .29, F + .26, .3); lamp(.1, F + 2.35, 1, 2.6, '#fff0d8', 1.1); rod('plain', '#17191c', .035, .16, .1, S.high - .12, .9, 0, .5); },
    decks(q) { const w = q.ids.length * .8; for (const h of [.42, 1.62]) wood('#6b472c', w + .2, .1, .05, 0, F + h, .02); wood('#7a5234', w + .3, .12, .4, 0, F + .06, 0); q.ids.forEach((id, i) => { const x = (i - (q.ids.length - 1) / 2) * .8; for (const k of [-.1, .1]) rod('plain', IRON, .012, .1, x + k, F + .3, .12, 0, pi / 2); hang(rackCard(['gdeck', id]), x + .27, F + .28, .22); }); for (const k of [-.8, .8]) lamp(k, F + 2.3, 1, 3, '#fff0d8', 1); },
    island(q) { const w = q.ids.length * .55 + .3; wood('#a97a4c', w, .07, .95, 0, F + .84, 0); wood('#7f5a3b', w - .3, .72, .6, 0, F + .44, 0); box('plain', '#2b2118', w - .2, .08, .7, 0, F + .04, 0); q.ids.forEach(([slot, id], i) => { const x = (i - (q.ids.length - 1) / 2) * .55; rod('beam', '#5b3d28', .1, .03, x, F + .89, 0); rod('plain', '#b08a45', .014, .24, x, F + 1.01, 0); hang(rackCard([slot, id]), x, F + .93, .36); }); for (let i = 0; i < 6; i++) soft(pick(['#1c1f24', '#5a3d28', '#c8372a', '#e0a326'], i), .1, .05, .19, (i - 2.5) * .3, F + .9, -.36, .2, .6); for (const k of [-.75, .75]) pendant(k, 2.6, 0, '#c9a24a', 3.4, 1.05); },
    rail(q) { const w = q.long; rod('plain', IRON, .022, w, 0, F + 1.72, .1, 0, 0, pi / 2); for (const k of [-1, 1]) { rod('plain', IRON, .022, 1.7, k * w / 2, F + .86, .1); box('plain', IRON, .06, .04, .6, k * w / 2, F + .02, .1); }
      FREE.rail.forEach((c, i) => { const x = -w / 2 + .25 + i * .15 + (i > 6 ? .95 : 0); at(x, 0, .1, pi / 2, () => { soft(c, .46, .7, .1, 0, F + 1.3, 0, 0, .5); for (const k of [-1, 1]) at(k * .26, F + 1.22, 0, 0, () => sheet('plain', pad(.1, .62, .1, .6), c)); }); rod('plain', STEEL, .006, .1, x, F + 1.69, .1); }); // folded back from the middle, where one hangs facing you
      hang(ART(2.6, .65, 0), 0, F + 2.35, -.3); for (const k of [-1, 1]) lamp(k, F + 2.3, 1, 3.2, '#fff4e4', 1); },
    mirror() { box('beam', '#5b3d28', 1.05, 2.05, .06, 0, F + 1.1, 0); box('plain', '#c9d6de', .9, 1.88, .02, 0, F + 1.1, .035); box('plain', '#e3ecf0', .16, 1.88, .022, -.12, F + 1.1, .036); lamp(0, F + 2.35, .6, 2.6, '#fff4e4', 1); },
    lift2() { // the seat of an old double chair, its bar and its hanger, bolted to a plinth of planks
      wood('#6b472c', 1.7, .1, .95, 0, F + .05, 0); for (let i = 0; i < 4; i++) wood('#b98f5c', 1.3, .04, .11, 0, F + .45, -.16 + i * .13); for (let i = 0; i < 4; i++) wood('#b98f5c', 1.3, .1, .035, 0, F + .6 + i * .13, -.3 - i * .025, 0, -.18); for (const k of [-1, 1]) { rod('plain', '#a33527', .024, .95, k * .67, F + .62, -.3, 0, -.1); rod('plain', '#a33527', .024, .6, k * .67, F + .42, 0, 0, pi / 2); rod('plain', '#a33527', .024, .4, k * .67, F + .24, .02); rod('plain', '#a33527', .02, .5, k * .67, F + .7, 0, 0, pi / 2); }
      rod('plain', '#a33527', .028, 1.34, 0, F + 1.06, -.36, 0, 0, pi / 2); rod('plain', '#a33527', .03, S.high - F - 1.1, 0, (S.high + F + 1.06) / 2, -.36); box('plain', '#a33527', .3, .06, .06, 0, S.high - .1, -.36); hang(card(.52, .2, nameplate('KEEP ONE FREE', '', '#f3ecd8', '#5a2f22'), 256), .33, F + .8, -.27); lamp(0, F + 2, .5, 2.6, WARM, .8); },
    map() { hang(card(3.2, 2, trailmap(r.name), 1024), 0, F + 1.95, .06); for (const k of [-.9, .9]) { rod('plain', '#17191c', .012, .3, k, F + 3.12, .2, 0, .8); lamp(k, F + 3.05, .5, 2.6, '#fff0d8', .9); } },
    chat() {}
  };
  for (const q of r.pieces) { at(q.x, 0, q.z, q.turn, () => { const from = cards.length; DRAW[q.kind](q); for (let i = from; i < cards.length; i++) cards[i].rotation.y += q.turn; }); yield; }
  if (p.store) { const Y = F + 1.75; for (const [k, x, z, t] of [[2, -5.2, -S.Z + .04, 0], [3, S.X - 2.1, -S.Z + .04, 0], [4, -S.X + .04, -3.6, pi / 2]]) { const m = ART(.92, 1.38, k); hang(m, x, Y, z, t); } }
  // Light over the middle of the room, and pennants and bulbs across it.
  if (S.big) { const n = p.w > 22 ? 3 : 2; for (let i = 0; i < n; i++) wheel((i - (n - 1) / 2) * p.w * .31, .6); for (const z of [-3.2, 4.2]) for (let i = 0, m = Math.round(long / .55); i < m; i++) { const u = (i + .5) / m, x = -S.X + long * u, k = u * 4 % 1, y = 4.9 - 1.6 * k * (1 - k); at(x, y, z, 0, () => sheet('plain', { p: [-.11, 0, 0, 0, -.3, 0, .11, 0, 0, -.11, 0, 0, .11, 0, 0, 0, -.3, 0], n: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, -1, 0, 0, -1] }, ['#c8372a', '#e0a326', '#1f5f8a', '#2f7a5a'][i % 4])); } }
  else { pendant(0, 2.5, .6, '#c9a24a', 5, 1); pendant(0, 2.5, -2, '#c9a24a', 4, .8); }
  lamp(0, S.top, S.door - .8, 5, WARM, .7); lamp(0, S.high - .8, 0, 24, '#ffe2b8', .16); yield;
  yield* P.shine(); for (const m of P.meshes(false, skin())) { group.add(m); yield; } for (const m of cards) group.add(m);

  /* ---------- the fire, the glass and the door ---------- */
  { const q = [], u = [], s = []; flames.forEach(([x, y, z, turn, w, h], i) => { for (let k = 0; k < 3; k++) { const a = Math.cos(turn), b = Math.sin(turn), o = (k - 1) * .07, W = w * (1 - k * .16) / 2, c = [[-W, 0], [W, 0], [W, h], [-W, h]]; for (const j of [0, 1, 2, 0, 2, 3]) { q.push(x + c[j][0] * a + o * b, y + c[j][1], z - c[j][0] * b + o * a); u.push(+(j === 1 || j === 2), +(j > 1)); s.push(i + k * .37); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('seed', new THREE.Float32BufferAttribute(s, 1)); const m = new THREE.Mesh(g, flame); m.renderOrder = 4; group.add(m); }
  const pane = (list, to) => { const g = new THREE.BufferGeometry(), v = list.flatMap(([x, y, z, w, h]) => { const c = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]; return [0, 1, 2, 0, 2, 3].flatMap(j => [x + c[j][0], y + c[j][1], z]); }); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); const m = new THREE.Mesh(g, clear); m.renderOrder = 5; to.add(m); };
  const tall = S.top - F, lite = (DOOR.out - DOOR.half - .08); pane([...bay(p).filter(q => q.k < 2).map(q => [q.x, q.y, S.door + .1, q.w, q.h]), ...[-1, 1].map(k => [k * (DOOR.half + .08 + lite / 2), F + tall / 2, S.door + .06, lite, tall])], group);
  const leaf = new THREE.Group(), L = pour(), W = DOOR.half * 2 - .02, y = F + .02, H = tall - .04, bx = (c, w, h, d, x, Y, z = 0) => L.box('beam', c, w, h, d, x, Y, z), paint = dark ? '#7a4d2e' : '#8c3a2a'; leaf.position.set(DOOR.half, 0, S.door + .03);
  for (const x of [-.08, -W + .08]) bx(paint, .16, H, .07, x, y + H / 2); bx(paint, W, .16, .07, -W / 2, y + H - .08); bx(paint, W, .5, .07, -W / 2, y + .25); bx(paint, W, .12, .07, -W / 2, y + 1.25); bx(paint, .06, H - .6, .05, -W / 2, y + H / 2 + .2); L.box('plain', '#b08a45', W - .1, .22, .08, -W / 2, y + .16, 0);
  for (const k of [-1, 1]) { L.rod('plain', '#1b1d20', .02, .5, -W + .15, y + 1.05, k * .1); for (const h of [-.2, .2]) L.rod('plain', '#1b1d20', .014, .08, -W + .15, y + 1.05 + h, k * .06, 0, pi / 2); L.lamp(-W / 2, y + 2, k * 1.2, 4.5, WARM, .7); }
  L.foot = -9; for (const _ of L.shine()); for (const m of L.meshes(true)) leaf.add(m); pane([[-W / 2, y + H / 2 + .2, 0, W - .3, H - .6]], leaf); group.add(leaf); return leaf;
}

/* `ground` is the height the lodges stand on. Call `update` on every frame with where you look from, and how many milliseconds it may work now. */
export function makeInsideView({ scene }) {
  const flame = flameMat(), day = new THREE.Color(); let course = null, now = null, clock = 0;
  const drop = () => { if (!now) return; now.r.view = null; if (now.r.p.front) now.r.p.front.visible = true; now.group.removeFromParent(); now.group.traverse(o => { o.geometry?.dispose(); if (o.sign) { o.sign.dispose(); o.material.dispose(); } }); now = null; };
  return {
    get now(){ return now; }, drop,
    /* `door(r)` says how far that door is open, as an angle. Gives the room you can see into, or null. */
    update(c, eye, dt, ms, door) {
      if (c !== course) { drop(); course = c; } if (!c || c.decor?.indoor) return null; clock += dt; flame.uniforms.time.value = clock % 3600;
      let r = null, far = 1e9; for (const o of roomsOf(c)) { const S = o.S, n = Math.sin(o.p.way), k = Math.cos(o.p.way), d = Math.hypot(eye.x - o.home - S.door * n, eye.z - o.p.s - S.door * k); if (d < far) { far = d; r = o; } }
      if (now && (now.r !== r || far > MAKE * 3)) drop(); if (!r || far > MAKE && !now) return null;
      if (!now) { const group = new THREE.Group(); group.position.set(r.home, r.y, r.p.s); group.rotation.y = r.p.way; group.visible = false; scene.add(group); now = { r, group, leaf: null, work: build(r, group, flame), ready: false, seen: false }; r.view = now; }
      const end = performance.now() + ms; while (!now.ready && performance.now() < end) { const o = now.work.next(); if (o.done) { now.leaf = o.value; now.ready = true; now.work = null; } }
      const on = now.ready && far < SHOW && !!r.p.front; now.group.visible = now.seen = on; if (r.p.front) r.p.front.visible = !on; if (!on) return null;
      now.leaf.rotation.y = door(r); const k = RICH.lamps.value; HOUR.lamps_.value = .62 + .5 * k; HOUR.day.value.setRGB(1.5, 1.56, 1.66).multiplyScalar(1 - .95 * k); for (const m of now.group.children) if (m.sign) m.material.color.setScalar(.82); return r;
    }
  };
}
