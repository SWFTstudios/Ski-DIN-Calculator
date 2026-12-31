/* Clothes that were draped by a cloth simulation (tools/tailor/). Each piece is stored twice, as it hangs when you stand and as it folds
   in a deep crouch, and the rider's knees, elbows and back slide between the two. Sizes are in body heights. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { fetchFace } from './face.js';
import { fetchHands } from './gloves.js';
import { fetchFabrics } from './stuff.js';
const TYPE = { int16: Int16Array, uint16: Uint16Array, int8: Int8Array, uint8: Uint8Array }, rack = new Map();
export const LOWS = { wide: 'wide' };
// Which shape each top is cut from, and which stitching goes on it. A hood that is up is its own shape, and a tee is a knit with bare arms.
const CUT = { shell: ['jacket', 'zipup'], anorak: ['jacket', 'anorak'], sherpa: ['jacket', 'fleece'], flannel: ['shirt', 'flannel'], hoodie: ['hoodie', 'hoodie'], knit: ['hoodie', 'hoodie'], puffer: ['puffer', 'puffer'], vest: ['vest', 'vest'], workvest: ['workvest', 'workvest'] };
const UP = { hoodie: ['hoodup', 'hoodup'], knit: ['hoodup', 'hoodup'] };
export const TOPS = Object.keys(CUT), topOf = (cut, up, tee) => !CUT[cut] || (up && cut === 'puffer') ? null : tee ? ['tee', 'tee'] : up ? UP[cut] || ['shell', 'shell'] : CUT[cut];
// Until a top has arrived, the rider wears another one in the same colours.
export const onRack = top => !top || rack.has(top[0]) ? top : Object.values(CUT).find(c => rack.has(c[0])) || (rack.has('shell') ? ['shell', 'shell'] : top);
/* What shows under the top: a tee or a hoodie, under an open jacket or a vest. A hood that is up belongs to the hoodie if the top has none of its own.
   `hide` is how much of it the jacket covers: 0 nothing (a vest), 1 the sleeves, 2 the sleeves and a hood that lies down. */
export const VESTS = ['vest', 'workvest'], opens = o => !!o.open && !['bib', 'teddy'].some(k => (o.extras || []).includes(k)) && !(o.under && o.cut === 'knit') && !!CUT[o.cut] && !(o.cut === 'puffer' && o.hat === 'hood');
// A shirt nobody picked a color for is dark under a pale jacket and pale under a dark one, so the two never blend into one.
const pale = c => /^#[0-9a-f]{6}$/i.test(c || '') && [1, 3, 5].reduce((n, i) => n + parseInt(c.slice(i, i + 2), 16), 0) > 540;
export function beneath(o) { const vest = VESTS.includes(o.cut); if (!vest && !opens(o)) return null; const warm = o.beneath === 'hoodie', up = warm && o.hat === 'hood' && (vest || o.cut === 'flannel');
  return { cut: warm ? 'hoodie' : 'knit', hood: up, piece: warm ? up ? UP.hoodie : CUT.hoodie : ['tee', 'tee'], hide: vest ? '0.' : o.cut === 'flannel' ? '1.' : '2.', color: o.inner || (warm ? '#8d8f92' : pale(o.jacket) ? '#2b2e33' : '#e8e6e0') }; }
export const piecesOf = (o, board) => { const low = LOWS[o.leg] || (o.fit === 'baggy' ? 'wide' : 'baggy'), tee = !!o.under && o.cut === 'knit'; return [low, ...(topOf(o.cut, o.hat === 'hood' && !tee && !VESTS.includes(o.cut) && !beneath(o)?.hood, tee) || ['shell', 'shell']), ...(beneath(o)?.piece || [])]; };

export function unpack(name, buffer) {
  const n = new DataView(buffer).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, n))), a = {};
  for (const [k, [at, size, type, width]] of Object.entries(head.parts)) a[k] = [new TYPE[type](buffer, 4 + n + at, size), width];
  rack.set(name, { ...head, a }); return rack.get(name);
}
const get = async (url, as) => { const r = await fetch(url); if (!r.ok) throw Error('No ' + url); return r[as](); }, prints = new Map();
// Names of shapes and stitching: with none, everything. The rider's own come first, so the first visit never waits for the whole wardrobe.
export const fetchCloth = (names = [...SHAPES, ...PICTURES], base = '/cloth/') => Promise.all([fetchFace(base).catch(e => console.warn(e)), fetchHands(base).catch(e => console.warn(e)), rack.has('body') || get(base + 'body.cloth', 'arrayBuffer').then(b => unpack('body', b)).catch(e => console.warn(e)), ...SHAPES.filter(n => names.includes(n) && !rack.has(n)).map(async n => unpack(n, await get(base + n + '.cloth', 'arrayBuffer'))), ...PICTURES.filter(n => names.includes(n) && !prints.has(n)).map(async n => prints.set(n, await unfold(await createImageBitmap(await get(base + n + '.webp', 'blob')))))]).then(r => { fetchFabrics(); return r; }); // the fabric scans come after, so they never hold up the start
export const SHAPES = ['baggy', 'wide', 'shell', 'jacket', 'hoodie', 'hoodup', 'puffer', 'shirt', 'tee', 'vest', 'workvest'], PICTURES = ['baggy', 'wide', 'shell', 'zipup', 'anorak', 'fleece', 'hoodie', 'hoodup', 'puffer', 'flannel', 'tee', 'vest', 'workvest'];
// The picture file holds four grey ones side by side, which stay sharp when squeezed. Here they become the four channels of one texture.
// That is a tenth of a second for each picture, and there are thirteen, so it goes a strip at a time, one picture after the other, with room for the game in between.
let folding = Promise.resolve();
const unfold = img => { const job = folding.then(() => strips(img)); folding = job.catch(() => {}); return job; };
async function strips(img) {
  const n = img.width / 2, H = 64, c = document.createElement('canvas'); c.width = n * 2; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }), o = new Uint8Array(n * n * 4);
  // `half` 0 is the upper two of the four and fills the first two channels, 1 the lower two and the last two. The rows are upside down in the texture.
  for (let half = 0; half < 2; half++) for (let top = 0; top < n; top += H) {
    const rows = Math.min(H, n - top); x.globalCompositeOperation = 'copy'; x.drawImage(img, 0, half * n + top, n * 2, rows, 0, 0, n * 2, rows);
    const d = x.getImageData(0, 0, n * 2, rows).data;
    for (let r = 0; r < rows; r++) for (let i = 0, at = r * n * 8, k = (n - 1 - top - r) * n * 4 + half * 2; i < n; i++, at += 4, k += 4) { o[k] = d[at]; o[k + 1] = d[at + n * 4]; }
    await new Promise(ok => setTimeout(ok, 0));
  }
  img.close?.(); c.width = c.height = 1; return sheet(o, n);
}
const sheet = (data, n) => { const t = new THREE.DataTexture(data, n, n); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
let bare; export const pictureOf = name => prints.get(name) || (bare ||= sheet(new Uint8Array([128, 128, 255, 128]), 1));
export const piece = name => rack.get(name), ready = (...names) => names.every(n => rack.has(n));

/* One garment at the rider's real size. g is the build: 1 is average, more is broader. `lite` has a third of the triangles, for riders seen from further off. */
export function cutCloth(name, H, g, lite) {
  const { a, scale, kind, hem } = rack.get(name), geo = new THREE.BufferGeometry(), n = a.position[0].length / 3, w = Math.sqrt(g);
  const size = (k, out = new Float32Array(n * 3)) => { const s = a[k][0], at = a.cut[0]; for (let i = 0; i < n; i++) { const leg = kind === 'low' ? w : mix(w, 1, a.wear[0][i * 3 + 2] / 10000); out[i * 3] = s[i * 3] * scale * H * (kind === 'low' ? 1 : leg); out[i * 3 + 1] = s[i * 3 + 1] * scale * H; out[i * 3 + 2] = s[i * 3 + 2] * scale * H * leg; } return out; };
  const set = (k, arr, width, norm) => geo.setAttribute(k, new THREE.BufferAttribute(arr, width, norm));
  if (a.uv) geo.setAttribute('uv', new THREE.BufferAttribute(a.uv[0], 2, true)); set('position', size('position'), 3); set('dpos', size('dpos'), 3); set('cut', Float32Array.from(a.cut[0], v => v * scale), 3); set('wear', Float32Array.from(a.wear[0], v => v / 10000), 3);
  set('normal', a.normal[0], 4, true); set('dnor', a.dnor[0], 4, true); set('open', a.open[0], 2, true); set('skinIndex', a.bone[0], 4); set('skinWeight', a.share[0], 4, true); geo.setIndex(new THREE.BufferAttribute(a[lite && a.lite ? 'lite' : 'index'][0], 1));
  // normals are padded to four bytes for the graphics card; three only reads the first three
  const nor = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) nor[i * 3 + k] = a.normal[0][i * 4 + k] / 127; set('normal', nor, 3);
  return { geo, hem, kind };
}
const mix = (a, b, t) => a + (b - a) * t;
