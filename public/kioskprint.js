/* The print on a KIOSK piece: one square of kiosk.webp for the front and one for the back, laid flat onto the chest and between the shoulder blades by body.js.
   The sheet is only fetched once somebody wears one. Until it is here, or without signal, the piece is plain. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
const CELL = 256, COLS = 4, worn = new Map(); let sheet, here;
const none = new THREE.DataTexture(new Uint8Array(4), 1, 1); none.needsUpdate = true;
export const fetchPrints = () => sheet ||= fetch('/kiosk.webp').then(r => { if (!r.ok) throw Error('No prints'); return r.blob(); }).then(b => createImageBitmap(b)).then(i => here = i).catch(e => { sheet = null; throw e; });
export function printOf(cell) {
  if (!Number.isInteger(cell) || typeof document === 'undefined') return none;
  if (worn.has(cell)) return worn.get(cell);
  const c = document.createElement('canvas'); c.width = CELL * 2; c.height = CELL; const t = new THREE.CanvasTexture(c);
  Object.assign(t, { premultiplyAlpha: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 }); worn.set(cell, t);
  const draw = i => { c.getContext('2d').drawImage(i, cell % COLS * CELL * 2, Math.floor(cell / COLS) * CELL, CELL * 2, CELL, 0, 0, CELL * 2, CELL); t.needsUpdate = true; }; if (here) draw(here); else fetchPrints().then(draw).catch(() => worn.delete(cell));
  return t;
}
