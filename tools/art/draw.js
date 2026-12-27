/* Brushes for the artwork: a steady dice, curves, grain, halftone, petals, scales. Runs in the browser page that decks.mjs opens. */
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, ease = t => (t = clamp(t)) * t * (3 - 2 * t);
const dice = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
const fbm = (x, y, n = 5) => { let s = 0, a = .5; for (let i = 0; i < n; i++) { s += a * noise(x, y); x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; a *= .5; } return s; };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hex = c => '#' + c.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
const blend = (a, b, t) => { const p = rgb(a), q = rgb(b); return hex(p.map((v, i) => mix(v, q[i], clamp(t)))); }, fade = (h, a) => `rgba(${rgb(h)},${a})`;
// A smooth line through points: `at(t)` gives {x, y, a (the way it runs), n (its left)}.
function curve(pts, n = 400) {
  const P = [], q = i => pts[clamp(i, 0, pts.length - 1)];
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n / (pts.length - 1); k++) { const t = k / (n / (pts.length - 1)), [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)], f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); P.push([f(0), f(1)]); }
  P.push(pts.at(-1)); const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const long = L.at(-1);
  return { long, at(t) { const d = clamp(t) * long; let a = 0, b = L.length - 1; while (b - a > 1) { const m = a + b >> 1; L[m] > d ? b = m : a = m; } const k = (d - L[a]) / (L[b] - L[a] || 1), x = mix(P[a][0], P[b][0], k), y = mix(P[a][1], P[b][1], k), p = P[Math.max(0, a - 2)], r = P[Math.min(P.length - 1, b + 2)], w = Math.atan2(r[1] - p[1], r[0] - p[0]); return { x, y, a: w, nx: -Math.sin(w), ny: Math.cos(w) }; } };
}
const path = (g, pts, close) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (close) g.closePath(); };
// Paper grain and worn ink over everything already painted.
function grain(g, amount = 14, seed = 1) { const c = g.canvas, d = g.getImageData(0, 0, c.width, c.height), p = d.data, r = dice(seed); for (let i = 0; i < p.length; i += 4) { const n = (r() + r() - 1) * amount; p[i] += n; p[i + 1] += n; p[i + 2] += n; } g.putImageData(d, 0, 0); }
// Dots whose size follows f(x, y), 0 to 1, on a turned grid.
function halftone(g, x0, y0, w, h, step, color, f, turn = .4) { g.fillStyle = color; const c = Math.cos(turn), s = Math.sin(turn), R = Math.hypot(w, h) / 2, cx = x0 + w / 2, cy = y0 + h / 2; g.beginPath();
  for (let i = -R; i < R; i += step) for (let j = -R; j < R; j += step) { const x = cx + i * c - j * s, y = cy + i * s + j * c; if (x < x0 - step || y < y0 - step || x > x0 + w + step || y > y0 + h + step) continue; const k = f(x, y); if (k > .03) { const r = step * .72 * Math.sqrt(clamp(k)); g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } } g.fill(); }
// One petal, from the middle out: `long`, `wide`, with a soft notch, veins and a dark heart.
function petal(g, long, wide, hue, dark, light, R, line = '#16090c') {
  const notch = .05 + .07 * R(), l = wide * (.9 + .25 * R()), r = wide * (.9 + .25 * R());
  const shape = () => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-l * .7, long * .18, -l * 1.15, long * .75, -l * .42, long * .98); g.quadraticCurveTo(-l * .15, long * 1.04, 0, long * (1 - notch)); g.quadraticCurveTo(r * .2, long * 1.06, r * .5, long * .96); g.bezierCurveTo(r * 1.15, long * .72, r * .7, long * .18, 0, 0); };
  const f = g.createLinearGradient(0, 0, 0, long); f.addColorStop(0, dark); f.addColorStop(.45, hue); f.addColorStop(1, light); g.fillStyle = f; shape(); g.fill(); g.save(); shape(); g.clip();
  g.lineCap = 'round'; for (let i = -7; i <= 7; i++) { const k = i / 7; g.strokeStyle = fade(i % 2 ? dark : light, .32); g.lineWidth = wide * .018; g.beginPath(); g.moveTo(k * wide * .08, long * .06); g.quadraticCurveTo(k * wide * .75, long * .4, k * wide * (.75 + .1 * R()), long * (.86 + .1 * R())); g.stroke(); }
  const e = g.createLinearGradient(-l, 0, r, 0); e.addColorStop(0, fade(line, .38)); e.addColorStop(.32, fade(line, 0)); e.addColorStop(.8, fade(light, 0)); e.addColorStop(1, fade(light, .4)); g.fillStyle = e; g.fillRect(-wide * 2, 0, wide * 4, long * 1.1); g.restore();
  g.strokeStyle = line; g.lineWidth = Math.max(.5, wide * .035); shape(); g.stroke();
}
// A full flower, rings of petals from the outside in.
function flower(g, x, y, r, [hue, dark, light, heart], seed, line) {
  const R = dice(seed); g.save(); g.translate(x, y); g.rotate(R() * TAU); for (const [k, n, w] of [[1, 9, .42], [.8, 8, .38], [.6, 7, .32], [.42, 6, .24], [.27, 5, .17]]) { const o = R() * TAU; for (let i = 0; i < n; i++) { g.save(); g.rotate(o + i / n * TAU + (R() - .5) * .16); petal(g, r * k * (.94 + .12 * R()), r * w, blend(hue, dark, (1 - k) * .55), dark, blend(light, hue, (1 - k) * .7), R, line); g.restore(); } }
  g.fillStyle = heart; for (let i = 0; i < 26; i++) { const a = R() * TAU, q = r * .13 * Math.sqrt(R()); g.beginPath(); g.arc(Math.cos(a) * q, Math.sin(a) * q, r * .017, 0, TAU); g.fill(); } g.restore();
}
function leaf(g, x, y, a, long, wide, [hue, dark, light], line = '#0b120e') {
  g.save(); g.translate(x, y); g.rotate(a - Math.PI / 2); const s = () => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-wide, long * .3, -wide * .7, long * .75, 0, long); g.bezierCurveTo(wide * .7, long * .75, wide, long * .3, 0, 0); }; g.fillStyle = hue; s(); g.fill(); g.save(); s(); g.clip(); g.fillStyle = fade(dark, .75); g.fillRect(0, 0, wide * 2, long);
  for (let i = 1; i < 10; i++) for (const k of [-1, 1]) { g.strokeStyle = fade(k < 0 ? light : hue, .75); g.lineWidth = wide * .045; g.beginPath(); g.moveTo(0, long * i / 11); g.quadraticCurveTo(k * wide * .4, long * (i / 11 + .06), k * wide, long * (i / 11 + .2)); g.stroke(); } g.restore();
  g.strokeStyle = light; g.lineWidth = wide * .06; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, long * .96); g.stroke(); g.strokeStyle = line; g.lineWidth = Math.max(.5, wide * .05); s(); g.stroke(); g.restore();
}
