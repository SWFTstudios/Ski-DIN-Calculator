/* The 3D rider: a jointed figure sized from height, weight and gear, plus the motion engine that performs a trick.
   Axes: +z downhill, +y up. In body space the chest faces +z and the rider's left is +x. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), rad = d => d * Math.PI / 180;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };

/* ---------- grabs ----------
   One line per grab, sized for a 175 cm rider and scaled to the real one. +x is the rider's left, +z the tips or toe side.
   Skis: L and R are [x, y, z, pitch (+ lifts the tails), yaw (+ tips left), roll]. Hands: hl and hr are [ski, edge (1 outside, -1 inside), how far along (-1 tail, 1 tip)].
   Board: B is the whole board in the same form (roll + lifts the nose). Hands: back and front are [edge (1 toe, -1 heel), how far along]. Written for regular and mirrored for goofy.
   The skis are then pulled the last few centimetres so the hand really touches, whatever the rider's size. */
const GRABS = {
  ski: {
    eagle:    { name: 'Spread eagle', pts: 60, cr: .02, lean: -.12, L: [.62, .06, .02, -.12, .1, .82], R: [-.62, .06, .02, -.12, -.1, -.82], free: 1.3 },
    daffy:    { name: 'Daffy', pts: 90, cr: .02, lean: -.12, L: [.12, .13, .62, -.95, 0, 0], R: [-.12, .1, -.56, 1, 0, 0], free: 1.1 },
    seaman:   { name: 'Screamin’ seaman', pts: 160, cr: .06, lean: .02, L: [-.3, 0, .2, -.2, -.06, -.36], R: [.3, 0, -.18, .2, .06, .36], free: 1.25 },
    genie:    { name: 'Genie', pts: 230, cr: .66, lean: .16, tilt: .2, L: [-.27, .3, .2, -.16, -.1, -.34], R: [.28, .04, -.2, .2, .1, .4], hr: ['L', -1, .22] },
    safety:   { name: 'Safety', pts: 100, cr: .95, lean: -.15, tilt: .26, twist: -.1, L: [.15, .14, .05, 0, .04, 0], R: [-.17, .28, 0, .04, -.08, -.22], hr: ['R', 1, -.06] },
    liukang:  { name: 'Liu Kang', pts: 200, cr: .7, lean: -.2, tilt: .34, twist: -.1, L: [.5, .06, .42, -.5, .16, .62], R: [-.15, .34, -.08, .16, -.06, -.2], hr: ['R', 1, -.08] },
    mute:     { name: 'Mute', pts: 110, cr: 1, lean: .02, tilt: .06, twist: .42, L: [.06, .33, .1, -.12, -.36, -.12], R: [-.08, .2, -.02, .06, .34, .08], hr: ['L', 1, .24] },
    octo:     { name: 'Octograb', pts: 300, cr: 1.02, lean: .1, twist: .3, L: [-.2, .42, -.14, -.52, -.2, -.2], R: [.2, .34, .12, .55, -.08, .25], hr: ['L', -1, .84], hl: ['R', 1, -.8] },
    japan:    { name: 'Japan', pts: 170, cr: .66, lean: -.12, tilt: .24, twist: -.16, L: [.04, .42, -.42, .72, .34, .2], R: [-.18, .02, .26, -.2, -.04, -.1], hr: ['L', -1, -.06] },
    critical: { name: 'Critical', pts: 180, cr: 1, lean: .12, tilt: .05, twist: .3, L: [.1, .36, .02, -.24, -.06, .1], R: [-.17, .16, -.03, .05, -.1, -.1], hr: ['L', -1, .42] },
    nose:     { name: 'Nose', pts: 150, cr: .42, lean: .6, twist: .22, L: [.13, .12, .42, -.46, .02, 0], R: [-.13, .26, .3, -.74, -.02, 0], hr: ['R', 1, .93] },
    truck:    { name: 'Truck driver', pts: 260, cr: .42, lean: .7, L: [.14, .26, .3, -.76, .02, 0], R: [-.14, .26, .3, -.76, -.02, 0], hr: ['R', 1, .93], hl: ['L', 1, .93] },
    tail:     { name: 'Tail', pts: 140, cr: .5, lean: -.34, tilt: .22, twist: -.42, L: [.13, .1, -.02, .3, 0, 0], R: [-.17, .28, -.3, .78, .04, -.1], hr: ['R', 1, -.72] },
    dubtail:  { name: 'Double tail', pts: 250, cr: .4, lean: -.46, L: [.16, .28, -.34, .86, -.04, .08], R: [-.16, .28, -.34, .86, .04, -.08], hr: ['R', 1, -.72], hl: ['L', 1, -.72] },
    blunt:    { name: 'Blunt', pts: 170, cr: .38, lean: -.42, tilt: .2, twist: -.45, L: [.13, .12, -.08, .5, 0, 0], R: [-.17, .34, -.38, 1.12, .02, -.08], hr: ['R', 1, -.97] },
    dubblunt: { name: 'Double blunt', pts: 290, cr: .3, lean: -.56, L: [.17, .36, -.42, 1.2, -.03, .08], R: [-.17, .36, -.42, 1.2, .03, -.08], hr: ['R', 1, -.97], hl: ['L', 1, -.97] },
    cuban:    { name: 'Cuban', pts: 210, cr: .44, lean: -.42, tilt: .2, twist: -.6, L: [.06, .36, -.36, 1.08, .32, .1], R: [-.18, .08, .1, .16, 0, -.05], hr: ['L', -1, -.94] },
    stale:    { name: 'Stalefish', pts: 230, cr: .66, lean: -.36, tilt: .24, twist: -.72, L: [.04, .42, -.38, .78, .46, .3], R: [-.18, .1, .1, .2, .1, -.05], hr: ['L', 1, -.46] }
  },
  board: {
    shifty:   { name: 'Shifty', pts: 60, cr: .5, lean: 0, twist: -.42, B: [0, .1, 0, 0, .85, 0], free: 1.1 },
    nose:     { name: 'Nose', pts: 140, cr: .86, lean: .1, tilt: -.3, twist: 0, B: [-.1, .34, .04, 0, 0, .48], front: [0, .97] },
    rocket:   { name: 'Rocket', pts: 250, cr: .84, lean: .22, tilt: -.38, twist: -.5, B: [-.18, .4, .06, 0, 0, .66], front: [-1, .88], back: [1, .88] },
    crail:    { name: 'Crail', pts: 180, cr: .95, lean: .2, tilt: -.16, twist: -.45, B: [-.08, .34, .06, 0, 0, .26], back: [1, .62] },
    indy:     { name: 'Indy', pts: 100, cr: 1, lean: -.02, tilt: .1, B: [.02, .3, .04, -.1, 0, 0], back: [1, -.04] },
    truck:    { name: 'Truck driver', pts: 260, cr: 1.05, lean: .06, twist: 0, B: [0, .34, .02, 0, 0, 0], back: [1, -.1], front: [-1, .1] },
    stale:    { name: 'Stalefish', pts: 170, cr: .95, lean: -.3, tilt: .24, twist: -.3, B: [.05, .34, -.08, .25, 0, -.05], back: [-1, -.1] },
    tail:     { name: 'Tail', pts: 130, cr: .86, lean: .05, tilt: .3, B: [.1, .34, .04, 0, 0, -.48], back: [0, -.97] },
    method:   { name: 'Method', pts: 190, cr: .5, lean: -.75, tilt: -.1, twist: -.2, B: [-.02, .42, -.42, 1.05, -.2, .1], front: [-1, .14] },
    melon:    { name: 'Melon', pts: 110, cr: 1, lean: -.22, tilt: -.12, twist: .1, B: [0, .32, -.02, .12, 0, 0], front: [-1, .14] },
    mute:     { name: 'Mute', pts: 110, cr: 1, lean: .02, tilt: -.12, twist: -.12, B: [-.02, .3, .04, -.1, 0, .04], front: [1, .12] }
  }
};
/* The grab dial, clockwise from the top, and what a double tap turns each one into. */
const DIAL = {
  ski: { rest: ['eagle', 'daffy'], ring: [['nose', 'truck'], ['seaman', 'genie'], ['safety', 'liukang'], ['tail', 'dubtail'], ['blunt', 'dubblunt'], ['cuban', 'stale'], ['japan', 'critical'], ['mute', 'octo']] },
  board: { rest: ['shifty', 'shifty'], ring: [['nose', 'rocket'], ['crail', 'crail'], ['indy', 'truck'], ['stale', 'stale'], ['tail', 'tail'], ['method', 'method'], ['melon', 'method'], ['mute', 'mute']] }
};
export const grabInfo = (board, id) => GRABS[board ? 'board' : 'ski'][id];
export const grabIds = board => Object.keys(GRABS[board ? 'board' : 'ski']);
export const dial = board => DIAL[board ? 'board' : 'ski'];

/* Body rotation in the air. The flip axis stays fixed in space while the rider twists about their own length, as a real somersault with twist does.
   `axis` turns the flip axis: 0 goes straight over, more dips a shoulder. */
const dip = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
export const orient = (r, yaw, pitch, axis = 0) => r.spin.quaternion.copy(qa.setFromAxisAngle(dip.set(Math.cos(axis), 0, Math.sin(axis)), pitch)).multiply(qb.setFromAxisAngle(UP, yaw));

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
  const windows=[V(),V()];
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

  const size = H / 1.75, half = board ? clamp(o.boardLen || H * 100 * .88, 90, 175) / 200 : clamp(o.skiLen || H * 100 * .95, 80, 205) / 200, mid = board ? 0 : clamp(-(o.mount ?? -2), -8, 14) / 100;
  const front = o.goofy ? -1 : 1, flipX = board && o.goofy ? -1 : 1, touch = { gap: [0, 0], leg: [0, 0] };
  /* p.holds weighs grabs, so one can melt into the next: {mute:.4, blunt:.6} */
  // Attach the diagram to the same local IK points used to place the meshes.
  // Allocate it lazily so other riders never pay for the study view.
  let overlay;
  function diagram(on){
    if(!overlay && on){
      const layer=new THREE.Group();
      body.add(layer);
      const bone=new THREE.CylinderGeometry(.009*H,.009*H,1,8);
      const dot=new THREE.SphereGeometry(.019*H,10,8);
      geos.push(bone,dot);
      const piece=(geo,key,color)=>{
        const material=mats[key] ||= new THREE.MeshBasicMaterial({color,depthTest:false,depthWrite:false});
        const part=new THREE.Mesh(geo,material);
        part.renderOrder=geo===dot?102:101;
        layer.add(part);return part;
      };
      const bars=Array.from({length:6},(_,i)=>i<2?piece(bone,'upper','#0055ff'):piece(bone,'lower','#ff7210'));
      const points=Array.from({length:8},()=>piece(dot,'joint','#fffabe'));
      overlay={layer,bars,points};
    }
    if(overlay) overlay.layer.visible=on;
  }
  function pose(p) {
    markers.forEach((m,i) => { m.visible = p.outside === (i ? -1 : 1); });
    const holds = Object.entries(p.holds || (p.grab ? { [p.grab]: p.grabK || 0 } : {})).filter(([k, w]) => w > .002 && grabInfo(board, k)).map(([k, w]) => [grabInfo(board, k), w]);
    const sum = holds.reduce((n, h) => n + h[1], 0), over = Math.max(1, sum), K = sum / over; holds.forEach(h => h[1] /= over);
    const blend = (rest, get) => holds.reduce((v, [g, w]) => v + w * (get(g) ?? rest), rest * (1 - K));
    const cr = clamp(blend(clamp(p.crouch ?? .35), g => g.cr), 0, 1.1), wide = board ? .25 * H / 1.78 : mix(.095, .15, p.wide ?? .4) * size, fz = p.footZ || [0, 0], lift = p.lift || [0, 0];
    // feet: x y z pitch yaw roll
    const own = [1, -1].map((s, i) => board ? [0, 0, 0, 0, 0, 0] : [s * wide, lift[i] || 0, fz[i], p.tips || 0, s * (Math.abs(p.skate || 0) * .38 - (p.wedge || 0)), (p.cross || 0) * (i ? 0 : 1)]);
    const feet = own.map((f, i) => f.map((v, n) => blend(v, g => { const q = board ? g.B[n] * ([0, 4, 5].includes(n) ? flipX : 1) : g[i ? 'R' : 'L'][n]; return n < 3 ? q * size : q; })));
    const hipY = base + (L.thigh + L.shin) * (1 - .46 * cr) * .985, hip = V((p.hipX || 0) * H, hipY, -(.03 + .15 * cr) * H * (board ? .8 : 1) + (fz[0] + fz[1]) / 2 + (p.shift || 0));
    // in the air the hips stay put and the legs fold up under them
    body.position.y = (p.float || 0) * (pivot - hipY - .05 * H);
    const leanA = (.12 + .72 * Math.min(1, cr)) * (board ? .72 : 1) + blend(p.lean || 0, g => g.lean || 0);
    torso.position.copy(hip); torso.rotation.set(leanA, blend(p.twist || 0, g => (g.twist || 0) * flipX), blend(p.tilt || 0, g => (g.tilt || 0) * flipX), 'YXZ');
    head.rotation.set(-leanA * .72 + (p.nod || 0), clamp(p.look || 0, -1.35, 1.35), 0);
    torso.updateMatrix();
    const at = (x, y, z) => V(x, y, z).applyMatrix4(torso.matrix), arm = L.up + L.fore - .004, shoulder = s => at(s * R.sh * 1.12, L.torso * .86, 0);
    const setFeet = () => boots.forEach((G, i) => { const s = i ? -1 : 1, f = feet[i];
      G.rotation.set(f[3], f[4], f[5]); G.position.set(f[0], f[1], f[2]);
      if (board) { G.position.add(V(s * wide, 0, 0).applyQuaternion(G.quaternion)); if (!i) { deck.position.set(f[0], f[1], f[2]); deck.quaternion.copy(G.quaternion); } G.quaternion.multiply(q.setFromAxisAngle(UP, s * .18)); }
      G.updateMatrix(); });
    // where a hand belongs for grab g: s is +1 left, -1 right
    const spot = (g, s) => {
      if (board) { const h = s === front ? g.front : g.back; if (!h) return null; deck.updateMatrix(); return [V(front * h[1] * half, .04, h[0] * .135).applyMatrix4(deck.matrix), 0]; }
      const h = s > 0 ? g.hl : g.hr; if (!h) return null; const i = h[0] === 'L' ? 0 : 1; return [V((i ? -1 : 1) * h[1] * .055, .04, h[2] * half + mid).applyMatrix4(boots[i].matrix), i];
    };
    setFeet();
    for (let n = 0; n < 6 && holds.length; n++) { // bring the equipment to the hand
      const pull = [V(), V()], count = [0, 0];
      for (const s of [1, -1]) for (const [g, w] of holds) { const t = spot(g, s); if (!t) continue; const v = V().subVectors(shoulder(s), t[0]), far = v.length() - arm * .985; if (far > 0) { pull[t[1]].addScaledVector(v.normalize(), far * w); count[t[1]]++; } }
      if (!count[0] && !count[1]) break;
      (board ? [0, 1] : [0, 1]).forEach(i => { const v = pull[board ? 0 : i]; feet[i][0] += v.x; feet[i][1] += v.y; feet[i][2] += v.z; });
      setFeet();
    }
    legs.forEach(([a, b], i) => { const s = i ? -1 : 1, h = V(hip.x + s * R.hipW, hipY, hip.z), an = V(0, base + .16, -.035).applyMatrix4(boots[i].matrix); touch.leg[i] = an.distanceTo(h) / (L.thigh + L.shin * .82);
      const k = joint(h, an, L.thigh, L.shin * .82, V(s * (board ? .5 : .12), .1 + (board ? 1.1 * K : 0), 1)); place(a, h, k); place(b, k, an);
      if(overlay?.layer.visible){
        const pts=overlay.points;
        pts[i].position.copy(shoulder(s));pts[i+2].position.copy(h);
        pts[i+4].position.copy(k);pts[i+6].position.copy(an);
      } });
    if(overlay?.layer.visible){
      const pts=overlay.points;
      overlay.bars.forEach((bar,i)=>{
        const a=pts[i<2?2*i:i].position,b=pts[i<2?2*i+1:i+2].position;
        place(bar,a,b);bar.scale.y=a.distanceTo(b);
      });
    }
    const flap = p.arms ?? .35;
    arms.forEach(([a, b, hand], i) => {
      const s = i ? -1 : 1, sh = shoulder(s);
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
      if (K) { // free arm floats out for balance
        const rest = to.multiplyScalar(1 - K); let miss = 0;
        for (const [g, w] of holds) { const t = spot(g, s); rest.addScaledVector(t ? t[0] : at(s * (R.sh + .27 * H), L.torso * (g.free || 1.05), -.03 * H), w); if (t) miss += w * Math.max(0, t[0].distanceTo(sh) - arm); }
        touch.gap[i] = miss;
      } else touch.gap[i] = 0;
      to = reach(sh, to, arm); const e = joint(sh, to, L.up, L.fore, V(s * .5, -.6, -.7)); place(a, sh, e); place(b, e, to); hand.position.copy(to);
      windows[i].copy(e).lerp(to,.4+.45*(g-1)).lerp(at(s*R.sh,L.torso*.09,H*(.07+.17*(g-1))),.43);
      if (poles[i]) { const len=H*.66, down=Math.min(len-.02,to.y-.02);
        const reachZ=Math.sqrt(Math.max(0,len*len-down*down));
        const tip=V(to.x+s*.05,to.y-down,to.z-reachZ); poles[i].visible = K <= .2; place(poles[i], to, tip); }
    });
    return touch;
  }
  pose({});
  return { root, spin, inner, body, head, windows, pose, diagram, touch, board, H, pivot, o, dispose() { geos.forEach(x => x.dispose()); Object.values(mats).forEach(x => x.dispose()); root.removeFromParent(); } };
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
        const tuck = Math.sin(Math.PI * clamp((k - .05) / .85)); p.crouch = mix(.12, big || m.grab || isDrop ? .86 : .5, tuck); p.arms = m.grab ? .9 : .55; p.grab = m.grab; p.grabK = m.grab ? clamp(Math.sin(Math.PI * clamp((k - .12) / .72)) * 2.2) : 0; p.twist = Math.sign(m.spin || 0) * .5 * (1 - k); p.float = Math.sin(Math.PI * k) ** .5; out.air = 1; }
      else { out.y = isDrop ? 0 : jumpGround(d); out.yaw = rad(m.spin || 0) * (B ? goofy : 1); p.crouch = mix(.86, .35, ease((d - to) / 4)); slope = isDrop ? 0 : .12 * (1 - ease((d - to) / 4)); out.spray = d < to + 2 ? 1 : 0; p.arms = .6; }
      break; }
    case 'rail': {
      const a = m.in || 0, b = m.out || 0, f = B ? goofy : 1, [k1, y1] = air(RAIL.hop, RAIL.on, m.side?0:.34, RAIL.h, m.side ? .53 :.32 + Math.max(0, Math.abs(a) - 90) / 420), [k3, y3] = air(RAIL.off, RAIL.down + Math.max(0, Math.abs(b) - 90) / 260, RAIL.h, 0, .22 + Math.max(0, Math.abs(b) - 90) / 420);
      if(m.side) out.x=-m.side*f*1.13*(1-ease(clamp((k1-.24)/.76)));
      out.yaw = rad(a * ease(clamp((k1 - .15)/.85)) + b * ease(k3)) * f; const sideways = Math.abs(a) > 0 ? 1 : 0;
      if (d < RAIL.hop) { out.y = m.side?0:.34 * ease((d - 6) / 2); p.crouch = mix(.35, .7, ease((d - 4) / 3)) - .45 * ease((d - 7.2) / .8); }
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
  if(m.guide)out.support=out.air||out.ollie?'Airborne':out.grind?(B?'Flat base':'Flat skis'):out.press?'Nose pressure':
    p.outside&&['carve','gates','short','wedge'].includes(m.kind)?(p.outside>0?'Left ski':'Right ski'):
    m.kind==='carve'&&!B?'Edge change':'';
  r.pose(p); r.root.position.y = out.y;
  r.spin.rotation.set(pitch + slope * Math.cos(out.yaw), out.yaw, tilt); r.inner.rotation.set(0, 0, 0); r.inner.position.set(0, -r.pivot, 0);
  // corks tip back over one shoulder and come upright again (bios go forward), flips carry on round
  if (out.air && (m.kind === 'jump' || m.kind === 'drop')) { const way = Math.sign(m.flip || -(m.cork || 0)) || 1, turn = Math.sign(m.spin || 0);
    orient(r, out.yaw, m.flip ? pitch + slope : slope + way * Math.abs(tilt) * 1.25, -way * turn * (m.over ? 1.05 : m.flip ? .5 : m.cork ? .62 : 0)); }
  // leaning, ollies and presses pivot at the snow, not the hips
  const L = out.air ? 0 : out.roll;
  r.root.rotation.set((out.ollie || 0) * -.28 + (out.press || 0), 0, L);
  if (out.press) r.root.position.y += Math.sin(out.press) * .5;
  return out;
}

