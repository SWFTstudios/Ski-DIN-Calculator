/* Scan your own gear: a photo of a real ski, jacket or helmet becomes the one your rider wears. Everything happens on this device. The photo
   itself is never saved or sent. Only the part inside the frame is kept, on this device, and the colours go with the rider like any others.
   PHOTO is the picture work, with no DOM in it. makeScan is the screens. scanned.js puts the result on the 3D rider. */
const PHOTO = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hex = c => '#' + c.slice(0, 3).map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
  const apart = (a, b) => { const r = (a[0] + b[0]) / 2, x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2]; return Math.sqrt((2 + r / 256) * x * x + 4 * y * y + (3 - r / 256) * z * z); }; // close to how different two colours look
  // The few colours a list of pixels is made of, most common first: [r, g, b, share]
  function colors(px, k = 5) {
    if (!px.length) return []; const step = Math.max(1, Math.floor(px.length / 4000)), some = px.filter((_, i) => i % step === 0), mid = [some[0]];
    while (mid.length < Math.min(k, some.length)) { let best = some[0], far = -1; for (const p of some) { const d = Math.min(...mid.map(m => apart(m, p))); if (d > far) { far = d; best = p; } } if (far < 24) break; mid.push(best); }
    let sets; for (let n = 0; n < 9; n++) { sets = mid.map(() => [0, 0, 0, 0]); for (const p of some) { let a = 0, d = 1e9; mid.forEach((m, i) => { const e = apart(m, p); if (e < d) { d = e; a = i; } }); const s = sets[a]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++; } sets.forEach((s, i) => { if (s[3]) mid[i] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; }); }
    return mid.map((m, i) => [...m, sets[i][3] / some.length]).filter(m => m[3] > .004).sort((a, b) => b[3] - a[3]);
  }
  const at = (im, x, y) => { const i = (clamp(Math.round(y), 0, im.height - 1) * im.width + clamp(Math.round(x), 0, im.width - 1)) * 4; return [im.data[i], im.data[i + 1], im.data[i + 2]]; };
  // The same floor a little lighter or darker, as it is across a lit room, is still the floor.
  const like = (b, c) => { if (apart(b, c) < 58) return true; const k = (b[0] * c[0] + b[1] * c[1] + b[2] * c[2]) / (b[0] * b[0] + b[1] * b[1] + b[2] * b[2] + 1); return k > .68 && k < 1.32 && apart(b.map(v => v * k), c) < 30; }, isGround = (g, c) => g.some(b => like(b, c));
  // What the item lies on: the colours around the edge of the photo.
  function ground(im) { const px = [], { width: w, height: h } = im, m = Math.max(1, Math.round(Math.min(w, h) * .02)); for (let i = 0; i < 300; i++) { const u = i / 299; px.push(at(im, u * w, m), at(im, u * w, h - m), at(im, m, u * h), at(im, w - m, u * h)); } const all = colors(px, 4), spots = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => Array.from({ length: 25 }, (_, i) => at(im, m + (x ? w - 3 * m : 0) + i % 5 / 4 * m, m + (y ? h - 3 * m : 0) + Math.floor(i / 5) / 4 * m)));
    // It reaches at least two corners of the photo. Gear that runs off one side doesn't.
    const out = all.filter(c => c[3] > .08 && spots.filter(s => s.filter(q => like(c, q)).length > 12).length > 1); return out.length ? out : all.slice(0, 1); }
  // Four corners, 0 to 1 across the photo: top left, top right, bottom right, bottom left. `tall` things are found at any angle.
  function find(im, tall) {
    const { width: w, height: h } = im, g = ground(im), n = 120, seen = new Uint8Array(n * n), on = new Uint8Array(n * n), usual = tall ? [[.36, .06], [.64, .06], [.64, .94], [.36, .94]] : [[.2, .15], [.8, .15], [.8, .85], [.2, .85]];
    for (let j = 0, i = 0; j < n; j++) for (let x = 0; x < n; x++, i++) on[i] = isGround(g, at(im, (x + .5) / n * w, (j + .5) / n * h)) ? 0 : 1;
    let best = []; for (let s = 0; s < n * n; s++) { if (!on[s] || seen[s]) continue; const list = [s]; seen[s] = 1; for (let q = 0; q < list.length; q++) { const i = list[q], x = i % n; for (const k of [x ? i - 1 : -1, x < n - 1 ? i + 1 : -1, i - n, i + n]) if (k >= 0 && k < n * n && on[k] && !seen[k]) { seen[k] = 1; list.push(k); } } if (list.length > best.length) best = list; }
    if (best.length < n * n * .015 || best.length > n * n * .9) return { corners: usual, found: false };
    const pts = best.map(i => [(i % n + .5) / n * w, (Math.floor(i / n) + .5) / n * h]); let ax = [0, 1];
    if (tall) { let mx = 0, my = 0, a = 0, b = 0, c = 0; for (const p of pts) { mx += p[0]; my += p[1]; } mx /= pts.length; my /= pts.length; for (const p of pts) { const x = p[0] - mx, y = p[1] - my; a += x * x; b += x * y; c += y * y; } const t = .5 * Math.atan2(2 * b, a - c); ax = [Math.cos(t), Math.sin(t)]; if (ax[1] < 0 || Math.abs(ax[1]) < .02 && ax[0] > 0) ax = [-ax[0], -ax[1]]; }
    const side = [ax[1], -ax[0]], span = (v, cut) => { const s = pts.map(p => p[0] * v[0] + p[1] * v[1]).sort((a, b) => a - b); return [s[Math.floor(s.length * cut)], s[Math.ceil(s.length * (1 - cut)) - 1]]; }, [u0, u1] = span(side, .005), [v0, v1] = span(ax, 0), pad = .5 / n * Math.max(w, h), P = (u, v) => [clamp((side[0] * u + ax[0] * v) / w, 0, 1), clamp((side[1] * u + ax[1] * v) / h, 0, 1)];
    return { corners: [P(u0 - pad, v0 - pad), P(u1 + pad, v0 - pad), P(u1 + pad, v1 + pad), P(u0 - pad, v1 + pad)], found: true };
  }
  // The part inside four corners, pulled straight. Corners as in find().
  function flatten(im, corners, W, H) {
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = corners.map(([x, y]) => [x * im.width, y * im.height]), dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, den = dx1 * dy2 - dx2 * dy1 || 1e-9;
    const g = (sx * dy2 - dx2 * sy) / den, h = (dx1 * sy - sx * dy1) / den, a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, d = y1 - y0 + g * y1, e = y3 - y0 + h * y3, out = new Uint8ClampedArray(W * H * 4), src = im.data, w = im.width;
    for (let j = 0, o = 0; j < H; j++) for (let i = 0; i < W; i++, o += 4) { const u = (i + .5) / W, v = (j + .5) / H, k = g * u + h * v + 1, x = clamp((a * u + b * v + x0) / k - .5, 0, im.width - 1.001), y = clamp((d * u + e * v + y0) / k - .5, 0, im.height - 1.001), p = Math.floor(x), q = Math.floor(y), f = x - p, t = y - q, n = (q * w + p) * 4, m = n + w * 4;
      for (let c = 0; c < 3; c++) out[o + c] = (src[n + c] * (1 - f) + src[n + 4 + c] * f) * (1 - t) + (src[m + c] * (1 - f) + src[m + 4 + c] * f) * t; out[o + 3] = 255; }
    return { data: out, width: W, height: H };
  }
  const middle = (a, r) => a.map((_, i) => { const s = a.slice(Math.max(0, i - r), i + r + 1).sort((x, y) => x - y); return s[s.length >> 1]; });
  /* Takes what the item lies on out of the picture. Each row runs from one edge of the item to the other, and is stretched to fill the width.
     Pants have a gap between the legs, so each half is its own row. `keep` leaves the shape alone and only paints over the ground. */
  function trim(pic, g, { legs, keep } = {}) {
    const { width: W, height: H, data } = pic, out = new Uint8ClampedArray(data), halves = legs ? [[0, W / 2], [W / 2, W]] : [[0, W]]; let worked = false;
    const clear = (x, y) => { let k = 0; for (let i = -1; i < 2; i++) k += isGround(g, at(pic, x + i, y)); return k > 1; };
    for (const [from, to] of halves) {
      const w = to - from, L = [], R = []; let ok = 0;
      for (let y = 0; y < H; y++) { let l = from, r = to - 1; while (l < to && clear(l, y)) l++; while (r > l && clear(r, y)) r--; const good = r - l > w * .12; if (good) ok++; L.push(good ? l : NaN); R.push(good ? r : NaN); }
      if (ok < H * .6) continue; // the item and the floor look the same, so leave it as framed
      const near = (a, y) => { for (let k = 0; k < H; k++) { if (a[y - k] >= 0) return a[y - k]; if (a[y + k] >= 0) return a[y + k]; } return from; }, l = middle(L.map((_, y) => near(L, y)), 4), r = middle(R.map((_, y) => near(R, y)), 4), inset = Math.max(1, w * .012); worked = true;
      for (let y = 0; y < H; y++) { let s = y; if (Number.isNaN(L[y])) for (let k = 1; k < H; k++) { if (L[y - k] >= 0) { s = y - k; break; } if (L[y + k] >= 0) { s = y + k; break; } }
        const a = l[y] + (l[y] > from ? inset : 0), b = r[y] - (r[y] < to - 1 ? inset : 0);
        for (let x = from; x < to; x++) { const v = keep ? clamp(x, a, b) : a + (b - a) * (x - from) / (w - 1), p = Math.floor(v), f = v - p, n = (s * W + p) * 4, m = Math.min(n + 4, (s * W + W - 1) * 4), o = (y * W + x) * 4; for (let c = 0; c < 3; c++) out[o + c] = data[n + c] * (1 - f) + data[m + c] * f; } }
    }
    return { data: out, width: W, height: H, worked };
  }
  const brighten = (pic, k) => { if (k !== 1) for (let i = 0; i < pic.data.length; i++) if (i % 4 !== 3) pic.data[i] = 255 * Math.min(1, pic.data[i] / 255 * k); return pic; };
  // The other side of a jacket nobody photographed: the same bands of colour, without the zip and the pockets.
  function bands(pic) { const { width: W, height: H, data } = pic, out = new Uint8ClampedArray(data.length), row = [0, 1, 2].map(c => middle(Array.from({ length: H }, (_, y) => { const v = []; for (let x = 2; x < W; x += 4) v.push(data[(y * W + x) * 4 + c]); v.sort((a, b) => a - b); return v[v.length >> 1]; }), 6)); for (let y = 0, o = 0; y < H; y++) for (let x = 0; x < W; x++, o += 4) { for (let c = 0; c < 3; c++) out[o + c] = row[c][y]; out[o + 3] = 255; } return { data: out, width: W, height: H }; }
  // The sleeves are just outside the frame of a jacket, on both sides of it.
  function sleeves(im, corners) { const g = ground(im), [a, b, c, d] = corners, px = []; for (let v = .12; v < .6; v += .02) for (let u = .05; u < .4; u += .02) for (const s of [-u, 1 + u]) { const x = (a[0] + (b[0] - a[0]) * s) * (1 - v) + (d[0] + (c[0] - d[0]) * s) * v, y = (a[1] + (b[1] - a[1]) * s) * (1 - v) + (d[1] + (c[1] - d[1]) * s) * v; if (x < 0 || y < 0 || x > 1 || y > 1) continue; const q = at(im, x * im.width, y * im.height); if (!isGround(g, q)) px.push(q); } return px.length > 60 ? colors(px, 3)[0] : null; }
  const pixels = pic => { const o = []; for (let i = 0; i < pic.data.length; i += 4) o.push([pic.data[i], pic.data[i + 1], pic.data[i + 2]]); return o; };
  // The palette, and which of it is the main colour and which stands out most from it.
  function palette(pic) { const c = colors(pixels(pic), 6), main = c[0] || [128, 128, 128, 1], other = c.slice(1).filter(x => x[3] > .05).sort((a, b) => apart(b, main) * b[3] ** .4 - apart(a, main) * a[3] ** .4)[0] || main; return { all: [...new Set(c.map(hex))], main: hex(main), second: hex(other) }; }
  return { colors, ground, find, flatten, trim, brighten, bands, palette, sleeves, isGround, hex, apart };
})();

/* What can be scanned. size: the picture kept. edge: what the marked edge of the frame is. roles: the colours it sets. shape: the wardrobe slot it fits. */
const GEAR = {
  ski: { name: 'Skis', one: 'ski', rail: 'art', size: [128, 1024], tall: true, turn: 2, edge: 'Tip', roles: { deck: 'Main color', ink: 'Second color' }, how: 'Lay one ski flat with the graphics up and get all of it in, tip to tail.' },
  board: { name: 'Snowboard', one: 'board', rail: 'art', size: [256, 1024], tall: true, turn: 2, edge: 'Nose', roles: { deck: 'Main color', ink: 'Second color' }, how: 'Lay the board flat with the graphics up and get all of it in, nose to tail.' },
  top: { name: 'Jacket or hoodie', one: 'top', rail: 'cut', size: [512, 512], turn: 1, edge: 'Shoulders', roles: { jacket: 'Body color', second: 'Sleeve color' }, shape: 'cut', how: 'Lay it flat, front up, sleeves out to the sides. Frame the middle from the shoulders to the hem and leave the sleeves out.' },
  back: { name: 'Back of the jacket', one: 'back', rail: 'cut', size: [512, 512], turn: 1, edge: 'Shoulders', roles: {}, how: 'Turn it over and lay it flat. This is the side you see most while you ride.' },
  low: { name: 'Pants', one: 'pants', rail: 'legs', size: [512, 512], turn: 1, edge: 'Waist', roles: { pants: 'Pants color' }, shape: 'legs', how: 'Lay them flat, front up, with a gap between the legs.' },
  hat: { name: 'Helmet or hat', one: 'helmet', rail: 'hat', size: [256, 256], turn: 'flip', edge: 'Front', roles: { helmet: 'Main color' }, shape: 'hat', how: 'Take it from the side, level with the helmet.' },
  eyes: { name: 'Goggles', one: 'goggles', rail: 'face', size: [256, 128], turn: 1, edge: 'Top', roles: { lens: 'Lens color', frame: 'Frame color', strap: 'Strap color' }, shape: 'eyes', plain: true, how: 'Take them from the front, with some of the strap showing.' },
  hands: { name: 'Gloves', one: 'gloves', rail: 'hands', size: [192, 192], turn: 1, edge: 'Top', roles: { mitts: 'Glove color' }, shape: 'hands', plain: true, how: 'Lay one glove flat with the back of the hand up.' }
};
const SCANKEY = 'steez-scans', SCANMAX = 24;

/* app: esc, S() the saved rider, look() what they wear now, wear(change) puts it on and saves, sheet, close, redraw() the rack, owner() */
function makeScan(app) {
  const { esc } = app, $ = q => document.querySelector('#sheet ' + q); let shelf = [], M = null, now = null, worn = null;
  try { const s = JSON.parse(localStorage.getItem(SCANKEY)); if (Array.isArray(s)) shelf = s.filter(x => GEAR[x?.kind] && /^data:image\/jpeg;base64,[\w+/=]+$/.test(x.pic) && /^\w+$/.test(x.id)); } catch {}
  const keep = list => { localStorage.setItem(SCANKEY, JSON.stringify(list)); shelf = list; }, own = kind => shelf.filter(x => x.kind === kind && (x.owner || '') === app.owner());
  const canvas = pic => { const c = document.createElement('canvas'); c.width = pic.width; c.height = pic.height; c.getContext('2d').putImageData(new ImageData(pic.data, pic.width, pic.height), 0, 0); return c; };
  const hang = async s => { const k = GEAR[s.kind]; if (!M || k.plain) return; const i = new Image(); i.src = s.pic; await i.decode(); const c = document.createElement('canvas'); [c.width, c.height] = k.size; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, ...k.size); M.hang(s.id, c); if (['top', 'back'].includes(s.kind)) M.hang(s.id + '-back', canvas(PHOTO.bands(x.getImageData(0, 0, ...k.size)))); };
  async function load() { M = await import('./scanned.js'); await Promise.all(shelf.map(s => hang(s).catch(e => console.warn(e)))); }

  /* ---------- in the wardrobe ---------- */
  const kinds = rail => Object.keys(GEAR).filter(k => GEAR[k].rail === rail && (k !== 'ski' && k !== 'board' || (k === 'board') === (app.S().sport === 'board')));
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/><circle cx="12" cy="12" r="3.5"/></svg>';
  function rack(rail) {
    if (!rail) return `<div class="scans"><button type="button" class="scanGo" data-scan="">${ICON}<span><b>Scan your own gear</b><small>Take a photo and your rider wears the real one.</small></span></button></div>`;
    return kinds(rail).map(k => { const g = GEAR[k], list = own(k), on = app.S().scan?.[k], any = list.some(s => s.id === on);
      return `<div class="scans"><button type="button" class="scanGo" data-scan="${k}">${ICON}<span><b>${k === 'back' ? 'Scan the back' : `Scan your own ${g.one}`}</b><small>${k === 'back' ? 'The side you see most while riding.' : 'Take a photo and wear the real one.'}</small></span></button>
      ${list.length ? `<div class="kits rack" role="group" aria-label="Your scans: ${g.name}">${g.plain ? '' : `<label class="noScan"><input type="radio" name="scan-${k}" value="" ${any ? '' : 'checked'}><span class="shot" aria-hidden="true"></span>None</label>`}${list.map((s, i) => `<div class="scan"><label><input type="radio" name="scan-${k}" value="${s.id}" ${s.id === on ? 'checked' : ''}><span class="shot${g.tall ? ' tall' : ''}" aria-hidden="true"><img src="${s.pic}" alt=""></span>Your ${g.one}${list.length > 1 ? ' ' + (i + 1) : ''}</label><button type="button" data-unscan="${s.id}" aria-label="Delete scan ${i + 1}, ${g.name}">Delete</button></div>`).join('')}</div>` : ''}</div>`; }).join('');
  }
  function put(s) {
    const top = {}, wear = {}; for (const [k, v] of Object.entries(s.colors || {})) (['jacket', 'pants', 'helmet'].includes(k) ? top : wear)[k] = v;
    if (s.shape) wear[GEAR[s.kind].shape] = s.shape;
    // Fleece, and a puffer with its hood up, are drawn the older way and can't show a picture.
    const l = { ...app.look(), ...wear }; if (['top', 'back', 'low'].includes(s.kind)) { if (l.legs === 'sherpa') wear.legs = 'plain'; if (l.cut === 'sherpa') wear.cut = 'shell'; if (l.hat === 'hood' && l.cut === 'puffer') wear.hat = 'helmet'; }
    app.wear({ top, wear, scan: { [s.kind]: s.id } });
  }

  /* ---------- the scanner ---------- */
  const files = k => `${matchMedia('(pointer:coarse)').matches ? `<span class="pick main">Take a photo<input type="file" accept="image/*" capture="environment" data-photo="${k}" aria-label="Take a photo"></span><span class="pick alt">Choose a photo<input type="file" accept="image/*" data-photo="${k}" aria-label="Choose a photo"></span>` : `<span class="pick">Choose a photo<input type="file" accept="image/*" data-photo="${k}" aria-label="Choose a photo"></span>`}`;
  const PRIVATE = '<p class="soft">Photograph the gear, not a person. The photo never leaves this device and isn’t kept. Only the part inside the frame is saved, and only here.</p>';
  function open(kind) {
    now = null; const g = GEAR[kind];
    if (!g) return app.sheet(`<h2>Scan your gear</h2><p>Take a photo of your real gear and your rider wears it. What are you scanning?</p><div class="scanKinds">${Object.entries(GEAR).filter(([k]) => k !== 'ski' && k !== 'board' || (k === 'board') === (app.S().sport === 'board')).map(([k, o]) => `<button type="button" data-scan="${k}">${o.name}</button>`).join('')}</div>${PRIVATE}<p><button data-shut>Close</button></p>`);
    app.sheet(`<h2>${g.name}</h2><p>${g.how} A plain floor in another color and even light work best.</p><div class="row scanPick">${files(kind)}</div><p class="msg" id="scanMsg" role="alert"></p>${PRIVATE}<p><button data-shut>Close</button></p>`);
  }
  async function read(file, kind) {
    const say = t => { const m = $('#scanMsg'); if (m) m.textContent = t; }; say('Opening your photo…'); const url = URL.createObjectURL(file);
    try {
      const i = new Image(); i.src = url; await i.decode(); const k = Math.min(1, 1600 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k); if (!c.width || !c.height) throw 0;
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, c.width, c.height); if (!$('#scanMsg')) return; // closed meanwhile
      const im = x.getImageData(0, 0, c.width, c.height), f = PHOTO.find(im, GEAR[kind].tall); let corners = f.corners;
      if (f.found && (kind === 'top' || kind === 'back')) { const [a, b, d] = corners, w = b[0] - a[0], m = (a[0] + b[0]) / 2, half = Math.min(w / 2, Math.max(w * .27, .06)); corners = [[m - half, a[1]], [m + half, a[1]], [m + half, d[1]], [m - half, d[1]]]; } // leave the sleeves out
      now = { kind, c, im, corners, found: f.found, light: 1, clean: true }; frame();
    } catch { say('This photo couldn’t be opened. Try a JPEG or PNG, or take a new one.'); } finally { URL.revokeObjectURL(url); }
  }
  function frame() {
    const g = GEAR[now.kind];
    app.sheet(`<h2>Frame it</h2><p>Drag the four corners to the edges of your ${g.one}. The thick line goes on the <b>${g.edge.toLowerCase()}</b>.${now.found ? '' : ' It couldn’t be told apart from the floor, so set the corners yourself.'}</p><div class="scanStage"><div class="scanPhoto"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon/><line/></svg>${[0, 1, 2, 3].map(i => `<button type="button" class="corner" data-corner="${i}"></button>`).join('')}<span class="edge" aria-hidden="true">${g.edge}</span></div></div><div class="row"><button type="button" data-turn>${g.turn === 1 ? 'Turn' : 'Swap ends'}</button><button type="button" data-scan="${now.kind}">Other photo</button><button type="button" class="main" data-next>Next</button></div>`);
    now.c.setAttribute('role', 'img'); now.c.setAttribute('aria-label', 'Your photo'); $('.scanPhoto').prepend(now.c); $('.scanPhoto').style.setProperty('--r', now.c.width / now.c.height); trace();
  }
  const EDGE = () => GEAR[now.kind].turn === 'flip' ? [1, 2] : [0, 1];
  function trace() {
    const p = now.corners, [a, b] = EDGE().map(i => p[i]), pc = v => (v * 100).toFixed(2); $('polygon').setAttribute('points', p.map(q => pc(q[0]) + ',' + pc(q[1])).join(' '));
    for (const [k, v] of Object.entries({ x1: a[0], y1: a[1], x2: b[0], y2: b[1] })) $('line').setAttribute(k, pc(v));
    document.querySelectorAll('#sheet .corner').forEach((c, i) => { c.style.left = pc(p[i][0]) + '%'; c.style.top = pc(p[i][1]) + '%'; c.setAttribute('aria-label', `Corner ${i + 1} of 4, ${Math.round(p[i][0] * 100)}% across, ${Math.round(p[i][1] * 100)}% down. Move it with the arrow keys.`); });
    const e = $('.edge'); e.style.left = pc((a[0] + b[0]) / 2) + '%'; e.style.top = pc((a[1] + b[1]) / 2) + '%';
  }
  const move = (i, x, y) => { now.corners[i] = [Math.max(0, Math.min(1, x)), Math.max(0, Math.min(1, y))]; trace(); };
  // A frame turned inside out or squeezed flat can't be pulled straight.
  const sound = p => { const s = p.map((a, i) => { const b = p[(i + 1) % 4], c = p[(i + 2) % 4]; return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); }); return s.every(v => v > 1e-4) || s.every(v => v < -1e-4); };
  function cut() {
    const g = GEAR[now.kind], k = now.kind; let pic = PHOTO.flatten(now.im, now.corners, ...g.size); if (now.clean && !g.plain) pic = PHOTO.trim(pic, PHOTO.ground(now.im), { legs: k === 'low', keep: k === 'hat' }); now.pic = PHOTO.brighten(pic, now.light); now.tones = PHOTO.palette(now.pic);
    const arm = k === 'top' && PHOTO.sleeves(now.im, now.corners); now.tones.arm = arm ? PHOTO.hex(arm.map(v => Math.min(255, v * now.light))) : now.tones.main;
    if (k === 'eyes') { const f = PHOTO.ground(now.im), rim = (from, to) => { const px = []; for (let y = 20; y < 108; y += 3) for (let x = from; x < to; x++) for (const q of [x, now.pic.width - 1 - x]) px.push([0, 1, 2].map(c => now.pic.data[(y * now.pic.width + q) * 4 + c])); return px; }, band = PHOTO.colors(rim(0, 14).filter(c => !PHOTO.isGround(f, c.map(v => v / now.light))), 3)[0]; now.tones.band = band && PHOTO.hex(band); }
    if (g.plain) { const f = PHOTO.ground(now.im), kept = now.tones.all.filter(h => !PHOTO.isGround(f, [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / now.light))); if (kept.length) { now.tones.all = kept; if (!kept.includes(now.tones.main)) now.tones.main = kept[0]; if (!kept.includes(now.tones.second)) now.tones.second = kept[1] || kept[0]; } }
  }
  const first = role => role === 'strap' && now.tones.band ? now.tones.band : ['ink', 'frame', 'strap'].includes(role) ? now.tones.second : role === 'second' ? now.tones.arm : now.tones.main;
  function check() {
    const g = GEAR[now.kind], look = app.look(), skip = ['sherpa', 'camo', 'denim', 'stripe', 'flannel', 'mohawk', 'dino', 'bunny', 'prop', 'hood', 'paws', 'bones', 'bare'], fits = g.shape && Object.entries(app.slots[g.shape].items).filter(([k]) => !skip.includes(k)), have = fits?.some(([k]) => k === look[g.shape]) ? look[g.shape] : { cut: 'shell', legs: 'plain', hat: 'helmet', eyes: 'goggles', hands: 'gloves' }[g.shape];
    const tint = (role, name) => { const on = now.colors?.[role] || first(role); return `<fieldset class="tint"><legend class="lab">${name}</legend><div class="cols">${[...new Set([on, ...now.tones.all])].map((c, i) => `<label style="--c:${c}"><input type="radio" name="hue-${role}" value="${c}" aria-label="${name} ${i + 1}" ${c === on ? 'checked' : ''}></label>`).join('')}</div></fieldset>`; };
    app.sheet(`<h2>Looks right?</h2><div class="scanCheck${g.tall ? ' tall' : ''}"><div class="scanOut"></div><div>${fits ? `<label class="lab">Closest shape<select id="scanShape">${fits.map(([k, n]) => `<option value="${k}" ${k === (now.shape || have) ? 'selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}${Object.entries(g.roles).map(([r, n]) => tint(r, n)).join('')}<label class="lab">Brightness<input type="range" id="scanLight" min=".6" max="1.8" step=".1" value="${now.light}"></label>${g.plain ? '' : `<label class="tick"><input type="checkbox" id="scanClean" ${now.clean ? 'checked' : ''}>Leave out the floor behind it</label>`}</div></div><p class="msg" id="scanMsg" role="alert"></p><p class="soft">${g.plain ? 'Friends see these colors.' : Object.keys(g.roles).length ? 'You see the picture on this device. Friends you ride with see the colors.' : 'You see the picture on this device.'}</p><div class="row"><button type="button" data-frame>Back</button><button type="button" class="main" data-wear>Wear it</button></div>`);
    $('.scanOut').append(canvas(now.pic));
  }
  async function finish() {
    const g = GEAR[now.kind], hue = Object.fromEntries(Object.keys(g.roles).map(r => [r, $(`[name=hue-${r}]:checked`).value])), s = { id: 's' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), kind: now.kind, colors: hue, shape: $('#scanShape')?.value, pic: canvas(now.pic).toDataURL('image/jpeg', .88), owner: app.owner(), at: Date.now() }, say = t => { $('#scanMsg').textContent = t; };
    if (shelf.length >= SCANMAX) return say(`You can keep ${SCANMAX} scans. Delete one first.`);
    try { keep([...shelf, s]); } catch { return say('This device is out of room for scans. Delete one first.'); }
    try { await hang(s); } catch (e) { console.warn(e); } now = null; app.close(); put(s); app.redraw(g.rail);
  }

  /* ---------- events ---------- */
  document.addEventListener('click', e => { const b = e.target.closest('[data-scan],[data-unscan],[data-turn],[data-next],[data-frame],[data-wear]'); if (!b) return; const d = b.dataset;
    if ('scan' in d) return open(d.scan);
    if (d.unscan) { const s = shelf.find(x => x.id === d.unscan); if (!s) return; if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = 'Really?'; return; } keep(shelf.filter(x => x !== s)); if (app.S().scan?.[s.kind] === s.id) app.wear({ scan: { [s.kind]: '' } }); M?.drop(s.id); M?.drop(s.id + '-back'); return app.redraw(); }
    if (!now) return;
    if ('turn' in d) { const c = now.corners, t = GEAR[now.kind].turn; now.corners = t === 'flip' ? [c[1], c[0], c[3], c[2]] : [...c.slice(t), ...c.slice(0, t)]; return trace(); }
    if ('next' in d) { if (!sound(now.corners)) { let m = $('#scanMsg'); if (!m) { $('.scanStage').insertAdjacentHTML('afterend', '<p class="msg" id="scanMsg" role="alert"></p>'); m = $('#scanMsg'); } m.textContent = 'The corners cross over or sit too close. Spread them around the item.'; return; } now.colors = now.shape = null; cut(); return check(); }
    if ('frame' in d) return frame();
    if ('wear' in d) { b.disabled = true; finish().finally(() => { b.disabled = false; }); } });
  document.addEventListener('change', e => { const t = e.target; if (t.dataset.photo) { const f = t.files[0]; t.value = ''; if (f) read(f, t.dataset.photo); return; }
    if (t.name?.startsWith('scan-')) { const s = shelf.find(x => x.id === t.value); return s ? (put(s), app.redraw()) : app.wear({ scan: { [t.name.slice(5)]: '' } }); }
    if (!now) return; if (t.name?.startsWith('hue-')) now.colors = { ...now.colors, [t.name.slice(4)]: t.value }; else if (t.id === 'scanShape') now.shape = t.value; else if (t.id === 'scanLight' || t.id === 'scanClean') { const id = t.id; if (id === 'scanLight') now.light = +t.value; else now.clean = t.checked; now.colors = null; cut(); check(); $('#' + id).focus(); } });
  document.addEventListener('pointerdown', e => { const c = now && e.target.closest('.corner'); if (!c) return; e.preventDefault(); c.focus({ preventScroll: true }); c.setPointerCapture(e.pointerId); const box = c.parentNode.getBoundingClientRect(), i = +c.dataset.corner, dx = e.clientX - box.left - now.corners[i][0] * box.width, dy = e.clientY - box.top - now.corners[i][1] * box.height; worn = q => move(i, (q.clientX - box.left - dx) / box.width, (q.clientY - box.top - dy) / box.height); });
  document.addEventListener('pointermove', e => worn?.(e)); for (const k of ['pointerup', 'pointercancel']) document.addEventListener(k, () => { worn = null; });
  document.addEventListener('keydown', e => { const c = now && e.target.closest?.('.corner'), d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!c || !d) return; e.preventDefault(); const i = +c.dataset.corner, s = e.shiftKey ? .05 : .005; move(i, now.corners[i][0] + d[0] * s, now.corners[i][1] + d[1] * s); });
  return { load, rack, open, claim(from, to) { const l = shelf.map(s => (s.owner || '') === from ? { ...s, owner: to } : s); try { keep(l); } catch {} } };
}
if (typeof module !== 'undefined') module.exports = { PHOTO, GEAR };
