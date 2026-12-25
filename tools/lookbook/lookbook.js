/* The rider lookbook: four riders, one jump each, lit like a night park. Shows public/steez.js before any of it goes in the game. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { makeRider } from './rider.js';
import { fetchCloth } from './tailor.js';
import { take, height, LIP, WIDE } from './steez.js';
const $ = id => document.getElementById(id), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const RIDERS = [
  { id: 'red', label: 'Red hood', fit: 'Skis. Hood up over the helmet, cream and red shell, black baggies.', trick: 'safety360', look: { sport: 'ski', poles: true, hat: 'hood', cut: 'anorak', legs: 'plain', jacket: '#ded7c6', second: '#a81e27', pants: '#26272b', helmet: '#141618', mask: '#17181a', hands: 'gloves', mitts: '#1c1d20', lens: '#ff7a1f', frame: '#1a1b1d', strap: '#1a1b1d', deck: '#a8262b', ink: '#e9e4d8', boots: '#24262a' }, dots: ['#a81e27', '#ded7c6', '#26272b'] },
  { id: 'cream', label: 'All cream', fit: 'Skis. One tone head to toe, black helmet, blue mirror lens.', trick: 'cork720', look: { sport: 'ski', poles: true, hat: 'helmet', cut: 'hoodie', legs: 'plain', jacket: '#d9d2c1', pants: '#cfc7b4', helmet: '#17191c', mask: '#17191c', hands: 'puffy', mitts: '#1b1c1f', lens: '#3d8dff', frame: '#17191c', strap: '#17191c', deck: '#22262b', ink: '#d9d2c1', boots: '#d8d3c6' }, dots: ['#17191c', '#d9d2c1', '#cfc7b4'] },
  { id: 'olive', label: 'Olive hoodie', fit: 'Snowboard. Beanie, heavy hoodie, extra wide pants stacked on the boots.', trick: 'method', look: { sport: 'board', hat: 'beanie', cut: 'hoodie', legs: 'plain', leg: 'wide', jacket: '#4b523c', pants: '#25262a', helmet: '#5e1c28', mask: '#1b1c1e', hands: 'work', mitts: '#b98a4a', lens: '#ff8a3a', frame: '#17181a', strap: '#d8d2c3', deck: '#2f4a66', ink: '#e6dfcf', boots: '#8a6f4d' }, dots: ['#5e1c28', '#4b523c', '#25262a'] },
  { id: 'black', label: 'Blackout', fit: 'Snowboard. Hood up, black on charcoal, with the lens as the only color.', trick: 'front540', look: { sport: 'board', hat: 'hood', cut: 'shell', legs: 'plain', leg: 'wide', jacket: '#2b2d32', pants: '#3a3c40', helmet: '#111214', mask: '#131416', hands: 'pipe', mitts: '#1a1b1d', lens: '#ff4f9a', frame: '#0f1012', strap: '#0f1012', deck: '#d9d3c4', ink: '#c2452d', boots: '#1d1f22' }, dots: ['#2b2d32', '#ff4f9a', '#3a3c40'] },
  { id: 'puffer', label: 'Green puffer', fit: 'Skis. Fat down jacket, wide black pants, black helmet.', trick: 'safety360', look: { sport: 'ski', poles: true, hat: 'helmet', cut: 'puffer', legs: 'plain', leg: 'wide', jacket: '#1f5a3c', pants: '#1d1e21', helmet: '#17191c', mask: '#17191c', hands: 'gauntlet', mitts: '#7a4a2a', lens: '#ffb02e', frame: '#17191c', strap: '#17191c', deck: '#1b2a22', ink: '#d9d2c1', boots: '#1b1c1f' }, dots: ['#17191c', '#1f5a3c', '#1d1e21'] }
];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
await fetchCloth(undefined, './cloth/');

const gl = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.12;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, .1, 400), sky = '#1b2a40'; scene.background = new THREE.Color(sky); scene.fog = new THREE.Fog(sky, 40, 190);

/* ---------- light: two banks of park floodlights and what the snow throws back ---------- */
const key = new THREE.DirectionalLight('#ffe9d2', 3.3), rim = new THREE.DirectionalLight('#a9ccff', 2.2), fillLight = new THREE.HemisphereLight('#5f7ea8', '#8fa3bd', .75); scene.add(key, key.target, rim, rim.target, fillLight);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -4.4, near: 1, far: 40 }); key.shadow.bias = -.0004; key.shadow.normalBias = .012; key.shadow.radius = 3;
{ // a small room of lights for soft reflections on cloth and gear
  const room = new THREE.Scene(), ball = (c, k, x, y, z, s) => { const m = new THREE.Mesh(new THREE.SphereGeometry(s, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); room.add(m); };
  room.background = new THREE.Color('#1c2a3e'); const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 24), new THREE.MeshBasicMaterial({ color: '#8296ac' })); floor.rotation.x = -Math.PI / 2; floor.position.y = -2; room.add(floor); ball('#ffe6c8', 9, 8, 8, 6, 2); ball('#bcd6ff', 6, -9, 7, -7, 2);
  const p = new THREE.PMREMGenerator(gl); scene.environment = p.fromScene(room, .04).texture; scene.environmentIntensity = .55; p.dispose(); }

/* ---------- the park ---------- */
const snow = new THREE.MeshStandardMaterial({ color: '#93a5bd', roughness: .95 });
snow.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vP;float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float grain(vec3 p){ float w=fwidth(p.x),cord=sin((p.x+.03*n2(p.xz*vec2(2.,.6)))*74.)*.0032*(1.-smoothstep(.004,.016,w));return cord+.012*n2(p.xz*5.)+.006*n2(p.xz*23.)*(1.-smoothstep(.01,.05,w))+.05*n2(p.xz*.7); }`)
    .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=.93+.09*n2(vP.xz*1.7)+.04*n2(vP.xz*31.);')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1),h=grain(vP);vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);normal=normalize(abs(det)*normal-g); }`); };
const FLOOR = z => z < 0 ? null : height(z);
{ const strip = (z0, z1, half, f, nx = 24) => { const nz = Math.round((z1 - z0) * 3), g = new THREE.PlaneGeometry(1, 1, nx, nz), p = g.attributes.position; for (let j = 0, k = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, k++) { const z = z0 + (z1 - z0) * j / nz, x = (i / nx - .5) * 2 * half; p.setXYZ(k, x, f(z, x), z); } const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const a = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = a; } g.computeVertexNormals(); const n = g.attributes.normal; if (n.getY(0) < 0) { for (let i = 0; i < ix.length; i += 3) { const a = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = a; } g.computeVertexNormals(); } const m = new THREE.Mesh(g, snow); m.receiveShadow = true; scene.add(m); return m; };
  const natural = z => { const a = height(-17), b = height(.1), t = clamp((z + 17) / 17); return z < -17 ? height(z) : z > 0 ? height(z) : mix(a, b, t); }, side = x => .7 * ease((Math.abs(x) - 6) / 10) + .03 * Math.sin(x * 1.3);
  strip(-60, .1, 60, (z, x) => { const k = 1 - ease((Math.abs(x) - WIDE) / 2.2), n = natural(z); return mix(n, height(z), z > -17 ? k : 1) + side(x) + (z > -.2 && Math.abs(x) < WIDE + 2.3 ? 0 : 0); }, 120);
  strip(.1, 130, 60, (z, x) => height(z) + side(x), 60);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(WIDE * 2 + 1, 1.3), snow); face.position.set(0, -.5, .06); scene.add(face); // the back of the lip
  // blue dye on the lip and the knuckle, so you can see the edges
  const dye = new THREE.MeshBasicMaterial({ color: '#2f6fd0', transparent: true, opacity: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }); const lineAt = (z, w) => { const g = new THREE.PlaneGeometry(WIDE * 2, w); const m = new THREE.Mesh(g, dye), y0 = height(z - w / 2), y1 = height(z + w / 2); m.position.set(0, (y0 + y1) / 2 + .02, z); m.rotation.x = -Math.PI / 2 + Math.atan2(y0 - y1, w); scene.add(m); }; lineAt(-.16, .22); lineAt(17.6, .3);
}
{ // trees along both sides, and the light towers
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const art = document.createElement('canvas'); art.width = 512; art.height = 512; const c2 = art.getContext('2d'); // two pines, drawn branch by branch, with snow lying on them
  for (let k = 0; k < 2; k++) { const ox = 128 + k * 256; c2.strokeStyle = '#1a1713'; c2.lineWidth = 7; c2.beginPath(); c2.moveTo(ox, 510); c2.lineTo(ox, 60); c2.stroke();
    for (let y = 14; y < 486; y += 5) { const w = (y / 486) ** .9 * 104 * (.66 + rnd() * .5) + 3; for (const s of [-1, 1]) { const l = w * (.75 + rnd() * .4), fall = l * (.3 + rnd() * .22); for (let j = 0; j < 9; j++) { const u = rnd() ** .7, x = ox + s * l * u, yy = y + fall * u * u, g = rnd(); c2.strokeStyle = g > .8 ? '#8fa2b4' : g > .6 ? '#41585c' : g > .3 ? '#1f3333' : '#14211f'; c2.lineWidth = 1.5 + rnd() * 2.4; c2.beginPath(); c2.moveTo(x, yy); c2.quadraticCurveTo(x + s * 8, yy + 3, x + s * (7 + rnd() * 11), yy + 8 + rnd() * 10); c2.stroke(); } } } }
  const pine = new THREE.CanvasTexture(art); pine.colorSpace = THREE.SRGBColorSpace; pine.anisotropy = 4;
  const trees = k => { const n = 190, pos = [], uv = [], idx = []; for (const a of [0, Math.PI / 3, Math.PI * 2 / 3]) { const x = Math.cos(a) * 1.9, z = Math.sin(a) * 1.9, i = pos.length / 3; pos.push(-x, 0, -z, x, 0, z, x, 7.4, z, -x, 7.4, -z); uv.push(k / 2, 0, k / 2 + .5, 0, k / 2 + .5, 1, k / 2, 1); idx.push(i, i + 1, i + 2, i, i + 2, i + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const t = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map: pine, alphaTest: .45, side: THREE.DoubleSide, color: '#8c9db0' }), n), m = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, z = -58 + rnd() * 184, x = s * (19 + rnd() ** 1.5 * 38), k = .8 + rnd() * .9; m.compose(V(x, height(z) + .4, z), q.setFromAxisAngle(V(0, 1, 0), rnd() * 6), V(k, k * (.95 + rnd() * .45), k)); t.setMatrixAt(i, m); } t.frustumCulled = false; scene.add(t); }; trees(0); trees(1);
  const dot = document.createElement('canvas'); dot.width = dot.height = 128; const c = dot.getContext('2d'), r = c.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(.08, '#fff8ea'); r.addColorStop(.2, '#ffe9c855'); r.addColorStop(1, '#ffe9c800'); c.fillStyle = r; c.fillRect(0, 0, 128, 128); const glow = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(dot), blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true });
  for (const [x, z] of [[14, -34], [-14, -12], [14, 12], [-14, 38], [14, 62], [-14, 88]]) { const y = height(z), pole = new THREE.Mesh(new THREE.CylinderGeometry(.09, .13, 11, 8), new THREE.MeshLambertMaterial({ color: '#3b4654' })); pole.position.set(x, y + 5.5, z); scene.add(pole); for (const d of [-.7, 0, .7]) { const s = new THREE.Sprite(glow); s.position.set(x, y + 11, z + d); s.scale.setScalar(5); scene.add(s); } } }

/* ---------- snow in the air: a light fall, and the spray a ride throws ---------- */
const puffTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#ffff'); g.addColorStop(.4, '#fff9'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
const flakes = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: puffTex, size: .035, transparent: true, opacity: .75, depthWrite: false, color: '#e8f0fa' })); { const a = new Float32Array(900); for (let i = 0; i < a.length; i++) a[i] = (Math.random() - .5) * 14; flakes.geometry.setAttribute('position', new THREE.BufferAttribute(a, 3)); flakes.frustumCulled = false; scene.add(flakes); }
const N = 420, spray = { at: 0, p: new Float32Array(N * 3).fill(-999), v: new Float32Array(N * 3), a: new Float32Array(N), life: new Float32Array(N) }, sprayG = new THREE.BufferGeometry(); sprayG.setAttribute('position', new THREE.BufferAttribute(spray.p, 3)); sprayG.setAttribute('age', new THREE.BufferAttribute(spray.a, 1));
const sprayM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: puffTex }, px: { value: 800 } }, vertexShader: 'attribute float age;uniform float px;varying float k;void main(){k=age;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=min(90.,px*(.05+.2*(1.-age))/-p.z);gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform sampler2D map;varying float k;void main(){gl_FragColor=vec4(.9,.95,1.,texture2D(map,gl_PointCoord).a*k*.42);}' }), sprayP = new THREE.Points(sprayG, sprayM); sprayP.frustumCulled = false; scene.add(sprayP);
const kick = (x, y, z, vx, vy, vz) => { const i = spray.at = (spray.at + 1) % N; spray.p.set([x, y, z], i * 3); spray.v.set([vx, vy, vz], i * 3); spray.a[i] = 1; spray.life[i] = .45 + Math.random() * .5; };
const drift = dt => { for (let i = 0; i < N; i++) if (spray.a[i] > 0) { spray.a[i] = Math.max(0, spray.a[i] - dt / spray.life[i]); const d = Math.exp(-dt * 1.8); for (let k = 0; k < 3; k++) { spray.v[i * 3 + k] *= d; spray.p[i * 3 + k] += spray.v[i * 3 + k] * dt; } spray.v[i * 3 + 1] -= 5 * dt; } sprayG.attributes.position.needsUpdate = sprayG.attributes.age.needsUpdate = true; };

/* ---------- riders and their tracks ---------- */
const riders = RIDERS.map(o => ({ ...o, run: take(o.trick), body: null, track: null })); let now, t = 0, playing = !calm, rate = 1, slow = false, fit = false, spinAt = .5, turnBy = 0, tiltBy = 0, zoom = 1, touched = 0;
function dress(r) { if (!r.body) { r.body = makeRider(r.look); r.body.root.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    const board = r.look.sport === 'board', pts = [], idx = [], run = r.run, lanes = board ? [[0, .13]] : [[-.1, .045], [.1, .045]]; for (const [off, w] of lanes) { let last = -1; for (let u = 0; u < run.end; u += 1 / 40) { if (u > run.lip && u < run.land) { last = -1; continue; } const [z] = run.place(u), x = run.across(z) + off, y = height(z) + .012, n = pts.length / 3; pts.push(x - w, y, z, x + w, y, z); if (last >= 0) idx.push(last, n, last + 1, last + 1, n, n + 1); last = n; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setIndex(idx); r.count = idx.length; r.track = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#8fa3bb', transparent: true, opacity: .5, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); }
  return r; }
const state = { x: 0, y: 0, z: 0 }; let eye = V(), aimAt = V(), cut = true;
function choose(i) { if (now) scene.remove(now.body.root, now.track); now = dress(riders[i]); scene.add(now.body.root, now.track); t = calm ? now.run.lip + now.run.air * .45 : .15; cut = true; now.body.rest(); turnBy = tiltBy = 0;
  $('trick').textContent = now.run.name; $('fit').textContent = now.fit; [...$('riders').children].forEach((b, k) => b.setAttribute('aria-pressed', k === i)); }
riders.forEach((r, i) => { const b = document.createElement('button'); b.innerHTML = `<span class="swatch" aria-hidden="true">${r.dots.map(c => `<i style="background:${c}"></i>`).join('')}</span>${r.label}`; b.onclick = () => choose(i); $('riders').append(b); });

/* ---------- the filmer: someone riding close behind, lower than the lip, looking up at the takeoff and down on the landing ---------- */
const smooth = (a, b, k, dt) => mix(b, a, Math.exp(-k * dt));
function film(s, dt) {
  const run = now.run, A = run.lip, B = run.land, tall = innerHeight > innerWidth, side = now.look.sport === 'board' ? -1 : 1, u = clamp((t - A) / run.air), away = tall ? 1.02 : .92;
  let around, high, far, lift = .92;
  if (fit) { spinAt += dt * (touched ? 0 : .35); around = spinAt; high = -.12; far = tall ? 3.9 : 3.9; lift = .84; }
  else { const k = [[-9, 2.45, .75, 5], [A - 1, 2.45, .6, 4.6], [A, 2.25, -.25, 4.7], [A + run.air * .45, 1.75, .1, 4.7], [B - .1, 2.05, 1.0, 5], [B + .9, 1.5, .55, 4.4], [B + 2, 1.05, .4, 4.2], [B + 4, .9, .4, 4.4]]; let i = 0; while (i < k.length - 2 && t > k[i + 1][0]) i++; const f = ease((t - k[i][0]) / (k[i + 1][0] - k[i][0])), at = n => mix(k[i][n], k[i + 1][n], f); around = at(1) * side; high = at(2); far = at(3);
    // A method is shot from the heel side, where the base of the board shows. Then the filmer swings round to the front.
    if (now.run.id === 'method') { const way = [2.5, 2.3, 1.9, 1.6, 1.4, .7, -.4, -.95]; around = mix(way[i], way[i + 1], f); } }
  around += turnBy; far *= away * zoom; const h = high + tiltBy, body = V(s.x, s.y + lift, s.z), want = V(s.x + Math.sin(around) * far, s.y + lift + h, s.z + Math.cos(around) * far);
  const floor = height(want.z) + (want.z < .2 && want.z > -9 && Math.abs(want.x) > WIDE ? -1.2 : 0) + .3; if (want.y < floor && !(s.flying && want.z > 0)) want.y = floor; else if (want.y < height(want.z) + .3) want.y = height(want.z) + .3;
  if (cut) { eye.copy(want).sub(body); aimAt.set(0, 0, 0); cut = false; } else { const off = want.clone().sub(body); eye.lerp(off, 1 - Math.exp(-7 * dt)); }
  cam.position.copy(body).add(eye); cam.position.y = Math.max(cam.position.y, height(cam.position.z) + .28); cam.lookAt(body.x, body.y - (tall ? .26 : .12) * far / 4.6, body.z);
}
let lamp = 1;
function light(s) { lamp = fit || now.look.sport !== 'board' ? 1 : now.run.id !== 'method' ? -1 : 1 - 2 * ease((t - now.run.land - .5) / 2.2); key.target.position.set(s.x, s.y + .8, s.z); key.position.set(s.x + 7 * lamp, s.y + 7, s.z + 3); rim.target.position.copy(key.target.position); rim.position.set(s.x - 7 * lamp, s.y + 4, s.z - 5); }

let was = 0, shown = -1; const STILL = { crouch: .16, hang: 1, wide: .1, arms: .16, spread: .08, lean: .04, flare: .1 };
function step(ms) {
  requestAnimationFrame(step); const real = Math.min(.05, (ms - was) / 1000 || 0); was = ms; frame(real);
}
function frame(real, draw = true) {
  const run = now.run, ramp = slow ? .28 : 1; rate = smooth(rate, ramp, 9, real); const dt = playing && !fit ? real * rate : 0;
  if (!fit) { t += dt; if (t > run.end) { t = .15; cut = true; now.body.rest(); } }
  let s; const r = now.body;
  if (fit) { const z = 58, y = height(z), sway = performance.now() / 1000; r.root.position.set(0, y, z); r.root.rotation.set(0, 0, 0); r.spin.rotation.set(0, 0, 0); const board = r.board; r.pose({ ...STILL, wide: board ? .4 : .12, crouch: .16 + .012 * Math.sin(sway * 1.6), look: board ? .7 + .2 * Math.sin(sway * .5) : .25 * Math.sin(sway * .5), nod: .04 * Math.sin(sway * .8), hipX: .012 * Math.sin(sway * .7), twist: .05 * Math.sin(sway * .45) }); s = { x: 0, y, z, flying: false, v: 0, pull: 0 }; if (real) r.cloth(real); now.track.visible = false; }
  else { s = run.show(r, t); if (dt > 0) r.cloth(dt); now.track.visible = true; const g = now.track.geometry; const lanes = r.board ? 1 : 2; g.setDrawRange(0, Infinity);
    if (dt > 0 && !s.flying) { const since = t - run.land, hit = since > 0 && since < .32 ? 1 : 0, c = Math.abs(s.pull) * s.v / 16, n = hit ? 7 : c > .12 && Math.random() < c * 2.2 ? 2 : 0; for (let i = 0; i < n; i++) kick(s.x + (Math.random() - .5) * .5, s.y + .04, s.z - .3 + (Math.random() - .5) * .9, (Math.random() - .5) * (hit ? 4 : 1) - Math.sign(s.pull) * (hit ? 0 : 1.6), .5 + Math.random() * (hit ? 2.1 : 1), s.v * (hit ? .62 : .45)); } }
  drift(fit ? real : dt); film(s, real); light(s);
  { const p = flakes.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) - real * rate * .7, x = p.getX(i) + real * rate * .15; if (y < -7) y += 14; if (x > 7) x -= 14; p.setXY(i, x, y); } p.needsUpdate = true; const w = 14; flakes.position.set(cam.position.x, cam.position.y, cam.position.z); void w; }
  if (!draw) return; gl.render(scene, cam); const pos = fit ? 0 : t / run.end; if (Math.abs(pos - shown) > .002 && document.activeElement !== $('time') || !playing) { shown = pos; if (!dragging) $('time').value = pos; }
}
let dragging = false;
function size() { const w = innerWidth, h = innerHeight; gl.setPixelRatio(Math.min(2, devicePixelRatio || 1)); gl.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 44 : 34; cam.updateProjectionMatrix(); sprayM.uniforms.px.value = h * gl.getPixelRatio(); }
addEventListener('resize', size); size();

/* ---------- hands on ---------- */
const play = on => { playing = on; $('play').textContent = on ? 'Pause' : 'Play'; };
$('play').onclick = () => { if (fit) $('look').click(); play(!playing); }; $('slow').onclick = () => { slow = !slow; $('slow').setAttribute('aria-pressed', slow); };
$('look').onclick = () => { fit = !fit; cut = true; now.body.rest(); turnBy = tiltBy = 0; touched = 0; spinAt = now.look.sport === 'board' ? -1 : .5; $('look').setAttribute('aria-pressed', fit); };
$('time').oninput = e => { dragging = true; if (fit) $('look').click(); play(false); t = e.target.value * now.run.end; now.body.rest(); }; $('time').onchange = () => { dragging = false; $('time').blur(); };
{ const c = $('view'), on = new Map(); let gap = 0; c.onpointerdown = e => { c.setPointerCapture(e.pointerId); on.set(e.pointerId, [e.clientX, e.clientY]); touched = 1; gap = 0; }; c.onpointerup = c.onpointercancel = e => { on.delete(e.pointerId); gap = 0; };
  c.onpointermove = e => { const a = on.get(e.pointerId); if (!a) return; if (on.size === 1) { turnBy -= (e.clientX - a[0]) * .009; tiltBy = clamp(tiltBy + (e.clientY - a[1]) * .012, -1.2, 3); } on.set(e.pointerId, [e.clientX, e.clientY]); if (on.size === 2) { const [p, q] = [...on.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (gap) zoom = clamp(zoom * gap / d, .38, 1.8); gap = d; } };
  c.addEventListener('wheel', e => { e.preventDefault(); zoom = clamp(zoom * Math.exp(e.deltaY * .001), .38, 1.8); }, { passive: false });
  c.onkeydown = e => { const k = { ArrowLeft: [.12, 0], ArrowRight: [-.12, 0], ArrowUp: [0, .12], ArrowDown: [0, -.12] }[e.key]; if (k) { turnBy += k[0]; tiltBy = clamp(tiltBy + k[1], -1.2, 3); touched = 1; e.preventDefault(); } if (e.key === ' ') { $('play').click(); e.preventDefault(); } }; }
play(playing); choose(0); $('wait').hidden = true;
// for taking stills from a script
globalThis.lookbook = { still(i, at, o = {}) { choose(i); fit = !!o.fit; if (fit) spinAt = o.a ?? .5; playing = true; slow = false; rate = 1; touched = 1; zoom = o.zoom || 1; t = Math.max(.05, at - .9); cut = true; now.body.rest(); if (o.turn) turnBy = o.turn; const n = fit ? 30 : 54; for (let k = 0; k < n; k++) frame(1 / 60, false); gl.render(scene, cam); return $('view').toDataURL('image/jpeg', .9); }, get runs() { return riders.map(r => r.run); } };
if (!location.hash.includes('still')) requestAnimationFrame(step);
