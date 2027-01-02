/* What the base of the mountain looks like: lodge, shops, food huts, fires, a stage and all the furniture. village.js says what stands where.
   Everything still is poured into one mesh for each material, so a whole village costs about as much to draw as a handful of boxes did.
   It is built a little at a time while you ride down to it, so nothing stutters. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { makeFirs, SUN } from './mountain.js';
import { aged, fetchScans, glassy } from './scans.js';
import { RICH } from './rich.js';
import { STYLES, BEAT } from './village.js';
import { EAVES, roofAt } from './hoods.js';
import { DOOR, bay, footOf, frontGap, panes, shell } from './inside.js';
const pi = Math.PI, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), FAR = 760, WARM = '#ffd08a', IRON = '#2b3037', STEEL = '#8d96a1';
const smoothstep = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const roll = (i, k = 0) => { const n = Math.sin(i * 127.1 + k * 311.7 + 4.2) * 43758.5453; return n - Math.floor(n); };
const soft = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = smoothstep(0, 1, x - i), v = smoothstep(0, 1, y - j), h = (a, b) => roll(a, b); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const picture = (cv, wrap) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

/* ---------- materials ----------
   The boards, stone, slate and windows are scans and photographs, see scans.js. Every colour of house uses the same ones. */
let skins = null;
function materials(phone) {
  if (skins) return skins; fetchScans(phone);
  const phong = (kind, o = {}) => aged(new THREE.MeshPhongMaterial({ vertexColors: true, specular: '#2a2f38', shininess: 18, ...o }), kind, SUN, phone);
  skins = { ...Object.fromEntries(['wood', 'clap', 'log', 'stone', 'roof', 'deck'].map(k => [k, phong(k)])), beam: phong('wood'), plain: phong('plain', { shininess: 40 }), snow: phong('snow', { specular: '#2a3444', shininess: 26 }),
    ice: phong('ice', { specular: '#c8d8ea', shininess: 90 }), pane: phong('pane', { specular: '#aebfd6', shininess: 110 }), glass: glassy(new THREE.MeshBasicMaterial(), SUN), lit: new THREE.MeshBasicMaterial({ vertexColors: true }) };
  skins.front = skins.front2 = skins.glass; return skins; // front: the panes that make way for the real room when you are near (insideview.js)
}

/* ---------- one mesh for each material ---------- */
const SHAPES = {}; const shape = (name, make) => SHAPES[name] ||= (() => { const g = make(), f = g.index ? g.toNonIndexed() : g; return { p: f.attributes.position.array, n: f.attributes.normal.array }; })();
const cells = l => l > 2.6 ? Math.min(24, Math.ceil(l / 1.7)) : 1; // big walls are cut up, so lamps can light a part of one
const CLAD = { wood: 1, clap: 1, log: 1, stone: 1, roof: 1, deck: 1 };
const BOX = (a = 1, b = 1, c = 1) => shape('box' + a + '.' + b + '.' + c, () => new THREE.BoxGeometry(1, 1, 1, a, b, c)), ROD = () => shape('rod', () => new THREE.CylinderGeometry(1, 1, 1, 9)), BALL = () => shape('ball', () => new THREE.SphereGeometry(1, 14, 9)),
  CONE = n => shape('cone' + n, () => { const g = new THREE.ConeGeometry(1, 1, n, 1, true).toNonIndexed(); g.computeVertexNormals(); return g; }), DOT = big => shape('dot' + big, () => new THREE.IcosahedronGeometry(1, big)), PANE = () => shape('pane', () => new THREE.PlaneGeometry(1, 1)),
  LUMP = (k, big) => shape('lump' + k + big, () => { const g = big ? new THREE.SphereGeometry(1, 26, 14) : new THREE.SphereGeometry(1, 9, 5), p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const q = 1 + .16 * Math.sin(v.x * 3.1 + k * 2) * Math.cos(v.z * 2.7 + k) + .07 * Math.sin(v.x * 7 + v.y * 5 + k * 3) * Math.sin(v.z * 8 + k); p.setXYZ(i, v.x * q, v.y * q, v.z * q); } g.computeVertexNormals(); return g; }),
  // The three-cornered wall under a roof: 1 long, 1 deep at the foot, 1 high.
  PRISM = () => shape('prism', () => { const a = [-.5, 0, -.5], b = [-.5, 0, .5], c = [-.5, 1, 0], d = [.5, 0, -.5], e = [.5, 0, .5], f = [.5, 1, 0], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, d, f, e, b, e, f, b, f, c, d, a, c, d, c, f].flat(), 3)); g.computeVertexNormals(); return g; });
/* A wall w long from y0 to y1 that looks along z, `holes` as [x0, x1, y0, y1], cut into squares of about `cell`. `more` are extra cuts, as [xs, ys]. */
export function pierced(w, y0, y1, holes = [], cell = 1.7, more = [[], []]) {
  const cuts = (a, b, own) => { const l = [...new Set([a, b, ...own.filter(v => v > a + .01 && v < b - .01)])].sort((p, q) => p - q), o = []; for (let i = 0; i < l.length - 1; i++) { const n = Math.max(1, Math.ceil((l[i + 1] - l[i]) / cell)); for (let k = 0; k < n; k++) o.push(l[i] + (l[i + 1] - l[i]) * k / n); } o.push(b); return o; };
  const X = cuts(-w / 2, w / 2, [...holes.flatMap(h => [h[0], h[1]]), ...more[0]]), Y = cuts(y0, y1, [...holes.flatMap(h => [h[2], h[3]]), ...more[1]]), p = [], n = [];
  for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Y.length - 1; j++) { const x = (X[i] + X[i + 1]) / 2, y = (Y[j] + Y[j + 1]) / 2; if (holes.some(h => x > h[0] && x < h[1] && y > h[2] && y < h[3])) continue; const [a, b, c, d] = [X[i], X[i + 1], Y[j], Y[j + 1]]; p.push(a, c, 0, b, c, 0, b, d, 0, a, c, 0, b, d, 0, a, d, 0); for (let k = 0; k < 6; k++) n.push(0, 0, 1); }
  return { p, n };
}
// `inside(x, y, z, nx, ny, nz)` gives [daylight, how open the place is] for a room of its own, see insideview.js.
export function pour(inside = null) {
  const pots = {}, lamps = [], jobs = [], stack = [new THREE.Matrix4()], M = new THREE.Matrix4(), T = new THREE.Matrix4(), O = new THREE.Object3D(), C = new THREE.Color();
  // `along` says which way the grain of a beam runs: 0 along x, 1 upright, 2 along z. `extra` is for windows only.
  let foot = 0, count = 0;
  const put = (kind, g, col, sx, sy, sz, x, y, z, ry = 0, rx = 0, rz = 0, along = 1, extra = null) => {
    O.position.set(x, y, z); O.rotation.set(rx, ry, rz, 'YXZ'); O.updateMatrix(); C.set(col);
    jobs.push([kind, g, M.multiplyMatrices(stack.at(-1), O.matrix).elements.slice(), sx, sy, sz, along, extra, foot, roll(++count, 77) * 9 * (kind === 'beam' || kind === 'wood'), C.r, C.g, C.b]);
  };
  // What the pieces ask for is only noted down. This works it out, a little at a time.
  const work = ([kind, g, m, sx, sy, sz, along, extra, foot, own, r, gg, b]) => {
    const pot = pots[kind] ||= { p: [], n: [], u: [], c: [], h: [], e: [], l: [] };
    for (let i = 0; i < g.p.length; i += 3) {
      const a = g.p[i] * sx, h = g.p[i + 1] * sy, d = g.p[i + 2] * sz; let u = g.n[i] / sx, v = g.n[i + 1] / sy, w = g.n[i + 2] / sz; const l = Math.hypot(u, v, w) || 1; u /= l; v /= l; w /= l;
      pot.p.push(m[0] * a + m[4] * h + m[8] * d + m[12], m[1] * a + m[5] * h + m[9] * d + m[13], m[2] * a + m[6] * h + m[10] * d + m[14]); pot.n.push(m[0] * u + m[4] * v + m[8] * w, m[1] * u + m[5] * v + m[9] * w, m[2] * u + m[6] * v + m[10] * w);
      pot.h.push(m[1] * a + m[5] * h + m[9] * d + m[13] - foot); // how high above the ground of its own piece
      if (extra) { pot.u.push(extra.x + a, extra.y + h); pot.e.push(g.p[i] + .5, g.p[i + 1] + .5); pot.c.push(...extra.room); pot.l.push(...extra.look); continue; }
      const f = Math.abs(v) > .7 ? 1 : Math.abs(u) > .7 ? 0 : 2, [U, W] = along === 0 ? f === 1 ? [d, a] : f === 2 ? [h, a] : [d, h] : along === 2 ? f === 1 ? [a, d] : f === 0 ? [h, d] : [a, h] : f === 1 ? [a, d] : f === 0 ? [d, h] : [a, h];
      pot.u.push(U + own, W + own * 1.7); pot.c.push(r, gg, b);
    }
  };
  return {
    box: (kind, col, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0) => { const l = [w, h, d], top = Math.max(w, h, d), i = l.indexOf(top), next = Math.max(...l.filter((_, k) => k !== i)); put(kind, CLAD[kind] ? BOX(...l.map(cells)) : BOX(), col, w, h, d, x, y, z, ry, rx, rz, kind === 'beam' || (kind === 'wood' && top > next * 2.4) ? i : 1); },
    // One pane of a window, looking out along z. room: how wide, high and deep the room behind it is. ox, oy: where the pane sits in the front of that room. kind: which photograph. on: how brightly it is lit.
    glass(w, h, x, y, z, { room = [4, 2.7, 4.2], ox = 0, oy = 1.4, kind = 2, on = 0, turn = 0, pot = 'glass' }) { put(pot, PANE(), '#fff', w, h, 1, x, y, z, 0, 0, 0, 1, { x: ox, y: oy, room, look: [kind / 255, on, turn, roll(count, 31)] }); },
    lump: (k, col, a, b, c, x, y, z) => put('snow', LUMP(k, a + b + c > 2), col, a, b, c, x, y, z), sheet: (kind, g, col) => put(kind, g, col, 1, 1, 1, 0, 0, 0),
    // A lamp or a fire that shines on what stands near it, `r` metres out.
    lamp(x, y, z, r, col, k = 1) { const p = new THREE.Vector3(x, y, z).applyMatrix4(stack.at(-1)), c = new THREE.Color(col); lamps.push([p.x, p.y, p.z, r, c.r * k, c.g * k, c.b * k]); }, get foot() { return foot; }, set foot(y) { foot = y; }, rod: (kind, col, r, h, x, y, z, ...turn) => put(kind, ROD(), col, r, h, r, x, y, z, ...turn),
    ball: (kind, col, a, b, c, x, y, z, ...turn) => put(kind, BALL(), col, a, b, c, x, y, z, ...turn), cone: (kind, col, r, h, x, y, z, n = 8, ...turn) => put(kind, CONE(n), col, r, h, r, x, y, z, ...turn),
    prism: (kind, col, w, h, d, x, y, z, ...turn) => put(kind, PRISM(), col, w, h, d, x, y, z, ...turn), dot: (col, r, x, y, z) => put('lit', DOT(+(r > .08)), col, r, r, r, x, y, z),
    // Everything `f` pours is moved and turned along.
    at(x, y, z, turn, f) { O.position.set(x, y, z); O.rotation.set(0, turn, 0); O.updateMatrix(); stack.push(T.multiplyMatrices(stack.at(-1), O.matrix).clone()); f(); stack.pop(); },
    spot(x, y, z) { return new THREE.Vector3(x, y, z).applyMatrix4(stack.at(-1)); },
    /* How much of every lamp falls on every corner. The lamps are sorted into squares eight metres wide first, so each corner asks only the few near it. */
    *shine() {
      let n = 0; for (const j of jobs) { work(j); if ((n += j[1].p.length) > 2400) { n = 0; yield; } } jobs.length = 0;
      const C = 8, map = new Map(); for (const l of lamps) for (let i = Math.floor((l[0] - l[3]) / C); i <= Math.floor((l[0] + l[3]) / C); i++) for (let j = Math.floor((l[2] - l[3]) / C); j <= Math.floor((l[2] + l[3]) / C); j++) { const k = i * 4096 + j; map.has(k) ? map.get(k).push(l) : map.set(k, [l]); }
      for (const kind in pots) { if (kind === 'lit' || kind === 'glass' || kind.startsWith('front')) continue; const { p, n, h, l } = pots[kind];
        for (let i = 0; i < p.length; i += 3) { let r = 0, g = 0, b = 0; for (const [x, y, z, R, cr, cg, cb] of map.get(Math.floor(p[i] / C) * 4096 + Math.floor(p[i + 2] / C)) || []) { const dx = x - p[i], dy = y - p[i + 1], dz = z - p[i + 2], d = Math.hypot(dx, dy, dz); if (d >= R) continue; const w = (1 - (d / R) ** 2) ** 2 * (.3 + .7 * Math.max(0, (dx * n[i] + dy * n[i + 1] + dz * n[i + 2]) / (d || 1))); r += cr * w; g += cg * w; b += cb * w; }
          if (inside) { const [day, k] = inside(p[i], p[i + 1], p[i + 2], n[i], n[i + 1], n[i + 2]); l.push(r * k / 2, g * k / 2, b * k / 2, clamp(day)); } else l.push(r / 2, g / 2, b / 2, clamp(h[i / 3] / 25.5)); if (i % 1800 === 0) yield; } }
    },
    *meshes(phone, skin = materials(phone)) { const tiny = list => { const o = new Int8Array(list.length); for (let i = 0; i < o.length; i++) o[i] = Math.round(list[i] * 127); return o; }, small = (list, n) => { const o = new Uint8Array(list.length); for (let i = 0; i < o.length; i++) o[i] = clamp(list[i]) * 255 + .5; return new THREE.BufferAttribute(o, n, true); };
      for (const kind in pots) { const q = pots[kind], g = new THREE.BufferGeometry(), glass = kind === 'glass' || kind.startsWith('front'); g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(tiny(q.n), 3, true)); g.setAttribute('uv', new THREE.Float32BufferAttribute(q.u, 2));
        g.setAttribute(glass ? 'room' : 'color', glass ? new THREE.Float32BufferAttribute(q.c, 3) : new THREE.Float32BufferAttribute(q.c, 3)); if (glass) g.setAttribute('pane', small(q.e, 2)); if (kind !== 'lit') g.setAttribute('lamp', small(q.l, 4));
        g.computeBoundingSphere(); const m = new THREE.Mesh(g, skin[kind]), solid = !inside && kind !== 'lit' && !glass; m.name = kind; m.castShadow = solid && kind !== 'ice'; m.receiveShadow = solid; pots[kind] = null; delete pots[kind]; yield m; } }
  };
}

/* ---------- things that move ---------- */
/* A fire: tongues of flame that turn to you and lick upwards, sparks that fly off, thin smoke, and light that flickers on the snow. All the fires of a
   village are drawn in one go. What each square is stands in `kind`: 0 a flame painted flat where it is (the hearths, insideview.js), 1 a tongue,
   2 a spark, 3 smoke, 4 light on the ground. Light is added to what is behind it, and the flame covers some of that as well, or you would not see it
   in front of bright snow. */
export const flameMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { time: { value: 0 } },
  vertexShader: `attribute float seed;attribute float kind;uniform float time;varying vec2 v;varying float k;varying float what;varying float life;
    float h(float x){return fract(sin(x*127.1)*43758.5453);}float n(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);}
    void main(){v=uv;k=seed;what=kind;life=1.;vec4 w=modelMatrix*vec4(position,1.);
      if(kind>.5&&kind<3.5){vec3 to=cameraPosition-w.xyz;vec3 side=normalize(vec3(to.z,0.,-to.x)+vec3(1e-4,0.,0.)),up=vec3(0.,1.,0.);float a=uv.x-.5;
        if(kind<1.5){float tall=(.8+.6*h(seed*3.1))*(.8+.45*n(time*3.4+seed*9.));w.xyz+=side*a*(.85+.35*h(seed*5.7))+up*(uv.y*tall-.04);}
        else if(kind<2.5){float T=1.1+1.5*h(seed*2.3),u=fract(time/T+h(seed*7.7)),one=floor(time/T+h(seed*7.7))+seed*13.;life=(1.-u)*smoothstep(0.,.08,u);
          vec3 at=vec3(h(one)-.5,0.,h(one+4.)-.5)*.5;at.y=.25+u*(1.5+1.6*h(one+2.));at.x+=sin(u*7.+one)*.16*u+(h(one+6.)-.3)*u*.9;at.z+=cos(u*6.+one*2.)*.16*u;float r=.012+.014*h(one+3.);
          up=normalize(cross(to,side))*-1.;w.xyz+=at+side*a*2.*r+vec3(0.,1.,0.)*(uv.y-.5)*3.2*r;}
        else{float u=fract(time/5.5+seed*.29);life=smoothstep(0.,.25,u)*(1.-u);float r=.28+u*1.1;w.xyz+=vec3(u*u*1.5+sin(time*.5+seed)*.12,.9+u*3.2,u*.5)+side*a*2.*r+vec3(0.,1.,0.)*(uv.y-.5)*2.*r;}}
      else if(kind>3.5)life=.72+.5*n(time*5.3+seed*3.)*n(time*2.1+seed);
      gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `varying vec2 v;varying float k;varying float what;varying float life;uniform float time;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){vec2 c=v*2.-1.;float r=length(c);
      if(what<1.5){float y=v.y,x=c.x,s=k*7.3;x+=(n(vec2(y*1.7-time*1.9,s))-.5)*1.15*y+(n(vec2(y*4.-time*3.6,s+3.))-.5)*.4*y;
        float a=n(vec2(x*2.1+s,y*2.3-time*2.7))*.62+n(vec2(x*4.6-s,y*5.-time*4.6))*.38,wide=.8*pow(max(0.,1.-y),.75)*(.55+.45*smoothstep(0.,.28,y));
        float d=wide-abs(x)-y*a*.62,f=smoothstep(0.,.3,d)*smoothstep(0.,.07,y)*smoothstep(1.,.85,abs(c.x)),heat=clamp(d*1.7+(1.-y)*.42-a*.28,0.,1.);
        vec3 col=mix(vec3(.75,.07,.01),vec3(1.,.34,.03),smoothstep(.02,.38,heat));col=mix(col,vec3(1.,.72,.2),smoothstep(.32,.68,heat));col=mix(col,vec3(1.,.95,.7),smoothstep(.72,1.,heat));
        gl_FragColor=vec4(col*f*1.05,f*.72);}
      else if(what<2.5){float f=smoothstep(1.,.1,r)*life;gl_FragColor=vec4(mix(vec3(1.,.25,.03),vec3(1.,.85,.45),life)*f*1.6,f*.6);}
      else if(what<3.5){float f=smoothstep(1.,.0,r)*(.35+.65*n(c*1.8+vec2(k*5.,-time*.5)))*life*.2;gl_FragColor=vec4(vec3(.34,.35,.38)*f,f);}
      else{float f=pow(max(0.,1.-r),2.)*life;gl_FragColor=vec4(vec3(1.,.36,.08)*f*.42,f*.12);}}` });
// Every fire at the places `at`, as one mesh.
export function firesAt(at, mat, phone = false) {
  const p = [], u = [], s = [], w = [], quad = (f, kind, seed, flat = 0) => { for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { p.push(f.x + (a * 2 - 1) * flat, f.y, f.z + (b * 2 - 1) * flat); u.push(a, b); s.push(seed); w.push(kind); } };
  at.forEach((f, i) => {
    quad({ x: f.x, y: f.y - .17, z: f.z }, 4, i + .1, 2.6); quad({ x: f.x, y: f.y + .08, z: f.z }, 4, i + .6, .75);
    for (let k = 0; k < (phone ? 2 : 3); k++) quad(f, 3, i * 1.7 + k * 1.15);
    for (let k = 0; k < 5; k++) { const a = k * 2.51 + i, r = k ? .2 : 0; quad({ x: f.x + Math.sin(a) * r, y: f.y, z: f.z + Math.cos(a) * r }, 1, i * 3.3 + k * .77 + .2); }
    for (let k = 0; k < (phone ? 9 : 18); k++) quad(f, 2, i * 5.1 + k * 1.37 + .5);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('seed', new THREE.Float32BufferAttribute(s, 1)); g.setAttribute('kind', new THREE.Float32BufferAttribute(w, 1));
  const m = new THREE.Mesh(g, mat); m.renderOrder = 4; g.computeBoundingSphere(); g.boundingSphere.radius += 6; return m;
}
// The wall of lights behind the DJ: bars that jump with the music, and rings.
const wallMat = () => new THREE.ShaderMaterial({ uniforms: { time: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 v;uniform float time;float h(float x){return fract(sin(x*127.1)*43758.5453);}void main(){float b=time/${BEAT.toFixed(4)},hit=exp(-3.5*fract(b)),part=mod(floor(b/16.),2.);vec2 q=v*vec2(30.,12.),d=smoothstep(.5,.3,length(fract(q)-.5))*vec2(1.);q=floor(q);
      float tall=(.25+.75*h(q.x+floor(b*2.)*3.1))*(.55+.45*hit)*11.,bar=step(q.y,tall),r=length((v-.5)*vec2(2.5,1.)),wave=smoothstep(.09,.0,abs(fract(r*1.6-b*.5)-.5)-.1);
      vec3 hue=.55+.45*cos(6.283*(vec3(.0,.33,.67)+v.x*.5+b*.03));gl_FragColor=vec4((hue*mix(bar,wave,part)*(.65+.6*hit)+.02)*d.x,1.);
      #include <colorspace_fragment>
    }` });
const beamMat = col => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { col: { value: new THREE.Color(col) } }, vertexShader: 'varying float k;void main(){k=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float k;uniform vec3 col;void main(){gl_FragColor=vec4(col,1.)*k*k*.2;}' });
let blob = null; const halo = () => { if (blob) return blob; const [cv, x] = canvas(64, 64), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, `rgba(255,255,255,${(1 - i / 10) ** 2.2})`); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return blob = picture(cv); };
export const poster = (text, w, h, back, ink = '#ffffff', glow = 0, sub = '') => {
  const [cv, x] = canvas(512, Math.max(48, Math.round(512 * h / w))), H = cv.height; x.fillStyle = back; x.fillRect(0, 0, 512, H); x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'; let z = H * (sub ? .5 : .7); do x.font = `700 ${z}px Saira, system-ui, sans-serif`; while (x.measureText(text).width > 472 && (z -= 3) > 8);
  x.fillText(text, 256, H * (sub ? .38 : .54)); if (sub) { x.font = `600 ${H * .2}px system-ui, sans-serif`; x.fillText(sub, 256, H * .78); }
  const t = picture(cv), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: glow })); m.sign = t; return m;
};

/* ---------- one village ---------- */
function* build(b, { ground, dark, phone }, all, live) {
  const P = pour(), S = STYLES[b.style], { box, rod, ball, cone, prism, dot, at, glass } = P, home = all.position, glows = [], flames = [], firs = [], wires = [], trims = S.trim, post = parseInt(S.trim.slice(1, 3), 16) < 128 ? 'beam' : 'plain', shine = dark ? 1 : .8;
  const bulb = c => new THREE.Color(c).multiplyScalar(dark ? 1.25 : .82), amber = bulb(WARM), COLS = ['#ff5a4a', '#ffd34d', '#5ad1ff', '#7dea7a', '#ff8ae0'].map(bulb);
  const sign = (text, w, h, back, x, y, z, turn = 0, ink, sub) => { const m = poster(text, w, h, back, ink, dark ? .55 : .06, sub); m.position.copy(P.spot(x, y, z)); m.rotation.y = now.way + turn; all.add(m); };
  const glow = (x, z, r, col) => { P.lamp(x, 1.9, z, r * 1.25, col, .55); if (dark) { const p = P.spot(x, 0, z); glows.push([p.x, p.z, r, new THREE.Color(col)]); } }; let now = null, seed = 1, drift = 0;
  /* A pitched roof, ridge along x, with the wall under it and snow on top. `y` is the top of the walls. */
  const roof = (w, d, y, pitch, over, wall, col, tiles, snow = .34) => {
    const half = d / 2 + over, rise = d / 2 * pitch, a = Math.atan(pitch), long = half * Math.hypot(1, pitch), W = w + over * 1.6, top = y + rise; prism(wall, col, w, rise, d, 0, y, 0);
    for (const k of [1, -1]) { const lay = (kind, c, t, off) => box(kind, c, W, t, long, 0, top - half / 2 * pitch + off * Math.cos(a), k * (half / 2 + off * Math.sin(a)), 0, k * a, 0);
      lay('roof', tiles, .2, .1); for (const e of [-1, 1]) box(post, trims, .14, .34, long, e * (W / 2 + .02), top - half / 2 * pitch + .04, k * half / 2, 0, k * a, 0); box(post, trims, W, .26, .1, 0, top - half * pitch + .02, k * (half - .02)); }
    if (!snow) return top;
    /* The snow lies over both sides in one piece: it follows the ridge in a soft curve, bulges at the eaves and is never the same depth twice. */
    const seed = ++drift * 7.3, L = half + .1, A = W / 2 + .06, lift = .22 / Math.cos(a), deep = snow * 1.25 / Math.cos(a), step = l => { const n = Math.max(2, Math.round(l / (phone ? 2 : 1.4))), o = []; for (const e of [0, .025, .09, .2, .38]) o.push(-l / 2 + e); for (let i = 1; i < n; i++) { const v = -l / 2 + .38 + (l - .76) * i / n; o.push(v); } for (const e of [.38, .2, .09, .025, 0]) o.push(l / 2 - e); return o; };
    const X = step(A * 2), Z = step(L * 2), p = [], q = [], nx = X.length, N2 = (x, z) => soft(x * .42 + seed, z * .5 + seed * 2) * .7 + soft(x * 1.3 + seed, z * 1.5) * .3, curl = e => Math.pow(1 - Math.pow(1 - Math.min(1, e / .4), 2.6), 1 / 2.6);
    for (const z of Z) for (const x of X) { const n = N2(x, z), e = curl(A - Math.abs(x)) * curl(L - Math.abs(z)), wave = (soft(x * .9 + seed * 3, z > 0 ? 3 : 8) - .35) * .22 * smoothstep(L - 1, L, Math.abs(z)); // the edge creeps over the eaves here and there
      p.push(x, top + lift - pitch * (Math.sqrt(z * z + .3) - .4) + deep * e * (.62 + .75 * n) - (e ? 0 : .16), z + Math.sign(z) * wave); }
    for (let j = 0; j < Z.length - 1; j++) for (let i = 0; i < nx - 1; i++) { const c = j * nx + i; q.push(c, c + nx, c + 1, c + 1, c + nx, c + nx + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(q); g.computeVertexNormals(); const f = g.toNonIndexed(); P.sheet('snow', { p: f.attributes.position.array, n: f.attributes.normal.array }, '#f5f8fd');
    // Icicles, in clusters, longest where the sun gets at them.
    if (w > 3) for (const k of [1, -1]) for (let x = -A + .2; x < A; x += .13 + .2 * roll(x * 9, seed)) { const n = soft(x * .7 + seed, k * 5 + 2); if (n < .5) continue; const l = (.1 + .75 * roll(x * 31, seed) ** 2) * (n - .3) * 1.7; cone('ice', '#dfeaf4', .022 + l * .028, l, x, top - half * pitch - .1 - l / 2, k * (half + .06), 5, 0, pi); }
    return top;
  };
  // Rows of windows on a wall that looks along z. `gap(x, floor)` leaves room for doors.
  const windows = (w, floors, y, face, { high = 3.1, base = 0, big = false, pot, gap = () => false } = {}) => { const n = Math.max(1, Math.floor((w - 1.2) / 2.7)); for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * (w - 1) / n; if (gap(x, f)) continue; const on = roll(++seed, 3) < (dark ? .72 : .2), W = big && !f ? 1.9 : 1.25, H = big && !f ? 2 : 1.5, Y = y + f * high + 1.75, z = face + (f ? 0 : base);
    for (const k of [-1, 1]) { box(post, trims, .15, H + .3, .14, x + k * (W / 2 + .07), Y, z + .06); box(post, trims, W + .02, .15, .14, x, Y + k * (H / 2 + .07), z + .06); } glass(W, H, x, Y, z + .03, { room: [3.6 + roll(seed, 6), 2.75, 4 + roll(seed, 7)], ox: (roll(seed, 8) - .5) * 1.2, oy: 1.62, kind: big && !f ? 1 : 2 + (roll(seed, 9) * 2 | 0), on: on ? .55 + .4 * roll(seed, 5) : .05, turn: roll(seed, 11), pot }); box(post, trims, .06, H, .05, x, Y, z + .06); box(post, trims, W, .06, .05, x, Y + .12, z + .06); box(post, trims, W + .4, .07, .22, x, Y - H / 2 - .17, z + .1); P.lump(seed % 5, '#f5f8fd', W * .56, .1 + .06 * roll(seed, 12), .12, x, Y - H / 2 - .12, z + .12); if (on && !(i % 2)) P.lamp(x, Y, z + .7, 2.6, WARM, .34); } };
  const round = (w, d, f) => { f(w, d / 2, 0); for (const [turn, W, D] of [[pi / 2, d, w / 2], [pi, w, d / 2], [-pi / 2, d, w / 2]]) at(0, 0, 0, turn, () => f(W, D, turn)); };
  const bulbs = (w, y, z, every = .8) => { for (let x = -w / 2; x <= w / 2; x += every) dot(amber, .055, x, y, z); for (let x = -w / 2 + 1; x < w / 2; x += 2.4) P.lamp(x, y - .15, z - .1, 3.6, WARM, .42); };
  const door = (x, z, y = 0) => { for (const k of [-1, 1]) box(post, trims, .2, 2.7, .2, x + k * 1.15, y + 1.3, z + .07); box(post, trims, 2.5, .3, .2, x, y + 2.5, z + .07); glass(2.1, 2.3, x, y + 1.2, z + .06, { room: [7, 3, 8], oy: 1.2, kind: 1, on: .85, turn: .1 }); P.lamp(x, y + 2.2, z + 1.2, 4.5, WARM, .6); for (const k of [-1.05, 0, 1.05]) box(post, trims, .1, 2.3, .08, x + k, y + 1.2, z + .17); };
  // The doorway of a lodge. The door itself is hung by insideview.js, and from far off there is a picture of a room behind it.
  const entry = (N, z) => { const h = N.top - N.floor, y = N.floor + h / 2; for (const k of [-1, 1]) { box(post, trims, .2, h + .2, .3, k * (DOOR.out + .1), y, z + .07); box(post, trims, .07, h, .12, k * (DOOR.half + .04), y, z + .06); } box(post, trims, 2.5, .24, .34, 0, N.top + .1, z + .07); box('stone', S.stone, 2.1, .06, .34, 0, N.floor + .005, z + .05);
    glass(2.06, h, 0, y, z + .03, { room: [7, 3, 8], oy: 1.2, kind: 1, on: .85, turn: .1, pot: now.store ? 'front2' : 'front' }); P.lamp(0, N.top - .2, z + 1.2, 4.5, WARM, .6); };
  const skis = (x, y, z, i, lean) => { const c = ['#d8462f', '#1d5fb8', '#efb52b', '#23a36b', '#e8ebee', '#20252c', '#8e44ad', '#f07aa8'][roll(i, 8) * 8 | 0]; if (roll(i, 9) < .3) { box('plain', c, .27, 1.5, .03, x, y + .78, z, 0, lean); box('plain', '#15181c', .2, .12, .1, x, y + .55, z + .05, 0, lean); box('plain', '#15181c', .2, .12, .1, x, y + 1.02, z - .02, 0, lean); } else for (const k of [-.06, .06]) { box('plain', c, .1, 1.72, .03, x + k, y + .88, z, 0, lean); box('plain', '#15181c', .07, .3, .08, x + k, y + .85, z + .03, 0, lean); } };
  const chair = (x, z, face, c) => at(x, 0, z, face, () => { box('plain', c, .58, .06, .55, 0, .36, .02, 0, -.12); for (let i = -2; i < 3; i++) box('plain', c, .1, .8, .04, i * .115, .72, -.32, 0, -.32); for (const k of [-1, 1]) { box('plain', c, .13, .05, .72, k * .37, .56, -.02); box('plain', c, .06, .56, .1, k * .36, .28, .26); box('plain', c, .06, .42, .1, k * .3, .2, -.3); } });

  // A box of a building with a way in: only its outer faces, so that from inside you look out through the windows. `hole` is cut from the front.
  const hull = (kind, col, w, d, y0, y1, hole) => round(w, d, (W, z, turn) => at(0, 0, z, 0, () => P.sheet(kind, pierced(W, y0, y1, turn ? [] : hole[0].length ? hole : [hole]), col)));
  const MAKE = {
    lodge(p) {
      const { w, d, floors: f } = p, H = .3 + f * 3.1, wall = S.wall, pitch = S.pitch, N = shell(p), way = f > 1 ? N.g / 2 - .1 : DOOR.out, gate = [-way, way, 0, f > 1 ? 6.2 : N.top];
      const show = p.store ? panes(w, 1, true, frontGap(p)).map(q => [q.x - q.w / 2, q.x + q.w / 2, q.y - q.h / 2, q.y + q.h / 2]) : []; // shop windows: from outside you see what is for sale
      hull('stone', S.stone, w + .3, d + .3, -2.75, 1.25, [[-way, way, 0, 1.25], ...show.map(q => [q[0], q[1], q[2], 1.25])]); hull(wall, p.col, w, d, 0, H, [gate, ...show]);
      round(w, d, (W, z, turn) => { const l = turn ? W + .3 : W / 2 + .15 - way; if (show.length && !turn) { let from = -W / 2 - .15; for (const [a, b] of [...show, [-way, way]].sort((a, b) => a[0] - b[0]).concat([[W / 2 + .15, 0]])) { box('stone', S.stone, a - from, .1, .16, (a + from) / 2, 1.21, z + .07); from = b; } } else for (const k of turn ? [0] : [-1, 1]) box('stone', S.stone, l, .1, .16, k * (way + l / 2), 1.21, z + .07); }); const top = roof(w, d, H, pitch, 1.3, wall, p.col, p.roof);
      round(w, d, (W, z, turn) => { if (!turn || !p.store) windows(W, f, .1, z, { base: .15, big: !turn, pot: p.store && !turn ? 'front2' : undefined, gap: turn ? undefined : frontGap(p) }); for (const k of [-1, 1]) box(post, trims, .34, H, .34, k * (W / 2 - .1), H / 2, z - .1); });
      if (f > 1) { // a tall glazed front over the way in, where you can see the bar and the fire inside
        const g = w * .36, out = 1.5, rise = g / 2 * Math.max(pitch, .4), z = d / 2 + out, Y = H - .2; for (const k of [-1, 1]) at(k * g / 2, 0, d / 2 + out / 2 - .14, k * pi / 2, () => P.sheet(wall, pierced(out + .2, 0, Y), p.col));
        at(0, 0, d / 2 + out - .04, 0, () => P.sheet(wall, pierced(g, 0, Y, [[-DOOR.out, DOOR.out, 0, N.top], ...bay(p).filter(q => q.k < 2).map(q => [q.x - q.w / 2, q.x + q.w / 2, q.y - q.h / 2, q.y + q.h / 2])]), p.col));
        at(0, 0, d / 2 - 2, -pi / 2, () => roof(out * 2 + 4, g, Y, Math.max(pitch, .4), .8, wall, p.col, p.roof)); const n = Math.max(3, Math.round(g / 2)), P2 = g - 1;
        for (const q of bay(p)) { glass(q.w, q.h, q.x, q.y, z + .13, { room: [w * .6, 3.1, 9], ox: q.x, oy: 1.5, kind: q.k % 2, on: q.k ? .8 : .95, turn: .28 + q.k * .37, pot: q.k < 2 ? 'front' : 'glass' }); if (q.k && !(q.i % 2)) P.lamp(q.x, q.k * 3.1 + 1.5, z + 1.4, 5, WARM, .4); }
        for (let i = 0; i <= n; i++) { const x = (i - n / 2) * P2 / n, from = Math.abs(x) < DOOR.out + .3 ? 3 : 0; box(post, trims, .2, Y - .2 - from, .26, x, (Y + from) / 2, z + .1); } for (let k = 1; k <= f; k++) box(post, trims, g - .7, .24, .3, 0, k * 3.1 - .06, z + .1); entry(N, z);
        for (const k of [-1, 1]) { box('stone', S.stone, 1, 1.7, 1, k * (g / 2 - .1), .8, z + .5); box(post, trims, .42, Y - 1, .42, k * (g / 2 - .1), Y / 2 + .6, z + .5); }
        sign(p.name, Math.min(g + 1.2, 11), 1.15, '#1c2433', 0, Y + rise * .3, z + 1.05); bulbs(w, H - 1.3 * pitch - .16, d / 2 + 1.42, .9);
        for (const x of [-w * .36, w * .36]) at(x, H + 1, d * .24, -pi / 2, () => { box(wall, p.col, d * .3, 2, 2.4, 0, .4, 0); at(d * .15, -.4, 0, pi / 2, () => windows(2.6, 1, -.8, 0)); roof(d * .3, 2.4, 1.4, .8, .4, wall, p.col, p.roof, .22); });
        box('stone', S.stone, 1.9, top + 1.4, 1.6, -w * .3, (top + 1.4) / 2, -d * .16); box('snow', '#f5f8fd', 1.8, .22, 1.5, -w * .3, top + 1.5, -d * .16);
      } else { entry(N, d / 2); p.store ? sign(p.name, w * .56, .95, '#f0914a', 0, H - 1.3 * pitch + .5, d / 2 + 1.72, 0, '#2a1a3a', 'SKIS · BOARDS · BOOTS · TUNES') : sign(p.name, w * .5, .8, '#1c2433', 0, H - 1.3 * pitch + .5, d / 2 + 1.5); bulbs(w, H - 1.3 * pitch - .16, d / 2 + 1.42); box('stone', S.stone, 1.2, p.store ? top + 1 - H : top + 1, 1.2, w * .32, p.store ? (top + 1 + H) / 2 : (top + 1) / 2, 0); }
      if (p.deck) { const y = f > 1 ? .5 : .22, D = p.deck, z = d / 2 + D / 2; box('deck', '#a3825f', w - 1, .16, D, 0, y - .08, z); box(post, trims, w - 1, y + 1, .14, 0, y / 2 - .6, z + D / 2 - .06); for (let k = 0; k < 3; k++) box('deck', '#8a6646', 5, .14, .4, 0, y - .1 - k * .16, z + D / 2 + .2 + k * .36);
        if (f > 1) for (const k of [-1, 1]) { const from = 2.8, to = w / 2 - .6, n = Math.ceil((to - from) / 2); for (let i = 0; i <= n; i++) { const x = k * (from + (to - from) * i / n); box(post, trims, .12, 1.05, .12, x, y + .5, z + D / 2 - .1); if (i % 2) dot(amber, .09, x, y + 1.12, z + D / 2 - .1); } for (const h of [.4, .7, 1.02]) box(post, trims, to - from, .06, .07, k * (from + to) / 2, y + h, z + D / 2 - .1); } }
      glow(0, d / 2 + 7, w * .5, '#c98a45'); glow(0, d / 2 + 2, w * .32, '#d99a50');
    },
    vending(p) { // drinks in one, snacks in the other: a lit front with rows of cans, a slot and a snowy top
      const c = p.ink ? '#1f5fbf' : '#c8372a', z = .43; box('plain', c, 1.05, 1.95, .8, 0, .98, 0); box('plain', '#12161b', .74, 1.3, .03, -.1, 1.2, z - .02); box('snow', '#f5f8fd', 1.1, .1, .84, 0, 2, 0); box('lit', bulb('#f4f8ff').multiplyScalar(.75), .98, .16, .03, 0, 1.87, z - .01);
      for (let r = 0; r < 5; r++) { box('plain', '#8f9aa5', .72, .015, .02, -.1, .62 + r * .25, z); for (let i = 0; i < 5; i++) { const col = ['#7a3b1c', '#d8372a', '#e9edf0', '#efb52b', '#23a36b', '#1d5fb8'][(r * 2 + (i >> 1) + (p.ink ? 3 : 0)) % 6]; p.ink ? box('plain', col, .11, .15, .02, -.38 + i * .14, .72 + r * .25, z + .01) : rod('plain', col, .045, .14, -.38 + i * .14, .71 + r * .25, z - .01); } }
      box('plain', '#0c0f12', .7, .2, .03, -.1, .3, z - .01); box('plain', '#20262c', .16, .5, .03, .4, 1.25, z); box('lit', bulb('#9dffb0').multiplyScalar(.7), .1, .06, .02, .4, 1.4, z + .02); P.lamp(p.ink ? .2 : -.2, 1.3, 1, 2.6, '#dfeaff', .35);
    },
    hotel(p) {
      const { w, d, floors: f } = p, base = 3.7, H = base + (f - 1) * 3.1; box('stone', S.stone, w + .24, base + 3, d + .24, 0, base / 2 - 1.5, 0); if (f > 1) box(S.wall, p.col, w, H - base, d, 0, (H + base) / 2, 0); const top = roof(w, d, H, S.pitch, 1, S.wall, p.col, p.roof);
      round(w, d, (W, z, turn) => { if (f > 1) windows(W, f - 1, base, z); if (turn || !p.shop) windows(W, 1, .5, z, { base: .13, gap: x => !turn && Math.abs(x) < 1.6 }); for (const k of [-1, 1]) box(post, trims, .28, H, .28, k * (W / 2 - .06), H / 2, z - .06); });
      const names = ['RENTALS', 'COFFEE', 'SKI SCHOOL', 'BAKERY', 'TICKETS', 'NOODLE BAR', 'SHOP', 'PIZZERIA'], n = Math.max(2, Math.round(w / 6)), z = d / 2, awn = ['#b8392c', '#1f6f5f', '#c98b1d', '#2b4f86'];
      for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w / n, W = w / n - 1, k = Math.floor(roll(p.u + i, p.v) * 8); if (!p.shop && f > 1) continue; if (p.shop) { for (const e of [-1, 1]) box(post, trims, .16, 2.5, .2, x + e * (W / 2 + .04), 1.5, z + .18); box(post, trims, W + .2, .16, .2, x, 2.7, z + .18); box(post, trims, W + .2, .3, .24, x, .34, z + .18); glass(W, 2.2, x, 1.5, z + .13, { room: [W + .8, 3.1, 6], oy: 1.5, kind: k % 2, on: .7 + .25 * roll(k, 2), turn: roll(k, 4) }); P.lamp(x, 2.2, z + 1.6, 4, WARM, .5); for (let j = 1; j < 3; j++) box(post, trims, .09, 2.2, .06, x - W / 2 + j * W / 3, 1.5, z + .27);
        for (let j = 0; j < 8; j++) box('plain', j % 2 ? '#f3efe6' : awn[k % 4], W / 8, .06, 1.3, x - W / 2 + (j + .5) * W / 8, 2.85, z + .75, 0, .38); sign(names[k], W * .82, .52, '#20262f', x, 3.34, z + .2); } }
      door(0, z + .12);
      if (S.wall !== 'log') for (let k = 1; k < f; k++) for (const e of [-1, 1]) { const x = e * w * .27, W = w * .36, y = base + (k - 1) * 3.1 + .12; box(post, trims, W, .14, 1.1, x, y, z + .55); for (const h of [.5, .95]) box(post, trims, W, .07, .07, x, y + h, z + 1.05); for (let j = 0; j <= 6; j++) box(post, trims, .05, .95, .05, x - W / 2 + j * W / 6, y + .5, z + 1.05); box('snow', '#f5f8fd', W, .09, .12, x, y + 1.03, z + 1.05); }
      if (S.pitch > .4) for (let i = 0; i < 2 + (w > 17); i++) at((i - (w > 17 ? 1 : .5)) * w * .3, H + (S.pitch > .8 ? 1.7 : 1), d * .22, -pi / 2, () => { box(S.wall, p.col, d * .3, 2, 1.9, 0, .5, 0); at(d * .15, -.3, 0, pi / 2, () => windows(2.3, 1, -.8, 0)); roof(d * .3, 1.9, 1.5, 1, .3, S.wall, p.col, p.roof, .2); });
      box('stone', S.stone, 1.1, 3, 1.1, w * .3, top - .4, -d * .15); bulbs(w, H - S.pitch - .16, z + 1.12, 1.1); glow(0, z + 4, w * .4, '#b87a38');
    },
    gondola(p) { // the station: open at the front, with cabins going round inside
      for (const x of [-4.9, 4.9]) { box('stone', S.stone, 1.1, 4.6, 14, x, .8, 0); box(S.wall, p.col, .5, 3, 14, x, 4.4, 0); } box('stone', S.stone, 10, 7, .8, 0, 2.4, -6.6); box('plain', '#5d646d', 10, .2, 14, 0, .1, 0); roof(11, 14.4, 5.7, .22, 1.2, S.wall, p.col, p.roof);
      box('plain', IRON, 5.6, .5, 11, 0, 5.1, .6); for (const [x, z, c] of [[-2.2, 5, '#c8372a'], [2.2, 3, '#f0f2f4'], [-2.2, .4, '#1d5fb8'], [2.2, -1.8, '#c8372a']]) { rod('plain', IRON, .06, 2, x, 4, z); box('plain', c, 1.7, .8, 1.9, x, 1.05, z); box('pane', '#33475c', 1.62, 1.15, 1.82, x, 2, z); box('plain', c, 1.7, .3, 1.9, x, 2.7, z); for (const k of [-.8, .8]) box('plain', c, .08, 1.2, 1.9, x + k, 2, z); skis(x + .5, .6, z + 1.05, x * 3 + z, 0); }
      for (const x of [-5.17, 5.17]) for (let z = -5; z <= 5; z += 2.5) { box(post, trims, .06, 1.75, 1.7, x, 4.4, z); box('lit', amber.clone().multiplyScalar(.7), .1, 1.45, 1.4, x, 4.4, z); }
      sign('GONDOLA', 6.4, 1, '#1c2433', 0, 6.3, 8.1 - .7); for (let x = -4; x <= 4; x += 2) box('lit', amber, 1.2, .1, .3, x, 5.6, 6); glow(0, 9, 7, '#b88a50');
    },
    tower(p) {
      box('stone', S.stone, 3.7, 6, 3.7, 0, 1.6, 0); box(S.wall, p.col, 3.2, 7.4, 3.2, 0, 8.2, 0); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) box(post, trims, .3, 7.4, .3, x * 1.55, 8.2, z * 1.55); box(post, trims, 3.9, .3, 3.9, 0, 11.9, 0); cone('plain', p.roof, 3.1, 3.4, 0, 13.7, 0, 4, pi / 4); cone('snow', '#f5f8fd', 2.6, 2.8, 0, 14.25, 0, 4, pi / 4); rod('plain', '#c9a24a', .06, 1.4, 0, 16, 0);
      const [cv, x] = canvas(128, 128); x.fillStyle = '#f6efdc'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#1d2229'; x.lineWidth = 5; x.beginPath(); x.arc(64, 64, 56, 0, 7); x.stroke(); for (let i = 0; i < 12; i++) { const a = i * pi / 6; x.beginPath(); x.moveTo(64 + 46 * Math.cos(a), 64 + 46 * Math.sin(a)); x.lineTo(64 + 53 * Math.cos(a), 64 + 53 * Math.sin(a)); x.stroke(); } x.lineWidth = 7; x.beginPath(); x.moveTo(64, 64); x.lineTo(92, 82); x.stroke(); x.lineWidth = 5; x.beginPath(); x.moveTo(64, 64); x.lineTo(64, 24); x.stroke(); // ten past four, when the lifts close
      const t = picture(cv); for (let i = 0; i < 4; i++) { const a = i * pi / 2, m = new THREE.Mesh(new THREE.CircleGeometry(1.15, 28), new THREE.MeshLambertMaterial({ map: t, emissive: '#ffe9c0', emissiveMap: t, emissiveIntensity: dark ? .8 : 0 })); m.position.copy(P.spot(Math.sin(a) * 1.72, 9.9, Math.cos(a) * 1.72)); m.rotation.y = p.way + a; if (!i) m.sign = t; all.add(m); }
    },
    church(p) { at(0, 0, -1, pi / 2, () => { box('stone', S.stone, 8.2, 3, 5.4, 0, -.5, 0); box('clap', p.col, 8, 4, 5.2, 0, 2, 0); roof(8, 5.2, 4, 1.1, .5, 'clap', p.col, p.roof, .24); }); box('clap', p.col, 2.6, 9.4, 2.6, 0, 4.5, 3.2); box('plain', '#f1ece0', 3, .3, 3, 0, 9.2, 3.2); cone('plain', p.roof, 2, 6.4, 0, 12.5, 3.2, 4, pi / 4); rod('plain', '#c9a24a', .05, 1.2, 0, 16, 3.2); box('plain', '#c9a24a', .5, .07, .07, 0, 16.1, 3.2); door(0, 4.42); for (const a of [0, pi / 2, -pi / 2]) at(0, 7.4, 3.2, a, () => box('lit', amber, .9, 1.4, .06, 0, 0, 1.32)); for (const x of [-2.62, 2.62]) for (const z of [-3.4, -1.4, .6]) box('lit', amber, .06, 1.7, .8, x, 2.2, z); },
    /* ---------- in the woods (hoods.js) ---------- */
    cabin(p) { // a small house with a porch: you can ski up to its door
      const { w, d } = p, col = S.cols[p.col % S.cols.length], tile = S.roofs ? S.roofs[p.col % S.roofs.length] : S.roof, H = 2.75 + (p.loft ? 1.5 : 0), z = d / 2, own = roll(p.col, p.u), pitch = Math.max(.7, S.pitch);
      box('stone', S.stone, w + .3, 3.4, d + .3, 0, -1.45, 0); box(S.wall, col, w, H, d, 0, H / 2 + .1, 0); const top = roof(w, d, H + .1, pitch, .75, S.wall, col, tile, .42);
      round(w, d, (W, q, turn) => { windows(W, 1, 0, q, { base: .1, gap: x => !turn && Math.abs(x) < 1.7 }); for (const k of [-1, 1]) box(post, trims, .24, H, .24, k * (W / 2 - .04), H / 2 + .1, q - .04); if (S.wall === 'log' && turn) for (let y = .4; y < H; y += .5) for (const k of [-1, 1]) rod('wood', '#8a6547', .13, .5, k * (W / 2 + .06), y, q - .1, 0, pi / 2); });
      // The gable ends have a window up under the roof.
      for (const k of [-1, 1]) at(0, 0, 0, k * pi / 2, () => { box(post, trims, 1.02, 1.02, .1, 0, H + .75, w / 2 + .02); glass(.82, .82, 0, H + .75, w / 2 + .1, { room: [3, 2.2, 3], on: own < .7 ? .8 : .1, kind: 2 }); });
      door(0, z + .02); box('deck', '#8b6848', w * .82, .16, 1.9, 0, .1, z + .95); box('stone', S.stone, w * .82, 2, 1.7, 0, -.98, z + .9); for (const k of [-1, -.36, .36, 1]) box('beam', trims, .15, 2.55, .15, k * w * .39, 1.35, z + 1.75); box('roof', tile, w * .9, .12, 2.3, 0, 2.86, z + .95, 0, .17); box('snow', '#f5f8fd', w * .88, .26, 2.24, 0, 3.05, z + .95, 0, .17);
      for (const k of [-1, 1]) { for (const y of [.5, .95]) box('beam', trims, w * .25, .08, .08, k * w * .265, y, z + 1.75); skis(k * (w * .36), .18, z + .3, p.col * 5 + k + 3, -.14); } bulbs(w * .78, 2.68, z + 1.98, .42);
      const cx = (own < .5 ? -1 : 1) * w * .3; box('stone', S.stone, .95, top - .6, .95, cx, (top + .9) / 2 + .35, -d * .22); box('snow', '#f5f8fd', 1.05, .2, 1.05, cx, top + 1.02, -d * .22);
      if (own > .4) at(cx > 0 ? -w / 2 - .55 : w / 2 + .55, 0, -.4, pi / 2, () => MAKE.logs(p)); glow(0, z + 2.6, w * .55, '#d99a50');
    },
    den(p) { // a low one the winter has drifted in from behind, so its roof is ridden. The snow on it is the hill itself, so only walls and eaves are drawn, and they lean with the slope
      const W = p.w / 2 + EAVES, L = p.d / 2 + EAVES, h = p.h, col = S.cols[p.col % S.cols.length], c = Math.cos(p.way), n = Math.sin(p.way), on = z => { const s = p.s + c * z, x = p.x + n * z; return ground(s, x) - roofAt(p, s, x); }, fall = (on(-L) - on(L)) / 2 / L, a = Math.atan(fall), long = 2 * L * Math.hypot(1, fall), low = -fall * L; P.foot -= p.h + 1.6; /* bare boards, not snowed over */ at(0, (on(-L) + on(L)) / 2 - ground(p.s, p.x), 0, 0, () => {
      for (const k of [-1, 1]) { box(S.wall, col, .22, h + 1.5, long, k * (W - .12), (h - .28) / 2 - .75, 0, 0, a); box('beam', trims, .34, .3, long + .7, k * (W + .02), h - .3, .2, 0, a); box('snow', '#f5f8fd', .62, .22, long + .8, k * (W - .1), h - .1, .2, 0, a); }
      box('snow', '#f5f8fd', W * 2 - .3, .14, long - 1.2, 0, h - .42, -.5, 0, a); // seen from afar, where the snow is drawn too coarsely to have a roof in it
      box(S.wall, col, W * 2, h + 1.4, .22, 0, low + (h - .3) / 2 - .7, L - .1); box('beam', trims, W * 2 + .5, .3, .5, 0, low + h - .22, L + .1); box('snow', '#f5f8fd', W * 2 + .5, .2, .7, 0, low + h - .02, L + .02);
      // A door, a lit window on each side of it and a light: somebody lives here.
      box('beam', trims, 1.2, h - .25, .12, 0, low + h / 2 - .2, L + .03); box('wood', '#a5402c', 1, h - .42, .12, 0, low + h / 2 - .26, L + .06); for (const k of [-1, 1]) { box('beam', trims, 1.2, .8, .1, k * 1.75, low + h * .52, L + .03); glass(1, .6, k * 1.75, low + h * .52, L + .1, { room: [3.4, 2, 4], on: .85, kind: 2, turn: roll(p.col, 4) }); }
      dot(amber, .1, .82, low + h - .5, L + .22); P.lamp(0, low + h - .4, L + 1.4, 5, WARM, .7); rod('plain', IRON, .11, 1.3, -W + .5, h + .2 + fall * 1.5, -1.5); glow(0, L + 2, 4, '#d99a50'); });
    },
    tent(p) {
      const c = ['#e0602a', '#e2a42b', '#2f7f8f', '#b8392c'][p.col % 4], r = 1.5, high = 1.95; for (const k of [-1, 1]) box('plain', c, .05, Math.hypot(r, high), 3.6, k * r / 2, high / 2 - .05, 0, 0, 0, k * Math.atan(r / high)); prism('plain', c, 3.55, high, r * 2, 0, -.05, 0, pi / 2); rod('plain', '#d8d2c4', .03, 2.1, 0, 1, 1.85); box('lit', amber.clone().multiplyScalar(.55), .7, 1.05, .03, 0, .5, 1.8); box('beam', '#1d2229', .04, 1.4, .05, 0, .75, 1.83);
      for (const k of [-1, 1]) P.lump(k + 2, '#f5f8fd', .7, .4, 1.9, k * (r + .15), -.05, 0); skis(1.5, 0, 2.3, p.col * 3 + 1, -.1); P.lamp(0, .9, 2.4, 3.6, WARM, .5); glow(0, 2.2, 2.4, '#c98a45');
    },
    logs() { for (let j = 0; j < 4; j++) for (let i = 0; i < 9 - j; i++) rod('wood', ['#8a6040', '#7b5638', '#a07a52'][(i + j) % 3], .155, .8, (i - (8 - j) / 2) * .32, .12 + j * .27, 0, 0, pi / 2); box('snow', '#f5f8fd', 2.1, .16, .86, 0, 1.17, 0); for (const k of [-1, 1]) box('beam', '#5f432d', .1, 1.3, .1, k * 1.55, .55, 0); },
    kota() { for (let i = 0; i < 8; i++) { const a = (i + .5) * pi / 4; if (i !== 7 && i !== 0 || true) box('log', '#5f432d', 2.18, 1.9, .24, Math.sin(a) * 2.6, .55, Math.cos(a) * 2.6, a); } cone('plain', '#2c2622', 3.5, 3.5, 0, 3.2, 0, 8, pi / 8); cone('snow', '#f5f8fd', 3.05, 2.55, 0, 3.02, 0, 8, pi / 8); cone('plain', '#1d1a18', 1.05, 1.15, 0, 4.75, 0, 8, pi / 8); for (let i = 0; i < 5; i++) rod('wood', '#5f432d', .05, 2, Math.sin(i * 1.26) * .25, 5.4, Math.cos(i * 1.26) * .25, i * 1.26, .24); at(0, 0, 0, pi / 8, () => 0); box(post, trims, 1.3, 1.95, .3, 0, .95, 2.62); box('lit', amber, .95, 1.6, .1, 0, .85, 2.76); glow(0, 4, 3.4, '#c98a45'); },
    hut(p) {
      const c = p.col; box('wood', '#8a6646', 3.6, 1.4, 2.6, 0, -.55, 0); box('wood', c, 3.6, 2.4, .12, 0, 1.35, -1.24); for (const x of [-1.74, 1.74]) box('wood', c, .12, 2.4, 2.6, x, 1.35, 0); box('wood', c, 3.6, 1.05, .12, 0, .62, 1.24); box('wood', c, 3.6, .4, .12, 0, 2.4, 1.24); box('wood', '#d9b98c', 3.7, .08, .6, 0, 1.17, 1.4);
      box('lit', amber.clone().multiplyScalar(.62), 3.3, 1.5, .04, 0, 1.7, -1.15); for (let i = 0; i < 3; i++) { box(post, trims, 3, .05, .22, 0, 1.3 + i * .42, -1.02); for (let j = 0; j < 7; j++) box('plain', ['#c8452f', '#f2e2b8', '#3f7a5c', '#d99a1e'][(i + j) % 4], .16, .2, .14, -1.3 + j * .42, 1.43 + i * .42, -1.02); }
      at(0, 0, 0, 0, () => roof(3.7, 2.7, 2.6, .5, .45, 'wood', c, '#3b4148', .22)); for (let j = 0; j < 9; j++) box('plain', j % 2 ? '#f3efe6' : c, .42, .05, 1.1, -1.68 + j * .42, 2.32, 1.86, 0, .42); sign(p.food, 2.9, .62, '#20262f', 0, 3.02, 1.92); at(0, 0, 0, 0, () => bulbs(3.6, 2.06, 2.38, .45));
      at(2.5, 0, 1.6, -.3, () => { box('wood', '#5a4030', .7, 1, .06, 0, .55, 0, 0, -.18); box('plain', '#20262f', .58, .8, .03, 0, .58, .05, 0, -.18); }); rod('plain', '#3b4a3f', .28, .8, -2.4, .4, 1.3); glow(.3, 3, 4.4, '#c98a45');
    },
    fire(p) {
      for (let i = 0; i < 11; i++) { const a = i * 2 * pi / 11; box('stone', S.stone, .52, .5, .34, Math.sin(a) * .86, .18, Math.cos(a) * .86, a); } rod('plain', '#1b1816', .75, .2, 0, .2, 0); for (let i = 0; i < 6; i++) { const a = i * pi / 3 + .2; rod('wood', i % 2 ? '#2a1c14' : '#4a3322', .06 + .02 * (i % 3), .88, Math.sin(a) * .2, .56, Math.cos(a) * .2, a, -.62); } rod('lit', '#c83a10', .5, .04, 0, .31, 0);
      for (let i = 0; i < 13; i++) { const a = i * 2.4, r = .12 + .4 * Math.sqrt(i / 13); dot(['#ff7a22', '#ffb347', '#e2430f'][i % 3], .05 + .035 * roll(i, 3), Math.sin(a) * r, .34, Math.cos(a) * r); }
      const cols = { quebec: '#b23a2c', victorian: '#2f6f86', modern: '#e0a326', log: '#6b4a30' }; for (const [x, z, face, what] of p.own) if (what === 'sit') chair(x, z, face, cols[b.style] || '#8a5c38');
      const f = P.spot(0, .3, 0); flames.push(f); P.lamp(0, .7, 0, 6, '#ff8a35', 1.5); if (dark) { glow(0, 0, 6.5, '#ff8a35'); glow(0, 0, 3, '#ffa04a'); } rod('wood', '#8a6040', .16, 1, 1.7, .1, -2.9, .4, pi / 2); rod('wood', '#5b3f2a', .16, 1, 1.7, .1, -3.25, .4, pi / 2); rod('wood', '#7b5638', .16, 1, 1.7, .36, -3.07, .4, pi / 2);
    },
    table(p) {
      const c = '#a67c52'; for (let i = -2; i < 3; i++) box('wood', c, 1.8, .05, .15, 0, .76, i * .16); for (const z of [-.72, .72]) box('wood', c, 1.8, .05, .28, 0, .44, z); for (const x of [-.7, .7]) { box('wood', '#7d5b3b', .08, .06, 1.6, x, .4, 0); for (const k of [-1, 1]) box('wood', '#7d5b3b', .08, .9, .09, x, .38, k * .42, 0, -k * .5); }
      const i = p.ink || 0; for (const x of [-.5, .1, .55]) { rod('plain', '#f3efe6', .045, .1, x, .83, roll(i, x * 9) * .4 - .2); } box('plain', '#c8452f', .34, .03, .24, .3, .8, .1, .3); if (p.shade) { rod('plain', '#d8d2c4', .035, 2.5, 0, 1.3, 0); const [a, b2] = [['#c8372a', '#f3efe6'], ['#1f5f8a', '#f3efe6'], ['#e0a326', '#2b3037'], ['#2f7a5a', '#f3efe6']][i % 4]; cone('plain', a, 1.65, .5, 0, 2.5, 0, 8); cone('plain', b2, .8, .25, 0, 2.66, 0, 8); }
    },
    tall() { rod('wood', '#8a6646', .42, .06, 0, 1.08, 0); rod('plain', IRON, .05, 1.05, 0, .52, 0); rod('plain', IRON, .3, .04, 0, .06, 0); for (let i = 0; i < 3; i++) rod('plain', ['#e9c46a', '#f3efe6', '#c8452f'][i], .045, .13, Math.sin(i * 2.1) * .24, 1.17, Math.cos(i * 2.1) * .24); },
    bench() { for (const z of [-.13, .02, .17]) box('wood', '#8a6646', 1.7, .05, .13, 0, .44, z); for (const y of [.68, .86]) box('wood', '#8a6646', 1.7, .13, .05, 0, y, -.24, 0, -.15); for (const x of [-.7, .7]) box('plain', IRON, .07, .44, .42, x, .22, 0); },
    rack(p) { for (const x of [-2, 2]) { box('wood', '#5f432d', .1, 1.25, .1, x, .55, 0); box('wood', '#5f432d', .1, .08, .9, x, .05, 0); } box('wood', '#6b4a30', 4.2, .09, .1, 0, 1.12, -.05); box('wood', '#6b4a30', 4.2, .09, .1, 0, .35, .22); for (let i = 0; i < 13; i++) if (roll(i, p.u + p.v) < .8) skis(-1.8 + i * .3, 0, .12, i + p.u * 7 + p.v, -.16); },
    bar() {
      for (let i = 0; i < 12; i++) { const a = i * pi / 6, x = Math.sin(a), z = Math.cos(a); box('wood', S.cols[0], 1.18, 1.05, .12, x * 2.1, .52, z * 2.1, a); box('wood', '#d9b98c', 1.3, .07, .52, x * 2.2, 1.09, z * 2.2, a); if (i % 3 !== 1) rod('plain', ['#e9c46a', '#b9441f', '#f3efe6'][i % 3], .045, .16, x * 2.2, 1.2, z * 2.2); } rod('plain', IRON, .1, 3.7, 0, 1.85, 0);
      for (const y of [1.2, 1.6]) { rod('wood', '#6b4a30', .5, .05, 0, y, 0); for (let i = 0; i < 9; i++) rod('plain', ['#2f7a5a', '#c98b1d', '#7a2b22', '#dfe6ea'][i % 4], .045, .3, Math.sin(i * .7) * .38, y + .17, Math.cos(i * .7) * .38); }
      cone('plain', '#b8392c', 3.9, 1.1, 0, 3.4, 0, 12); cone('plain', '#f3efe6', 2.6, .73, 0, 3.64, 0, 12); cone('snow', '#f5f8fd', 1.5, .42, 0, 3.86, 0, 12); for (let i = 0; i < 22; i++) dot(amber, .06, Math.sin(i * pi / 11) * 3.8, 2.86, Math.cos(i * pi / 11) * 3.8); box('lit', amber, .3, .2, .3, 0, 2.7, 0); glow(0, 0, 6, '#d0924a');
    },
    stage() {
      box('plain', '#23272e', 9.4, 1.9, 5.4, 0, .05, 0); box('deck', '#5a4a3c', 9.4, .06, 5.4, 0, 1.0, 0); for (const x of [-4.5, 4.5]) for (const z of [-2.5, 2.5]) { for (const [a, c] of [[-.14, -.14], [.14, -.14], [-.14, .14], [.14, .14]]) rod('plain', STEEL, .03, 6, x + a, 3, z + c); for (let y = .4; y < 6; y += .5) { box('plain', STEEL, .3, .03, .03, x, y, z + .14); box('plain', STEEL, .03, .03, .3, x + .14, y + .25, z); } }
      for (const y of [5.7, 6]) for (const z of [-2.5, 2.5]) box('plain', STEEL, 9.3, .06, .06, 0, y, z); for (let x = -4; x <= 4; x += .5) box('plain', STEEL, .03, .3, .03, x, 5.85, 2.5); box('plain', '#1a1d22', 10, .16, 6, 0, 6.15, 0, 0, .05); box('snow', '#f5f8fd', 9.7, .22, 5.7, 0, 6.33, 0, 0, .05); box('plain', '#15181c', 8, 3.5, .14, 0, 3.4, -2.35);
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 3.1), live.wall); wall.position.copy(P.spot(0, 3.45, -2.27)); wall.rotation.y = now.way; all.add(wall);
      box('plain', '#15181c', 3, 1.02, .7, 0, 1.5, .22); sign('SWFT SNOW', 2.8, .85, '#e0a326', 0, 1.52, .58, 0, '#14181f'); for (const x of [-.75, .75]) { box('plain', '#2b3037', .5, .07, .5, x, 2.05, .2); rod('plain', '#0d0f12', .19, .04, x, 2.1, .2); } box('plain', '#2b3037', .5, .09, .46, 0, 2.06, .2); for (let i = 0; i < 6; i++) dot(COLS[i % 5], .025, -.2 + i * .08, 2.13, .3);
      for (const k of [-1, 1]) { for (let i = 0; i < 4; i++) { box('plain', '#111317', 1, .74, .8, k * 3.75, 1.42 + i * .76, 1.7, -k * .12 * 0, 0); rod('plain', '#2b2f36', .27, .06, k * 3.75 - .2, 1.42 + i * .76, 2.1, 0, pi / 2); rod('plain', '#2b2f36', .13, .06, k * 3.75 + .28, 1.42 + i * .76, 2.1, 0, pi / 2); } for (const x of [2.1, 3.5]) { box('plain', '#111317', 1.25, .95, .9, k * x, .48, 3.2); rod('plain', '#2b2f36', .4, .06, k * x, .48, 3.66, 0, pi / 2); } }
      for (let i = 0; i < 8; i++) { const x = -3.85 + i * 1.1; rod('plain', '#15181c', .13, .34, x, 5.45, 2.5, 0, .7); rod('lit', COLS[i % 5], .11, .03, x, 5.32, 2.61, 0, .7); }
      if (dark) for (let i = 0; i < 4; i++) { const g = new THREE.ConeGeometry(1.5, 13, 14, 1, true).translate(0, -6.5, 0), m = new THREE.Mesh(g, live.beams[i]); m.position.copy(P.spot(-3.3 + i * 2.2, 5.35, 2.6)); m.rotation.order = 'YXZ'; m.renderOrder = 4; m.spin = [now.way, i]; live.cones.push(m); all.add(m); }
      glow(0, 8, 9, '#7a48c8'); glow(-2, 5, 5, '#2f7ad0'); glow(3, 9, 5, '#c8408a');
    },
    lift(p) { // the bottom of the chairlift: the big wheel the cable turns round, the hut, and the ropes people line up between
      for (const z of [-3.2, 1]) { box('plain', IRON, .5, 5, .6, 0, 1.9, z); box('plain', IRON, 3, .3, .5, 0, 4, z); } box('plain', '#c8372a', 3.4, 1.25, 8.4, 0, 4.7, -1.2); box('plain', '#e9ecef', 3.5, .28, 8.5, 0, 4.7, -1.2); box('snow', '#f5f8fd', 3.2, .24, 8.2, 0, 5.44, -1.2); rod('plain', STEEL, 2.1, .16, 0, 3.75, 1.6); rod('plain', IRON, .3, .5, 0, 3.8, 1.6);
      at(-4.6, 0, 0, .3, () => { box('wood', S.cols[0], 2.2, 3.2, 2.2, 0, .9, 0); box('pane', '#33475c', 2.24, .9, 1.9, 0, 1.7, 0); box('pane', '#33475c', 1.8, .9, 2.24, 0, 1.7, 0); box('plain', p.col || trims, 2.7, .16, 2.7, 0, 2.58, 0); box('snow', '#f5f8fd', 2.6, .22, 2.6, 0, 2.76, 0); });
      for (const x of [-2, 0, 2]) for (let i = 0; i < 6; i++) { const z = 4 + i * 1.9; rod('plain', '#e8842a', .035, 1.15, x, .5, z); if (i) wires.push([P.spot(x, .95, z - 1.9), P.spot(x, .95, z), .12]); }
      at(0, 0, 14.6, 0, () => { for (const x of [-1.5, 1.5]) rod(post, trims, .06, 3.2, x, 1.5, 0); sign('LIFT', 3, .8, '#173a8f', 0, 2.8, .06, 0, '#ffffff'); box(post, trims, 3.1, .9, .08, 0, 2.8, 0); });
    },
    flags() { const c = ['#c8372a', '#e0a326', '#1f5f8a', '#2f7a5a', '#7a3f8e']; for (let i = 0; i < 5; i++) { const x = (i - 2) * 3; rod('plain', '#dfe3e8', .05, 7.4, x, 3.5, 0); for (let k = 0; k < 4; k++) box('plain', c[i], .32, 2.1, .03, x + .2 + k * .3, 5.95, Math.sin(k * 1.4) * .06, Math.cos(k * 1.4) * -.35); } },
    snowfight() {}, picture() {}, stroll() {},
    snowman() {
      ball('snow', '#f5f8fd', .52, .47, .52, 0, .38, 0); ball('snow', '#f5f8fd', .38, .35, .38, 0, 1.02, 0); ball('snow', '#f5f8fd', .26, .25, .26, 0, 1.52, 0); cone('plain', '#ef7f3a', .04, .24, 0, 1.52, .33, 6, 0, pi / 2);
      for (const k of [-1, 1]) { dot('#16181c', .03, k * .09, 1.6, .22); rod('wood', '#4a3322', .016, .7, k * .58, 1.14, 0, 0, 0, -k * .95); } for (let i = 0; i < 3; i++) dot('#16181c', .035, 0, .88 + i * .14, .36 - Math.abs(i - 1) * .02); rod('plain', '#c8372d', .25, .09, 0, 1.31, 0); box('plain', '#c8372d', .1, .36, .05, .14, 1.14, .3, .2); rod('plain', '#22262e', .27, .03, 0, 1.7, 0); rod('plain', '#22262e', .18, .22, 0, 1.82, 0);
    },
    statue(p) {
      box('stone', S.stone, 2.4, 1.8, 2.4, 0, .1, 0); box('snow', '#f5f8fd', 2.2, .12, 2.2, 0, 1.04, 0); const c = '#6d5638';
      if (p.what === 'globe') { for (let i = 0; i < 6; i++) for (let j = 0; j < 12; j++) { const a = (i + .5) * pi / 6, q = j * pi / 6 + i * .2; box('plain', '#7a4a2a', .3, .3, .05, Math.sin(a) * Math.cos(q) * 1.1, 2.3 + Math.cos(a) * 1.1, Math.sin(a) * Math.sin(q) * 1.1, pi / 2 - q, a - pi / 2); } ball('lit', '#ff8a3a', .72, .72, .72, 0, 2.3, 0); glow(0, 0, 4, '#ff9a4a'); return; }
      const M = { mammoth: [1.05, .72, .6, 1.1], bear: [1, .62, .55, .62], moose: [.95, .55, .42, 1.25], reindeer: [.8, .42, .34, 1] }[p.what] || [1, .6, .5, .8], [l, h, w, leg] = M, y = 1.05 + leg; ball('plain', c, w, h, l, 0, y + h * .55, 0); ball('plain', c, w * .85, h * (p.what === 'mammoth' ? 1.05 : .8), l * .5, 0, y + h * .8, l * .55); for (const x of [-1, 1]) for (const z of [-.62, .62]) rod('plain', c, p.what === 'mammoth' ? .2 : .12, leg + .5, x * w * .55, y - leg / 2 + .15, z * l);
      const hy = y + h * (p.what === 'moose' || p.what === 'reindeer' ? 2 : 1.15), hz = l * 1.25; ball('plain', c, w * .55, h * .55, .42, 0, hy, hz); ball('plain', c, w * .34, h * .34, .34, 0, hy - .08, hz + .34); if (hy > y + h * 1.5) rod('plain', c, .17, 1, 0, (hy + y + h) / 2, l * .95, 0, .7);
      for (const k of [-1, 1]) { ball('plain', c, .12, .14, .05, k * w * .42, hy + h * .42, hz - .1); if (p.what === 'mammoth') { rod('plain', '#e9e2cf', .07, 1, k * .25, hy - .5, hz + .55, 0, .9); rod('plain', '#e9e2cf', .05, .6, k * .2, hy - .55, hz + 1.1, 0, 2); ball('plain', c, .08, .34, .26, k * .6, hy + .05, hz - .1); } if (p.what === 'moose') { ball('plain', '#b79c72', .5, .07, .3, k * .55, hy + .45, hz - .1, 0, 0, k * .5); for (let i = 0; i < 4; i++) rod('plain', '#b79c72', .04, .35, k * (.4 + i * .17), hy + .7, hz + .05 - i * .05); } if (p.what === 'reindeer') { rod('plain', '#b79c72', .035, 1, k * .3, hy + .6, hz - .25, 0, -.4, -k * .4); for (let i = 0; i < 3; i++) rod('plain', '#b79c72', .028, .4, k * (.3 + i * .1), hy + .55 + i * .22, hz - .1 - i * .1, 0, .9); } }
      if (p.what === 'mammoth') { for (let i = 0; i < 4; i++) rod('plain', c, .14 - i * .025, .45, 0, hy - .45 - i * .32, hz + .55 + (i === 3 ? .12 : 0), 0, i === 3 ? -.6 : 0); }
    },
    cat() { for (const x of [-1.5, 1.5]) { box('plain', '#16191d', .95, .8, 5, x, .45, 0); for (let i = 0; i < 5; i++) rod('plain', '#3a4048', .3, 1, x, .42, -1.9 + i * .95, 0, 0, pi / 2); } box('plain', '#c8372a', 2.6, .9, 4.4, 0, 1.2, -.1); box('pane', '#2b3b4c', 2.2, 1.15, 1.7, 0, 2.15, .9); box('plain', '#c8372a', 2.3, .16, 1.9, 0, 2.8, .9); for (const x of [-.85, 0, .85]) box('lit', '#fff3d6', .28, .14, .1, x, 2.95, 1.75); dot('#ffab2e', .12, 0, 3, .4); box('plain', '#dfa21e', 4.4, 1.05, .2, 0, .6, 3.2, 0, -.2); box('plain', '#dfa21e', .3, .3, 1.2, 0, .8, 2.6); box('plain', '#2b3037', 4.2, .5, .9, 0, .35, -3); box('plain', '#2b3037', .4, .8, 1.4, 0, 1, -2.4); },
    pile(p) { P.lump(0, '#f5f8fd', 2.6, 1.5, 2.1, 0, .05, 0); P.lump(1, '#f2f6fc', 1.8, 1.05, 1.6, 1.7, 0, .7); P.lump(2, '#f5f8fd', 1.4, .8, 1.5, -1.8, 0, -.5); },
    tree(p) { firs.push({ x: P.spot(0, 0, 0).x, y: P.spot(0, -.2, 0).y, z: P.spot(0, 0, 0).z, k: p.k || .82, a: p.u, c: dark ? [.42, .46, .56] : undefined }); if (p.lit) { for (let i = 0; i < 70; i++) { const u = i / 70, y = .9 + 5.5 * u, r = 1.35 * (1 - u) + .16, a = i * 1.3; dot(COLS[i % 5], .065, Math.sin(a) * r, y, Math.cos(a) * r); } dot(amber, .22, 0, 6.75, 0); glow(0, 0, 3.4, '#b87a50'); } },
    chat() {}, lights(p) {
      const posts = new Set(), Y = v => ground(v.s, v.x) - home.y; for (const [a, c] of p.lines) { const from = new THREE.Vector3(live.X(a) - home.x, Y(a) + 4.7, a.s - home.z), to = new THREE.Vector3(live.X(c) - home.x, Y(c) + 4.7, c.s - home.z), n = Math.round(from.distanceTo(to) / .75);
        for (const v of [from, to]) { const k = v.x.toFixed(1) + v.z.toFixed(1); if (!posts.has(k)) { posts.add(k); rod('wood', '#5f432d', .08, 5.4, v.x, v.y - 2.4, v.z); } } wires.push([from, to, n * .045]); for (let i = 1; i < n; i++) { const u = i / n; if (!(i % 5)) P.lamp(from.x + (to.x - from.x) * u, from.y + (to.y - from.y) * u - 4 * u * (1 - u) * n * .045, from.z + (to.z - from.z) * u, 6, WARM, .3); dot(amber, .055, from.x + (to.x - from.x) * u, from.y + (to.y - from.y) * u - 4 * u * (1 - u) * n * .045 - .07, from.z + (to.z - from.z) * u); } if (dark) glows.push([(from.x + to.x) / 2, (from.z + to.z) / 2, 7, new THREE.Color('#7a5630')]); }
    }
  };
  const lodges = b.pieces.filter(p => p.kind === 'lodge'), stand = l => footOf(l, ground, (x, s) => x + live.X({ s: l.s, x: 0 }) - live.X({ s, x: 0 })), foot = lodges[0] ? stand(lodges[0]) : 0; for (const l of lodges) l.front = null;
  for (const p of b.pieces) {
    now = p; if (p.kind === 'lights') { MAKE.lights(p); yield; continue; }
    // A lodge stands as high as its deck, so what is on the deck fits.
    const y = (p === lodges[0] || p.y ? foot : p.kind === 'lodge' ? stand(p) : ground(p.s, p.x)) + (p.y || 0) - home.y; P.foot = y; at(live.X(p) - home.x, y, p.s - home.z, p.way, () => MAKE[p.kind](p)); yield;
  }
  yield* P.shine(); for (const m of P.meshes(phone)) { all.add(m); if (m.name.startsWith('front')) lodges.find(l => !l.store === (m.name === 'front')).front = m; yield; }
  if (firs.length) makeFirs(firs, all);
  if (flames.length) all.add(firesAt(flames, live.flame, phone));
  if (wires.length) { const p = []; for (const [a, c, sag] of wires) for (let i = 0; i < 10; i++) for (const k of [i, i + 1]) { const u = k / 10; p.push(a.x + (c.x - a.x) * u, a.y + (c.y - a.y) * u - 4 * u * (1 - u) * sag, a.z + (c.z - a.z) * u); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); all.add(new THREE.LineSegments(g, live.wire)); }
  yield;
  // Warm pools of light on the snow by night. They follow the ground, four by four.
  if (glows.length) { const p = [], u = [], c = []; for (const [x, z, r, col] of glows) { const N = 4, Y = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const a = x + (j / N * 2 - 1) * r, d = z + (i / N * 2 - 1) * r; Y.push([a, live.at(a + home.x, d + home.z) - home.y + .09, d, j / N, i / N]); } for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const q = i * (N + 1) + j; for (const k of [q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2]) { p.push(...Y[k].slice(0, 3)); u.push(Y[k][3], Y[k][4]); c.push(col.r * .5, col.g * .5, col.b * .5); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const m = new THREE.Mesh(g, live.pool); m.renderOrder = 3; all.add(m); }
}

/* `ground(s, x)` is the top of the snow, `centre(s)` how far the course has swung sideways there, and `dark` whether it is night. */
export function makeVillages(village, { ground, centre = () => 0, dark = false, phone = !!globalThis.matchMedia?.('(pointer: coarse)').matches }) {
  const group = new THREE.Group(), live = { flame: flameMat(), wall: wallMat(), beams: ['#ff4a6a', '#4aa0ff', '#ffc24a', '#9a5aff'].map(beamMat), cones: [], X: p => centre(p.s) + p.x, at: (x, z) => ground(z, x - centre(z)), wire: new THREE.LineBasicMaterial({ color: '#20242b' }), pool: new THREE.MeshBasicMaterial({ map: halo(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2 }) };
  const list = (village?.bases || []).map(b => { const all = new THREE.Group(); all.position.set(centre(b.s) + b.x, ground(b.s, b.x), b.s); all.visible = false; group.add(all);
    // Where people walk: round the middle of everything that stands here.
    const on = b.pieces.filter(p => Number.isFinite(p.s) && p.kind !== 'lights'), n = on.length || 1, cs = on.reduce((a, p) => a + p.s, 0) / n, cx = on.reduce((a, p) => a + p.x, 0) / n, busy = new THREE.Vector3(centre(cs) + cx, cs, on.length ? 22 + 1.35 * on.reduce((a, p) => a + Math.hypot(p.s - cs, p.x - cx), 0) / n : 0);
    return { b, all, busy, work: null, done: false }; }); let clock = 0;
  return { group,
    // `ms` is how long it may work on this now. All of what is near is built at once when it is left out.
    update(s, x, dt = 0, ms = 1e9, eyes = [{ s, x }]) { // `eyes` is everybody who may see it, in split screen
      clock += dt; live.flame.uniforms.time.value = live.wall.uniforms.time.value = clock % 3600; for (const m of live.cones) { const [way, i] = m.spin, b = clock / BEAT * pi / 4; m.rotation.set(-.85 + .3 * Math.sin(b + i * 1.7), way, .5 * Math.sin(b * .5 + i * 2.1), 'YXZ'); }
      const near = list.reduce((a, v) => !a || Math.hypot(v.b.s - s, v.b.x - x) < Math.hypot(a.b.s - s, a.b.x - x) ? v : a, null); if (near) RICH.town.value.copy(near.busy); else RICH.town.value.z = 0;
      const end = performance.now() + ms; for (const v of list) { const far = Math.min(...eyes.map(e => Math.hypot(v.b.s - e.s, v.b.x - e.x))); v.all.visible = far < FAR + 60; if (v.done || far > FAR) continue; v.work ||= build(v.b, { ground, dark, phone }, v.all, live); while (performance.now() < end) if (v.work.next().done) { v.done = true; break; } }
    },
    dispose() { RICH.town.value.z = 0; group.removeFromParent(); group.traverse(o => { o.geometry?.dispose(); o.sign?.dispose(); if (o.sign) o.material.dispose(); if (o.isInstancedMesh) o.dispose(); }); for (const m of [live.flame, live.wall, ...live.beams, live.wire, live.pool]) m.dispose(); } };
}
