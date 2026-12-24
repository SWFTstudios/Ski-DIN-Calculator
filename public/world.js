import {helmet} from './pov.js';
/* The mountain: one endless run that recycles its trees, lift, jumps and rails around the player.
   Modes: ride (home screen), show (your rider standing), demo (one trick on a loop). */
import {spawn,advance,animateRide,neutral,release,loadPad,nearby,doubleTap} from './freeride.js';
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { makeRider, perform, RUN, JUMP, RAIL, jumpGround, mogul, dial, grabInfo } from './rider.js';
const SLOPE = .2, LOOP = 144, GAP = 64, mod = (a, n) => ((a % n) + n) % n;
const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export function makeWorld(canvas, { hud, labels }) {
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
  // Mipmapped snow grain and shallow grooming grooves avoid distant stripes.
  const cv=document.createElement('canvas'); cv.width=cv.height=512;
  const cx=cv.getContext('2d'), grain=cx.createImageData(512,512), noise=rnd(499);
  for(let i=0;i<512*512;i++){
    const x=i%512,y=i>>9;
    const l=237+noise()*14+3*Math.sin(x*Math.PI/4)+3*Math.sin((x+y)*Math.PI/64);
    grain.data.set([l-5,l,l+10,255],4*i);
  }
  cx.putImageData(grain,0,0);
  const cord=new THREE.CanvasTexture(cv);
  cord.wrapS=cord.wrapT=THREE.RepeatWrapping;cord.repeat.set(3,20);
  cord.anisotropy=4;cord.colorSpace=THREE.SRGBColorSpace;
  const pg = new THREE.PlaneGeometry(200, 260, 50, 60); pg.rotateX(-Math.PI / 2); { const p = pg.attributes.position; for (let i = 0; i < p.count; i++) { const e = Math.max(0, Math.abs(p.getX(i)) - 11.5); p.setY(i, Math.min(e * .16, 9) + (e ? (R() - .3) * .7 : 0) - .05); } pg.computeVertexNormals(); }
  const ground = new THREE.Mesh(pg, snow), piste = new THREE.Mesh(new THREE.PlaneGeometry(22, 200).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: cord })); hill.add(ground, piste);

  const inst = (geo, m, n) => { const x = new THREE.InstancedMesh(geo, m, n); x.frustumCulled = false; hill.add(x); return x; }, N = 76, dummy = new THREE.Object3D();
  const trees = Array.from({ length: N }, (_, i) => ({ x: (i % 2 ? 1 : -1) * (14.5 + R() ** 1.5 * 32), s: R() * LOOP, k: .75 + R() * .9, a: R() * 6 })), T = Array.from({length:8},(_,i)=>{
    const tier=i>>1, cap=i%2, h=1.86-tier*.2, radius=(1.58-tier*.28)*(cap?.85:1);
    const g=new THREE.ConeGeometry(radius,h,20,2), pos=g.attributes.position;
    for(let j=0;j<pos.count;j++){
      const x=pos.getX(j), z=pos.getZ(j), a=Math.atan2(x,z);
      const k=1+.18*Math.cos(a*10)+.09*Math.cos(a*9+tier);
      pos.setXYZ(j,x*k,pos.getY(j)-Math.hypot(x,z)*.2*k,z*k);
    }
    g.computeVertexNormals();g.translate(0,1.55+tier*.79+cap*.19,0);
    return inst(g,M(cap?'#edf6ff':tier%2?'#214452':'#173648'),N);
  }), trunk = inst(new THREE.CylinderGeometry(.17, .2, 1, 6).translate(0, .4, 0), M('#4a3a4d'), N);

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
    else if (kind === 'rail') { const off = RAIL.off + (m.long || 0), start = m.side ? 6.4 : RAIL.on, len = off - start + 1.2, mid = (off + start) / 2 - .1; if(!m.side)g.add(strip(d => .34 * Math.min(1, Math.max(0, (d - 6) / 2)) ** 1.4, 6, 8, 2, white, 8));
      if (m.box) { const b = new THREE.Mesh(new THREE.BoxGeometry(.62, RAIL.h - .03, len), blue), top = new THREE.Mesh(new THREE.BoxGeometry(.5, .03, len), M('#ffffff')); b.position.set(0, (RAIL.h - .03) / 2, mid); top.position.set(0, RAIL.h - .015, mid); g.add(b, top); }
      else { const b = new THREE.Mesh(new THREE.CapsuleGeometry(.075, len, 4, 10).rotateX(Math.PI / 2), hot); b.position.set(0, RAIL.h - .075, mid); g.add(b); [-.42, 0, .42].forEach(k => { const l = new THREE.Mesh(new THREE.BoxGeometry(.09, RAIL.h - .1, .09), steel); l.position.set(0, (RAIL.h - .1) / 2, mid + k * len); g.add(l); }); } }
    else if (kind === 'bumps') { const pl = new THREE.PlaneGeometry(9, 42, 54, 210).rotateX(-Math.PI / 2).translate(0, 0, 13), p = pl.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, mogul(p.getX(i), p.getZ(i)) * Math.max(0, 1 - Math.max(0, Math.abs(p.getX(i)) - 3.4)) + .01); pl.computeVertexNormals(); g.add(new THREE.Mesh(pl, white)); }
    else if (kind === 'gates') { const w = (m.freq || 2) * .3, a = m.amp || 2; for (let i = 0; i < 9; i++) { const d = (Math.PI / 2 + Math.PI * (i - 1)) / w, side = Math.sin(d * w); if (d < -8 || d > 40) continue; const pole = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1.7, 6), i % 2 ? hot : blue); pole.position.set(side * (a - .75), .85, d); g.add(pole); } }
    else if (kind === 'trees') for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1, t = new THREE.Group(); [[1.1, 1.8, 1.3, '#24498f'], [.8, 1.6, 2.3, '#2c56a8'], [.5, 1.2, 3.1, '#f7faff']].forEach(([r, h, y, c]) => { const q = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), M(c)); q.position.y = y; t.add(q); }); t.position.set(s * (4 + (i * 7 % 3)), 0, i * 4.4 - 6); g.add(t); }
    if (m.k) g.scale.set(Math.sqrt(m.k), m.k, m.k); hill.add(g); return g;
  }
  // The ridden jump is bigger than the one in the trick demos, for time to spin and grab. Rails are longer to suit the speed.
  const park = [['jump', 0, { k: 1.7 }], ['rail', 3.6, { long: 9 }], ['rail', -3.8, { box: true, long: 7 }]].map(([kind, x, m], i) => ({ ...m, g: feature(kind, m), kind, x, s: i * GAP }));

  /* snow spray and soft shadows */
  const PN = 160, pp = new Float32Array(PN * 3).fill(-99), pv = Array.from({ length: PN }, () => [0, 0, 0, 0]), pgm = new THREE.BufferGeometry(); pgm.setAttribute('position', new THREE.BufferAttribute(pp, 3)); const puff = new THREE.Points(pgm, new THREE.PointsMaterial({ color: '#ffffff', size: .075, transparent: true, opacity: .95 })); puff.frustumCulled = false; hill.add(puff); let pi = 0;
  const spray = (x, y, z, n) => { for (let i = 0; i < n; i++) { pi = (pi + 1) % PN; pp.set([x + (Math.random() - .5) * .4, y + .05, z - .3], pi * 3); pv[pi] = [(Math.random() - .5) * 2.4, 1 + Math.random() * 1.6, 1 + Math.random() * 2, .55]; } };
  const shGeo = new THREE.CircleGeometry(.42, 18).rotateX(-Math.PI / 2), shMat = new THREE.MeshBasicMaterial({ color: '#3558b8', transparent: true, opacity: .26, depthWrite: false });
  const addRider = o => { const r = makeRider(o); r.shadow = new THREE.Mesh(shGeo, shMat); hill.add(r.root, r.shadow); return r; };

  /* ---------- state ---------- */
  let mode = 'ride', me = null, bots = [], demo = null, clock = 0, speed = 1, orbit = { a: .5, v: 0 }, running = false, raf = 0, last = 0, still = false;
  const P = spawn();
  function player(dt){
    P.level=me.o.assist||'beginner';P.goofy=!!me.o.goofy;P.board=me.board;
    advance(P,park,dt,me.board,me.o.poles);
    P.nextRail=nearby(P,park);P.twoTap=P.surface==='air'&&P.held?doubleTap(P):'';
    animateRide(P,me);
    shadow(me,{air:P.surface==='air',grind:!!P.rail});
    if(P.surface==='snow' && P.v>2 && (Math.abs(P.edge)>.4 || P.gas<-.4))
      spray(P.x,P.y,P.s,2);
    hud(P);
  }
  const motionOf = (b, f) => { const list = b.bag.filter(m => m.kind === (f.kind === 'jump' ? 'jump' : 'rail')); return list.length ? list[(b.i = (b.i || 0) + 1) % list.length] : f.kind === 'jump' ? { kind: 'jump' } : null; };

  function cruise(b, r, dt, v) { // one rider on the endless run
    if (!b.act) for (const f of park) { const d = (b.s - f.s) / (f.k || 1); if (d >= 0 && d < 1.2 && Math.abs(b.x - f.x) < 1.9 && b.seen !== f.s) { const m = motionOf(b, f); b.seen = f.s; if (m) { b.act = { m, f, x0: b.x }; } break; } }
    b.s += v * dt; let o, y = 0;
    if (b.act) { const F = b.act.f, raw = (b.s - F.s) / (F.k || 1), d = !F.long || raw < 13 ? raw : Math.max(13, raw - F.long); b.x = b.act.x0 + (b.act.f.x - b.act.x0) * Math.min(1, d / 5.5); b.tx = b.act.f.x; o = perform(r, b.act.m, d, clock); r.root.position.set(b.x + o.x, r.root.position.y * (F.k || 1), b.s); if (d > (b.act.m.kind==='flat' ? 16 : RUN[b.act.m.kind] || 27)) { if (Math.abs(((o.yaw / Math.PI) % 2 + 2) % 2 - 1) < .3) b.flip = 1; b.act = null; b.ph = 0; } }
    else { b.ph += v * dt; b.x += Math.max(-3.4 * dt, Math.min(3.4 * dt, b.tx - b.x)); const w = Math.min(1, b.ph / 6); o = perform(r, { kind: 'carve', amp: b.manual ? .001 : (b.amp || 1.3) * w, freq: 1.5 }, b.ph, clock); if (b.manual) {
        const lean=Math.abs(b.tx-b.x)>.04 ? Math.sign(b.tx-b.x) : 0;
        r.root.rotation.z=-lean*.26; r.spin.rotation.y=lean*.38;
      }
      let g = 0; for (const f of park) { const k = f.k || 1, d = (b.s - f.s) / k; if (Math.abs(b.x + o.x - f.x) < (f.kind === 'jump' ? 2.2 * Math.sqrt(k) : .5)) { if (f.kind === 'jump') g = Math.max(g, k * (d > 9.9 && d < 10.7 ? JUMP.table : jumpGround(d))); } } y = g; r.root.position.set(b.x + o.x, r.root.position.y + y, b.s); }
    shadow(r, o); if (o.spray > .75 && !o.air && Math.random() < .5) spray(r.root.position.x, r.root.position.y, b.s, 1); return o;
  }
  const shadow = (r, o) => { const y = o && o.air ? 0 : r.root.position.y; r.shadow.position.set(r.root.position.x, Math.max(0, y) + .006, r.root.position.z); r.shadow.visible = !(o && o.grind); };

  function layout(s) { // recycle scenery around distance s
    ground.position.z = Math.round(s / 5.2) * 5.2; piste.position.z = Math.round(s / 50) * 50; far.position.copy(cam.position);
    trees.forEach((t, i) => { const z = s - 40 + mod(t.s - s + 40, LOOP); dummy.position.set(t.x, Math.min((Math.abs(t.x) - 12) * .16, 9) - .2, z); dummy.rotation.y = t.a; dummy.scale.setScalar(t.k); dummy.updateMatrix(); T.forEach(m => m.setMatrixAt(i, dummy.matrix)); trunk.setMatrixAt(i, dummy.matrix); }); T.forEach(m => m.instanceMatrix.needsUpdate = true); trunk.instanceMatrix.needsUpdate = true;
    pylons.forEach((p, i) => p.position.set(LX, 0, s - 40 + mod(i * 36 - s + 40, PY * 36))); wires.forEach(w => w.position.z = s + 40);
    chairs.forEach(c => { const m = c.userData.s + clock * 2.2 * (c.userData.up ? -1 : 1); c.position.set(LX + (c.userData.up ? 1.5 : -1.5), 7.05, s - 40 + mod(m - s + 40, LOOP)); });
    if (mode === "ride") park.forEach(f => { while (f.s + 44 < s - 8) f.s += park.length * GAP; while (f.s > s + park.length * GAP) f.s -= park.length * GAP; f.g.position.set(f.x, 0, f.s); }); park.forEach(f => f.g.visible = mode === 'ride');
  }

  const v3 = new THREE.Vector3(), look = new THREE.Vector3(), camTo = new THREE.Vector3(), lookTo = new THREE.Vector3(); let snap = true;
  function aim(x, y, z, lx, ly, lz, k) { camTo.set(x, y, z); hill.localToWorld(camTo); lookTo.set(lx, ly, lz); hill.localToWorld(lookTo); if (snap) { cam.position.copy(camTo); look.copy(lookTo); snap = false; } else { cam.position.lerp(camTo, k); look.lerp(lookTo, k); } cam.lookAt(look); }

  function frame(now) {
    raf = running ? requestAnimationFrame(frame) : 0; const dt = Math.min(.05, (now - last) / 1000 || .016) * speed, real = Math.min(.05, (now - last) / 1000 || .016); last = now; clock += dt;
    if (!me) return;
    const tall = cam.aspect < .8;
    if (mode === 'ride') {
      player(still || !running ? 0 : dt);
      if (running && !still) { bots.forEach(b => { const d = b.s - P.s; if (d < -26) { b.s = P.s + 62 + Math.random() * 10; b.act = null; b.seen = null; } else if (d > 76) b.s = P.s - 22; if (!b.act && b.plan !== b.seen) { b.tx = b.lane; const f = park.find(f => f.s > b.s && f.s - b.s < 26); if (f && b.want.includes(f.kind)) b.tx = f.x; } cruise(b, b.r, dt, b.v); }); }
      const y=me.root.position.y, back=(tall?6.2:5.7)+P.v*.07+(P.surface==='air'?.5:0);
      aim(P.x, 2.72+y*.74, P.s-back, P.x+P.vx*.14, 1.06+y*.65, P.s+(tall?2.3:3.1), snap?1:1-Math.exp(-real*13));
      layout(P.s);
    } else if (mode === 'show') {
      orbit.a += orbit.v * real; orbit.v *= .94; if (!orbit.drag && !still) orbit.a += real * .25; const s = 20, bob = Math.sin(clock * 1.8) * .025;
      me.pose({ crouch: .2 + bob, arms: .28 + bob, wide: .6, look: me.board ? 1.05 * (me.o.goofy ? -1 : 1) : 0 }); me.root.position.set(0, 0, s); me.root.rotation.set(0, 0, 0); me.spin.rotation.set(0, 0, 0); shadow(me);
      const d = me.H * (tall ? 2.5 : cam.aspect > 1.4 ? 1.95 : 2.1), y = me.H * .5; aim(Math.sin(orbit.a) * d, y + .55, s + Math.cos(orbit.a) * d, 0, y, s, snap ? 1 : 1 - Math.exp(-real * 10)); layout(s);
    } else if (demo) {
      const { m, lo, hi } = demo;
      if (!demo.pause) {
        const v = m.kind === 'skin' ? 1.1 : ['slip','leaf'].includes(m.kind) ? 3 : 6.6;
        demo.d += Math.min(v, (hi-lo)/1.65) * dt;
        if (demo.d > hi) { demo.d = lo; snap = true; }
      }

      const o = perform(me, m, demo.d, demo.d / (m.kind === "skin" ? 1.1 : 6.6)), dd = o.halt ? Math.min(demo.d, 11 + (o.halt - 11) * (1 - Math.exp(-(demo.d > 11 ? demo.d - 11 : 0) / 3))) : demo.d, z = (o.climb ? 20 - demo.d : dd), s = z; me.root.position.x = o.x; me.root.position.z = z; shadow(me, o); if (m.kind === 'drop' && demo.d < 9.3) me.shadow.position.y = 2.63;
      demo.update?.((demo.d-lo)/(hi-lo),o.support);
      if (o.spray > .4 && !o.air && !demo.pause) spray(o.x, Math.max(0, o.y), z, o.spray > 1.2 ? 3 : 1); orbit.a += orbit.v * real; orbit.v *= .94;
      const a = orbit.a, e = demo.elevation, r = (tall ? 3.5 : 3.8) * demo.zoom * me.H / 1.75;
      const x = o.x + demo.pan * Math.cos(a), cz = s - demo.pan * Math.sin(a), y = o.y + me.H * .43 + demo.lift;
      if(demo.eye){
        const mark=helmet(cam,me,hill,m,demo.d,o,demo.eye,demo.lookX,demo.lookY);
        demo.drawEye(mark);
      }else aim(x + Math.sin(a)*r*Math.cos(e), y + Math.sin(e)*r, cz + Math.cos(a)*r*Math.cos(e), x, y, cz, 1);
      layout(s);
    }
    for (let i = 0; i < PN; i++) { const q = pv[i]; if (q[3] > 0) { q[3] -= dt; q[1] -= 6 * dt; pp[i * 3] += q[0] * dt; pp[i * 3 + 1] += q[1] * dt; pp[i * 3 + 2] += q[2] * dt; if (q[3] <= 0) pp[i * 3 + 1] = -99; } } pgm.attributes.position.needsUpdate = true;
    gl.render(scene, cam); drawLabels();
  }
  function drawLabels() { const w = canvas.clientWidth, h = canvas.clientHeight; [{ r: me, el: labels.me }, ...bots].forEach(b => { if (!b.el) return; if (mode !== 'ride' || !b.r || b.r===me) { b.el.hidden = true; return; } v3.set(b.r.root.position.x, b.r.root.position.y + b.r.H * 1.12 + .15, b.r.root.position.z); hill.localToWorld(v3); const dist = v3.distanceTo(cam.position); v3.project(cam); const x = (v3.x + 1) / 2 * w, y = (1 - v3.y) / 2 * h; b.el.hidden = v3.z > 1 || dist > 42 || dist < 3 || x < 20 || x > w - 20 || y < 95 || y > h - 120; b.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; }); }

  const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; gl.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5)); gl.setSize(w, h, false); cam.aspect = w / h; cam.near=demo?.eye ? .025 : .1; cam.fov = demo?.eye ? (cam.aspect<.8?110:95) : cam.aspect < .7 ? 58 : 48; cam.updateProjectionMatrix(); snap = true; if (!running && me) once(); };
  const once = () => { last = performance.now(); const r = running; running = false; frame(last); running = r; };
  new ResizeObserver(size).observe(canvas);
  /* drag steers on the mountain and turns the camera elsewhere */
  let px = null, py = 0; canvas.addEventListener('pointerdown', e => { px = e.clientX; py = e.clientY; orbit.drag = true; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (px === null) return; const dx = e.clientX - px; if (mode !== 'ride') { const dy = e.clientY - py;
    if(demo?.eye){
      demo.lookX=THREE.MathUtils.clamp(demo.lookX-dx*.006,-1.35,1.35);
      demo.lookY=THREE.MathUtils.clamp(demo.lookY+dy*.006,-.95,.95);
    } else if (demo?.panning) {
      demo.pan = Math.max(-1.5,Math.min(1.5,demo.pan + dx*.007));
      demo.lift = Math.max(-.7,Math.min(.7,demo.lift + dy*.007));
    } else {
      orbit.a -= dx * .011;
      if (demo) demo.elevation = Math.max(.03,Math.min(1.53,demo.elevation + dy*.009));
    }
    px = e.clientX; py = e.clientY; if (!running) once(); } });
  ['pointerup', 'pointercancel'].forEach(n => canvas.addEventListener(n, () => { px = null; orbit.drag = false; }));

  return {
    setMe(o) { me && (me.shadow.removeFromParent(), me.dispose()); me = addRider(o); if (!running) once(); },
    setBots(list) { bots = list.map((b, i) => ({ ...b, r: addRider(b), s: 14 + i * 11, x: b.lane, tx: b.lane, ph: i * 3, amp: 1.1 })); if (mode !== 'ride') bots.forEach(b => b.r.root.visible = b.r.shadow.visible = false); },
    ride() {
      mode='ride';clearDemo();speed=1;snap=true;
      bots.forEach((b,i)=>{b.r.root.visible=b.r.shadow.visible=true;b.s=P.s+10+i*11;b.act=null;});
      if (!running) once();
    },
    resetRun(index=0,side=0,sw=false) {
      Object.assign(P,spawn());
      park.forEach((f,i)=>f.s=i*GAP);
      P.heading=P.yaw=sw?Math.PI:0;P.x=park[index].x-side*1.08;P.s=park[index].s-(index?12:30);
      this.ride();
    },
    drive(x,y){P.move=x; P.gas=y;},
    dial(board){return dial(board).ring.map(([a])=>grabInfo(board,a).name.replace('Screamin’ s','S').replace('Stalefish','Stale'));},
    grabTable(board){const {rest,ring}=dial(board),n=id=>grabInfo(board,id).name,row=(arrow,[a,b])=>[arrow,n(a),a===b?'':n(b)];return [...ring.map((r,i)=>row('↑↗→↘↓↙←↖'[i],r)),row('Hold',rest)];},
    load(x,y){if(running)loadPad(P,x,y,park);},
    release(){if(mode==='ride' && running && (P.held||P.flick)) release(P,park);},
    cancel(){neutral(P);},
    show() { mode = 'show'; clearDemo(); speed = 1; hideBots(); orbit.a = me?.board ? -.9 : .45; snap = true; if (!running) once(); },
    demo(m, update) { speed = 1; clearDemo(); mode = 'demo'; hideBots(); const k = m.box || m.kind === 'rail' ? 'rail' : m.kind; demo = { m: {...m, guide:true}, update, lo:0, hi:RUN[m.kind] || 30, pan:0, lift:0, elevation:.22, zoom:1, d: 0, g: ['jump', 'rail', 'drop', 'bumps', 'gates'].includes(k) ? feature(k, m) : m.bumps ? feature('bumps') : m.trees ? feature('trees') : null }; orbit.a = ['carve', 'gates', 'leaf', 'powder', 'short', 'bumps', 'wedge', 'slip', 'switch'].includes(m.kind) ? .55 : 1.25; snap = true; if (still) { demo.d = m.kind === 'jump' ? 13.5 : m.kind === 'rail' ? 13 : 12; demo.pause = true; } if (!running) once(); },
    eye(mode,drawEye) {
      if(!demo)return;
      Object.assign(demo,{eye:mode,drawEye,lookX:0,lookY:0});
      me.head.visible=!mode;
      cam.up.set(0,1,0);orbit.v=0;snap=true;size();
      if(running&&demo.pause)once();
    },
    camera(action) {
      if (!demo) return;
      if (action==='pan') demo.panning=!demo.panning;
      if (action==='zoom') demo.zoom=demo.zoom===1 ? .67 : 1;
      if (action==='reset') { orbit.a=1.25; Object.assign(demo,{pan:0,lift:0,elevation:.22,zoom:1,panning:false}); }
      if (!running) once();
      return demo.panning;
    },
    guide(on){if(demo){me.diagram(on);if(!running||demo.pause)once();}},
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
  function clearDemo() { const eye=demo?.eye; if(me)me.head.visible=true;me?.diagram(false); if (demo?.g) { demo.g.traverse(o => o.geometry?.dispose()); demo.g.removeFromParent(); } demo = null; if(eye){cam.up.set(0,1,0);cam.near=.1;cam.fov=cam.aspect<.7?58:48;cam.updateProjectionMatrix();} }
}

