/* What finds.js looks like: pom-poms hanging along the made-up worlds, the burst when you take one, the pieces of a wall you ride through,
   and the hidden things on every mountain, a lost mitten on a twig and an old gear trunk.
   Everything is drawn in a handful of calls: one for all poms, one for all flying bits. Nothing here moves the camera or the rider. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { mesh, merge, paint, tint, clamp, ease } from './peaksview.js';
import { owns } from './wallet.js';
const SEE = 120, MOST = 140, CLOSE = 16, BITS = 260, SHOW = 95;

// A ball of yarn: every face of a rough ball pulled out into a little tuft, light on top and darker below, so it reads as round without any light on it. The ones close to you have four times the tufts.
function pom(fine) {
  const g = new THREE.IcosahedronGeometry(.27, fine), p = g.attributes.position, at = [], col = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Vector3();
  const put = (v, k) => { at.push(v.x, v.y, v.z); const l = (.62 + .38 * clamp(v.y / .36 + .5)) * k; col.push(l, l, l); };
  for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); m.copy(a).add(b).add(c).normalize().multiplyScalar(.325 + .03 * Math.sin(i * 7.3)); const k = 1.05 + .13 * Math.sin(i * 3.1); for (const [u, v] of [[a, b], [b, c], [c, a]]) { put(u, .74); put(v, .74); put(m, k); } }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return out;
}
const glint = () => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.12, '#fffbe0cc'); g.addColorStop(.4, '#ffe9a022'); g.addColorStop(1, '#0000'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); x.fillStyle = '#fffbe8'; for (const [w, h] of [[60, 2], [2, 60]]) { x.beginPath(); x.ellipse(32, 32, w / 2, h / 2, 0, 0, 7); x.fill(); } return new THREE.CanvasTexture(cv); };
const wood = c => paint(c, { shininess: 6 });

// One mitten, thumb out, on a twig someone stuck in the snow so its owner would see it. That is what people really do.
const YARN = ['#e23b4e', '#2f7fd6', '#2f9a62', '#e8a21c', '#8a4fd0', '#ff7a2f'];
function mitten(n) {
  const g = new THREE.Group(), c = YARN[n % YARN.length], trim = YARN[(n + 2) % YARN.length], hand = new THREE.Group();
  mesh(new THREE.CylinderGeometry(.014, .022, 1.2, 6).translate(0, .45, 0), wood('#6b4a30'), g); mesh(new THREE.CylinderGeometry(.007, .011, .3, 5).translate(0, .15, 0).rotateZ(-.8).translate(.02, .5, 0), wood('#6b4a30'), g);
  const palm = new THREE.SphereGeometry(.1, 14, 12).scale(1, 1.45, .62).translate(0, .16, 0), thumb = new THREE.SphereGeometry(.042, 10, 8).scale(1, 1.7, .9).rotateZ(-.7).translate(.112, .115, 0);
  mesh(merge([tint(palm, c), tint(thumb, c)]), new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 4 }), hand); mesh(new THREE.CylinderGeometry(.078, .085, .085, 14).translate(0, .015, 0), paint(trim, { shininess: 4 }), hand);
  for (const y of [.13, .19]) mesh(new THREE.TorusGeometry(y < .15 ? .1 : .096, .009, 6, 18).rotateX(Math.PI / 2).scale(1, 1, .64).translate(0, y, 0), paint(trim, { shininess: 4 }), hand); // knitted stripes
  hand.scale.setScalar(1.5); hand.position.y = .93; g.add(hand); g.rotation.z = .1; g.taken = u => { hand.visible = u <= 0; }; g.top = 1.25; return g;
}
// The trunk: planks, iron bands and stickers, half dug into the snow. The lid goes up when you find it.
function trunk(gold) { // the rare ones are gold all over
  const g = new THREE.Group(), lid = new THREE.Group(), iron = paint(gold ? '#fff0b8' : '#3a4048', { shininess: gold ? 120 : 60 }), brown = gold ? paint('#e0a920', { shininess: 90 }) : wood('#8a5a34'), dark = gold ? paint('#b57f10', { shininess: 90 }) : wood('#6f4526');
  mesh(new THREE.BoxGeometry(1.1, .5, .62).translate(0, .25, 0), brown, g); for (const y of [.17, .34]) mesh(new THREE.BoxGeometry(1.115, .018, .635).translate(0, y, 0), dark, g);
  mesh(new THREE.CylinderGeometry(.31, .31, 1.1, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(0, 0, .31), paint(gold ? '#e0a920' : '#8a5a34', { shininess: gold ? 90 : 6, side: THREE.DoubleSide }), lid);
  for (const x of [-.4, .4]) { mesh(new THREE.BoxGeometry(.07, .51, .65).translate(x, .25, 0), iron, g); mesh(new THREE.CylinderGeometry(.322, .322, .07, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(x, 0, .31), iron, lid); }
  mesh(new THREE.BoxGeometry(.13, .15, .05).translate(0, .43, -.33), paint('#e0b23a', { shininess: 90 }), g);
  [['#ceff29', -.18, .2, .16], ['#ff4f8b', .17, .28, .12], ['#35d0ff', .2, .12, .09]].forEach(([c, x, y, r]) => mesh(new THREE.CircleGeometry(r * .6, 16).rotateY(Math.PI).translate(x, y, -.313), paint(c, { shininess: 10 }), g, false));
  const light = mesh(new THREE.PlaneGeometry(.98, .5).rotateX(-Math.PI / 2).translate(0, .505, 0), new THREE.MeshBasicMaterial({ color: '#fff0b0' }), g, false); light.visible = false;
  lid.position.set(0, .5, .31); lid.children.forEach(o => o.geometry.translate(0, 0, -.62)); g.add(lid); g.rotation.set(.06, .4, .05);
  g.taken = u => { lid.rotation.x = u > 0 ? 1.9 * ease(u / .45) : 0; light.visible = u > .1; }; g.top = .95; return g;
}

export function makeFindsView(scene) {
  const dummy = new THREE.Object3D(), hue = new THREE.Color(), group = new THREE.Group(); scene.add(group); group.visible = false;
  let poms = null, near = null, bits = null, star = null, next = 0, clock = 0, course = null, last = 0; const props = new Map(), live = [];
  function make() {
    const yarn = new THREE.MeshBasicMaterial({ vertexColors: true }); poms = new THREE.InstancedMesh(pom(1), yarn, MOST); near = new THREE.InstancedMesh(pom(2), yarn, CLOSE); bits = new THREE.InstancedMesh(new THREE.BoxGeometry(.05, .05, .2), new THREE.MeshBasicMaterial(), BITS);
    for (const m of [poms, near, bits]) { m.frustumCulled = false; m.count = 0; m.setColorAt(0, hue.set('#fff')); group.add(m); }
    for (let i = 0; i < BITS; i++) live.push({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3(), c: new THREE.Color(), size: 1, full: 1, fall: 1 });
  }
  // `n` bits of `colour` from a spot, all going along at the rider's speed, so you see them before they are behind you.
  function burst(at, colour, n, { go = [0, 0, 0], out = 2.4, up = 1.6, life = .6, size = 1, fall = 5, ring = 0, wide = 0, high = 0 } = {}) {
    for (let i = 0; i < n; i++) { const b = live[next = (next + 1) % BITS], a = ring ? i / n * 6.283 : Math.random() * 6.283, k = ring ? 1 : .4 + .6 * Math.random(), e = Math.random() * 2 - 1;
      const cx = go[3] ?? 1, sx = go[4] ?? 0; // which way is forward, for a ring that faces you
      b.p.set(at[0] + (Math.random() - .5) * wide * cx, at[1] + Math.random() * high, at[2] - (Math.random() - .5) * wide * sx); b.v.set(go[0] + Math.cos(a) * out * k * (ring ? cx : 1), go[1] + (ring ? Math.sin(a) * out : up * (.3 + Math.random()) + e * .6), go[2] + (ring ? -Math.cos(a) * out * sx : Math.sin(a) * out * k));
      b.r.set(Math.random() * 6, Math.random() * 6, 6 + Math.random() * 14); b.c.set(Array.isArray(colour) ? colour[i % colour.length] : colour); b.life = b.full = life * (.7 + .5 * Math.random()); b.size = size * (.7 + .6 * Math.random()); b.fall = fall; }
  }
  const drop = g => { g.removeFromParent(); g.traverse(o => o.geometry?.dispose()); };
  return {
    group, get bits() { return live.reduce((n, b) => n + (b.life > 0), 0); },
    /* `hunt` is finds.js at work, `events` what it said this time, `ground` the snow as it is drawn. */
    step(hunt, p, events, dt, { calm = false, ground, hide = true, light = 1 } = {}) {
      if (!poms) make(); clock += dt; group.visible = true; const c = hunt.course;
      if (c !== course) { course = c; props.forEach(drop); props.clear(); for (const b of live) b.life = 0; }
      const way = p.turn + c.turned(p.s), go = [Math.sin(way) * p.v, p.surface === 'air' ? p.vy || 0 : 0, Math.cos(way) * p.v, Math.cos(way), Math.sin(way)], X = c.centre(p.s) + p.x, less = (calm ? .5 : 1) * light;
      for (const { kind, o, f } of events) {
        if (kind === 'pom') { burst([X + (o.x - p.x) * .5, o.y, p.s + go[2] * .02], [o.hue, o.hue, '#ffffff'], Math.ceil(14 * less), { go: go.map((x, i) => i < 3 ? x * .93 : x), out: 3, up: 2.8, life: .55, size: 1.5 }); }
        else if (kind === 'string') burst([X, p.y + 1.1, p.s], [o.hue, '#ffffff', '#ceff29'], Math.ceil(26 * less), { go, out: 3.6, ring: 1, life: .55, fall: 1 });
        else if (kind === 'ring') burst([X, p.y + 1.1, p.s], ['#ffffff', '#ffe14d', '#35d0ff'], Math.ceil(34 * less), { go, out: 5, ring: 1, life: .6, fall: 0, size: 1.2 });
        else if (kind === 'boost') burst([X, p.y + .3, p.s], ['#ffffff', '#ceff29'], Math.ceil(18 * less), { go: go.map((x, i) => i < 3 ? x * .75 : x), out: 1.4, up: 1.4, life: .5, fall: 2 });
        else if (kind === 'smash') { burst([X, p.y + .2, p.s + go[2] * .05], [o.colour, o.colour, '#ffffff'], Math.ceil(56 * less), { go: go.map((x, i) => i < 3 ? x * 1.12 : x), out: 5.5, up: 5, life: 1.05, size: 2.6, fall: 9.8, wide: Math.min(o.w, 7), high: 3 }); }
        else if (kind === 'found') { const g = props.get(o); if (g) g.at = clock; burst([c.centre(o.s) + o.x, o.y + .9, o.s], o.kind === 'gear' ? ['#ffe14d', '#ffffff', '#ceff29'] : ['#ffffff', '#ceff29'], Math.ceil((o.kind === 'gear' ? 60 : 24) * less), { go: go.map((x, i) => i < 3 ? x * .35 : x), out: 2.6, up: 4, life: 1.1, fall: 4 }); }
      }
      // Poms near you, nearest first when there are too many. They bob and turn, unless you asked for less motion.
      let n = 0, m = 0; if (hunt.poms) for (const o of hunt.poms.near(p.s + Math.cos(p.turn + (p.base || 0)) * 45, p.x + Math.sin(p.turn + (p.base || 0)) * 45, SEE * (.6 + .4 * light))) { if (n >= MOST) break; if (hunt.gone(o)) continue; const t = calm ? 0 : clock * 2.4 - o.i * .55;
        dummy.position.set(c.centre(o.s) + o.x, o.y + .07 * Math.sin(t), o.s); dummy.rotation.set(0, calm ? 0 : clock * 1.3 + o.i, .3); dummy.scale.setScalar(1.12); dummy.updateMatrix(); hue.set(o.hue); if (m < CLOSE && Math.hypot(o.s - p.s, o.x - p.x) < 22) { near.setMatrixAt(m, dummy.matrix); near.setColorAt(m++, hue); } else { poms.setMatrixAt(n, dummy.matrix); poms.setColorAt(n++, hue); } }
      for (const [o, k] of [[poms, n], [near, m]]) { o.count = k; o.visible = k > 0; if (k) { o.instanceMatrix.needsUpdate = true; o.instanceColor.needsUpdate = true; } }
      n = 0; for (const b of live) if (b.life > 0) { b.life -= dt; const drag = Math.exp(-.9 * dt); b.v.multiplyScalar(drag); b.v.y -= b.fall * dt; b.p.addScaledVector(b.v, dt); const k = clamp(b.life / b.full * 1.8); if (b.life <= 0) continue;
        dummy.position.copy(b.p); dummy.rotation.set(b.r.x + b.r.z * clock * .5, b.r.y + b.r.z * clock * .7, 0); dummy.scale.setScalar(b.size * k); dummy.updateMatrix(); bits.setMatrixAt(n, dummy.matrix); bits.setColorAt(n++, b.c); }
      bits.count = n; bits.visible = n > 0; if (n) { bits.instanceMatrix.needsUpdate = true; bits.instanceColor.needsUpdate = true; }
      // Hidden things: built when you come near, gone once taken.
      if (star) star.visible = false; let best = 45;
      if (clock - last > .25 || events.length) { last = clock; for (const o of hunt.hidden) { const g = props.get(o), close = hide && Math.hypot(o.s - p.s, o.x - p.x) < SHOW, on = close && (g?.at !== undefined ? clock - g.at < 6 : !owns(o.id) && !(o.when && !o.when()));
        if (on && !g) { const m = o.kind === 'gear' ? trunk(o.rare) : mitten(Math.abs(Math.round(o.s * 7 + o.x))); m.position.set(c.centre(o.s) + o.x, 0, o.s); m.position.y = (ground?.(c.centre(o.s) + o.x, o.s) ?? o.y) - .05; group.add(m); props.set(o, m); } else if (g && !on) { drop(g); props.delete(o); } } }
      for (const [o, g] of props) { g.taken(g.at === undefined ? 0 : clock - g.at + .001); const d = Math.hypot(o.s - p.s, o.x - p.x); if (g.at !== undefined || d > best) continue; best = d;
        star ||= group.add(new THREE.Sprite(new THREE.SpriteMaterial({ map: glint(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }))).children.at(-1); star.visible = true; star.position.set(g.position.x, g.position.y + g.top, g.position.z); const k = calm ? .6 : Math.max(0, Math.sin(clock * 2.1)) ** 6; star.scale.setScalar(.25 + 1.1 * k); star.material.opacity = .35 + .65 * k; }
    },
    hide() { group.visible = false; }
  };
}
