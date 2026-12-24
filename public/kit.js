/* What the rider wears and rides besides clothes: helmet, goggles, face cover, mitts, boots, bindings, skis and board.
   Built from curves and shapes in code. Head sizes are in body heights before the head is scaled by .88 in rider.js. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };

// The starting outfit, for anything a rider doesn't choose.
export const LOOK = { jacket: '#3a463f', pants: '#8b8673', helmet: '#2a2e2c', skin: '#c98d62', cut: 'hoodie', print: 'camo', lens: '#ff7a1f', frame: '#f2f1ec', mask: '#1b1e1d', mitts: '#17191a', boots: '#d9d6cc', deck: '#c8432b', ink: '#f2f1ec' };

// Joins shapes into one mesh, so a detailed boot costs no more to draw than a plain one. Each part is [shape, colour].
export function join(parts) {
  const pos = [], nor = [], col = [], idx = [], c = new THREE.Color();
  for (const [g, tone] of parts) { const n = pos.length / 3, p = g.attributes.position, m = g.attributes.normal; c.set(tone);
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(m.getX(i), m.getY(i), m.getZ(i)); col.push(c.r, c.g, c.b); }
    if (g.index) for (const i of g.index.array) idx.push(n + i); else for (let i = 0; i < p.count; i++) idx.push(n + i); g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}
const put = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz)));
// A sheet of points from f(u, v), both 0 to 1.
function sheet(nu, nv, f, flip) {
  const pos = [], idx = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pos.push(...f(i / nu, j / nv));
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; flip ? idx.push(a, b, a + 1, a + 1, b, b + 1) : idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/* ---------- head ---------- */
const HX = .083, HY = .088, HZ = .094; // half the helmet's width, height and length
const shell = (a, y, k = 1) => { const r = Math.sqrt(Math.max(0, 1 - (y / HY) ** 2)) * k; return [Math.sin(a) * HX * r, y, Math.cos(a) * HZ * r - .004]; }; // a is 0 at the front, + toward the rider's left
const brim = a => { const f = Math.abs(((a + Math.PI * 3) % (Math.PI * 2)) - Math.PI) / Math.PI; return mix(mix(.034, -.05, ease((f - .3) / .22)), -.036, ease((f - .72) / .2)); }; // the helmet's lower edge: high over the goggles, low over the ears
const WRAP = 1.12; // how far round the face the lens goes
const lensEdge = t => { // the outline of the goggles, t going once round: [angle, height]
  const c = Math.cos(t), s = Math.sin(t), pw = (v, n) => Math.sign(v) * Math.abs(v) ** n, a = WRAP * pw(c, .62), nose = Math.exp(-((a / .2) ** 2));
  return [a, s > 0 ? .0035 + .0285 * pw(s, .5) : .0035 - .0355 * Math.abs(s) ** .5 + .017 * nose * Math.abs(s)];
};
const visor = (a, y, out = 0) => { const r = 1 - .55 * ((y - .002) / .1) ** 2; return [Math.sin(a) * (.0755 + out) * r, y, Math.cos(a) * (.0865 + out) * r - .002]; };

export function makeHead(H, look, open) {
  const at = g => g.scale(H, H, H);
  // shell, with the edge rolled in so it has thickness
  const top = sheet(40, 16, (u, v) => { const a = u * Math.PI * 2, e = brim(a), y = v < .82 ? HY * Math.cos(Math.acos(e / HY) * v / .82) : e, k = v < .82 ? 1 : 1 - (v - .82) * .75; return shell(a, y + (v > .9 ? .003 : 0), k); }, true);
  const parts = [[at(top), look.helmet]], dark = '#0c0e10', vent = (a, y, l, turn) => { const p = V(...shell(a, y, 1)), n = V(p.x / HX ** 2, y / HY ** 2, (p.z + .004) / HZ ** 2).normalize(), g = new THREE.CapsuleGeometry(.0042, l, 3, 8); const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(n, V(), V(0, 1, .001))); g.rotateZ(turn); g.scale(1, 1, .35); g.applyQuaternion(q); g.translate(p.x, p.y, p.z); return [at(g), dark]; };
  for (const s of [1, -1]) parts.push(vent(s * .3, .058, .014, 1.57), vent(s * .75, .066, .016, 1.2 * s), vent(s * 1.5, .06, .018, 1.57), vent(s * 2.3, .06, .018, 1.57), vent(s * 2.85, .036, .016, 1.57));
  const lid = join(parts);
  // ear pads and the clip at the back
  const pads = join([1, -1].flatMap(s => [[at(put(new THREE.SphereGeometry(.03, 12, 10), s * .066, -.044, -.012, 0, 0, 0, .55, 1.05, 1)), dark]]).concat([[at(put(new THREE.BoxGeometry(.03, .022, .008), 0, -.004, -.098, .1)), dark]]));
  // strap over the shell, from one end of the goggles round to the other
  const band = [sheet(44, 1, (u, v) => { const a = mix(WRAP - .1, Math.PI * 2 - WRAP + .1, u), sag = -.004 * Math.sin((u - .5) * Math.PI) ** 2 + .004; const y = sag + (v - .5) * .027, p = shell(a, y, 1.022), q = visor(a, y, .002), k = ease(Math.min(u, 1 - u) / .035); return p.map((n, i) => mix(i === 1 ? y : q[i], n, k)); }, false), look.strap || look.frame];
  band[0] = at(band[0]);
  const stitch = [at(sheet(44, 1, (u, v) => { const a = mix(WRAP + .3, Math.PI * 2 - WRAP - .3, u); return shell(a, (v - .5) * .006, 1.03); }, false)), look.lens];
  // frame: a rounded rim along the outline, with a dark foam skirt back to the face
  const loop = Array.from({ length: 56 }, (_, i) => { const [a, y] = lensEdge(i / 56 * Math.PI * 2); return V(...visor(a, y, .0005)); }), rim = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loop, true), 84, .0046, 7, true);
  const foam = sheet(56, 1, (u, v) => { const [a, y] = lensEdge(u * Math.PI * 2); return visor(a, y, -.024 * v); }, false);
  const frame = join([[at(rim), look.frame], [at(foam), dark], band, stitch]);
  // lens: curved both ways and swelling a little in the middle
  const lens = at(sheet(36, 14, (u, v) => { const t = u * Math.PI * 2, [a, y] = lensEdge(t), k = 1 - v; return visor(a * k, mix(.002, y, k), .0035 * (1 - k * k) + .001); }, false));
  // the face: a covered jaw and nose, or skin with the tube pulled down
  const skull = new THREE.SphereGeometry(1, 28, 22), p = skull.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), jaw = clamp(-y), n = Math.exp(-((x / .2) ** 2) - (((y + .34) / .2) ** 2)) * (z > 0 ? 1 : 0), lip = open ? Math.exp(-((x / .3) ** 2) - (((y + .66) / .07) ** 2)) * (z > 0 ? .05 : 0) : 0; p.setXYZ(i, x * (.066 - .02 * jaw * jaw), y * .087 - .006, z * (.073 - .004 * jaw) + n * (open ? .016 : .011) + lip * .1 + jaw * jaw * .012 + .002); } skull.computeVertexNormals();
  const face = join([[at(skull), open ? look.skin : look.mask]]);
  const neck = at(sheet(28, 8, (u, v) => { const a = u * Math.PI * 2, fold = Math.sin(v * 19 + Math.sin(a * 2)) * .0016, r = mix(open ? .056 : .054, .05, v) + fold; return [Math.sin(a) * r, mix(open ? -.066 : -.05, -.135, v) + .004 * Math.sin(a * 3), Math.cos(a) * r * 1.05 + .002]; }, true));
  return { lid, pads, frame, lens, face, tube: join([[neck, look.mask]]) };
}

/* The hood, down: a thick collar that crosses at the throat and hangs in folds behind the neck. T is the height of the shoulders. */
export function hood(H, T, look) {
  const inner = new THREE.Color(look.jacket).multiplyScalar(.5), outer = new THREE.Color(look.second || look.jacket), col = [], puff = look.cut === 'puffer';
  const g = sheet(48, 18, (u, v) => { const a = u * Math.PI * 2, b = v * Math.PI * 2, back = ease((1 - Math.cos(a)) / 2 * 1.25 - .15), front = Math.max(0, Math.cos(a)) ** 6;
    const crease = Math.sin(a * 7 + Math.sin(b) * 1.5) * .0022 * back + (puff ? Math.sin(b * 3) * .002 : Math.sin(b * 4 + a * 3) * .0016 * back), r = mix(.0125, .029, back) + crease, out = Math.cos(b), up = Math.sin(b), long = up < 0 ? 1 + 1.25 * back : 1;
    const R = mix(.064, .074, back) + r * out + (up < 0 ? -.012 * back * up * up : 0), k = inner.clone().lerp(outer, clamp(out * 1.6 + .55 + up * .3)); col.push(k.r, k.g, k.b);
    return [Math.sin(a) * R * 1.08, T - .004 + .016 * back - .03 * front - .012 * (1 - back) + up * r * long, Math.cos(a) * R + .004 - .012 * back]; }, false);
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g.scale(H, H, H);
}

/* A mirrored lens. It reflects a simple mountain: bright sky, a broken line of peaks, pale snow and one hard glint of sun. */
export function mirror(tint) {
  const m = new THREE.MeshPhongMaterial({ color: tint, specular: '#ffffff', shininess: 160 }); m.side = THREE.DoubleSide;
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
vec3 eye=normalize(vViewPosition),r=inverseTransformDirection(reflect(-eye,normal),viewMatrix);float turn=atan(r.x,r.z),rim=pow(1.-abs(dot(eye,normal)),2.);
float ridge=.1+.05*sin(turn*5.)+.035*sin(turn*11.+1.)+.02*sin(turn*23.);float up=smoothstep(ridge-.015,ridge+.015,r.y);
vec3 hue=mix(diffuse,diffuse.brg*.55+diffuse*.6,clamp(rim*1.3+normal.y*.25,0.,.85));
vec3 snowy=mix(vec3(.16),vec3(.62),smoothstep(-.9,.05,r.y)),sky=mix(vec3(1.25),vec3(.62),smoothstep(ridge,.95,r.y));
outgoingLight=hue*mix(snowy,sky,up)+vec3(1.,.95,.85)*(smoothstep(.985,.998,dot(r,normalize(vec3(-.72,.52,.3))))+rim*.18)+totalEmissiveRadiance;
#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'mirror'; return m;
}

/* ---------- hands and feet ---------- */
export function mitt(H, side, look) {
  const s = side, h = H, tone = look.mitts, cuff = look.cuffs || '#0f1112';
  return join([
    [put(new THREE.SphereGeometry(1, 16, 14), 0, -.032 * h, .002 * h, .12, 0, 0, .0215 * h, .042 * h, .031 * h), tone],
    [put(new THREE.CapsuleGeometry(.0115 * h, .024 * h, 4, 10), s * .012 * h, -.021 * h, .03 * h, -.55, 0, 0), tone],
    [put(new THREE.CylinderGeometry(.034 * h, .026 * h, .034 * h, 16, 1), 0, .012 * h, 0), tone],
    [put(new THREE.TorusGeometry(.0345 * h, .0036 * h, 6, 18), 0, .029 * h, 0, Math.PI / 2), cuff],
    [put(new THREE.BoxGeometry(.052 * h, .009 * h, .012 * h), 0, -.003 * h, -.024 * h), cuff]]);
}
// A ski boot: hard shell, two buckles over the foot, lugs at toe and heel. A snowboard boot: soft, laced, thick sole.
export function boot(board, foot, base, look) {
  const c = look.boots, dark = '#14171a', metal = '#aeb4b8', z = foot * .08, l = [];
  l.push([put(new THREE.CapsuleGeometry(.05, foot * .6, 8, 18), 0, base + .018, z, Math.PI / 2, 0, 0, .98, 1, 1.02), c], [put(new THREE.SphereGeometry(.062, 18, 14), 0, base + .052, -.012, 0, 0, 0, .9, 1, 1.4), c]);
  if (board) { l.push([put(new THREE.BoxGeometry(.094, .034, foot * 1.02), 0, base - .03, z), '#e8e4d8'], [put(new THREE.CapsuleGeometry(.03, .09, 5, 12), 0, base + .075, .058, .95), dark]);
    for (let i = 0; i < 5; i++) l.push([put(new THREE.CapsuleGeometry(.0042, .05, 3, 6), 0, base + .062 + i * .015, .094 - i * .013, 0, 0, Math.PI / 2 + (i % 2 ? .22 : -.22)), '#f2f1ec']); }
  else { l.push([put(new THREE.BoxGeometry(.074, .03, foot * 1.03), 0, base - .028, z), dark], [put(new THREE.BoxGeometry(.066, .02, foot * .5), 0, base + .062, foot * .2, .32), dark]);
    for (const [y, k] of [[.066, .062], [.049, .115]]) l.push([put(new THREE.BoxGeometry(.112, .011, .02), 0, base + y, k, .3), metal], [put(new THREE.BoxGeometry(.012, .026, .03), .054, base + y - .006, k, .3), metal]); }
  return join(l);
}
export function binding(board, foot, look) {
  const dark = '#15181b', l = [];
  if (board) { l.push([put(new THREE.BoxGeometry(.13, .018, .25), 0, .036, 0), dark], [put(new THREE.CylinderGeometry(.05, .05, .012, 20), 0, .047, .01), '#8f969b'],
      [put(new THREE.CylinderGeometry(.09, .07, .15, 18, 1, true, Math.PI * .68, Math.PI * .64), 0, .125, -.07, -.16), dark], [put(new THREE.TorusGeometry(.09, .006, 5, 16, Math.PI * .64), 0, .199, -.082, Math.PI / 2 - .16, 0, Math.PI * 1.18), look.ink], [put(new THREE.TorusGeometry(.068, .008, 6, 16, Math.PI), 0, .075, -.045, -Math.PI / 2), dark]);
    for (const [y, z, r] of [[.104, .1, .066], [.15, .02, .076]]) l.push([put(new THREE.TorusGeometry(r, .009, 6, 18, Math.PI), 0, y - .05, z, .35, 0, 0, .92, 1, 2.1), look.ink]); }
  else l.push([put(new THREE.BoxGeometry(.07, .014, .11), 0, .035, foot * .58), dark], [put(new THREE.CapsuleGeometry(.02, .03, 5, 12), 0, .058, foot * .68, Math.PI / 2 - .25, 0, 0, 1.35, 1, .9), look.ink], [put(new THREE.BoxGeometry(.07, .02, .034), 0, .07, foot * .6), dark],
    [put(new THREE.BoxGeometry(.066, .014, .15), 0, .035, -foot * .46), dark], [put(new THREE.CapsuleGeometry(.019, .034, 5, 12), 0, .064, -foot * .5, .5, 0, 0, 1.3, 1, 1), dark], [put(new THREE.BoxGeometry(.04, .012, .075), 0, .094, -foot * .57, .4), look.ink], [put(new THREE.BoxGeometry(.105, .008, .012), 0, .043, -foot * .3), '#aeb4b8']);
  return join(l);
}

/* ---------- skis and board ----------
   A flat strip bent to the real length and widths. Twin tips turn up at both ends. */
export function plank(len, tip, waist, tail, twin, board) {
  const across = 6, along = 64, half = len / 2, scale = Math.min(1, len / 1.5), T = board ? .012 : .014;
  const wide = t => { const a = Math.abs(t), end = t > 0 ? tip : tail, from = board ? .74 : .86; return mix(waist, end, ease(a / (board ? .72 : .84))) * (a > from ? Math.sqrt(clamp(1 - ((a - from) / (1 - from)) ** 2, .004)) : 1); };
  const lift = t => { const a = Math.abs(t), h = t > 0 ? (board ? .075 : .115) : twin ? (board ? .075 : .1) : .012, k = clamp((a - (board ? .76 : .8)) / (board ? .24 : .2)); return h * k * k * (1.6 - .6 * k) * scale; };
  const g = new THREE.BoxGeometry(1, T, len, across, 1, along), p = g.attributes.position, uv = [];
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i), t = z / half, x = p.getX(i); uv.push(x * 2, t); p.setX(i, x * wide(t)); p.setY(i, p.getY(i) + lift(t)); }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}
/* The graphic. On top: colour blocks, a brush stroke and a name bar. Underneath: big blocks, which is what you see in a spin. */
export function graphic(look, len, flip) {
  const m = new THREE.MeshPhongMaterial({ color: '#ffffff', specular: '#30343a', shininess: 40 }); m.defines = { USE_UV: '' };
  const u = { deckA: { value: new THREE.Color(look.deck) }, deckB: { value: new THREE.Color(look.ink) }, span: { value: len }, flipped: { value: flip ? -1 : 1 } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vFace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFace=normal.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 deckA,deckB;uniform float span,flipped;varying float vFace;').replace('#include <color_fragment>', `
float x=vUv.x*flipped,t=vUv.y,w=fwidth(t)+.002,wx=fwidth(x)+.01;vec3 ink=vec3(.045,.05,.055),c=deckA;
if(vFace>.35){
  float cut=t*3.2+x*.22;c=mix(c,deckB,smoothstep(-w*3.,w*3.,cut-1.75));c=mix(c,ink,smoothstep(-w*3.,w*3.,-cut-2.05));
  float wave=x-.55*sin(t*7.+.6)-.18*sin(t*19.);c=mix(c,deckB,(1.-smoothstep(.2-wx,.2+wx,abs(wave)))*step(-.62,t)*step(t,.5));
  float bar=step(abs(t+.42),.13)*step(abs(x),.42),cell=fract((t+.42)*span*13.);c=mix(c,ink,bar*step(.24,cell)*step(cell,.86)*(1.-step(.5,abs(fract((t+.42)*span*13./3.)-.5)*2.+.12)*step(abs(x),.14)));
  c=mix(c,ink,smoothstep(.93-wx,.93+wx,abs(x))*.75);
}else if(vFace<-.35){
  float cell=floor(t*5.+x*.35);c=mod(cell,3.)<.5?deckB:mod(cell,3.)<1.5?deckA:ink;c=mix(c,vec3(.55,.57,.6),smoothstep(.93-wx,.93+wx,abs(x)));
}else c=vec3(.12,.125,.13);
diffuseColor.rgb*=c;`); };
  m.customProgramCacheKey = () => 'graphic'; return m;
}
