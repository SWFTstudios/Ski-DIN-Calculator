/* Action cameras: what each one can do, and the settings you pick. Plain data and maths, no 3D in here.
   A camera is a sensor (how wide the glass sees, corner to corner, and its shape) plus the ways it can turn that into a picture.
   Angles: GoPro publishes 156 degrees for the HERO13 in full 8:7 and 159 for the MISSION 1 line, DJI publishes 155 for the Osmo Action 6.
   SuperView takes a 4:3 picture and HyperView the whole 8:7 one, both spread to 16:9: a third, and just over half, more height than Wide.
   Marked `about`: the maker gives no angle, so it is an estimate. */
const ACTIONCAM = (() => {
  const R = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  /* kind: fish (the glass as it is), stretch (a taller picture spread to fill the width), flat (straight lines stay straight),
     mix (between the two, k says how straight), planet (the whole world wrapped into a ball) */
  const LENS = {
    wide: { name: 'Wide', kind: 'fish', note: 'The full curve of the lens.' },
    super: { name: 'SuperView', kind: 'stretch', from: 4 / 3, note: 'A 4:3 picture spread to 16:9. More snow, more sky, faster edges.' },
    hyper: { name: 'HyperView', kind: 'stretch', from: 0, note: 'The whole sensor spread to 16:9. The most speed.' },
    linear: { name: 'Linear', kind: 'flat', fov: 90, note: 'Straight lines stay straight.' },
    narrow: { name: 'Narrow', kind: 'flat', fov: 66, note: 'Tighter, like a phone.' },
    standard: { name: 'Standard (Dewarp)', kind: 'flat', fov: 94, note: 'Straight lines stay straight.' },
    natural: { name: 'Natural Wide', kind: 'mix', k: .5, fov: 114, note: 'Wide, with the bend mostly taken out.' },
    ultra: { name: 'UltraWide', kind: 'fish', note: 'The full curve of the lens.' },
    mega: { name: 'MegaView', kind: 'mix', k: .62, fov: 118, note: 'Nearly as wide as UltraWide, with straighter edges.' },
    action: { name: 'UltraWide', kind: 'mix', k: .12, fov: 142, note: 'A wide cut from the full sphere.' },
    planet: { name: 'Tiny planet', kind: 'planet', note: 'The mountain becomes a ball under your feet.' },
    hole: { name: 'Rabbit hole', kind: 'planet', up: true, note: 'Tiny planet inside out: the snow wraps round the sky.' }
  };
  const STABLE = { off: ['Off', 1], on: ['On', .92], boost: ['Boost', .82], balance: ['Horizon balancing', .82], lock: ['Horizon lock', .82] }; // the second number is how much of the picture is left after steadying it
  const LOOK = { // contrast, colour, lifted shadows, tint (red, blue)
    natural: { name: 'Natural', c: 1, s: 1, lift: 0, tint: [1, 1] }, vivid: { name: 'Vibrant', c: 1.1, s: 1.2, lift: 0, tint: [1, 1.02] },
    cinema: { name: 'Cinematic', c: 1.08, s: .9, lift: .025, tint: [1.03, .97] }, flat: { name: 'Flat', c: .8, s: .8, lift: .06, tint: [1, 1] },
    log: { name: 'Log', c: .56, s: .5, lift: .16, tint: [1, 1] }, hdr: { name: 'HDR', c: .92, s: 1.14, lift: .02, tint: [1, 1] },
    teal: { name: 'Orange and teal', c: 1.08, s: 1.12, lift: .015, tint: [1.07, .97], split: 1 }, mono: { name: 'Black and white', c: 1.28, s: 0, lift: 0, tint: [1, 1] }
  };
  const looks = (names = {}) => Object.fromEntries(Object.entries(LOOK).filter(([k]) => names[k] !== null).map(([k, l]) => [k, names[k] || l.name]));
  const GOPRO = { off: 'Off', on: 'HyperSmooth', boost: 'HyperSmooth Boost', lock: 'Horizon Lock' }, DJI = { off: 'Off', on: 'RockSteady', boost: 'RockSteady+', balance: 'HorizonBalancing', lock: 'HorizonSteady' }, INSTA = { off: 'Off', on: 'FlowState', lock: '360° Horizon Lock' };
  const BALL = ['action', 'mega', 'linear', 'narrow', 'planet', 'hole'];
  const CAMERAS = {
    hero13: { brand: 'GoPro', name: 'HERO13 Black', deg: 156, shape: 8 / 7, lenses: ['wide', 'super', 'hyper', 'linear', 'narrow'], stable: GOPRO, looks: looks({ log: 'GP-Log', hdr: 'HLG HDR', teal: null, mono: null }) },
    hero13w: { brand: 'GoPro', name: 'HERO13 + Ultra Wide Lens Mod', deg: 177, about: true, shape: 8 / 7, lenses: ['wide', 'super', 'hyper', 'linear'], names: { wide: 'Ultra Wide', super: 'Ultra Wide SuperView', hyper: 'Ultra Wide HyperView' }, stable: GOPRO, looks: looks({ log: 'GP-Log', hdr: 'HLG HDR', teal: null, mono: null }) },
    mission1: { brand: 'GoPro', name: 'MISSION 1 PRO', deg: 159, shape: 4 / 3, lenses: ['wide', 'super', 'linear', 'narrow'], stable: GOPRO, looks: looks({ log: 'GP-Log2', hdr: 'HLG HDR', teal: null, mono: null }) },
    max2: { brand: 'GoPro', name: 'MAX2', ball: true, lenses: BALL, names: { mega: 'Wide' }, stable: { on: 'HyperSmooth', lock: 'Horizon Lock' }, looks: looks({ log: 'GP-Log', teal: null, mono: null }) },
    action6: { brand: 'DJI', name: 'Osmo Action 6', deg: 155, shape: 4 / 3, lenses: ['wide', 'natural', 'standard', 'narrow'], stable: DJI, looks: looks({ natural: 'Normal', vivid: 'Vivid', cinema: 'Film Tone', log: 'D-Log M', flat: null, teal: null, mono: null }) },
    osmo360: { brand: 'DJI', name: 'Osmo 360 II', ball: true, lenses: BALL, names: { mega: 'Natural Wide' }, stable: { on: 'RockSteady', lock: 'HorizonSteady' }, looks: looks({ natural: 'Normal', vivid: 'Vivid', log: 'D-Log M', flat: null, teal: null, mono: null }) },
    acepro2: { brand: 'Insta360', name: 'Ace Pro 2', deg: 154, about: true, shape: 4 / 3, lenses: ['ultra', 'mega', 'linear', 'narrow'], stable: INSTA, looks: looks({ natural: 'Leica Natural', vivid: 'Leica Vivid', cinema: 'Leica Eternal', log: 'I-Log', hdr: 'Active HDR', teal: 'Orange & Teal', mono: 'Leica B&W High Contrast' }) },
    x6: { brand: 'Insta360', name: 'X6', ball: true, lenses: BALL, stable: { on: 'FlowState', lock: '360° Horizon Lock' }, looks: looks({ log: 'I-Log', hdr: 'Active HDR', cinema: null, teal: 'Orange & Teal', mono: null }) }
  };
  /* Where it sits. `tilt` is how it is usually set up; the slider moves it from there. `see` is whether your own head is in the way. */
  const MOUNTS = {
    helmet: { name: 'Helmet, on top', group: 'On you', tilt: 0 }, side: { name: 'Helmet, on the side', group: 'On you', tilt: 0 }, chin: { name: 'Helmet, on the chin', group: 'On you', tilt: -3 }, eyes: { name: 'Goggles, at eye level', group: 'On you', tilt: 0 },
    chest: { name: 'Chest', group: 'On you', tilt: -18 }, pack: { name: 'Backpack pole, over your shoulder', group: 'On you', tilt: -16, see: true, stick: true },
    tip: { name: 'Nose of your skis or board', group: 'On your gear', tilt: 4, see: true }, back: { name: 'Nose, looking back at you', group: 'On your gear', tilt: 30, see: true }, tail: { name: 'Tail, looking forward', group: 'On your gear', tilt: 14, see: true },
    front: { name: 'Stick in front, looking back', group: 'Selfie stick', tilt: 0, see: true, stick: true }, behind: { name: 'Stick behind, following', group: 'Selfie stick', tilt: 0, see: true, stick: true }, beside: { name: 'Stick out to the side', group: 'Selfie stick', tilt: 0, see: true, stick: true }, above: { name: 'Stick overhead', group: 'Selfie stick', tilt: 0, see: true, stick: true }
  };
  const FRAMES = { fill: 'Fill the screen', '16:9': '16:9', '4:3': '4:3', '8:7': '8:7', '1:1': '1:1', '9:16': '9:16 vertical', '2.35:1': '2.35:1 cinema' };
  const SHUTTER = { auto: 'Auto (bright snow, crisp)', nd: 'ND filter (natural blur)', 60: '1/60', 120: '1/120', 240: '1/240', 480: '1/480', 1000: '1/1000', 4000: '1/4000' };
  const FPS = { 0: 'Smoothest', 24: '24', 30: '30', 60: '60' };
  const SLOW = { 1: 'Off', 2: 'Jumps at half speed', 4: 'Jumps at quarter speed' };
  const ISO = { 100: '100', 400: '400', 800: '800', 1600: '1600', 3200: '3200', 6400: '6400' };
  const SHARP = { low: 'Low', medium: 'Medium', high: 'High' };
  const LIMITS = { tilt: [-60, 60], pan: [-180, 180], stick: [.7, 3], zoom: [1, 2], ev: [-2, 2], wb: [2300, 10000] };
  const START = { camera: 'hero13', lens: 'super', mount: 'helmet', tilt: 0, pan: 0, stick: 1.4, zoom: 1, stable: 'on', look: 'vivid', ev: 0, wb: 0, iso: 100, sharp: 'medium', shutter: 'auto', fps: 0, slow: 1, frame: 'fill', wet: true };
  const SETS = {
    helmet: { name: 'Helmet POV', camera: 'hero13', lens: 'super', mount: 'helmet', stable: 'on', look: 'vivid' },
    chest: { name: 'Chest POV', camera: 'hero13', lens: 'hyper', mount: 'chest', stable: 'on', look: 'vivid' },
    chin: { name: 'Chin POV', camera: 'action6', lens: 'wide', mount: 'chin', stable: 'boost', look: 'natural' },
    selfie: { name: 'Invisible stick', camera: 'x6', lens: 'mega', mount: 'front', stable: 'lock', look: 'natural', stick: 1.7 },
    follow: { name: 'Follow stick', camera: 'x6', lens: 'action', mount: 'behind', stable: 'lock', look: 'natural', stick: 1.8 },
    nose: { name: 'Ski nose', camera: 'acepro2', lens: 'ultra', mount: 'back', stable: 'on', look: 'vivid' },
    planet: { name: 'Tiny planet', camera: 'x6', lens: 'planet', mount: 'above', stable: 'lock', look: 'vivid', stick: 1.4 },
    raw: { name: 'Old school', camera: 'hero13', lens: 'wide', mount: 'chest', stable: 'off', look: 'natural', frame: '4:3', fps: 30 }
  };
  const num = (v, [a, b], or) => Number.isFinite(+v) && v !== null && v !== '' ? clamp(+v, a, b) : or, pick = (v, list, or) => Object.hasOwn(list, String(v)) ? v : or;
  /* Settings that make sense together, whatever was saved or passed in. A camera only offers its own lenses, steadying and looks. */
  function clean(o) {
    const s = { ...START, ...(o && typeof o === 'object' ? o : {}) }, out = {}; out.camera = pick(s.camera, CAMERAS, START.camera); const c = CAMERAS[out.camera];
    out.lens = c.lenses.includes(s.lens) ? s.lens : c.lenses[0]; out.mount = pick(s.mount, MOUNTS, START.mount);
    out.stable = Object.hasOwn(c.stable, s.stable) ? s.stable : s.stable === 'balance' || s.stable === 'lock' ? 'lock' : 'on'; out.look = Object.hasOwn(c.looks, s.look) ? s.look : 'natural';
    for (const k of ['tilt', 'pan', 'stick', 'zoom', 'ev']) out[k] = num(s[k], LIMITS[k], START[k]); out.wb = +s.wb ? num(s.wb, LIMITS.wb, 0) : 0;
    out.iso = +pick(s.iso, ISO, START.iso); out.sharp = pick(s.sharp, SHARP, START.sharp); out.shutter = String(pick(s.shutter, SHUTTER, START.shutter)); out.fps = +pick(s.fps, FPS, START.fps); out.slow = +pick(s.slow, SLOW, 1); out.frame = pick(s.frame, FRAMES, 'fill'); out.wet = !!s.wet;
    return out;
  }
  const lensName = (camera, lens) => CAMERAS[camera].names?.[lens] || LENS[lens].name;
  const frameShape = (frame, screen) => { if (!frame.includes(':')) return screen; const [a, b] = frame.split(':'); return a / b; };
  /* The lens for these settings on a screen of this shape. The picture runs from -1 to 1 both ways. Each point is spread by `ax`, `ay`, then
     scaled by `w`, `h` to a spot on the sensor. How far that spot is from the middle gives the angle: directly when k is 0, through a tangent as k nears 1. */
  function optics(s, screen) {
    const cam = CAMERAS[s.camera], L = LENS[s.lens], shape = frameShape(s.frame, screen), tall = shape < 1, A = tall ? 1 / shape : shape; // held upright, the sensor turns with the camera
    let w, h, a = 1, k = 0;
    const flat = (deg, k) => { const t = deg * R / 2; return k ? Math.tan(k * t) / k : t; };
    if (L.kind === 'planet') { k = .5; h = flat(L.up ? 262 : 244, k); w = h * A; }
    else if (L.kind === 'flat' || L.kind === 'mix') { k = L.kind === 'flat' ? 1 : L.k; w = flat(L.fov * (s.camera === 'hero13w' ? 1.16 : 1), k); h = w / A; }
    else {
      const d = cam.deg * R / 2, sw = d * cam.shape / Math.hypot(1, cam.shape), sh = d / Math.hypot(1, cam.shape), B = L.kind === 'stretch' ? L.from || cam.shape : A;
      w = Math.min(sw, sh * B); h = w / B;
      if (L.kind === 'stretch') { if (A > B) a = Math.min(1.4, A / B); else w = h * A; }
    }
    const crop = STABLE[s.stable][1] / s.zoom; if (L.kind !== 'planet') { w *= crop; h *= crop; } else { w /= s.zoom; h /= s.zoom; }
    const box = shape > screen ? [1, screen / shape] : [shape / screen, 1];
    return tall ? { w: h, h: w, ax: 1, ay: a, k, box, shape } : { w, h, ax: a, ay: 1, k, box, shape };
  }
  const spread = (x, a) => a * x + (1 - a) * x * x * x;
  // Which way a point of the picture looks, as [right, up, forward]. Null is outside the image circle.
  function ray(o, x, y) { const u = spread(x, o.ax) * o.w, v = spread(y, o.ay) * o.h, r = Math.hypot(u, v), t = o.k ? Math.atan(o.k * r) / o.k : r; if (t >= Math.PI) return null; const s = r > 1e-6 ? Math.sin(t) / r : 1; return [u * s, v * s, Math.cos(t)]; }
  // Degrees across, up and corner to corner.
  function field(o) { const at = (x, y) => { const u = spread(x, o.ax) * o.w, v = spread(y, o.ay) * o.h, r = Math.hypot(u, v); return 2 * (o.k ? Math.atan(o.k * r) / o.k : r) / R; }; return { across: at(1, 0), up: at(0, 1), corner: at(1, 1) }; }
  // How long the shutter is open, in seconds. An ND filter gives the usual half a frame.
  const shutter = s => s.shutter === 'auto' ? 1 / 640 : s.shutter === 'nd' ? .5 / (s.fps || 30) : 1 / s.shutter;
  return { CAMERAS, LENS, LOOK, MOUNTS, STABLE, FRAMES, SHUTTER, FPS, SLOW, ISO, SHARP, LIMITS, START, SETS, clean, lensName, optics, ray, field, shutter };
})();
globalThis.ACTIONCAM = ACTIONCAM; // actionview.js reads it from here
if (typeof module !== 'undefined') module.exports = ACTIONCAM;
