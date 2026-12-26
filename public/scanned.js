/* Pictures of real gear, worn by the 3D rider. scan.js cuts them out of a photo; here they become textures and are laid on the clothes, hat,
   skis and board. A rider only carries the ids, `scan: {ski, board, top, back, low, hat}`. A picture that isn't on this device is left out,
   and the piece then shows in its plain colours. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
const rack = new Map();
export function hang(id, canvas) { drop(id); const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; rack.set(id, t); }
export function drop(id) { rack.get(id)?.dispose(); rack.delete(id); }
export const print = id => typeof id === 'string' && rack.get(id) || null;

/* Where each point of a garment falls on its picture, left to right and bottom to top. Every row of the garment is stretched to the full
   width of the picture, just as scan.js stretches every row of the photo, so the two outlines always meet. Pants give each leg one half. */
const BINS = 48;
export function lay(geo, kind) {
  const p = geo.attributes.cut.array, wear = geo.attributes.wear.array, n = p.length / 3, out = new Float32Array(n * 2), body = i => kind === 'low' || wear[i * 3 + 2] < .4;
  let low = 9, high = -9; for (let i = 0; i < n; i++) if (body(i)) { low = Math.min(low, p[i * 3 + 1]); high = Math.max(high, p[i * 3 + 1]); }
  if (kind === 'top') high = Math.min(high, .3); // the shoulders. Collar and hood are above the picture
  const bin = y => Math.max(0, Math.min(BINS - 1, (y - low) / (high - low) * BINS)), near = new Float32Array(BINS).fill(9), far = new Float32Array(BINS);
  for (let i = 0; i < n; i++) if (body(i)) { const b = Math.floor(bin(p[i * 3 + 1])), x = Math.abs(p[i * 3]); near[b] = Math.min(near[b], x); far[b] = Math.max(far[b], x); }
  const soft = (a, b) => { let s = 0, w = 0; for (let k = -2; k <= 2; k++) { const v = a[b + k]; if (b + k >= 0 && b + k < BINS && far[b + k] > 0) { s += v; w++; } } return w ? s / w : a === near ? 0 : .1; };
  const from = [...near.keys()].map(b => kind === 'low' ? soft(near, b) : 0), to = [...far.keys()].map(b => soft(far, b));
  for (let i = 0; i < n; i++) {
    const x = p[i * 3], y = p[i * 3 + 1], b = bin(y) - .5, j = Math.max(0, Math.min(BINS - 2, Math.floor(b))), f = Math.max(0, Math.min(1, b - j)), a = from[j] + (from[j + 1] - from[j]) * f, z = to[j] + (to[j + 1] - to[j]) * f;
    out[i * 2] = .5 + .5 * Math.sign(x) * Math.max(0, Math.min(1, (Math.abs(x) - a) / Math.max(.01, z - a))); out[i * 2 + 1] = (y - low) / (high - low);
  }
  geo.setAttribute('shot', new THREE.BufferAttribute(out, 2));
}
/* A helmet is photographed from the side, so the picture goes on from both sides. Straps, vents and pads keep their own colour. */
export function side(geo, tone) {
  const p = geo.attributes.position, c = geo.attributes.color, own = new THREE.Color(tone), out = new Float32Array(p.count * 3); geo.computeBoundingBox(); const { min, max } = geo.boundingBox;
  for (let i = 0; i < p.count; i++) { out[i * 3] = (p.getZ(i) - min.z) / (max.z - min.z); out[i * 3 + 1] = (p.getY(i) - min.y) / (max.y - min.y); out[i * 3 + 2] = Math.abs(c.getX(i) - own.r) + Math.abs(c.getY(i) - own.g) + Math.abs(c.getZ(i) - own.b) < .02 ? 1 : 0; }
  geo.setAttribute('shot', new THREE.BufferAttribute(out, 3));
}
export const sideOn = map => s => { s.uniforms.shotA = { value: map };
  s.vertexShader = 'attribute vec3 shot;varying vec3 vShot;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvShot=shot;');
  s.fragmentShader = 'uniform sampler2D shotA;varying vec3 vShot;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,texture2D(shotA,vShot.xy).rgb,step(.5,vShot.z));'); };
