/* The still that opens under each body-position tip. It is a photo of your own rider at that moment, taken from the side that shows
   the tip best, with the thing the tip talks about drawn on top. world.js takes the photo; this file frames it and marks it up. */
import * as T from './vendor/three-0.170.0.module.min.js';
const V = (...p) => new T.Vector3(...p), UP = V(0, 1, 0), INK = '#14181b', YELLOW = '#ffd400', BLUE = '#2f6bff', HOT = '#ff5a3c';

// Where the photographer stands, in rider terms: [to the rider's left, up, in front], then how far away in body heights.
const SHOTS = {
  shoulders: [.4, .8, 1, 1.2], arms: [.6, .35, 1, 1.35], core: [1, .12, .28, 1.3], hips: [1, .1, .3, 1.5], knees: [1, .12, .5, 1.1], ankles: [1, .22, .55, .8],
};
// On skis the lean of a turn or a brake only shows from the front. A board leans toward the toes or heels, which shows from the side.
const FRONT = { shoulders: [.15, .4, 1, 1.4], arms: [.15, .3, 1, 1.5], core: [.1, .2, 1, 1.5], hips: [.1, .2, 1, 1.6], knees: [.2, .15, 1, 1.35], ankles: [.25, .3, 1, .95] };
const facing = (r, phase) => !r.board && ['arc', 'change', 'stop', 'wedge'].includes(phase);

/* The move in each tip, as an arrow on the picture: [words, left, up, forward]. `out` points both sides away from the body, `in` toward it.
   A tip without a move ("stay level") has no arrow, only its guide lines. */
const MOVES = {
  stand: { ankles: ['Shins forward', 0, 0, 1] },
  load: { arms: ['Forward and low', 0, -.35, 1], hips: ['Sink', 0, -1, 0], knees: ['Bend', 0, -.25, 1], ankles: ['Press the tongue', 0, 0, 1] },
  pop: { shoulders: ['Rise straight up', 0, 1, 0], arms: ['Up and forward', 0, 1, .7], hips: ['Stand up tall', 0, 1, 0], knees: ['Straighten', 0, 1, 0], ankles: ['Push down', 0, -1, 0] },
  air: { arms: ['Wide', 'out'], core: ['Knees come up', 0, 1, 0], hips: ['Tuck under', 0, 0, 1], knees: ['Pull up', 0, 1, 0], ankles: ['Toes up', 0, 1, .2] },
  spin: { shoulders: ['Lead the turn', 'turn'], arms: ['In to spin faster', 'in'], hips: ['Follow the shoulders', 'turn'] },
  flip: { arms: ['Hands to knees', 0, -1, .3], core: ['Curl', 0, -.4, 1], knees: ['To your chest', 0, 1, 0] },
  grab: { shoulders: ['Dip a little', 0, -1, 0], arms: ['Bring it to your hand', 'grab'], core: ['Crunch', 0, -.5, 1], hips: ['Stay under you', 0, 0, 1], knees: ['Pull up', 0, 1, 0] },
  land: { arms: ['Keep them forward', 0, 0, 1], hips: ['Then sink', 0, -1, 0], knees: ['Bend smoothly', 0, -.2, 1], ankles: ['Shins into tongues', 0, 0, 1] },
  slide: { arms: ['Wide and level', 'out'], ankles: ['Press flat', 0, -1, 0] },
  arc: { arms: ['Both ahead', 0, 0, 1], hips: ['Move inside', 'inside'], ankles: ['Roll the ankles', 'inside'] },
  change: { hips: ['Over and down the hill', 0, -.2, 1], knees: ['Soften', 0, -1, 0] },
  wedge: { arms: ['Forward', 0, 0, 1], ankles: ['Heels out', 'out'] },
  stop: { hips: ['Sink', 0, -1, 0], knees: ['Bend and push', 0, -1, 0] },
  bump: { core: ['Pull the knees up', 0, 1, 0], knees: ['Fold', 0, 1, 0], ankles: ['Tips down', 0, -1, .5] },
};
const BOARD = {
  stand: { ankles: null }, load: { arms: null, knees: ['Bend both', 0, -1, 0], ankles: ['Whole foot down', 0, -1, 0] }, pop: { arms: ['Lift both', 'lift'], ankles: ['Push down', 0, -1, 0] },
  air: { arms: ['Open', 'out'], hips: null }, spin: { arms: ['Swing with the spin', 'turn'] }, flip: { arms: ['Tuck in', 'in'] }, land: { arms: ['Out for balance', 'out'], ankles: ['Base flat', 0, -1, 0], knees: ['Bend', 0, -1, 0] },
  arc: { arms: null, knees: ['Bend more', 0, -1, 0] }, change: { hips: ['Across the board', 0, 0, 1] }, stop: { arms: ['Out', 'out'] }, bump: { arms: ['Out', 'out'] }, slide: {}, grab: { hips: null },
};
export const move = (board, phase, part) => board && BOARD[phase] && part in BOARD[phase] ? BOARD[phase][part] : MOVES[phase]?.[part] ?? null;
// What the marks mean, said under the picture and read out in place of it.
export const LEGEND = {
  head: 'The line runs from the goggles to what you look at.', shoulders: 'Yellow line: shoulders. Blue line: hips.', arms: 'The rings mark both hands.',
  core: 'Yellow line: your back. Dashed line: upright.', hips: 'Yellow line: back to hip to knee. Dashed line: straight down to your feet.', knees: 'Yellow line: hip to knee to ankle.', ankles: 'Yellow line: your shin. Dashed line: upright from the boot.',
};
const LEADING = ['spin', 'flip'];
export const legend = (part, phase) => part === 'head' && LEADING.includes(phase) ? 'The arrow shows where the eyes point.' : LEGEND[part];

/* Every point a mark can hang on, in the world. */
export function points(r) {
  const at = v => r.body.localToWorld(v.clone()), dir = (...p) => V(...p).transformDirection(r.body.matrixWorld), j = r.joints();
  r.head.updateWorldMatrix(true, false);
  const p = Object.fromEntries(Object.entries(j).map(([k, v]) => [k, Array.isArray(v) ? v.map(at) : at(v)]));
  return { ...p, eyes: r.head.localToWorld(V(0, .005 * r.H, .08 * r.H)), gaze: V(0, 0, 1).transformDirection(r.head.matrixWorld), left: dir(1, 0, 0), chest: p.shoulders[0].clone().sub(p.shoulders[1]).normalize(), up: dir(0, 1, 0), front: dir(0, 0, 1) };
}
export function frame(cam, r, part, phase, target, floor, blocked) {
  const p = points(r), H = r.H;
  cam.up.copy(UP); cam.fov = 34; let focus;
  if (part === 'head') {
    const leading = LEADING.includes(phase), way = (leading ? p.gaze : target.clone().sub(p.eyes)).clone().setY(0).normalize(), side = V().crossVectors(UP, way);
    if (leading) { focus = p.eyes.clone().addScaledVector(p.gaze, .22 * H); cam.position.copy(p.eyes).addScaledVector(side, .95 * H).addScaledVector(way, .75 * H).addScaledVector(UP, .2 * H); }
    else { cam.fov = 48; const to = target.clone().sub(p.eyes).normalize(); focus = p.eyes.clone().addScaledVector(to, (1.5 - 1.2 * Math.abs(to.y)) * H); cam.position.copy(p.eyes).addScaledVector(way, -.95 * H).addScaledVector(side, .62 * H).addScaledVector(UP, .3 * H); }
  } else {
    const [l, u, f, far] = part === 'hips' && phase === 'spin' ? [.7, .6, 1, 1.5] : (facing(r, phase) ? FRONT : SHOTS)[part];
    // Stand square to the rider, however they are tipped, and pick the side that is higher up so the snow is never in the way.
    const left = (['shoulders', 'arms'].includes(part) ? p.chest : p.left).clone(), front = V().crossVectors(left, p.up).normalize(); if (left.y * l < -.25) left.negate();
    const feet = p.feet[0].clone().lerp(p.feet[1], .5), top = p.neck;
    focus = part === 'ankles' ? feet.clone().lerp(p.knees[0].clone().lerp(p.knees[1], .5), .35) : part === 'knees' ? p.knees[0].clone().lerp(p.knees[1], .5) : part === 'hips' ? p.hip.clone().lerp(feet, .25) : part === 'core' ? p.hip.clone().lerp(top, .5) : part === 'shoulders' ? top.clone().lerp(p.hip, .25) : top.clone().lerp(p.hip, .45);
    const stand = s => cam.position.copy(focus).add(left.clone().multiplyScalar(l * s).addScaledVector(p.up, u).addScaledVector(front, f).normalize().multiplyScalar(far * H * (part === 'ankles' ? 1.24 : 1.14)));
    // A ramp or a rail in between? Try from the other side.
    stand(1); if (blocked(focus, cam.position)) { stand(-1); if (blocked(focus, cam.position)) stand(1); }
  }
  cam.position.y = Math.max(cam.position.y, floor(cam.position) + .3);
  if (Math.abs(focus.clone().sub(cam.position).normalize().y) > .85) cam.up.copy(p.up);
  cam.lookAt(focus); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  return p;
}
export function draw(g, w, h, cam, r, p, part, phase, target, spin = 1) {
  const k = w / 720, H = r.H, px = v => { const n = v.clone().project(cam); return [(n.x + 1) / 2 * w, (1 - n.y) / 2 * h]; };
  const stroke = (pts, colour, width, dash = []) => { for (const [c, t] of [[INK, width + 5], [colour, width]]) { if (dash.length && c === INK) continue; g.strokeStyle = c; g.lineWidth = t * k; g.setLineDash(dash.map(n => n * k)); g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.stroke(); } g.setLineDash([]); };
  const line = (vs, colour = YELLOW, width = 6, dash) => stroke(vs.map(px), colour, width, dash);
  const dots = (vs, colour = '#fff') => vs.forEach(v => { const [x, y] = px(v); g.beginPath(); g.arc(x, y, 7 * k, 0, 7); g.fillStyle = colour; g.fill(); g.strokeStyle = INK; g.lineWidth = 3 * k; g.stroke(); });
  const ring = (v, size, colour) => { const [x, y] = px(v); for (const [c, t] of [[INK, 9], [colour, 5]]) { g.strokeStyle = c; g.lineWidth = t * k; g.beginPath(); g.arc(x, y, size * k, 0, 7); g.stroke(); } };
  const used = [];
  // `dx,dy` is the way an arrow points: the words go past its tip instead of over it.
  const label = (text, x, y, bg = INK, ink = '#fff', dx = 0, dy = 0) => {
    g.font = `600 ${26 * k}px Archivo,system-ui,sans-serif`; const tw = g.measureText(text).width + 24 * k, th = 40 * k; if (dx || dy) { x += dx * (tw / 2 + 24 * k); y += dy * (th / 2 + 24 * k); }
    x = Math.max(8 * k, Math.min(w - tw - 8 * k, x - tw / 2)); y = Math.max(8 * k, Math.min(h - th - 8 * k, y - th / 2));
    for (const u of used) if (x < u[0] + u[2] && x + tw > u[0] && y < u[1] + th + 6 * k && y + th + 6 * k > u[1]) y = u[1] + th + 8 * k > h - th ? u[1] - th - 8 * k : u[1] + th + 8 * k;
    used.push([x, y, tw]); g.fillStyle = bg; g.beginPath(); g.roundRect(x, y, tw, th, 10 * k); g.fill(); g.fillStyle = ink; g.textBaseline = 'middle'; g.fillText(text, x + 12 * k, y + th / 2 + k);
  };
  const tip = (a, b, colour) => { const t = Math.atan2(b[1] - a[1], b[0] - a[0]), s = 24 * k; g.beginPath(); g.moveTo(b[0] + Math.cos(t) * s * .6, b[1] + Math.sin(t) * s * .6); [2.5, -2.5].forEach(o => g.lineTo(b[0] + Math.cos(t + o) * s, b[1] + Math.sin(t + o) * s)); g.closePath(); g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 6 * k; g.stroke(); g.fillStyle = colour; g.fill(); };
  // Arrows keep a readable length on screen even when they point toward the camera.
  const arrow = (from, dir, len, colour = HOT) => { const a = px(from); let b = px(from.clone().addScaledVector(dir, len)); const n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, want = Math.max(70 * k, Math.min(150 * k, n)); b = [a[0] + (b[0] - a[0]) / n * want, a[1] + (b[1] - a[1]) / n * want]; stroke([a, b], colour, 9); tip(a, b, colour); return [...b, (b[0] - a[0]) / want, (b[1] - a[1]) / want]; };
  const near = p.knees[0].distanceTo(cam.position) < p.knees[1].distanceTo(cam.position) ? 0 : 1, mid = a => a[0].clone().lerp(a[1], .5), b = r.touch.body, deg = v => Math.round(v) + '°';
  const later = [], number = () => facing(r, phase) || later.forEach(f => f()), beside = (...a) => later.push(() => tag(...a)), tag = (v, text, off) => { const [x, y] = px(v), c = px(p.hip)[0]; label(text, x + (x < c ? -1 : 1) * off * k, y, '#fff', INK); };
  let anchor = p.hip;

  if (part === 'head') {
    if (LEADING.includes(phase)) { const [x, y, dx, dy] = arrow(p.eyes, p.gaze, .5 * H); label('Eyes lead', x, y, INK, '#fff', dx, dy); }
    else { line([p.eyes, target.point], YELLOW, 5, [16, 13]); ring(target.point, 24, YELLOW); const [x, y] = px(target.point); label(target.label === 'Scan horizon' ? 'Far ahead' : target.label, x, y - 56 * k); }
    return;
  }
  if (part === 'shoulders') { const wide = (a, x) => { const v = a[1].clone().sub(a[0]).multiplyScalar(x); return [a[0].clone().sub(v), a[1].clone().add(v)]; }; line(wide(p.hips, .45), BLUE, 6); line(wide(p.shoulders, .35)); dots(p.shoulders); anchor = p.shoulders[p.held >= 0 ? p.held : near]; }
  if (part === 'arms') { p.hands.forEach(v => ring(v, 34, YELLOW)); anchor = p.hands[near]; }
  if (part === 'core') { line([p.hip, p.hip.clone().addScaledVector(p.up, .42 * H)], BLUE, 5, [14, 12]); line([p.hip, p.neck]); dots([p.hip, p.neck]); beside(p.neck, deg(Math.max(0, b.back)) + ' forward', 120); anchor = p.hip.clone().lerp(p.neck, .5); }
  if (part === 'hips') { const f = mid(p.feet), drop = p.up.clone().multiplyScalar(-p.hip.clone().sub(f).dot(p.up)); line([p.hip, p.hip.clone().add(drop)], BLUE, 5, [14, 12]); line([p.neck, p.hips[near], p.knees[near]]); dots([p.hips[near], p.knees[near]]); beside(p.hips[near], deg(b.hips[near]) + ' bend', 110); }
  if (part === 'knees') { line([p.hips[near], p.knees[near], p.feet[near]]); dots([p.hips[near], p.knees[near], p.feet[near]]); beside(p.knees[near], deg(b.knees[near]) + ' bend', 118); anchor = p.knees[near]; }
  if (part === 'ankles') { line([p.feet[near], p.feet[near].clone().addScaledVector(p.soles[near], .24 * H)], BLUE, 5, [14, 12]); line([p.feet[near], p.knees[near]]); dots([p.feet[near], p.knees[near]]); beside(p.feet[near].clone().lerp(p.knees[near], .75), deg(b.ankles[near]) + ' flex', 110); anchor = p.feet[near].clone().lerp(p.knees[near], .55); }

  const mv = move(r.board, phase, part); if (!mv) return number();
  const [text, ...go] = mv, both = part === 'arms' ? p.hands : part === 'ankles' ? p.feet : [anchor]; let end;
  if (go[0] === 'grab') { if (p.held < 0) return number(); end = arrow(p.hands[p.held].clone().addScaledVector(p.up, -.26 * H), p.up, .16 * H); const [x, y] = px(p.hands[p.held].clone().addScaledVector(p.up, -.26 * H)); end = [x, y + 30 * k]; }
  else if (go[0] === 'out' || go[0] === 'in') both.forEach((v, i) => { const d = (part === 'arms' ? p.chest : p.left).clone().multiplyScalar((i ? -1 : 1) * (go[0] === 'in' ? -1 : 1)); if (part === 'ankles') d.addScaledVector(p.front, -1).normalize(); arrow(v, d, .2 * H); }), end = [(px(both[0])[0] + px(both[1])[0]) / 2, Math.max(px(both[0])[1], px(both[1])[1]) + 66 * k];
  else if (go[0] === 'lift') both.forEach(v => { end = arrow(v, p.up, .2 * H); });
  else if (go[0] === 'inside') { const d = p.up.clone().addScaledVector(p.snow, -p.up.dot(p.snow)); if (d.lengthSq() < 1e-4) return number(); end = arrow(anchor, d.normalize(), .25 * H); }
  else if (go[0] === 'turn') { // round the front of the body, the way it is turning
    const c = part === 'hips' ? p.hip : mid(p.shoulders), l = part === 'hips' ? p.left : p.chest, f = V().crossVectors(l, p.up).normalize(), pts = Array.from({ length: 15 }, (_, i) => { const a = (i / 14 * 2 - 1) * 1.15 * spin; return px(c.clone().addScaledVector(f, Math.cos(a) * .3 * H).addScaledVector(l, Math.sin(a) * .3 * H)); });
    stroke(pts, HOT, 9); tip(pts[12], pts[14], HOT); end = [pts[7][0], pts[7][1] + 46 * k]; }
  else { const d = p.left.clone().multiplyScalar(go[0]).addScaledVector(p.up, go[1]).addScaledVector(p.front, go[2]).normalize(); (part === 'arms' ? p.hands : [anchor]).forEach(v => { end = arrow(v, d, .22 * H); }); }
  label(text, end[0], end[1], HOT, INK, end[2], end[3]); number();
}
