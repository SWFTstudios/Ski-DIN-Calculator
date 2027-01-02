/* The part of the photo editor that works like a paint program: selections (masks), repairs (heal and clone) and layers.
   Places are shares of the whole photo, 0 to 1 from its top left corner, and sizes are shares of its longer side. So a crop, a turn or
   a bigger export never moves anything. See docs/photo-editor.md. */
import { LOCAL, tidy, placing, back, through, inside, WHOLE } from './develop.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), num = (v, a, b, d) => Number.isFinite(+v) && v !== null && v !== '' ? clamp(+v, a, b) : d, pick = (v, list, d) => list.includes(v) ? v : d;
const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const step = (a, b, v) => { const t = clamp((v - a) / (b - a || 1e-6), 0, 1); return t * t * (3 - 2 * t); };
const COLOR = /^#[0-9a-f]{6}$/i, color = (v, d) => COLOR.test(v) ? v : d;
export const uid = () => Math.random().toString(36).slice(2, 9);

/* ---------- what an edit holds ---------- */
/* name, whether it needs the map that only photos from the game carry */
export const SELECTS = { rider: ['Rider', 1], sky: ['Sky', 1], back: ['Background', 1], depth: ['Distance', 1], brush: ['Brush'], linear: ['Straight fade'], radial: ['Oval'], color: ['Color'], light: ['Brightness'], wand: ['Tap to select'], lasso: ['Draw around'] };
export const BLENDS = { 'source-over': 'Normal', multiply: 'Multiply', screen: 'Screen', overlay: 'Overlay', 'soft-light': 'Soft light', 'hard-light': 'Hard light', darken: 'Darken', lighten: 'Lighten', 'color-dodge': 'Color dodge', 'color-burn': 'Color burn', difference: 'Difference', exclusion: 'Exclusion', hue: 'Hue', saturation: 'Saturation', color: 'Color', luminosity: 'Brightness only' };
export const FONTS = { race: ['Race', 'italic 800', '"Barlow Condensed","Arial Narrow",sans-serif'], plain: ['Plain', '600', 'Archivo,system-ui,sans-serif'], wide: ['Heavy', '800', 'Archivo,system-ui,sans-serif'], pen: ['Marker', '400', '"Caveat Brush",cursive'], mono: ['Date stamp', '700', 'ui-monospace,Menlo,Consolas,monospace'], serif: ['Magazine', 'italic 700', 'Georgia,"Times New Roman",serif'] };
export const SHAPES = { ring: 'Circle', box: 'Box', arrow: 'Arrow', line: 'Line', star: 'Star' };
export const ADDS = { snow: 'Falling snow', leak: 'Light leak', sun: 'Sun glow', frame: 'White border', film: 'Film border', fill: 'Color wash', fade: 'Shade from below' };
const line = l => Array.isArray(l) ? l.slice(0, 4000).filter(p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)).map(p => p.map(v => Math.round(clamp(v, -1, 2) * 1e4) / 1e4)) : [];
const stroke = s => ({ add: s?.add !== false, size: num(s?.size, .002, .6, .06), soft: num(s?.soft, 0, 1, .6), flow: num(s?.flow, .02, 1, 1), ...COLOR.test(s?.color) && { color: s.color }, pts: line(s?.pts) });
const strokes = l => (Array.isArray(l) ? l : []).slice(0, 400).map(stroke).filter(s => s.pts.length);
const mask = m => { if (!SELECTS[m?.kind]) return null; const p = m.p || {}, n = (k, a, b, d) => num(p[k], a, b, d); return { id: String(m.id || uid()).slice(0, 12), kind: m.kind, name: String(m.name || SELECTS[m.kind][0]).slice(0, 40), on: m.on !== false, flip: !!m.flip, p: { x: n('x', -1, 2, .5), y: n('y', -1, 2, .5), x2: n('x2', -1, 2, .5), y2: n('y2', -1, 2, .8), rx: n('rx', .01, 2, .25), ry: n('ry', .01, 2, .25), turn: n('turn', -360, 360, 0), soft: n('soft', 0, 1, .5), lo: n('lo', 0, 1, .5), hi: n('hi', 0, 1, 1), wide: n('wide', 0, 1, .25), rgb: Array.isArray(p.rgb) && p.rgb.length === 3 ? p.rgb.map(v => num(v, 0, 255, 128)) : [90, 140, 210], pts: line(p.pts) }, strokes: strokes(m.strokes), dev: tidy(m.dev, LOCAL) }; };
const layer = l => {
  if (!['text', 'paint', 'image', 'shape', 'add'].includes(l?.kind)) return null;
  const o = { id: String(l.id || uid()).slice(0, 12), kind: l.kind, name: String(l.name || '').slice(0, 40), on: l.on !== false, blend: BLENDS[l.blend] ? l.blend : 'source-over', see: num(l.see, 0, 1, 1), behind: !!l.behind, x: num(l.x, -1, 2, .5), y: num(l.y, -1, 2, .5), size: num(l.size, .005, 3, .1), turn: num(l.turn, -360, 360, 0), color: color(l.color, '#ffffff') };
  if (l.kind === 'text') Object.assign(o, { text: String(l.text ?? 'Your words').slice(0, 300), font: FONTS[l.font] ? l.font : 'race', align: pick(l.align, ['left', 'center', 'right'], 'center'), edge: num(l.edge, 0, 1, 0), edgeColor: color(l.edgeColor, '#0b0e0f'), shade: num(l.shade, 0, 1, 0), plate: color(l.plate, ''), gap: num(l.gap, -.2, 1, 0) });
  if (l.kind === 'paint') o.strokes = strokes(l.strokes);
  if (l.kind === 'image') Object.assign(o, { file: String(l.file || '').slice(0, 40), ratio: num(l.ratio, .02, 50, 1), cut: strokes(l.cut) });
  if (l.kind === 'shape') Object.assign(o, { shape: SHAPES[l.shape] ? l.shape : 'ring', wide: num(l.wide, .05, 20, 1), thick: num(l.thick, .002, .5, .05), full: !!l.full });
  if (l.kind === 'add') Object.assign(o, { add: ADDS[l.add] ? l.add : 'snow', much: num(l.much, 0, 1, .5), seed: num(l.seed, 0, 1e6, 7) });
  return o;
};
/* Whatever comes in, an edit of a shape this version can draw comes out. */
export function clean(d = {}) {
  const c = d.crop || {}, t = d.trim;
  return { v: 1, look: d.look?.id ? { id: String(d.look.id).slice(0, 40), much: num(d.look.much, 0, 1, 1) } : null, dev: tidy(d.dev), focus: Array.isArray(d.focus) && d.focus.length === 3 && d.focus.every(Number.isFinite) ? d.focus.map(v => clamp(v, 0, 1)) : null,
    crop: { x: num(c.x, -1, 1, 0), y: num(c.y, -1, 1, 0), w: num(c.w, .02, 3, 1), h: num(c.h, .02, 3, 1), angle: num(c.angle, -360, 360, 0), flipX: !!c.flipX, flipY: !!c.flipY, ratio: /^(free|orig|\d+:\d+)$/.test(c.ratio) ? c.ratio : 'orig' },
    masks: (Array.isArray(d.masks) ? d.masks : []).map(mask).filter(Boolean).slice(0, 6), heals: (Array.isArray(d.heals) ? d.heals : []).slice(0, 200).filter(h => ['x', 'y', 'r', 'sx', 'sy'].every(k => Number.isFinite(h?.[k]))).map(h => ({ x: h.x, y: h.y, r: clamp(h.r, .002, .3), sx: h.sx, sy: h.sy, copy: !!h.copy })), layers: (Array.isArray(d.layers) ? d.layers : []).map(layer).filter(Boolean).slice(0, 40),
    ...t && { trim: [num(t[0], 0, 36e3, 0), num(t[1], 0, 36e3, 0)] }, ...d.speed && { speed: pick(+d.speed, [.25, .5, 1, 2], 1) }, ...d.quiet && { quiet: true } };
}
/* The look and your own sliders added up: that is what gets drawn. Two curves go one after the other. */
export function whole(doc, look) {
  const a = look || {}, b = doc.dev, out = { ...a }; for (const [k, v] of Object.entries(b)) { if (k === 'curve') continue; if (/^[abcd]Hue$/.test(k)) { if (b[k[0] + 'Sat'] || !a[k[0] + 'Sat']) out[k] = v; } else if (k === 'mono') out[k] = 1; else out[k] = (a[k] || 0) + v; }
  delete out.curve; const t = tidy(out); if (a.curve) t.curve = a.curve; if (b.curve) a.curve ? t.after = b.curve : t.curve = b.curve; return t;
}

/* ---------- selections ---------- */
// A soft dab, drawn along a line closely enough to look like one stroke.
function dabs(g, w, h, s, from = 0) {
  const big = Math.max(w, h), r = s.size * big / 2, pts = s.pts.map(([x, y]) => [x * w, y * h]), hard = 1 - s.soft; if (!pts.length || r < .2) return;
  const c = s.color || '#ffffff', [R, G, B] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), ink = a => `rgba(${R},${G},${B},${a})`, tip = sheet(r * 2 + 2, r * 2 + 2), t = tip.getContext('2d'), m = tip.width / 2, f = t.createRadialGradient(m, m, r * Math.min(.98, hard), m, m, r); // one dab, kept as a picture
  const flow = s.flow * (s.soft > .15 ? .5 + .5 * hard : 1); f.addColorStop(0, ink(flow)); f.addColorStop(.5, ink(flow * .5)); f.addColorStop(1, ink(0)); t.fillStyle = f; t.fillRect(0, 0, tip.width, tip.height);
  g.globalCompositeOperation = s.add ? 'source-over' : 'destination-out'; const gap = Math.max(.7, r * (s.soft > .3 ? .16 : .1)); let left = 0;
  for (let i = Math.max(0, from - 1); i < pts.length; i++) { const [x, y] = pts[i], q = pts[i + 1]; if (i === 0) g.drawImage(tip, x - m, y - m); if (!q) break; const d = Math.hypot(q[0] - x, q[1] - y); let k = gap - left; for (; k <= d; k += gap) g.drawImage(tip, x + (q[0] - x) * k / d - m, y + (q[1] - y) * k / d - m); left = d - (k - gap); }
  g.globalCompositeOperation = 'source-over';
}
/* photo: {w, h, px} a small copy to read colors from. scene: the same, of the map: red how far, green the rider. */
export function makeMasks({ w, h, photo, scene }) {
  const kept = new Map(), W = w, H = h, big = Math.max(W, H);
  const at = (m, x, y, k) => { const i = (Math.min(m.h - 1, Math.floor(y * m.h)) * m.w + Math.min(m.w - 1, Math.floor(x * m.w))) * 4; return m.px[i + k] / 255; };
  // How much every point belongs: 0 to 1.
  function fill(m) {
    const p = m.p, c = sheet(W, H), g = c.getContext('2d'), d = g.createImageData(W, H), out = d.data; if (m.kind === 'brush') return c;
    const put = f => { for (let y = 0, i = 3; y < H; y++) for (let x = 0; x < W; x++, i += 4) { out[i - 3] = out[i - 2] = out[i - 1] = 255; out[i] = clamp(f((x + .5) / W, (y + .5) / H), 0, 1) * 255 + .5; } g.putImageData(d, 0, 0); };
    if (m.kind === 'rider') put((x, y) => scene ? at(scene, x, y, 1) : 0);
    else if (m.kind === 'sky') put((x, y) => scene ? step(.955, .985, at(scene, x, y, 0)) * (1 - at(scene, x, y, 1)) : 0);
    else if (m.kind === 'back') put((x, y) => scene ? 1 - at(scene, x, y, 1) : 0);
    else if (m.kind === 'depth') { const s = .01 + p.soft * .2; put((x, y) => { if (!scene) return 0; const v = at(scene, x, y, 0); return step(p.lo - s, p.lo, v) * (1 - (p.hi >= 1 ? 0 : step(p.hi, p.hi + s, v))); }); }
    else if (m.kind === 'linear') { const ax = p.x * W, ay = p.y * H, dx = p.x2 * W - ax, dy = p.y2 * H - ay, n = dx * dx + dy * dy || 1; put((x, y) => 1 - step(0, 1, ((x * W - ax) * dx + (y * H - ay) * dy) / n)); }
    else if (m.kind === 'radial') { const a = p.turn * Math.PI / 180, co = Math.cos(a), si = Math.sin(a), rx = p.rx * big, ry = p.ry * big; put((x, y) => { const X = (x - p.x) * W, Y = (y - p.y) * H, r = Math.hypot((X * co + Y * si) / rx, (Y * co - X * si) / ry); return 1 - step(1 - p.soft * .95, 1, r); }); }
    else if (m.kind === 'light') { const s = .02 + p.soft * .3; put((x, y) => { const v = .299 * at(photo, x, y, 0) + .587 * at(photo, x, y, 1) + .114 * at(photo, x, y, 2); return (p.lo <= 0 ? 1 : step(p.lo - s, p.lo, v)) * (p.hi >= 1 ? 1 : 1 - step(p.hi, p.hi + s, v)); }); }
    else if (m.kind === 'color') { const t = p.rgb, k = .05 + p.wide * .9, near = .02 + p.soft * .25; put((x, y) => 1 - step(Math.max(0, k * .5 - near), k * .5 + near, apart([at(photo, x, y, 0), at(photo, x, y, 1), at(photo, x, y, 2)], t.map(v => v / 255)))); }
    else if (m.kind === 'wand') { const s = spread(photo, p.x, p.y, .03 + p.wide * .5), q = sheet(photo.w, photo.h), e = q.getContext('2d'), i = e.createImageData(photo.w, photo.h); for (let n = 0; n < s.length; n++) { i.data[n * 4] = i.data[n * 4 + 1] = i.data[n * 4 + 2] = 255; i.data[n * 4 + 3] = s[n] * 255; } e.putImageData(i, 0, 0); g.filter = `blur(${(.6 + p.soft * 10) * big / 1000}px)`; g.drawImage(q, 0, 0, W, H); g.filter = 'none'; }
    else if (m.kind === 'lasso' && p.pts.length > 2) { g.filter = `blur(${(.3 + p.soft * 14) * big / 1000}px)`; g.fillStyle = '#fff'; g.beginPath(); p.pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * W, y * H)); g.fill(); g.filter = 'none'; }
    return c;
  }
  return {
    w: W, h: H,
    /* The selection as a picture whose see-through part is what is not chosen. `live` says the last stroke is still being drawn. */
    shape(m) {
      let k = kept.get(m.id); const base = JSON.stringify([m.kind, m.p, m.flip]), n = m.strokes.length;
      if (!k || k.base !== base) { const c = fill(m); if (m.flip) { const g = c.getContext('2d'); g.globalCompositeOperation = 'source-out'; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; } k = { base, fill: c, canvas: null, done: '' }; kept.set(m.id, k); }
      const key = i => { const s = m.strokes[i]; return [i, s.pts.length, s.size, s.soft, s.flow, s.add].join(); }; const old = k.done ? k.done.split(';') : [], now = m.strokes.map((_, i) => key(i)); let same = 0; while (same < old.length && old[same] === now[same]) same++;
      if (!k.canvas || same < old.length) { k.canvas = sheet(W, H); k.canvas.getContext('2d').drawImage(k.fill, 0, 0); same = 0; }
      const g = k.canvas.getContext('2d'); for (let i = same; i < n; i++) dabs(g, W, H, m.strokes[i]); k.done = now.join(';'); return k.canvas;
    },
    // The same on black, the way the graphics card takes it.
    grey(m) { const c = this.sheet ||= sheet(W, H), g = c.getContext('2d', { alpha: false }); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.drawImage(this.shape(m), 0, 0); return c; },
    forget(ids) { for (const k of kept.keys()) if (!ids.includes(k)) kept.delete(k); }
  };
}
// How different two colors look, 0 to about 1: color counts for more than brightness, so shade on a jacket still counts as the jacket.
export function apart(a, b) { const y = c => .299 * c[0] + .587 * c[1] + .114 * c[2], A = y(a), B = y(b), u = (a[2] - A) - (b[2] - B), v = (a[0] - A) - (b[0] - B); return Math.hypot((A - B) * .45, u * 1.1, v * 1.3); }
/* Everything of about the same color that hangs together with the point you tapped. */
export function spread({ w, h, px }, x, y, far) {
  const out = new Uint8Array(w * h), sx = clamp(Math.floor(x * w), 0, w - 1), sy = clamp(Math.floor(y * h), 0, h - 1), col = i => [px[i * 4] / 255, px[i * 4 + 1] / 255, px[i * 4 + 2] / 255], t = [0, 0, 0]; let n = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = sx + i, Y = sy + j; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; col(Y * w + X).forEach((v, k) => t[k] += v); n++; } t.forEach((v, k) => t[k] = v / n);
  const todo = [sy * w + sx]; out[todo[0]] = 1;
  while (todo.length) { const i = todo.pop(), X = i % w, Y = (i - X) / w, c = col(i); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = X + a, r = Y + b, j = r * w + q; if (q < 0 || r < 0 || q >= w || r >= h || out[j]) continue; const k = col(j); if (apart(k, t) < far && apart(k, c) < .03 + far * .35) { out[j] = 1; todo.push(j); } } }
  return out;
}

/* ---------- repairs ---------- */
const ring = (n = 40) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * 6.2832), Math.sin(i / n * 6.2832)]);
/* The best place nearby to borrow from: where the rim looks most like the rim of the spot, and the middle is calm. */
export function lender({ w, h, px }, x, y, r) {
  const big = Math.max(w, h), R = r * big, X = x * w, Y = y * h, read = (a, b) => { const i = (clamp(Math.round(b), 0, h - 1) * w + clamp(Math.round(a), 0, w - 1)) * 4; return [px[i], px[i + 1], px[i + 2]]; }, rim = ring(24), own = rim.map(([c, s]) => read(X + c * R * 1.25, Y + s * R * 1.25)); let best = null, low = Infinity;
  for (const d of [2.3, 3, 4, 5.5]) for (let a = 0; a < 16; a++) { const sx = X + Math.cos(a * .3927 + d) * R * d, sy = Y + Math.sin(a * .3927 + d) * R * d; if (sx < R || sy < R || sx > w - R || sy > h - R) continue; let e = d * 6; rim.forEach(([c, s], i) => { const q = read(sx + c * R * 1.25, sy + s * R * 1.25), m = read(sx + c * R * .5, sy + s * R * .5); for (let k = 0; k < 3; k++) e += Math.abs(q[k] - own[i][k]) + .5 * Math.abs(m[k] - own[i][k]); }); if (e < low) { low = e; best = [sx / w, sy / h]; } }
  return best || [clamp(x + r * 2.5 * (x > .5 ? -1 : 1), 0, 1), y];
}
/* Puts the repairs into a copy of the photo. A heal takes the texture from elsewhere and the color and light from around the spot. A copy takes all of it. */
export function heal(src, heals) {
  if (!heals.length) return src; const w = src.width || src.naturalWidth || src.videoWidth, h = src.height || src.naturalHeight || src.videoHeight, c = sheet(w, h), g = c.getContext('2d', { willReadFrequently: true }), big = Math.max(w, h); g.drawImage(src, 0, 0, w, h);
  for (const s of heals) {
    const r = Math.max(2, s.r * big), R = Math.ceil(r * 1.3) + 1, X = Math.round(s.x * w), Y = Math.round(s.y * h), dx = Math.round(s.sx * w) - X, dy = Math.round(s.sy * h) - Y, n = R * 2 + 1, to = g.getImageData(X - R, Y - R, n, n), from = g.getImageData(X - R + dx, Y - R + dy, n, n), t = to.data, f = from.data, rim = ring(), e = [];
    if (!s.copy) for (const [a, b] of rim) { const px = Math.round(R + a * r * 1.12), py = Math.round(R + b * r * 1.12), i = (py * n + px) * 4; if (t[i + 3] && f[i + 3]) e.push([px, py, t[i] - f[i], t[i + 1] - f[i + 1], t[i + 2] - f[i + 2]]); }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, d = Math.hypot(x - R, y - R), k = (1 - step(s.copy ? r * .7 : r * .84, r * 1.1, d)) * f[i + 3] / 255; if (k <= 0 || !t[i + 3]) continue; let a = 0, b = 0, q = 0, sum = 0; for (const [px, py, u, v, z] of e) { const m = 1 / (.5 + (x - px) ** 2 + (y - py) ** 2); a += u * m; b += v * m; q += z * m; sum += m; } if (sum) { a /= sum; b /= sum; q /= sum; } t[i] += (f[i] + a - t[i]) * k; t[i + 1] += (f[i + 1] + b - t[i + 1]) * k; t[i + 2] += (f[i + 2] + q - t[i + 2]) * k; }
    g.putImageData(to, X - R, Y - R);
  }
  return c;
}

/* ---------- layers ---------- */
const rnd = s => () => (s = s * 16807 % 2147483647) / 2147483647;
/* How the photo lies in the finished picture: a layer's place, the size of one photo length there, and its turn. */
export function lying(crop, sw, sh, W, H) { const m = placing(crop, sw, sh), one = W / (crop.w * sw) * Math.max(sw, sh); return { one, turn: -(crop.angle || 0), at: (x, y) => { const [a, b] = back(m, x, y); return [a * W, b * H]; }, from: (x, y) => through(m, x / W, y / H) }; }
const fontOf = (l, px) => `${FONTS[l.font][1]} ${px}px ${FONTS[l.font][2]}`;
/* How big a layer is, in photo lengths: [width, height]. */
export function extent(l, g) {
  if (l.kind === 'text') { g ||= sheet(1, 1).getContext('2d'); g.font = fontOf(l, 100); const ls = l.text.split('\n'); return [Math.max(.2, ...ls.map(t => g.measureText(t).width / 100 + Math.max(0, t.length - 1) * l.gap)) * l.size, ls.length * 1.04 * l.size]; }
  if (l.kind === 'image') return l.ratio > 1 ? [l.size, l.size / l.ratio] : [l.size * l.ratio, l.size];
  if (l.kind === 'shape') return l.shape === 'line' ? [l.size, Math.max(.02, l.thick * l.size)] : l.shape === 'arrow' ? [l.size, l.size * .42] : l.wide > 1 ? [l.size, l.size / l.wide] : [l.size * l.wide, l.size];
  return null; // it covers everything
}
function shapeOf(g, l, w, h) {
  const t = Math.max(1, l.thick * Math.max(w, h)); g.lineWidth = t; g.strokeStyle = g.fillStyle = l.color; g.lineJoin = g.lineCap = 'round'; g.beginPath();
  if (l.shape === 'ring') g.ellipse(0, 0, Math.max(1, (w - t) / 2), Math.max(1, (h - t) / 2), 0, 0, 7); else if (l.shape === 'box') g.rect(-(w - t) / 2, -(h - t) / 2, w - t, h - t);
  else if (l.shape === 'star') for (let i = 0; i < 10; i++) { const r = i % 2 ? .42 : 1, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(Math.cos(a) * r * (w - t) / 2, Math.sin(a) * r * (h - t) / 2); }
  else { g.moveTo(-w / 2 + t / 2, 0); g.lineTo(w / 2 - t / 2, 0); if (l.shape === 'arrow') { g.moveTo(w / 2 - h * .55, -h / 2 + t / 2); g.lineTo(w / 2 - t / 2, 0); g.lineTo(w / 2 - h * .55, h / 2 - t / 2); } g.stroke(); return; }
  g.closePath(); l.full ? g.fill() : g.stroke();
}
function added(g, l, W, H) {
  const big = Math.max(W, H), m = l.much, [r, q, b] = [1, 3, 5].map(i => parseInt(l.color.slice(i, i + 2), 16)), ink = a => `rgba(${r},${q},${b},${a})`, R = rnd(Math.floor(l.seed) + 1);
  if (l.add === 'snow') for (let i = 0, n = 90 + 700 * m; i < n; i++) { const z = R() ** 2.6, s = big * (.0009 + .013 * z), x = R() * W, y = R() * H, a = (.8 - .5 * z) * (.5 + R() * .5), f = g.createRadialGradient(0, 0, s * (z > .25 ? .3 : .6), 0, 0, s); f.addColorStop(0, ink(a)); f.addColorStop(1, ink(0)); g.save(); g.translate(x, y); g.rotate(.5); g.scale(1, 1.25 + z); g.fillStyle = f; g.fillRect(-s, -s, s * 2, s * 2); g.restore(); }
  else if (l.add === 'leak') for (let i = 0; i < 3; i++) { const left = R() > .5, x = left ? -W * .05 : W * 1.05, y = R() * H, s = big * (.3 + R() * .35) * (.5 + m), f = g.createRadialGradient(x, y, 0, x, y, s); const c = i % 2 ? '255,70,30' : '255,170,60'; f.addColorStop(0, `rgba(${c},${.9 * m + .1})`); f.addColorStop(.5, `rgba(${c},${.35 * m})`); f.addColorStop(1, `rgba(${c},0)`); g.globalCompositeOperation = 'lighter'; g.fillStyle = f; g.fillRect(0, 0, W, H); }
  else if (l.add === 'sun') { const x = l.x0 * W, y = l.y0 * H, go = (a, b, s, c) => { const f = g.createRadialGradient(a, b, 0, a, b, s); c.forEach(([k, v]) => f.addColorStop(k, ink(v))); g.fillStyle = f; g.fillRect(a - s, b - s, s * 2, s * 2); }; go(x, y, big * (.35 + .5 * m), [[0, .95], [.06, .75], [.2, .28 + .2 * m], [1, 0]]); for (const [k, s, a] of [[.45, .035, .16], [.8, .02, .2], [1.25, .06, .1], [1.6, .03, .14]]) go(x + (W / 2 - x) * k * 1.4, y + (H / 2 - y) * k * 1.4, big * s, [[0, a * m], [.85, a * m], [1, 0]]); }
  else if (l.add === 'frame') { const t = big * (.012 + .07 * m); g.fillStyle = l.color; g.fillRect(0, 0, W, t); g.fillRect(0, H - t, W, t); g.fillRect(0, 0, t, H); g.fillRect(W - t, 0, t, H); }
  else if (l.add === 'film') { const t = big * (.03 + .05 * m), wide = W >= H, L = wide ? W : H, S = wide ? H : W, box = (a, b, c, d) => wide ? g.fillRect(a, b, c, d) : g.fillRect(b, a, d, c); g.fillStyle = '#0c0a09'; box(0, 0, L, t); box(0, S - t, L, t); g.fillStyle = '#f4efe2'; for (let a = t * .35; a < L; a += t * .95) { box(a, t * .25, t * .5, t * .5); box(a, S - t * .75, t * .5, t * .5); } }
  else if (l.add === 'fill') { g.fillStyle = l.color; g.fillRect(0, 0, W, H); }
  else { const f = g.createLinearGradient(0, H, 0, H * (1 - .25 - .6 * m)); f.addColorStop(0, ink(1)); f.addColorStop(1, ink(0)); g.fillStyle = f; g.fillRect(0, 0, W, H); }
}
/* Draws every layer over the photo that is already on `g`. files: id -> picture. rider: the rider's selection, for layers that go behind them. */
export function layers(g, doc, { sw, sh, W, H, files = {}, rider = null, only = null }) {
  const go = lying(doc.crop, sw, sh, W, H); let own = null, cut = null;
  for (const l of doc.layers) {
    if (!l.on || only && !only(l) || l.kind === 'image' && !files[l.file]) continue;
    own ||= sheet(W, H); const c = own.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.filter = 'none'; c.shadowColor = 'transparent'; c.save();
    const size = extent(l, c);
    if (l.kind === 'paint' || l.kind === 'image' && l.cut.length) { /* painted in the photo's own space, then laid down with it */ }
    if (l.kind === 'paint') { const [x0, y0] = go.at(0, 0), [x1, y1] = go.at(1, 0), [x2, y2] = go.at(0, 1), k = Math.min(1, 4096 / Math.max(sw, sh)), flat = sheet(Math.min(sw * k, W * 1.5 / Math.min(1, doc.crop.w)), 1), fw = flat.width, fh = flat.height = Math.round(fw * sh / sw), f = flat.getContext('2d'); l.strokes.forEach(s => dabs(f, fw, fh, { color: l.color, ...s })); c.setTransform((x1 - x0) / fw, (y1 - y0) / fw, (x2 - x0) / fh, (y2 - y0) / fh, x0, y0); c.drawImage(flat, 0, 0); }
    else if (l.kind === 'add') added(c, { ...l, x0: go.at(l.x, l.y)[0] / W, y0: go.at(l.x, l.y)[1] / H }, W, H);
    else {
      const [x, y] = go.at(l.x, l.y), w = size[0] * go.one, h = size[1] * go.one; c.translate(x, y); c.rotate((l.turn + go.turn) * Math.PI / 180);
      if (l.kind === 'image') c.drawImage(files[l.file], -w / 2, -h / 2, w, h); else if (l.kind === 'shape') shapeOf(c, l, w, h);
      else {
        const px = l.size * go.one, ls = l.text.split('\n'); if (l.plate) { const e = px * .18; c.fillStyle = l.plate; c.fillRect(-w / 2 - e, -h / 2 - e * .7, w + e * 2, h + e * 1.4); }
        c.font = fontOf(l, px); c.textBaseline = 'middle'; c.lineJoin = 'round'; if ('letterSpacing' in c) c.letterSpacing = l.gap * px + 'px'; c.textAlign = l.align; const tx = l.align === 'left' ? -w / 2 : l.align === 'right' ? w / 2 : 0;
        ls.forEach((t, i) => { const ty = (i - (ls.length - 1) / 2) * px * 1.04 + px * .04; if (l.shade) { c.shadowColor = `rgba(0,0,0,${.25 + .6 * l.shade})`; c.shadowBlur = px * .22 * l.shade; c.shadowOffsetY = px * .05 * l.shade; } if (l.edge) { c.strokeStyle = l.edgeColor; c.lineWidth = px * .22 * l.edge; c.strokeText(t, tx, ty); c.shadowColor = 'transparent'; } c.fillStyle = l.color; c.fillText(t, tx, ty); c.shadowColor = 'transparent'; });
      }
    }
    c.restore();
    if (l.behind && rider) { if (!cut) cut = [go.at(0, 0), go.at(1, 0), go.at(0, 1)]; const [[x0, y0], [x1, y1], [x2, y2]] = cut; c.globalCompositeOperation = 'destination-out'; c.setTransform((x1 - x0) / rider.width, (y1 - y0) / rider.width, (x2 - x0) / rider.height, (y2 - y0) / rider.height, x0, y0); c.drawImage(rider, 0, 0); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; }
    g.globalAlpha = l.see; g.globalCompositeOperation = l.blend; g.drawImage(own, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
}
/* Which layer is under a point of the finished picture, the top one first. */
export function hit(doc, { sw, sh, W, H }, x, y) { const go = lying(doc.crop, sw, sh, W, H); for (const l of [...doc.layers].reverse()) { const e = l.on && extent(l); if (!e) continue; const [a, b] = go.at(l.x, l.y), t = -(l.turn + go.turn) * Math.PI / 180, dx = x - a, dy = y - b, u = dx * Math.cos(t) - dy * Math.sin(t), v = dx * Math.sin(t) + dy * Math.cos(t), pad = Math.max(W, H) * .012; if (Math.abs(u) < e[0] * go.one / 2 + pad && Math.abs(v) < Math.max(e[1] * go.one, pad * 2) / 2 + pad) return l; } return null; }

/* ---------- cropping ---------- */
export const RATIOS = [['orig', 'As taken'], ['free', 'Free'], ['1:1', 'Square'], ['4:5', 'Post 4:5'], ['9:16', 'Story 9:16'], ['16:9', 'Wide 16:9'], ['3:2', 'Print 3:2'], ['2:3', 'Tall 2:3']];
export const ratioOf = (crop, sw, sh) => { if (crop.ratio === 'free') return 0; const side = Math.round(crop.angle / 90) % 2 !== 0; if (crop.ratio === 'orig') return side ? sh / sw : sw / sh; const [a, b] = crop.ratio.split(':').map(Number); return a / b; };
/* The biggest frame of that shape around the same middle that still fits. */
export function fitted(crop, sw, sh) { const r = ratioOf(crop, sw, sh); let w = crop.w * sw, h = crop.h * sh; if (r) { const area = Math.sqrt(w * h); w = area * Math.sqrt(r); h = w / r; } const k = Math.max(1, 4 * Math.max(sw, sh) / Math.max(w, h)) ; return inside({ ...crop, w: w * k / sw, h: h * k / sh }, sw, sh); }
/* Moves from one frame towards another as far as the photo reaches. */
export function towards(a, b, sw, sh) { const fits = c => { const m = placing(c, sw, sh); return c.w * sw > 24 && c.h * sh > 24 && [[0, 0], [1, 0], [0, 1], [1, 1]].every(([x, y]) => through(m, x, y).every(v => v > -1e-5 && v < 1 + 1e-5)); }; if (fits(b)) return b; let lo = 0, hi = 1; const mix = k => ({ ...b, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, w: a.w + (b.w - a.w) * k, h: a.h + (b.h - a.h) * k }); for (let i = 0; i < 14; i++) { const k = (lo + hi) / 2; fits(mix(k)) ? lo = k : hi = k; } return mix(lo); }
export { WHOLE, clamp, sheet, dabs };
