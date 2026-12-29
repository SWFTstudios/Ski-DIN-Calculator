/* The print on a KIOSK piece: one square of kiosk.webp for the front and one for the back, laid flat onto the chest and between the shoulder blades by body.js.
   The sheet is only fetched once somebody wears one. Until it is here, or without signal, the piece is plain. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { drawBib, readBib } from './bib.js';
const CELL = 256, COLS = 4, worn = new Map(); let sheet, here;
const none = new THREE.DataTexture(new Uint8Array(4), 1, 1); none.needsUpdate = true;
export const fetchPrints = () => sheet ||= fetch('/kiosk.webp').then(r => { if (!r.ok) throw Error('No prints'); return r.blob(); }).then(b => createImageBitmap(b)).then(i => here = i).catch(e => { sheet = null; throw e; });
// A contest bib (bib.js) is laid on the same way, but drawn here. The last few are kept.
const bibs = new Map();
function bibOf(id) {
  if (bibs.has(id)) return bibs.get(id);
  const c = document.createElement('canvas'), b = document.createElement('canvas'); b.width = b.height = c.height = 512; c.width = 1024; const g = c.getContext('2d'), h = b.getContext('2d');
  drawBib(h, id, 512); g.drawImage(b, 0, 0); drawBib(h, id, 512, true); g.drawImage(b, 512, 0);
  const t = new THREE.CanvasTexture(c); Object.assign(t, { premultiplyAlpha: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8 }); bibs.set(id, t);
  if (bibs.size > 24) bibs.delete(bibs.keys().next().value); return t; // the picture itself goes when nobody wears it any more
}
let light;
export function fetchLightPrints() {
  return light ||= fetch('/art/lightprints.webp').then(r => {
    if (!r.ok) throw Error('First Light prints unavailable');
    return r.blob();
  }).then(b => createImageBitmap(b)).catch(e => { light = null; throw e; });
}
/* The flag a rider picked (flags.js): a patch on the right of the chest, where no print goes, and one between the shoulders, smaller when there is a print or a bib below it.
   That one is a little wide, because a jacket draws together across the back when you ride. */
const CHEST = [.23, .14, .19], BACK = [.24, .16, .52, .35], ABOVE = [.4, .0, .2], flown = new Map(); let flags; // left edge, top and width, in parts of the square
const fetchFlags = () => flags ||= fetch('/flags.webp').then(r => { if (!r.ok) throw Error('No flags'); return r.blob(); }).then(b => createImageBitmap(b)).catch(e => { flags = null; throw e; });
export function printOf(cell, flag) {
  if (typeof document === 'undefined' || typeof FLAGS === 'undefined' || !FLAGS.has(flag)) return plainOf(cell);
  const key = `${cell ?? ''}|${flag}`; if (flown.has(key)) return flown.get(key);
  const under = plainOf(cell), c = document.createElement('canvas'), g = c.getContext('2d'), S = 512; c.width = S * 2; c.height = S;
  const t = new THREE.CanvasTexture(c); Object.assign(t, { premultiplyAlpha: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8 });
  const lay = sheet => { g.clearRect(0, 0, S * 2, S); if (under.image?.getContext) g.drawImage(under.image, 0, 0, S * 2, S); if (sheet) [CHEST, under === none ? BACK : ABOVE].forEach(([x, y, w, h = w * .75], i) => {
    const [col, row] = FLAGS.spot(flag), at = (i + x) * S, up = y * S, wide = w * S, high = h * S, hem = 4; g.fillStyle = '#f4f2ec'; g.fillRect(at - hem, up - hem, wide + hem * 2, high + hem * 2);
    g.drawImage(sheet, col * FLAGS.W, row * FLAGS.H, FLAGS.W, FLAGS.H, at, up, wide, high); }); t.needsUpdate = true; };
  flown.set(key, t); if (flown.size > 24) flown.delete(flown.keys().next().value); lay();
  Promise.all([fetchFlags(), ready.get(cell)]).then(([i]) => lay(i)).catch(() => flown.delete(key)); return t;
}
const ready = new Map(); // prints still on their way
function plainOf(cell) {
  if (typeof document !== 'undefined' && readBib(cell)) return bibOf(cell);
  const first = typeof cell === 'string' && /^light[0-3]$/.test(cell);
  if ((!first && !Number.isInteger(cell)) || typeof document === 'undefined') return none;
  if (worn.has(cell)) return worn.get(cell);
  const c = document.createElement('canvas'); c.width = CELL * 2; c.height = CELL; const t = new THREE.CanvasTexture(c);
  Object.assign(t, { premultiplyAlpha: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 }); worn.set(cell, t);
  const index = first ? Number(cell.at(-1)) : cell;
  const draw = i => { c.getContext('2d').drawImage(i, index % COLS * CELL * 2, Math.floor(index / COLS) * CELL, CELL * 2, CELL, 0, 0, CELL * 2, CELL); t.needsUpdate = true; }; if (!first && here) draw(here); else ready.set(cell, (first ? fetchLightPrints() : fetchPrints()).then(draw).catch(() => worn.delete(cell)));
  return t;
}
