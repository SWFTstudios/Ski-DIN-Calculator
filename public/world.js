/* The mountain: one endless run that recycles its trees, lift, jumps and rails around the player.
   Modes: ride (home screen), show (your rider standing), demo (one trick on a loop). */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { makeRider, perform, RUN, JUMP, RAIL, jumpGround, mogul } from './rider.js';
const SLOPE = .2, LOOP = 144, GAP = 48, mod = (a, n) => ((a % n) + n) % n;
const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export function makeWorld(canvas, { onPick, labels }) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .1, 420);
  const SKY = '#8fb7ff'; scene.background = new THREE.Color(SKY); scene.fog = new THREE.Fog('#c9dcff', 45, 150);
  scene.add(new THREE.HemisphereLight('#e6eeff', '#5f7fd6', 1.85)); const sun = new THREE.DirectionalLight('#ffffff', 1.7); sun.position.set(-8, 6, 3); scene.add(sun);
  const M = c => new THREE.MeshLambertMaterial({ color: c }), snow = M('#ffffff'), steel = M('#101a3c'), hot = M('#ff5a2b'), blue = M('#1b46d1'), R = rnd(77);

  /* far mountains and sky glow stay put around the camera */
  const far = new THREE.Group(); scene.add(far);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 20, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float h;void main(){vec3 a=vec3(1.,.87,.76),b=vec3(.62,.77,1.),c=vec3(.16,.36,.87);vec3 k=mix(a,b,smoothstep(-.12,.12,h));gl_FragColor=vec4(mix(k,c,smoothstep(.1,.75,h)),1.);}' })); far.add(sky);
  const peak = (x, z, h, w, c1, c2) => { const g = new THREE.ConeGeometry(w, h, 9, 7).toNonIndexed(), p = g.attributes.position, r = rnd(Math.round(x * 13 + z * 7 + 9000)), seen = {}, col = [];
    for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(2)).join(), j = seen[k] ||= [(r() - .5) * w * .2, (r() - .5) * h * .1, (r() - .5) * w * .2]; p.setXYZ(i, p.getX(i) + j[0], p.getY(i) + j[1], p.getZ(i) + j[2]); }
    for (let i = 0; i < p.count; i += 3) { const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3 / h + .5, c = new THREE.Color(y + r() * .22 > .5 ? '#ffffff' : r() > .5 ? c1 : c2); for (let q = 0; q < 3; q++) col.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, fog: false, flatShading: true })); m.position.set(x, h / 2 - 78, z); far.add(m); };
  [[-190, 205, 78, 80], [-120, 250, 96, 84], [-48, 270, 74, 70], [38, 268, 88, 78], [112, 245, 100, 84], [190, 190, 80, 78], [-235, 90, 78, 75], [235, -30, 82, 80], [-235, -60, 90, 85], [60, -240, 95, 90], [-80, -240, 100, 90]].forEach(a => peak(...a, '#6f8fe0', '#8ba8f0'));

  /* the slope: everything inside `hill` is flat, and the group is tilted */
  const hill = new THREE.Group(); hill.rotation.x = SLOPE; scene.add(hill);
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, 64, 64); cx.fillStyle = '#e4ecff'; for (let i = 0; i < 64; i += 8) cx.fillRect(i, 0, 3, 64);
  const cord = new THREE.CanvasTexture(cv); cord.wrapS = cord.wrapT = THREE.RepeatWrapping; cord.repeat.set(22, 4); cord.anisotropy = 4; cord.colorSpace = THREE.SRGBColorSpace;
  const pg = new THREE.PlaneGeometry(200, 260, 50, 60); pg.rotateX(-Math.PI / 2); { const p = pg.attributes.position; for (let i = 0; i < p.count; i++) { const e = Math.max(0, Math.abs(p.getX(i)) - 11.5); p.setY(i, Math.min(e * .16, 9) + (e ? (R() - .3) * .7 : 0) - .05); } pg.computeVertexNormals(); }
  const ground = new THREE.Mesh(pg, snow), piste = new THREE.Mesh(new THREE.PlaneGeometry(22, 200).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: cord })); hill.add(ground, piste);

  const inst = (geo, m, n) => { const x = new THREE.InstancedMesh(geo, m, n); x.frustumCulled = false; hill.add(x); return x; }, N = 110, dummy = new THREE.Object3D();
  const trees = Array.from({ length: N }, (_, i) => ({ x: (i % 2 ? 1 : -1) * (14.5 + R() ** 1.5 * 32), s: R() * LOOP, k: .75 + R() * .9, a: R() * 6 })), T = [[1.5, 2.3, 1.5, '#24498f'], [1.18, 2, 2.6, '#2c56a8'], [.8, 1.7, 3.7, '#f7faff']].map(([r, h, y, c]) => { const g = new THREE.ConeGeometry(r, h, 7); g.translate(0, y, 0); return inst(g, M(c), N); }), trunk = inst(new THREE.CylinderGeometry(.17, .2, 1, 6).translate(0, .4, 0), M('#4a3a4d'), N);

  /* chairlift */
  const PY = 5, CH = 12, LX = -11.6, pylons = Array.from({ length: PY }, () => { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.CylinderGeometry(.16, .24, 7, 8).translate(0, 3.5, 0), steel), b = new THREE.Mesh(new THREE.BoxGeometry(3.4, .18, .3).translate(0, 7, 0), steel); g.add(a, b); hill.add(g); return g; });
  [-1.5, 1.5].forEach(o => { const w = new THREE.Mesh(new THREE.BoxGeometry(.045, .045, 240), steel); w.position.set(LX + o, 7.05, 0); w.userData.wire = 1; hill.add(w); });
  const wires = hill.children.filter(c => c.userData.wire), chairs = Array.from({ length: CH }, (_, i) => { const g = new THREE.Group(); [[.07, 1.8, .07, 0, -.9, 0, steel], [1.5, .1, .5, 0, -1.85, 0, hot], [1.5, .55, .08, 0, -1.55, -.24, hot]].forEach(([w, h, d, x, y, z, m]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); }); hill.add(g); g.userData = { up: i % 2, s: i * LOOP / CH }; return g; });

  /* park features */
  const strip = (f, d0, d1, w, m, n = 26) => { const sh = new THREE.Shape(); sh.moveTo(d0, 0); for (let i = 0; i <= n; i++) { const d = d0 + (d1 - d0) * i / n; sh.lineTo(d, f(d)); } sh.lineTo(d1, 0); const g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(-Math.PI / 2); return new THREE.Mesh(g, m); };
  const edge = (w, d, y, m = blue) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, .02, .16), m); b.position.set(0, y + .015, d); return b; };
  function feature(kind, m = {}) {
    const g = new THREE.Group(), white = new THREE.MeshLambertMaterial({ color: '#f3f7ff' });
    if (kind === 'jump') g.add(strip(jumpGround, 6, JUMP.lip, 3.6, white), strip(jumpGround, 10.6, JUMP.end, 5, white), edge(3.6, 9.9, JUMP.h), edge(5, JUMP.knuckle, JUMP.table));
    else if (kind === 'drop') { g.add(strip(d => d < 9.2 ? 2.6 : 0, -30, 9.2, 9, white, 2)); const r = new THREE.Mesh(new THREE.DodecahedronGeometry(1.7, 0), M('#6f8fe0')); r.scale.set(2.5, .9, .5); r.position.set(0, 1.15, 9.1); g.add(r); }
    else if (kind === 'rail') { const len = RAIL.off - RAIL.on + 1.2, mid = (RAIL.off + RAIL.on) / 2 - .1; g.add(strip(d => .34 * Math.min(1, Math.max(0, (d - 6) / 2)) ** 1.4, 6, 8, 2, white, 8));
      if (m.box) { const b = new THREE.Mesh(new THREE.BoxGeometry(.62, RAIL.h - .03, len), blue), top = new THREE.Mesh(new THREE.BoxGeometry(.5, .03, len), M('#ffffff')); b.position.set(0, (RAIL.h - .03) / 2, mid); top.position.set(0, RAIL.h - .015, mid); g.add(b, top); }
      else { const b = new THREE.Mesh(new THREE.CapsuleGeometry(.075, len, 4, 10).rotateX(Math.PI / 2), hot); b.position.set(0, RAIL.h - .075, mid); g.add(b); [-.42, 0, .42].forEach(k => { const l = new THREE.Mesh(new THREE.BoxGeometry(.09, RAIL.h - .1, .09), steel); l.position.set(0, (RAIL.h - .1) / 2, mid + k * len); g.add(l); }); } }
    else if (kind === 'bumps') { const pl = new THREE.PlaneGeometry(9, 42, 54, 210).rotateX(-Math.PI / 2).translate(0, 0, 13), p = pl.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, mogul(p.getX(i), p.getZ(i)) * Math.max(0, 1 - Math.max(0, Math.abs(p.getX(i)) - 3.4)) + .01); pl.computeVertexNormals(); g.add(new THREE.Mesh(pl, white)); }
    else if (kind === 'gates') { const w = (m.freq || 2) * .3, a = m.amp || 2; for (let i = 0; i < 9; i++) { const d = (Math.PI / 2 + Math.PI * (i - 1)) / w, side = Math.sin(d * w); if (d < -8 || d > 40) continue; const pole = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1.7, 6), i % 2 ? hot : blue); pole.position.set(side * (a - .75), .85, d); g.add(pole); } }
    else if (kind === 'trees') for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1, t = new THREE.Group(); [[1.1, 1.8, 1.3, '#24498f'], [.8, 1.6, 2.3, '#2c56a8'], [.5, 1.2, 3.1, '#f7faff']].forEach(([r, h, y, c]) => { const q = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), M(c)); q.position.y = y; t.add(q); }); t.position.set(s * (4 + (i * 7 % 3)), 0, i * 4.4 - 6); g.add(t); }
    hill.add(g); return g;
  }
  const PARK = [['jump', 0], ['rail', 3.6], ['jump', -.5], ['box', -3.6]], park = PARK.slice(0, 3).map(([k, x], i) => ({ g: feature(k === 'box' ? 'rail' : k, { box: k === 'box' }), kind: k === 'box' ? 'rail' : k, x, s: i * GAP }));
  park[2].g.removeFromParent(); park[2] = { g: feature('rail', { box: 1 }), kind: 'rail', x: -3.8, s: 2 * GAP };

  /* snow spray and soft shadows */
  const PN = 160, pp = new Float32Array(PN * 3).fill(-99), pv = Array.from({ length: PN }, () => [0, 0, 0, 0]), pgm = new THREE.BufferGeometry(); pgm.setAttribute('position', new THREE.BufferAttribute(pp, 3)); const puff = new THREE.Points(pgm, new THREE.PointsMaterial({ color: '#ffffff', size: .075, transparent: true, opacity: .95 })); puff.frustumCulled = false; hill.add(puff); let pi = 0;
  const spray = (x, y, z, n) => { for (let i = 0; i < n; i++) { pi = (pi + 1) % PN; pp.set([x + (Math.random() - .5) * .4, y + .05, z - .3], pi * 3); pv[pi] = [(Math.random() - .5) * 2.4, 1 + Math.random() * 1.6, 1 + Math.random() * 2, .55]; } };
  const shGeo = new THREE.CircleGeometry(.42, 18).rotateX(-Math.PI / 2), shMat = new THREE.MeshBasicMaterial({ color: '#3558b8', transparent: true, opacity: .26, depthWrite: false });
  const addRider = o => { const r = makeRider(o); r.shadow = new THREE.Mesh(shGeo, shMat); hill.add(r.root, r.shadow); return r; };

  /* ---------- state ---------- */
  let mode = 'ride', me = null, bots = [], demo = null, clock = 0, speed = 1, orbit = { a: .5, v: 0 }, throttle = 0, steer = 0, running = false, raf = 0, last = 0, still = false, onTrick = null;
  const P = { s: 4, x: 0, tx: 0, act: null, ph: 0, hold: 0 };
  const motionOf = (b, f) => { const list = b.bag.filter(m => m.kind === (f.kind === 'jump' ? 'jump' : 'rail')); return list.length ? list[(b.i = (b.i || 0) + 1) % list.length] : f.kind === 'jump' ? { kind: 'jump' } : null; };

  function cruise(b, r, dt, v) { // one rider on the endless run
    if (!b.act) for (const f of park) { const d = b.s - f.s; if (d >= 0 && d < 1.2 && Math.abs(b.x - f.x) < 1.9 && b.seen !== f.s) { const m = b.pick ? b.pick(f) : motionOf(b, f); b.seen = f.s; if (m) { b.act = { m, f, x0: b.x }; b.told?.(m); } break; } }
    b.s += v * dt; let o, y = 0;
    if (b.act) { const d = b.s - b.act.f.s; b.x = b.act.x0 + (b.act.f.x - b.act.x0) * Math.min(1, d / 5.5); b.tx = b.act.f.x; o = perform(r, b.act.m, d, clock); r.root.position.set(b.x + o.x, r.root.position.y, b.s); if (d > (b.act.m.kind==='flat' ? 16 : RUN[b.act.m.kind] || 27)) { if (Math.abs(((o.yaw / Math.PI) % 2 + 2) % 2 - 1) < .3) b.flip = 1; b.act = null; b.ph = 0; } }
    else { b.ph += v * dt; b.x += Math.max(-3.4 * dt, Math.min(3.4 * dt, b.tx - b.x)); const w = Math.min(1, b.ph / 6); o = perform(r, { kind: 'carve', amp: b.manual ? .001 : (b.amp || 1.3) * w, freq: 1.5 }, b.ph, clock); if (b.manual) {
        const lean=Math.abs(b.tx-b.x)>.04 ? Math.sign(b.tx-b.x) : 0;
        r.root.rotation.z=-lean*.26; r.spin.rotation.y=lean*.38;
      }
      let g = 0; for (const f of park) { const d = b.s - f.s; if (Math.abs(b.x + o.x - f.x) < (f.kind === 'jump' ? 2.2 : .5)) { if (f.kind === 'jump') g = Math.max(g, d > 9.9 && d < 10.7 ? JUMP.table : jumpGround(d)); } } y = g; r.root.position.set(b.x + o.x, r.root.position.y + y, b.s); }
    shadow(r, o); if (o.spray > .75 && !o.air && Math.random() < .5) spray(r.root.position.x, r.root.position.y, b.s, 1); return o;
  }
  const shadow = (r, o) => { const y = o && o.air ? 0 : r.root.position.y; r.shadow.position.set(r.root.position.x, Math.max(0, y) + .006, r.root.position.z); r.shadow.visible = !(o && o.grind); };

  function layout(s) { // recycle scenery around distance s
    ground.position.z = Math.round(s / 5.2) * 5.2; piste.position.z = Math.round(s / 50) * 50; far.position.copy(cam.position);
    trees.forEach((t, i) => { const z = s - 40 + mod(t.s - s + 40, LOOP); dummy.position.set(t.x, Math.min((Math.abs(t.x) - 12) * .16, 9) - .2, z); dummy.rotation.y = t.a; dummy.scale.setScalar(t.k); dummy.updateMatrix(); T.forEach(m => m.setMatrixAt(i, dummy.matrix)); trunk.setMatrixAt(i, dummy.matrix); }); T.forEach(m => m.instanceMatrix.needsUpdate = true); trunk.instanceMatrix.needsUpdate = true;
    pylons.forEach((p, i) => p.position.set(LX, 0, s - 40 + mod(i * 36 - s + 40, PY * 36))); wires.forEach(w => w.position.z = s + 40);
    chairs.forEach(c => { const m = c.userData.s + clock * 2.2 * (c.userData.up ? -1 : 1); c.position.set(LX + (c.userData.up ? 1.5 : -1.5), 7.05, s - 40 + mod(m - s + 40, LOOP)); });
    if (mode === "ride") park.forEach(f => { while (f.s + 34 < s - 8) f.s += park.length * GAP; while (f.s > s + park.length * GAP) f.s -= park.length * GAP; f.g.position.set(f.x, 0, f.s); }); park.forEach(f => f.g.visible = mode === 'ride');
  }

  const v3 = new THREE.Vector3(), look = new THREE.Vector3(), camTo = new THREE.Vector3(), lookTo = new THREE.Vector3(); let snap = true;
  function aim(x, y, z, lx, ly, lz, k) { camTo.set(x, y, z); hill.localToWorld(camTo); lookTo.set(lx, ly, lz); hill.localToWorld(lookTo); if (snap) { cam.position.copy(camTo); look.copy(lookTo); snap = false; } else { cam.position.lerp(camTo, k); look.lerp(lookTo, k); } cam.lookAt(look); }

  function frame(now) {
    raf = running ? requestAnimationFrame(frame) : 0; const dt = Math.min(.05, (now - last) / 1000 || .016) * speed, real = Math.min(.05, (now - last) / 1000 || .016); last = now; clock += dt;
    if (!me) return;
    const tall = cam.aspect < .8;
    if (mode === 'ride') {
      if (!still) { P.hold = Math.max(0, P.hold - dt); if (steer) { P.tx = Math.max(-8, Math.min(8, P.tx + steer * dt * 7)); P.hold = 3; } else if (!P.manual && !P.hold && !P.act) { const f = park.filter(f => f.s > P.s + 2).sort((a, b) => a.s - b.s)[0]; if (f) P.tx = f.x; }
        cruise(P, me, dt, 7.2 + throttle * 4.5); bots.forEach(b => { const d = b.s - P.s; if (d < -26) { b.s = P.s + 62 + Math.random() * 10; b.act = null; b.seen = null; } else if (d > 76) b.s = P.s - 22; if (!b.act && b.plan !== b.seen) { b.tx = b.lane; const f = park.find(f => f.s > b.s && f.s - b.s < 26); if (f && b.want.includes(f.kind)) b.tx = f.x; } cruise(b, b.r, dt, b.v); }); }
      const py = me.root.position.y, back = tall ? 8.2 : 7;
      aim(P.x * .72 + 2.4, 3.1 + py * .55, P.s - back, P.x * .85, 1.25 + py * .6, P.s + 4.5, snap ? 1 : 1 - Math.exp(-real * 7)); layout(P.s);
    } else if (mode === 'show') {
      orbit.a += orbit.v * real; orbit.v *= .94; if (!orbit.drag && !still) orbit.a += real * .25; const s = P.s = 20, bob = Math.sin(clock * 1.8) * .025;
      me.pose({ crouch: .2 + bob, arms: .28 + bob, wide: .6, look: me.board ? 1.05 * (me.o.goofy ? -1 : 1) : 0 }); me.root.position.set(0, 0, s); me.root.rotation.set(0, 0, 0); me.spin.rotation.set(0, 0, 0); shadow(me);
      const d = me.H * (tall ? 2.5 : cam.aspect > 1.4 ? 1.95 : 2.1), y = me.H * .5; aim(Math.sin(orbit.a) * d, y + .55, s + Math.cos(orbit.a) * d, 0, y, s, snap ? 1 : 1 - Math.exp(-real * 10)); layout(s);
    } else if (demo) {
      const { m, lo, hi } = demo;
      if (!demo.pause) {
        const v = m.kind === 'skin' ? 1.1 : ['slip','leaf'].includes(m.kind) ? 3 : 6.6;
        demo.d += Math.min(v, (hi-lo)/1.65) * dt;
        if (demo.d > hi) { demo.d = lo; snap = true; }
      }
      demo.update?.((demo.d-lo)/(hi-lo));
      const o = perform(me, m, demo.d, demo.d / (m.kind === "skin" ? 1.1 : 6.6)), dd = o.halt ? Math.min(demo.d, 11 + (o.halt - 11) * (1 - Math.exp(-(demo.d > 11 ? demo.d - 11 : 0) / 3))) : demo.d, z = (o.climb ? 20 - demo.d : dd), s = z; me.root.position.x = o.x; me.root.position.z = z; shadow(me, o); if (m.kind === 'drop' && demo.d < 9.3) me.shadow.position.y = 2.63;
      if (o.spray > .4 && !o.air && !demo.pause) spray(o.x, Math.max(0, o.y), z, o.spray > 1.2 ? 3 : 1); orbit.a += orbit.v * real; orbit.v *= .94;
      const a = orbit.a, e = demo.elevation, r = (tall ? 4.7 : 3.9) * demo.zoom * me.H / 1.75;
      const x = o.x + demo.pan * Math.cos(a), cz = s - demo.pan * Math.sin(a), y = o.y + me.H * .43 + demo.lift;
      aim(x + Math.sin(a)*r*Math.cos(e), y + Math.sin(e)*r, cz + Math.cos(a)*r*Math.cos(e), x, y, cz, 1);
      layout(s);
    }
    for (let i = 0; i < PN; i++) { const q = pv[i]; if (q[3] > 0) { q[3] -= dt; q[1] -= 6 * dt; pp[i * 3] += q[0] * dt; pp[i * 3 + 1] += q[1] * dt; pp[i * 3 + 2] += q[2] * dt; if (q[3] <= 0) pp[i * 3 + 1] = -99; } } pgm.attributes.position.needsUpdate = true;
    gl.render(scene, cam); drawLabels();
  }
  function drawLabels() { const w = canvas.clientWidth, h = canvas.clientHeight; [{ r: me, el: labels.me }, ...bots].forEach(b => { if (!b.el) return; if (mode !== 'ride' || !b.r) { b.el.hidden = true; return; } v3.set(b.r.root.position.x, b.r.root.position.y + b.r.H * 1.12 + .15, b.r.root.position.z); hill.localToWorld(v3); const dist = v3.distanceTo(cam.position); v3.project(cam); const x = (v3.x + 1) / 2 * w, y = (1 - v3.y) / 2 * h; b.el.hidden = v3.z > 1 || dist > 42 || dist < 3 || x < 20 || x > w - 20 || y < 95 || y > h - 120; b.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; }); }

  const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; gl.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); gl.setSize(w, h, false); cam.aspect = w / h; cam.fov = cam.aspect < .7 ? 58 : 48; cam.updateProjectionMatrix(); snap = true; if (!running && me) once(); };
  const once = () => { last = performance.now(); const r = running; running = false; frame(last); running = r; };
  new ResizeObserver(size).observe(canvas);
  /* drag steers on the mountain and turns the camera elsewhere */
  let px = null, py = 0; canvas.addEventListener('pointerdown', e => { px = e.clientX; py = e.clientY; orbit.drag = true; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (px === null) return; const dx = e.clientX - px; if (mode === 'ride') steer = -Math.max(-1, Math.min(1, dx / 60)); else { const dy = e.clientY - py;
    if (demo?.panning) {
      demo.pan = Math.max(-1.5,Math.min(1.5,demo.pan + dx*.007));
      demo.lift = Math.max(-.7,Math.min(.7,demo.lift + dy*.007));
    } else {
      orbit.a -= dx * .011;
      if (demo) demo.elevation = Math.max(.03,Math.min(1.53,demo.elevation + dy*.009));
    }
    px = e.clientX; py = e.clientY; if (!running) once(); } });
  ['pointerup', 'pointercancel'].forEach(n => canvas.addEventListener(n, () => { px = null; steer = 0; orbit.drag = false; }));

  return {
    setMe(o) { me && (me.shadow.removeFromParent(), me.dispose()); me = addRider(o); P.bag = o.bag || []; if (!running) once(); },
    setBag(b) { P.bag = b; }, setPick(f, told) { P.pick = f; P.told = told; },
    setBots(list) { bots = list.map((b, i) => ({ ...b, r: addRider(b), s: 14 + i * 11, x: b.lane, tx: b.lane, ph: i * 3, amp: 1.1 })); if (mode !== 'ride') bots.forEach(b => b.r.root.visible = b.r.shadow.visible = false); },
    ride() { mode = 'ride'; clearDemo(); speed = 1; snap = true; P.act = null; P.seen = null; bots.forEach((b, i) => { b.r.root.visible = b.r.shadow.visible = true; b.s = P.s + 10 + i * 11; b.act = null; }); if (still) { cruise(P, me, 0, 0); bots.forEach(b => cruise(b, b.r, 0, 0)); } if (!running) once(); },
    show() { mode = 'show'; clearDemo(); speed = 1; hideBots(); orbit.a = me?.board ? -.9 : .45; snap = true; if (!running) once(); },
    demo(m, update) { speed = 1; clearDemo(); mode = 'demo'; hideBots(); const k = m.box || m.kind === 'rail' ? 'rail' : m.kind; demo = { m: {...m, guide:true}, update, lo:0, hi:RUN[m.kind] || 30, pan:0, lift:0, elevation:.22, zoom:1, d: 0, g: ['jump', 'rail', 'drop', 'bumps', 'gates'].includes(k) ? feature(k, m) : m.bumps ? feature('bumps') : m.trees ? feature('trees') : null }; orbit.a = ['carve', 'gates', 'leaf', 'powder', 'short', 'bumps', 'wedge', 'slip', 'switch'].includes(m.kind) ? .55 : 1.25; snap = true; if (still) { demo.d = m.kind === 'jump' ? 13.5 : m.kind === 'rail' ? 13 : 12; demo.pause = true; } if (!running) once(); },
    manual(v) { P.manual=v; },
    drive(x,y) { steer=x; throttle=y; P.hold=3; },
    hop() {
      if (mode !== 'ride' || P.act || !running || park.some(f=>P.s-f.s > -7 && P.s-f.s < 23)) return false;
      P.act = {m:{kind:'flat',pop:1},f:{s:P.s-9,x:P.x},x0:P.x};
      return true;
    },
    camera(action) {
      if (!demo) return;
      if (action==='pan') demo.panning=!demo.panning;
      if (action==='zoom') demo.zoom=demo.zoom===1 ? .67 : 1;
      if (action==='reset') { orbit.a=1.25; Object.assign(demo,{pan:0,lift:0,elevation:.22,zoom:1,panning:false}); }
      if (!running) once();
      return demo.panning;
    },
    loop(lo,hi) {
      if (!demo) return;
      Object.assign(demo,{lo,hi,d:lo}); snap=true;
      if (!running || demo.pause) once();
    },
    scrub(value,relative=false) {
      if (!demo) return;
      const {lo,hi,d}=demo;
      demo.d=Math.max(lo,Math.min(hi,(relative?d:lo)+value*(hi-lo)));
      demo.pause=true; snap=true; if (!running) once();
    },
    pauseDemo(v) { if (demo) demo.pause = v; }, paused: () => !!demo?.pause, slow(v) { speed = v ? .35 : 1; }, seek(d) { if (demo) { snap = true; demo.d = d; demo.pause = true; if (!running) once(); } },
    run(v) { if (v === running) return; running = v; last = performance.now(); if (v) raf = requestAnimationFrame(frame); else cancelAnimationFrame(raf); }, still(v) { still = v; }, isStill: () => still
  };
  function hideBots() { bots.forEach(b => b.r.root.visible = b.r.shadow.visible = false); }
  function clearDemo() { if (demo?.g) { demo.g.traverse(o => o.geometry?.dispose()); demo.g.removeFromParent(); } demo = null; }
}

