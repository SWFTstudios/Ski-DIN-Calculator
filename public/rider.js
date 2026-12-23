/* The 3D rider: a jointed figure sized from height, weight and gear, plus the motion engine that performs a trick.
   Axes: +z downhill, +y up. In body space the chest faces +z and the rider's left is +x. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), rad = d => d * Math.PI / 180;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };

/* ---------- body ---------- */
export function makeRider(o) {
  const H = clamp(o.cm || 175, 90, 215) / 100, kg = clamp(o.kg || 74, 15, 200), g = clamp(Math.sqrt(kg / (H * H) / 23), .84, 1.4), board = o.sport === 'board';
  const mats = {}, mat = (c, k) => mats[c + (k || '')] ||= new THREE.MeshLambertMaterial({ color: c, flatShading: !!k }), geos = [];
  const mesh = (geo, c, parent) => { geos.push(geo); const m = new THREE.Mesh(geo, mat(c)); parent.add(m); return m; };
  const root = new THREE.Group(), spin = new THREE.Group(), inner = new THREE.Group(), body = new THREE.Group();
  const pivot = .52 * H; spin.rotation.order = 'YXZ'; spin.position.y = pivot; inner.position.y = -pivot;
  root.add(spin); spin.add(inner); inner.add(body);
  body.rotation.y = board ? (o.goofy ? Math.PI / 2 : -Math.PI / 2) : 0;
  const C = { jacket: o.jacket || '#ff5a2b', pants: o.pants || '#101a3c', helmet: o.helmet || '#f4f6ff', deck: o.deck || '#ffffff', skin: o.skin || '#c98d62' };
  const L = { thigh: .235 * H, shin: .245 * H, torso: .285 * H, up: .16 * H, fore: .16 * H }, R = { leg: .047 * H * g, arm: .034 * H * g, hipW: .052 * H * g, sh: .098 * H * Math.sqrt(g) };
  const seg = (r, len, c, p = body) => mesh(new THREE.CapsuleGeometry(r, len, 4, 10), c, p);

  /* skis or board: a thin box bent and shaped to the real length and widths */
  const plank = (len, tip, waist, tail, twin, c, accent) => {
    const geo = new THREE.BoxGeometry(1, .016, len, 2, 1, 36), p = geo.attributes.position, half = len / 2, col = [], c1 = new THREE.Color(c), c2 = new THREE.Color(accent);
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i), t = z / half, a = Math.abs(t), end = t > 0 ? tip : tail;
      const w = mix(waist, end, ease(a / .82)) * (a > .82 ? Math.sqrt(clamp(1 - ((a - .82) / .18) ** 2, .03)) : 1), lift = (t > 0 ? .09 : twin ? .07 : .012) * ease((a - .78) / .22) * Math.min(1, len / 1.5);
      p.setX(i, p.getX(i) * w); p.setY(i, p.getY(i) + lift); const k = t > .5 || (t < -.62) ? c2 : c1; col.push(k.r, k.g, k.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals(); geos.push(geo);
    const m = new THREE.MeshLambertMaterial({ vertexColors: true }); mats['p' + geo.id] = m; return new THREE.Mesh(geo, m);
  };
  const gearG = [new THREE.Group(), new THREE.Group()], base = board ? .075 : .085, foot = clamp((o.bsl || 310) / 1000, .2, .38);
  let deck = null;
  if (board) {
    const len = clamp(o.boardLen || H * 100 * .88, 90, 175) / 100;
    deck = new THREE.Group(); const m = plank(len, .295, .252, .295, true, C.deck, C.jacket); m.rotation.y = Math.PI / 2 * (o.goofy ? -1 : 1); m.position.y = .02; deck.add(m); body.add(deck);
  }
  const markers = [];
  const boots = [1, -1].map((s, i) => {
    const G = gearG[i]; body.add(G);
    if (!board) {
      const len = clamp(o.skiLen || H * 100 * .95, 80, 205) / 100, m = plank(len, (o.tip || 116) / 1000, (o.waist || 88) / 1000, (o.tail || 110) / 1000, o.twin !== false, C.deck, C.jacket);
      m.position.set(0, .02, clamp(-(o.mount ?? -2), -8, 14) / 100); G.add(m);
      const marker = mesh(new THREE.BoxGeometry(.038, .022, len * .78), '#ff3800', G);
      marker.position.set(-s * .04, .047, 0);
      marker.visible = false;
      markers.push(marker);
      const bd = mesh(new THREE.BoxGeometry(.07, .03, foot + .16), '#101a3c', G); bd.position.y = .034;
    } else { const d = mesh(new THREE.BoxGeometry(.13, .02, .24), '#101a3c', G); d.position.y = .03; const hb = mesh(new THREE.BoxGeometry(.11, .2, .02), '#101a3c', G); hb.position.set(0, .13, -.1); hb.rotation.x = .2; }
    const sole = mesh(new THREE.CapsuleGeometry(.05, foot * .62, 4, 8), board ? '#3a4568' : '#e9edfb', G); sole.rotation.x = Math.PI / 2; sole.position.set(0, base + .015, foot * .08);
    const cuff = mesh(new THREE.CylinderGeometry(.062, .058, .2, 10), board ? '#3a4568' : '#e9edfb', G); cuff.position.set(0, base + .13, -.03); cuff.rotation.x = .18;
    return G;
  });

  const torso = new THREE.Group(); body.add(torso);
  const chest = mesh(new THREE.CapsuleGeometry(.092 * H * g, L.torso * .62, 6, 14), C.jacket, torso); chest.scale.set(1.16, 1, .86); chest.position.y = L.torso * .52;
  const hem = mesh(new THREE.CylinderGeometry(.1 * H * g, .112 * H * g, .13 * H, 14), C.jacket, torso); hem.scale.z = .88; hem.position.y = .02 * H;
  const seat = mesh(new THREE.SphereGeometry(.098 * H * g, 14, 10), C.pants, torso); seat.scale.set(1.1, .8, .95); seat.position.y = -.03 * H;
  const head = new THREE.Group(); torso.add(head); head.position.y = L.torso + .085 * H;
  const face = mesh(new THREE.SphereGeometry(.066 * H, 16, 12), C.skin, head); face.position.set(0, -.012 * H, .008 * H);
  const lid = mesh(new THREE.SphereGeometry(.082 * H, 18, 12, 0, Math.PI * 2, 0, Math.PI * .56), C.helmet, head); lid.position.y = .008 * H;
  const gog = mesh(new THREE.CapsuleGeometry(.024 * H, .07 * H, 4, 10), '#101a3c', head); gog.rotation.z = Math.PI / 2; gog.position.set(0, .002 * H, .061 * H);
  const lens = mesh(new THREE.CapsuleGeometry(.018 * H, .066 * H, 4, 10), '#ff9a5c', head); lens.rotation.z = Math.PI / 2; lens.position.set(0, .002 * H, .069 * H);
  const collar = mesh(new THREE.CylinderGeometry(.045 * H, .06 * H * Math.sqrt(g), .05 * H, 10), C.jacket, torso); collar.position.y = L.torso + .015 * H;
  const legs = [1, -1].map(() => [seg(R.leg * 1.12, L.thigh, C.pants), seg(R.leg, L.shin * .7, C.pants)]);
  const arms = [1, -1].map(() => [seg(R.arm, L.up, C.jacket), seg(R.arm * .92, L.fore * .8, C.jacket), mesh(new THREE.SphereGeometry(.036 * H, 10, 8), '#101a3c', body)]);
  const poles = !board && o.poles ? [1, -1].map(() => mesh(new THREE.CylinderGeometry(.008, .006, H * .66, 5), '#101a3c', body)) : [];

  const q = new THREE.Quaternion(), d = V(), place = (m, a, b) => { d.subVectors(b, a); m.position.addVectors(a, b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(UP, d.normalize()); };
  const joint = (a, b, l1, l2, hint) => { // two-bone elbow or knee
    const ab = V().subVectors(b, a), len = Math.min(ab.length(), l1 + l2 - .002), n = ab.normalize(), x = (l1 * l1 - l2 * l2 + len * len) / (2 * len), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const side = hint.clone().addScaledVector(n, -hint.dot(n)).normalize(); return a.clone().addScaledVector(n, x).addScaledVector(side, h);
  };
  const reach = (a, b, l) => { const v = V().subVectors(b, a), n = v.length(); return n > l ? a.clone().addScaledVector(v, l / n) : b; };

  function pose(p) {
    markers.forEach((m,i) => { m.visible = p.outside === (i ? -1 : 1); });
    const cr = clamp(p.crouch ?? .35), wide = board ? .25 * H / 1.78 : mix(.095, .15, p.wide ?? .4) * H / 1.75, fz = p.footZ || [0, 0], lift = p.lift || [0, 0];
    const hold=p.grabK||0;
    if(!board && p.grab==='japan') {
      lift[0]=.25*hold;fz[0]=-.25*hold;fz[1]=.2*hold;
    }
    if(!board && p.grab==='blunt') {
      lift[0]=.22*hold;fz[0]=-.12*hold;
    }
    const feet = [1, -1].map((s, i) => V(s * wide, 0, fz[i]));
    boots.forEach((G, i) => { G.position.set(feet[i].x, lift[i] || 0, feet[i].z); G.rotation.y = board ? (i ? -1 : 1) * .18 : (i ? -1 : 1) * (Math.abs(p.skate || 0)*.38 - (p.wedge || 0)); G.rotation.x = board ? 0 : (p.tips || 0)+(i===0 && p.grab==='blunt'?1.02*hold:0); G.rotation.z = board ? 0 : (p.cross || 0) * (i ? 0 : 1); });
    const hipY = base + (L.thigh + L.shin) * (1 - .46 * cr) * .985, hip = V((p.hipX || 0) * H, hipY, -(.03 + .15 * cr) * H * (board ? .8 : 1) + (fz[0] + fz[1]) / 2 + (p.shift || 0));
    const leanA = (p.grab==="blunt"?-.65*hold:0)+(.12 + .72 * cr) * (board ? .72 : 1) + (p.lean || 0);
    torso.position.copy(hip); torso.rotation.set(leanA, 0, p.tilt || 0, 'YXZ'); torso.rotation.y = p.twist || 0;
    head.rotation.set(-leanA * .72 + (p.nod || 0), clamp(p.look || 0, -1.35, 1.35), 0);
    torso.updateMatrix();
    const at = (x, y, z) => V(x, y, z).applyMatrix4(torso.matrix);
    legs.forEach(([a, b], i) => { const s = i ? -1 : 1, h = V(hip.x + s * R.hipW, hipY, hip.z), an = V(feet[i].x, base + .16 + (lift[i] || 0), feet[i].z - .035), k = joint(h, an, L.thigh, L.shin * .82, V(s * (board ? .5 : .12), .1, 1)); place(a, h, k); place(b, k, an); });
    const flap = p.arms ?? .35, kind = p.grab, gk = p.grabK || 0;
    arms.forEach(([a, b, hand], i) => {
      const s = i ? -1 : 1, sh = at(s * R.sh * 1.12, L.torso * .86, 0);
      let to = at(s * (R.sh + (.1 + .13 * flap) * H), L.torso * (.42 + .42 * flap), (board ? .08 : .19) * H);
      if(p.counter){
        to.y+=s*p.counter*.11;
        to.z-=p.counter*H*(.12+s*.035);
        to.x+=s*Math.abs(p.counter)*.07;
      }
      if (p.push) {
        const swing=(p.beat+1)*.5;
        to.lerp(at(s*R.sh*1.45,L.torso*(.08+.57*swing),H*(swing*.47-.17)),p.push);
      } else if(p.skate) to.z-=s*p.skate*.32;
      const T = kind && gk > 0 ? grabAt(kind, s) : null; if (T) to = to.clone().lerp(T, ease(gk)); else if (kind && gk > 0) to = to.clone().lerp(at(s * (R.sh + .27 * H), L.torso * 1.05, -.03 * H), ease(gk));
      to = reach(sh, to, L.up + L.fore - .004); const e = joint(sh, to, L.up, L.fore, V(s * .5, -.6, -.7)); place(a, sh, e); place(b, e, to); hand.position.copy(to);
      if (poles[i]) { const len=H*.66, down=Math.min(len-.02,to.y-.02);
        const reachZ=Math.sqrt(Math.max(0,len*len-down*down));
        const tip=V(to.x+s*.05,to.y-down,to.z-reachZ); poles[i].visible = !(kind && gk > .2); place(poles[i], to, tip); }
    });
  }
  // s: +1 left hand, -1 right hand. Regular boarders ride left foot forward, so the back hand is the right one.
  function grabAt(kind, s) {
    const front = o.goofy ? -1 : 1, wide = board ? .25 * H / 1.78 : .11, y = base;
    if (!board) return {
      japan:s===-1?V(wide-.055,y+.22,-.22):null,
      blunt:s===1?V(wide,y+.83,-.52):null, safety: s === 1 ? V(wide + .1, y, -.02) : null, mute: s === -1 ? V(wide + .06, y, .22) : null }[kind];
    return { indy: s === -front ? V(0, .05, .14) : null, mute: s === front ? V(front * .06, .05, .14) : null, melon: s === front ? V(front * .08, .05, -.14) : null, method: s === front ? V(front * .1, .05, -.15) : null }[kind];
  }
  pose({});
  return { root, spin, inner, body, pose, board, H, pivot, o, dispose() { geos.forEach(x => x.dispose()); Object.values(mats).forEach(x => x.dispose()); root.removeFromParent(); } };
}

/* ---------- features: height of the ground or rail at distance d along the run-up ---------- */
export const RUN = { jump: 30, rail: 27, drop: 28 };
export const JUMP = { lip: 10, h: 1.25, table: .85, knuckle: 14.6, land: 17.6, end: 23.5 }, RAIL = { hop: 8, on: 9.4, off: 16.8, down: 18.6, h: .5 };
export const jumpGround = d => d < 6 || d > JUMP.end ? 0 : d <= JUMP.lip ? JUMP.h * ((d - 6) / 4) ** 1.7 : d < 10.3 ? 0 : d < JUMP.knuckle ? JUMP.table : JUMP.table * (1 - ease((d - JUMP.knuckle) / (JUMP.end - JUMP.knuckle)));
export const mogul = (x, z) => .24 * (Math.cos(z * 1.75) * Math.cos(x * 1.5) + 1) / 2 * 1.3;

/* Put rider r at distance d of the motion. `t` is seconds, for rhythm. Returns {x, y} on the slope and whether snow should spray. */
export function perform(r, m, d, t, dir = 1) {
  const p = { crouch: .35, arms: .3 }, out = { x: 0, y: 0, yaw: 0, roll: 0, spray: 0 };
  let pitch = 0, slope = 0, tilt = 0; // slope is the ramp's angle, seen from downhill
  const goofy = r.o.goofy ? -1 : 1, B = r.board;
  const sway = (amp, freq, hard) => { const w = freq * .3, a = d * w; out.x = Math.sin(a) * amp; const turn = Math.sin(a); out.yaw = Math.atan(Math.cos(a) * amp * w) * .95; out.roll = turn * (hard ? .66 : .44) * Math.min(1, amp / 2.2); p.crouch = .34 + .3 * Math.abs(turn) * (hard ? 1.15 : 1); out.spray = Math.abs(turn); if (!B) { if (m.guide && Math.abs(turn) > .17) p.outside = Math.sign(turn);
      p.lift = [0,1].map(i => -(i ? -1 : 1) * .117 * Math.tan(out.roll) * Math.cos(out.yaw));
      p.tilt = -out.roll * .55; p.twist = -out.yaw * .5; } p.footZ = B ? null : [turn * .06, -turn * .06]; };
  const air = (from, to, y0, y1, up) => { const k = clamp((d - from) / (to - from)); return [k, mix(y0, y1, k) + 4 * up * k * (1 - k)]; };
  const sw = m.sw ? 180 : 0;
  switch (m.kind) {
    case 'jump': case 'drop': {
      const isDrop = m.kind === 'drop', from = isDrop ? 9.4 : JUMP.lip, to = isDrop ? 17 : JUMP.land, big = Math.max(Math.abs(m.spin || 0), Math.abs(m.flip || 0));
      const [k, y] = isDrop ? air(from, to, 2.6, 0, .7) : air(from, to, JUMP.h, jumpGround(JUMP.land), 1.15 + big / 620);
      const turn = clamp((k - .02) / .93), kk = mix(turn, ease(turn), .45); // most of the turn at a steady rate, like the real thing
      if (d < from) { out.y = isDrop ? 2.6 : jumpGround(d); p.crouch = mix(.35, .72, ease((d - from + 5) / 3.4)) - .5 * ease((d - from + 1.2) / 1.2); slope = isDrop ? 0 : -.32 * ease((d - 7) / 3); p.twist = -Math.sign(m.spin || 0) * .5 * ease((d - from + 4) / 3); }
      else if (k < 1) { out.y = y; out.yaw = rad(m.spin || 0) * kk * (B ? goofy : 1); pitch = rad(m.flip || 0) * kk; slope = mix(isDrop ? 0 : -.32, isDrop ? .02 : .12, k); tilt = Math.sign(m.spin || 1) * rad(m.cork || 0) * Math.sin(Math.PI * k);
        const tuck = Math.sin(Math.PI * clamp((k - .05) / .85)); p.crouch = mix(.12, big || m.grab || isDrop ? .86 : .5, tuck); p.arms = m.grab ? .9 : .55; p.grab = m.grab; p.grabK = m.grab ? clamp(Math.sin(Math.PI * clamp((k - .12) / .72)) * 2.2) : 0; p.twist = Math.sign(m.spin || 0) * .5 * (1 - k); p.cross = m.grab === 'mute' && !B ? .16 * p.grabK : 0; if (m.grab === 'method') { p.lean = -.5 * p.grabK; tilt += .5 * p.grabK * goofy; } out.air = 1; }
      else { out.y = isDrop ? 0 : jumpGround(d); out.yaw = rad(m.spin || 0) * (B ? goofy : 1); p.crouch = mix(.86, .35, ease((d - to) / 4)); slope = isDrop ? 0 : .12 * (1 - ease((d - to) / 4)); out.spray = d < to + 2 ? 1 : 0; p.arms = .6; }
      break; }
    case 'rail': {
      const a = m.in || 0, b = m.out || 0, f = B ? goofy : 1, [k1, y1] = air(RAIL.hop, RAIL.on, .34, RAIL.h, .32 + Math.max(0, Math.abs(a) - 90) / 420), [k3, y3] = air(RAIL.off, RAIL.down + Math.max(0, Math.abs(b) - 90) / 260, RAIL.h, 0, .22 + Math.max(0, Math.abs(b) - 90) / 420);
      if(m.side) out.x=-m.side*f*1.13*(1-ease(k1));
      out.yaw = rad(a * ease(clamp((k1 - .15)/.85)) + b * ease(k3)) * f; const sideways = Math.abs(a) > 0 ? 1 : 0;
      if (d < RAIL.hop) { out.y = .34 * ease((d - 6) / 2); p.crouch = mix(.35, .7, ease((d - 4) / 3)) - .45 * ease((d - 7.2) / .8); }
      else if (k1 < 1) { out.y = y1; p.crouch = mix(.25,.55,k1); p.arms = .8; out.air = 1; }
      else if (d < RAIL.off) {
        out.y = RAIL.h; p.crouch = .55; p.arms = .85; p.wide = 1; out.grind = 1;
        for (const [angle, start] of [[m.swap, m.second ? 10.7 : 12], [m.second, 13.75]]) {
          if (!angle) continue;
          const k = clamp((d - start) / 1.65);
          out.yaw += rad(angle) * ease(k);
          if (k > 0 && k < 1) {
            out.y += 1.24 * k * (1-k); out.air = 1; out.grind = 0;
            p.crouch = .55 + .2 * Math.sin(Math.PI*k);
          }
        }
      } else if (k3 < 1) { out.y = y3; p.crouch = .5; p.arms = .7; out.air = 1; }
      else { p.crouch = mix(.8, .35, ease((d - RAIL.down) / 3)); p.arms = .6; }
      if (d >= RAIL.off) out.yaw += rad((m.swap || 0) + (m.second || 0));
      if (sideways && !B) {
        const face = -Math.sin(out.yaw);
        p.twist = .86 * face; p.look = .66 * face;
        p.wide = .4 + .6 * Math.min(k1, 1-k3);
      }
      if (B && out.grind && sideways) p.look = .001;
      break; }
    case 'carve': sway(m.amp || 3, m.freq || 1.5, m.hard); break;
    case 'short': sway(m.amp || 1, m.freq || 3); out.yaw *= 1.25; if (m.hop) { const h = Math.max(0, Math.cos(d * m.freq * .6)); out.y = h * .34; p.crouch = .6 - .35 * h; out.air = h > .3; } break;
    case 'gates': sway(m.amp || 2, m.freq || 2, 1); p.crouch += .12; break;
    case 'powder': sway(m.amp || 2.2, m.freq || 1.5); out.y = -.1 + .07 * Math.cos(d * (m.freq || 1.5) * .6); out.roll *= .6; p.crouch = .35 + .25 * (1 - Math.cos(d * (m.freq || 1.5) * .6)) / 2; out.spray = 1.4; p.tips = -.06; break;
    case 'bumps': { sway(m.amp || 1, m.freq || 2); const h = mogul(out.x, d); out.y = h; p.crouch = .28 + h * 2; out.roll *= .55; break; }
    case 'wedge': if (B) { sway(1.4, 1.5); break; } if (m.amp) { sway(m.amp, m.freq); out.roll *= .35; } p.footZ = null; p.wedge = .3; p.wide = 1.9; p.crouch = .4; out.spray = .5; break;
    case 'slip': out.yaw = rad(B ? (m.toe ? -90 : 90) * goofy : 82); out.roll = 0; p.crouch = .42 + .08 * Math.sin(d * 1.2); pitch = B ? (m.toe ? .06 : -.1) : 0; if (!B) p.twist = -.9; p.arms = .55; out.spray = .6 + .5 * Math.sin(d * 1.2); if (m.bumps) { out.y = mogul(0, d); p.crouch = .3 + out.y * 1.6; } break;
    case 'leaf': out.yaw = rad(90) * goofy; out.x = Math.sin(d * .42) * 3; tilt = Math.cos(d * .42) * .09; p.crouch = .45; p.arms = .6; p.look = Math.cos(d * .42) * .9; out.spray = .7; break;
    case 'stop': { const k = ease((d - 10) / 2.6); out.yaw = rad(86) * k * (B ? goofy : 1); p.crouch = .4 - .32 * Math.sin(Math.PI * clamp((d - 9) / 2.4)) + .42 * k; pitch = -.2 * k; if (!B) p.twist = -.95 * k; out.spray = k > .3 && d < 16 ? 2 : 0; out.halt = 15.5; break; }
    case 'switch': if (m.still) { p.crouch = .3; p.arms = .7; break; } sway(m.amp || 1.6, m.freq || 1.5); out.yaw += Math.PI; if (p.tilt) p.tilt *= -1; p.twist = .5; p.look = 1.1; break;
    case 'flat': if (m.pop) { const [k, y] = air(10, 14, 0, 0, .62); out.y = y; pitch = 0; tilt = 0; out.ollie = Math.sin(2 * Math.PI * k); p.crouch = d < 10 ? mix(.35, .75, ease((d - 6) / 3.4)) : k < 1 ? .2 + .6 * Math.sin(Math.PI * k) : mix(.75, .35, ease((d - 14) / 3)); break; }
      { const k = ease((d - 8) / (m.spin > 200 ? 9 : 5)); out.yaw = rad(m.spin || 180) * k * (B ? goofy : 1); p.crouch = .4 - .25 * Math.sin(Math.PI * clamp((d - 8) / 5)); p.arms = .6; if (k > .99 && m.spin === 180) p.look = 1.1; } break;
    case 'butter': { const k = ease((d - 6) / 3) * (1 - ease((d - 15) / 3)); out.press = .3 * k; p.hipX = .1 * k * goofy; p.arms = .35 + .5 * k; p.crouch = .4; out.yaw = m.spin ? rad(m.spin) * ease((d - 9) / 6) * goofy : 0; break; }
    case 'skin': { const a = t * 3.4; p.footZ = [Math.sin(a) * .2, -Math.sin(a) * .2]; p.crouch = .16; p.lean = .12; p.arms = .3; out.yaw = Math.PI; out.climb = 1; break; }
  }
  if (sw) { out.yaw += Math.PI; p.look = d < 10 ? 1.1 : 0; }
  if (dir < 0) { out.x *= -1; }
  if (B && !p.look && !out.air) p.look = 1.05 * goofy; // boarders look over the front shoulder
  else if (B && p.look && ['switch', 'jump', 'rail'].includes(m.kind)) p.look *= -goofy;
  r.pose(p); r.root.position.y = out.y;
  r.spin.rotation.set(pitch + slope * Math.cos(out.yaw), out.yaw, tilt); r.inner.rotation.set(0, 0, 0); r.inner.position.set(0, -r.pivot, 0);
  // leaning, ollies and presses pivot at the snow, not the hips
  const L = out.air ? 0 : out.roll;
  r.root.rotation.set((out.ollie || 0) * -.28 + (out.press || 0), 0, L);
  if (out.press) r.root.position.y += Math.sin(out.press) * .5;
  return out;
}

