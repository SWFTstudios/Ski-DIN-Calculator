/* Clothes that were draped by a cloth simulation (tools/tailor/). Each piece is stored twice, as it hangs when you stand and as it folds
   in a deep crouch, and the rider's knees, elbows and back slide between the two. Sizes are in body heights. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
const TYPE = { int16: Int16Array, uint16: Uint16Array, int8: Int8Array, uint8: Uint8Array }, rack = new Map();
export const TOPS = ['shell', 'anorak', 'hoodie', 'flannel', 'knit'], LOWS = { wide: 'wide' };

export function unpack(name, buffer) {
  const n = new DataView(buffer).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, n))), a = {};
  for (const [k, [at, size, type, width]] of Object.entries(head.parts)) a[k] = [new TYPE[type](buffer, 4 + n + at, size), width];
  rack.set(name, { ...head, a }); return rack.get(name);
}
export const fetchCloth = (names, base = '/cloth/') => Promise.all(names.filter(n => !rack.has(n)).map(async n => { const r = await fetch(base + n + '.cloth'); if (!r.ok) throw Error('No ' + n); unpack(n, await r.arrayBuffer()); }));
export const ready = (...names) => names.every(n => rack.has(n));

/* One garment at the rider's real size. g is the build: 1 is average, more is broader. */
export function cutCloth(name, H, g) {
  const { a, scale, kind, hem } = rack.get(name), geo = new THREE.BufferGeometry(), n = a.position[0].length / 3, w = Math.sqrt(g);
  const size = (k, out = new Float32Array(n * 3)) => { const s = a[k][0], at = a.cut[0]; for (let i = 0; i < n; i++) { const leg = kind === 'low' ? w : mix(w, 1, a.wear[0][i * 3 + 2] / 10000); out[i * 3] = s[i * 3] * scale * H * (kind === 'low' ? 1 : leg); out[i * 3 + 1] = s[i * 3 + 1] * scale * H; out[i * 3 + 2] = s[i * 3 + 2] * scale * H * leg; } return out; };
  const set = (k, arr, width, norm) => geo.setAttribute(k, new THREE.BufferAttribute(arr, width, norm));
  set('position', size('position'), 3); set('dpos', size('dpos'), 3); set('cut', Float32Array.from(a.cut[0], v => v * scale), 3); set('wear', Float32Array.from(a.wear[0], v => v / 10000), 3);
  set('normal', a.normal[0], 4, true); set('dnor', a.dnor[0], 4, true); set('open', a.open[0], 2, true); set('skinIndex', a.bone[0], 4); set('skinWeight', a.share[0], 4, true); geo.setIndex(new THREE.BufferAttribute(a.index[0], 1));
  // normals are padded to four bytes for the graphics card; three only reads the first three
  const nor = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) nor[i * 3 + k] = a.normal[0][i * 4 + k] / 127; set('normal', nor, 3);
  return { geo, hem, kind };
}
const mix = (a, b, t) => a + (b - a) * t;
