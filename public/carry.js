/* Things a rider holds that have weight of their own: ski poles against the snow, two poles in one hand, and a boombox.
   Everything works in the world, not on the rider, so nothing here knows about tricks. rider.js says where the hand is and gets back where
   the thing is. Without a time step nothing moves, so stills and lessons get the plain pose. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { put, join } from './kit.js';
import { weight } from './flow.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), G = 9.81;

/* ---------- a ski pole on the snow ----------
   A pole is stiff and as long as it is, and the hand is where it is. So when the tip meets the snow it can only go round the hand: on the
   snow it lies on a circle about the spot under the fist. The snow then pulls it backwards along that circle, and it skips a little.
   A planted tip stays where it went in, and swings round the outside of you as you ride past it. */
const BITE = .012;
export function makeProd() {
  const pin = V(), way = V(), was = V(), feet = V(); let pinned = 0, spent = false, clock = 0;
  const prod = { on: 0, hit: 0, at: V(), speed: 0, reset() { pinned = 0; spent = false; prod.on = prod.hit = prod.speed = 0; was.set(0, 0, 0); clock = 0; },
    /* `fist` and `tip` in the world; `tip` is moved to where it can be. `plant` 0 to 1 is how much the rider means to touch the snow, `ahead`
       the way they ride and `out` the side the hand is on. `firm` is a pole that is being pushed on, which goes in deeper and never skips. */
    settle(fist, tip, len, dt, snow, { plant = 0, ahead, out, firm = 0 } = {}) {
      const met = was.lengthSq() > 0 && was.distanceTo(fist) < 2.5 && dt > 0; if (met) feet.subVectors(fist, was).divideScalar(dt); else feet.set(0, 0, 0); was.copy(fist); prod.speed = Math.hypot(feet.x, feet.z); prod.hit = 0; clock += dt;
      if (plant < .1) spent = false;
      if (plant > .3 && !pinned && !spent && ahead) { // it goes in ahead of the boot and outside it
        const h = fist.y - snow(fist.x, fist.z); if (h < len * .985 && h > .2) { const d = Math.sqrt(len * len - h * h); pin.copy(fist).addScaledVector(ahead, d * .53).addScaledVector(out, d * .85); pinned = 1e-4; prod.hit = 1; } }
      if (pinned) { pinned += dt; way.subVectors(pin, fist); const back = ahead ? way.dot(ahead) : 0; if (back < -.42 || pinned > .5 || way.lengthSq() > 9) { pinned = 0; spent = true; } }
      let g = snow(tip.x, tip.z) - BITE; const low = g - tip.y, on = pinned > 0 || low > -.004;
      if (!on) { prod.on = 0; prod.at.copy(tip); return tip; }
      way.set(tip.x - fist.x, 0, tip.z - fist.z); if (pinned) way.set(pin.x - fist.x, 0, pin.z - fist.z);
      else if (prod.speed > .3 && !firm) { const l = way.length(), k = (1 - Math.exp(-dt * 5)) * clamp(prod.speed / 4) * l / prod.speed; way.x -= feet.x * k; way.z -= feet.z * k; } // dragged
      if (way.lengthSq() < 1e-6) way.set(-feet.x, 0, -feet.z); if (way.lengthSq() < 1e-6) way.set(0, 0, -1); way.normalize();
      // On rough snow at speed the tip chatters.
      const skip = pinned || firm ? 0 : .012 * clamp(prod.speed / 12) * Math.max(0, Math.sin(clock * 47) * Math.sin(clock * 29 + 1.3)), deep = firm ? Math.min(.05, low) : 0;
      for (let n = 0; n < 4; n++) { const h = clamp(fist.y - (g + skip - deep), -len * .98, len * .98), d = Math.sqrt(len * len - h * h); tip.copy(fist).addScaledVector(way, d); tip.y = fist.y - h; g = snow(tip.x, tip.z) - BITE; }
      if (!prod.on && !prod.hit && low > .01) prod.hit = .4; prod.on = skip > .004 ? .4 : 1; prod.at.copy(tip); return tip;
    }, get pinned() { return pinned > 0; } };
  return prod;
}
// A stiff pole from `fist`: if its tip is under the snow, or should be on it, it goes round the hand until it is there.
const toTip = V();
export function clearOfSnow(fist, tip, len, snow, on = false) {
  for (let n = 0; n < 4; n++) { const g = snow(tip.x, tip.z) - BITE; if (tip.y >= g && !on || Math.abs(tip.y - g) < .001) break; const h = clamp(fist.y - g, -len * .98, len * .98), d = Math.sqrt(len * len - h * h); if (on && fist.y - g > len) break; toTip.set(tip.x - fist.x, 0, tip.z - fist.z); if (toTip.lengthSq() < 1e-8) toTip.set(0, 0, -1); tip.copy(fist).addScaledVector(toTip.normalize(), d); tip.y = fist.y - h; }
  return tip;
}
/* The second of two poles held in one hand. It shares the grip, so it can only fan out a few degrees, and it knocks against the first one. */
export function makePartner() {
  const fan = V(), v = V(), was = V(), pull = V(), x = V(), y = V(); let on = false;
  return { reset() { on = false; },
    // `dir` is where the first one points, `flat` the way across the palm. Gives back where this one points.
    follow(dir, flat, dt, out) {
      x.copy(flat).addScaledVector(dir, -flat.dot(dir)).normalize(); y.crossVectors(dir, x);
      if (!on || was.angleTo(dir) > 1.2) { on = true; fan.set(.07, .02, 0); v.set(0, 0, 0); was.copy(dir); }
      if (dt > 0) { pull.subVectors(dir, was); const n = Math.max(1, Math.ceil(dt / .009)), h = dt / n, a = -pull.dot(x) / dt, b = -pull.dot(y) / dt; // it is late when the first one turns
        for (let i = 0; i < n; i++) { v.x += ((.07 - fan.x) * 260 - 9 * v.x + a * 26) * h; v.y += ((.02 - fan.y) * 260 - 9 * v.y + b * 26) * h; fan.x += v.x * h; fan.y += v.y * h; }
        if (fan.x < .03) { fan.x = .03; v.x = Math.abs(v.x) * .4; } if (fan.x > .17) { fan.x = .17; v.x *= -.3; } fan.y = clamp(fan.y, -.08, .08); was.copy(dir); }
      return out.copy(dir).addScaledVector(x, fan.x).addScaledVector(y, fan.y).normalize();
    } };
}

/* ---------- the boombox ----------
   No brand: two speakers, a tape deck, a dial and a handle. Its middle is the origin. x is through it (the speakers face +x), y up, z along it. */
export const BOX = { x: .058, y: .102, z: .205, bar: .082, kg: 4.2 }; // half sizes, and how far the handle stands above the top
export const DROP = BOX.y + BOX.bar; // from the fist round the handle to the middle of the box
export function boombox(look) {
  const { x, y, z } = BOX, body = look.boomColor || '#b9bdc0', dark = '#17191c', trim = look.trim || look.deck || '#d8632b', steel = '#878d92', H = Math.PI / 2, parts = [];
  const shell = new THREE.Shape(), r = .02; shell.absarc(z - r, y - r, r, 0, H); shell.absarc(-z + r, y - r, r, H, 2 * H); shell.absarc(-z + r, -y + r, r, 2 * H, 3 * H); shell.absarc(z - r, -y + r, r, 3 * H, 4 * H);
  const slab = (d, k, at) => new THREE.ExtrudeGeometry(shell, { depth: d - .008, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, -d / 2 + .004).scale(k, k, 1).rotateY(H).translate(at, 0, 0);
  parts.push([slab(x * 2 - .012, .985, -.004), dark], [slab(.03, 1, x - .021), body]);
  const disc = (rad, d, at, Y, Z, c, top = rad) => parts.push([put(new THREE.CylinderGeometry(rad, top, d, 28), at, Y, Z, 0, 0, H), c]), ring = (rad, t, at, Y, Z, c) => parts.push([put(new THREE.TorusGeometry(rad, t, 8, 32), at, Y, Z, 0, H), c]), bit = (a, b, c, X, Y, Z, col) => parts.push([put(new THREE.BoxGeometry(a, b, c), X, Y, Z), col]);
  for (const s of [1, -1]) { const Z = s * .128, Y = -.022; disc(.066, .006, x - .002, Y, Z, dark); ring(.064, .0045, x + .001, Y, Z, steel); ring(.05, .004, x + .001, Y, Z, '#2a2d31'); disc(.046, .004, x + .001, Y, Z, '#24272b'); disc(.02, .009, x + .003, Y, Z, trim, .016);
    for (let i = 0; i < 4; i++) { const a = H * i + H / 2; disc(.0035, .004, x + .003, Y + Math.sin(a) * .064, Z + Math.cos(a) * .064, dark); }
    disc(.017, .005, x - .001, .068, s * .176, dark); ring(.016, .002, x + .001, .068, s * .176, steel); }
  // the tape deck, its window with two reels, keys under it, and the dial with a needle along the top
  bit(.006, .07, .096, x, -.036, 0, '#33373c'); bit(.004, .04, .078, x + .003, -.03, 0, '#0c0e10'); for (const s of [1, -1]) { disc(.011, .003, x + .005, -.03, s * .02, '#d9d6cc'); disc(.004, .004, x + .006, -.03, s * .02, dark); }
  for (let i = 0; i < 6; i++) bit(.012, .011, .0125, x + .001, -.086, -.0375 + i * .015, i === 1 ? trim : steel);
  bit(.004, .026, .2, x, .07, 0, '#0f1214'); bit(.003, .003, .186, x + .002, .076, 0, '#d9d6cc'); bit(.004, .022, .003, x + .002, .07, .034, trim); for (let i = 0; i < 13; i++) bit(.003, i % 3 ? .004 : .007, .0014, x + .002, .0645, -.09 + i * .015, '#d9d6cc');
  for (const s of [-1, 1]) disc(.011, .012, x + .003, .038, s * .024, steel, .009);
  bit(.004, .005, .37, x + .001, .047, 0, trim);
  for (const s of [1, -1]) for (const q of [1, -1]) bit(.018, .008, .03, q * .03, -y - .003, s * .14, dark); // rubber feet
  parts.push([put(new THREE.CylinderGeometry(.0022, .0022, .3, 6), -.045, y - .004, -.03, H), steel], [put(new THREE.SphereGeometry(.004, 8, 6), -.045, y - .004, .12), steel]); // the aerial, folded away
  const bail = []; for (const s of [1, -1]) { bail.push([put(new THREE.CylinderGeometry(.016, .016, .012, 16), 0, 0, s * (z + .006), H), dark], [put(new THREE.BoxGeometry(.016, BOX.bar + .03, .008), 0, (BOX.bar + .03) / 2, s * (z + .009)), steel]); }
  bail.push([put(new THREE.CapsuleGeometry(.0105, z * 2 + .004, 4, 12), 0, BOX.bar + .03, 0, H), dark], [put(new THREE.CapsuleGeometry(.0135, .12, 4, 12), 0, BOX.bar + .03, 0, H), '#24272b']);
  return { box: join(parts), bail: join(bail), hinge: y - .03 };
}

/* A box hanging from a fist. The bar can turn in the glove, so it swings freely towards the leg and away from it. Tipping one end up or
   twisting round works against the wrist, which gives. It hits legs and snow as a real box, and bounces off a little.
   `legs` are { a, b, r } in the world, with where they were a step ago in `a0`, `b0`. */
export function makeSwing() {
  const q = new THREE.Quaternion(), w = V(), at = V(), hv = V(), hv0 = V(), was = V(), acc = V(), r = V(), u = V(), t = V(), ax = V(), hx = V(), hz = V(), bx = V(), by = V(), bz = V(), p = V(), n = V(), arm = V(), low = V(), dq = new THREE.Quaternion(), inv = new THREE.Quaternion(); let on = false, knock = 0, scrape = 0;
  const spin = (axis, a) => { if (Math.abs(a) > 1e-7) q.premultiply(dq.setFromAxisAngle(axis, a)).normalize(); };
  // Something solid at `c`, pushing the box along `n_` by `deep`. The box can only turn round the fist to get out of the way.
  function push(c, n_, deep, vx, e, grip) {
    arm.subVectors(c, at); ax.crossVectors(arm, n_); const l = ax.length(); if (l < .04) return; ax.divideScalar(l); spin(ax, Math.min(.12, deep / l));
    const v = clamp(w.dot(ax) * l - vx, -3, 3); if (v < 0) { knock = Math.max(knock, -v); w.addScaledVector(ax, -(1 + e) * v / l); } if (grip) w.multiplyScalar(1 - grip);
  }
  return { q, get knock() { return knock; }, get scrape() { return scrape; }, reset() { on = false; knock = 0; },
    // Hanging still from `fist`, with its length along `bar`.
    hang(bar, face) { hz.copy(bar); hz.y = 0; if (hz.lengthSq() < 1e-4) hz.set(0, 0, 1); hz.normalize(); hx.crossVectors(low.set(0, 1, 0), hz); if (face && hx.dot(face) < 0) { hx.negate(); hz.negate(); } m4.makeBasis(hx, low, hz); q.setFromRotationMatrix(m4); w.set(0, 0, 0); return q; },
    middle(fist, out) { return out.set(0, -DROP, 0).applyQuaternion(q).add(fist); },
    step(dt, fist, bar, face, legs, snow, wind) {
      knock *= Math.exp(-dt * 6); scrape = 0;
      if (!on || was.distanceTo(fist) > 2.5) { on = true; this.hang(bar, face); was.copy(fist); hv0.set(NaN, 0, 0); return q; }
      hv.subVectors(fist, was).divideScalar(dt); if (Number.isNaN(hv0.x)) hv0.copy(hv); acc.subVectors(hv, hv0).divideScalar(dt).clampLength(0, 13); hv0.copy(hv);
      const N = Math.max(1, Math.ceil(dt * 180)), h = dt / N, I = 1 / (DROP * DROP + .012);
      for (let i = 1; i <= N; i++) {
        const k = i / N; at.lerpVectors(was, fist, k); m4.makeRotationFromQuaternion(q).extractBasis(bx, by, bz);
        // gravity, the pull of the hand, and the air on whichever side it shows to it
        r.copy(by).multiplyScalar(-DROP); u.set(wind ? wind.x : 0, wind ? wind.y : 0, wind ? wind.z : 0).sub(hv); const s = u.length(), area = Math.abs(u.dot(bx)) * BOX.y * BOX.z * 4 + Math.abs(u.dot(bz)) * BOX.y * BOX.x * 4;
        t.set(0, -G, 0).sub(acc).addScaledVector(u, s ? .66 * area / BOX.kg : 0); w.addScaledVector(ax.crossVectors(r, t), I * h);
        // the wrist: `bar` is where the glove wants the handle to point
        hz.copy(bar); if (hz.dot(bz) < 0) hz.negate(); ax.crossVectors(bz, hz); const yaw = ax.dot(by), tip = ax.dot(bx); w.addScaledVector(by, yaw * 95 * h).addScaledVector(bx, tip * 26 * h);
        if (by.y < .72) w.addScaledVector(ax.set(-by.z, 0, by.x).normalize(), (.72 - by.y) * 150 * h).multiplyScalar(Math.exp(-8 * h)); // the arm only lets it out so far
        const wy = w.dot(by), wx = w.dot(bx); w.addScaledVector(by, -wy * (1 - Math.exp(-9 * h))).addScaledVector(bx, -wx * (1 - Math.exp(-3.4 * h))).multiplyScalar(Math.exp(-1.4 * h)).clampLength(0, 9);
        const a = w.length(); if (a > 1e-6) spin(ax.copy(w).divideScalar(a), a * h);
        for (let j = 0; j < 2; j++) {
          for (const c of legs || []) for (let m = 0; m <= 5; m++) { // the nearest spot of the box to each point down the leg
            const f = m / 5; p.lerpVectors(c.a, c.b, f); low.lerpVectors(c.a0, c.b0, f).sub(p).multiplyScalar(-1); p.addScaledVector(low, k - 1); const px = low.x / dt - hv.x, py = low.y / dt - hv.y, pz = low.z / dt - hv.z;
            this.middle(at, u); inv.copy(q).invert(); n.subVectors(p, u).applyQuaternion(inv); const X = clamp(n.x, -BOX.x, BOX.x), Y = clamp(n.y, -BOX.y, BOX.y), Z = clamp(n.z, -BOX.z, BOX.z); r.set(n.x - X, n.y - Y, n.z - Z); let d = r.length(), deep;
            if (d > c.r) continue; if (d > 1e-5) { deep = c.r - d; r.divideScalar(-d); } else { const s_ = c.out ? Math.sign(low.copy(c.out).applyQuaternion(inv).x) || 1 : n.x > 0 ? -1 : 1; r.set(s_, 0, 0); deep = c.r + BOX.x + s_ * n.x; }
            n.set(X, Y, Z).applyQuaternion(q).add(u); r.applyQuaternion(q); push(n, r, deep, px * r.x + py * r.y + pz * r.z, .22);
          }
          if (snow) for (const X of [1, -1]) for (const Y of [-1, 1]) for (const Z of [1, -1]) { this.middle(at, u); n.set(X * BOX.x, Y * BOX.y, Z * BOX.z).applyQuaternion(q).add(u); const deep = snow(n.x, n.z) - n.y; if (deep > 0 && deep < 1.5) { scrape = Math.max(scrape, clamp(deep / .03)); push(n, r.set(0, 1, 0), deep, -hv.y, .1, .04); } }
        }
      }
      was.copy(fist); return q;
    } };
}
const m4 = new THREE.Matrix4();
/* The same box sitting on a shoulder or strapped to a back. It has only a little room: it hops when you land and leans as you turn. */
export function makePerch() {
  const hop = weight(17, .32, .05), lean = weight(10, .3, .05), e = new THREE.Euler();
  return { off: V(), q: new THREE.Quaternion(), reset() { hop.reset(); lean.reset(); this.off.set(0, 0, 0); this.q.identity(); },
    // `at` in the world, `turn` takes the world to the thing it sits on
    step(at, turn, dt) { const o = this.off.copy(hop.follow(at, dt)).applyQuaternion(turn); if (o.y < 0) o.y *= .12; o.x *= .4; o.z *= .5; const l = at_.copy(lean.follow(at, dt)).applyQuaternion(turn); this.q.setFromEuler(e.set(clamp(l.z * 2.6, -.13, .13), 0, clamp(-l.x * 2.6, -.13, .13))); } };
}
const at_ = V();
