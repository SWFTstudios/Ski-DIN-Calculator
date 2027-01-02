/* What the land around the resorts looks like from afar: the real mountains out to the horizon, each where it is, so the peak you see is the peak you
   can stand on. Close by, roamview.js draws the snow you ride. Everything here is the coarse grid of wilds.js in big squares, fine ones near you and
   rough ones further off, and past the end of the land a ring of far ranges. It is kept from one resort to its neighbour. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { noise } from './mountain.js';
import { RICH } from './rich.js';
const BIG = 128, LEVELS = [[1, 3200], [2, 8000], [4, 1e9]]; // grid steps along the side of a big square; how many steps each triangle takes, and up to how many metres away
const TWIXT = 700, OUT = 60000, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
/* How far the eye sees through clean winter air: a third of the light from that far off is still its own. */
export const AIR = 17000;

/* Steepness and trees of every spot on the grid, as a picture the shader reads: the slope to the east and north, and how wooded it is. */
function relief(d, H, woods, wide) {
  const { rows, cols, step } = d, px = new Uint8Array(rows * cols * 4);
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const k = i * cols + j, l = H[i * cols + Math.max(0, j - 1)], r = H[i * cols + Math.min(cols - 1, j + 1)], b = H[Math.max(0, i - 1) * cols + j], t = H[Math.min(rows - 1, i + 1) * cols + j], a = (r - l) / 2 / step, c = (t - b) / 2 / step, n = Math.hypot(a, c, 1);
    px.set([128 - 127 * a / n, 128 - 127 * c / n, woods[i * wide + j] * 31, 128 + 127 * clamp((l + r + b + t - 4 * H[k]) / step * 2, -1, 1)], k * 4);
  }
  const x = new THREE.DataTexture(px, cols, rows, THREE.RGBAFormat); x.magFilter = THREE.LinearFilter; x.minFilter = THREE.LinearMipmapLinearFilter; x.generateMipmaps = true; x.anisotropy = 4; x.needsUpdate = true; return x;
}
const look = (map, d, snow, ring) => new THREE.ShaderMaterial({ fog: false, uniforms: { map: { value: map }, from: { value: new THREE.Vector4(d.e0, d.n0, 1 / (d.cols * d.step), 1 / (d.rows * d.step)) }, mid_: { value: new THREE.Vector2(.5 / d.cols, .5 / d.rows) }, core: { value: new THREE.Vector2() }, turn: { value: new THREE.Vector2(1, 0) }, bare: { value: snow || -1e4 }, ring: { value: +!!ring }, air: { value: AIR }, mist: { value: new THREE.Vector2(1e6, 2e6) }, ...RICH.tones },
  vertexShader: `varying vec2 at;varying vec3 w;varying float far;uniform float ring;
    void main(){at=position.zx;vec4 p=modelMatrix*vec4(position,1.);far=distance(p.xyz,cameraPosition);
      // The fine snow near you lies on top of this. And the earth is round: that counts once you look fifty kilometres out.
      p.y-=ring>.5?far*far/1.5e7:2.5+12.*(1.-smoothstep(450.,1000.,far))+far*far/1.5e7;w=p.xyz-cameraPosition;
      gl_Position=projectionMatrix*viewMatrix*p;
      // Depth is kept in even steps of distance out here, or ridges thirty kilometres away would flicker through each other.
      float z=gl_Position.w;if(z>${TWIXT}.){float a=(-projectionMatrix[2][2]*${TWIXT}.+projectionMatrix[3][2])/${TWIXT}.;gl_Position.z=z*mix(a,.9999999,clamp(log(z/${TWIXT}.)/log(${OUT * 2}./${TWIXT}.),0.,1.));}
    }`,
  fragmentShader: `precision highp float;varying vec2 at;varying vec3 w;varying float far;uniform sampler2D map;uniform vec4 from;uniform vec2 mid_,core,turn,mist;uniform float bare,ring,air,night,room,gone;uniform vec3 sun,lit,shade,haze,glow;
    float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){vec4 m=texture2D(map,(at+core-from.xy)*from.zw+mid_);vec2 g=(m.rg*255.-128.)/127.;
      // Small gullies and ribs that the grid is too coarse for. They blur away with distance.
      float fine=exp(-far/5000.),r1=n(at/61.)*.6+n(at/23.)*.4,rib=(r1-.5)*fine;
      vec3 q=vec3(dot(g,vec2(-turn.y,turn.x)),sqrt(max(.02,1.-dot(g,g))),dot(g,turn));float steep=1.-q.y+.10*rib;
      float light=clamp(dot(q,sun)*1.55+.10+rib*.10*smoothstep(.03,.2,steep),0.,1.)*(1.-.35*clamp((m.a-.5)*2.,0.,1.));
      float grain=n(at/9.)*.6*fine+n(at/37.)*.4+.3*(1.-fine),rock=smoothstep(.235,.36,steep+.16*(grain-.5)-.10*(m.a-.5));
      vec3 c=mix(mix(vec3(.46,.58,.80),vec3(.93,.93,.925),smoothstep(0.,1.12,light)),mix(vec3(.22,.25,.33),vec3(.54,.49,.45),light)*(.72+.56*grain),rock*.88);
      float high=w.y+cameraPosition.y;
      c=mix(c,mix(vec3(.30,.28,.27),vec3(.60,.53,.43),light)*(.8+.4*grain),smoothstep(bare+120.,bare-120.,high+90.*(grain-.5)));
      float crowns=mix(.5,n(at/6.),fine),wood=m.b;c=mix(c,mix(vec3(.10,.145,.19),vec3(.25,.31,.31),light)*(.62+.76*crowns),smoothstep(.10,.62,wood-.3*(mix(n(at/17.),.5,1.-fine)-.5))*.93);
      float luma=dot(c,vec3(.33)),k=1.-exp(-far/air);k=max(k,smoothstep(mist.x,mist.y,far));
      if(night>.5)c=c*vec3(.15,.20,.34)+vec3(.012,.02,.045);else c*=mix(shade,lit,smoothstep(.45,.95,luma));
      // Air between you and a mountain is blue against its shade, and warm towards the sun.
      vec3 sky=night>.5?haze:mix(haze,mix(vec3(.62,.75,.93)*mix(shade,lit,.7),haze,.45),smoothstep(0.,9000.,far)*(1.-gone));sky=mix(sky,sky+glow*.25,pow(max(0.,dot(normalize(w),sun)),8.)*(1.-gone));
      gl_FragColor=sRGBTransferEOTF(vec4(mix(c,sky,k)*room,1.));
      #include <colorspace_fragment>
    }` });

let kept = null;
export function makeWildview(course) {
  const L = course.land, d = L.data; if (kept?.data !== d) { kept?.dispose(); kept = build(d); } kept.stand(course); return kept;
}
function build(d) {
  const group = new THREE.Group(), H = d.field.H, { rows, cols, step } = d, wide = Math.ceil(cols / 2) * 2, E = d.e0 + cols * step / 2, N = d.n0 + rows * step / 2;
  const mat = look(relief(d, H, d.woods, wide), d, d.snow), R = d.ring, all = [mat]; let L = null;
  /* A square of ground: `n` steps of `by` grid points along each side, hung with a skirt so no gap shows where a finer one meets it. */
  const sheets = new Map(), index = n => { let q = sheets.get(n); if (q) return q; q = []; const W = n + 3; for (let i = 0; i < n + 2; i++) for (let j = 0; j < n + 2; j++) { const a = i * W + j, b = a + W; q.push(a, a + 1, b, a + 1, b + 1, b); } sheets.set(n, q = new THREE.BufferAttribute(new Uint16Array(q), 1)); return q; };
  function sheet(d, H, i0, j0, n, by, drop, m) {
    const W = n + 3, pos = new Float32Array(W * W * 3); let k = 0;
    for (let i = -1; i <= n + 1; i++) for (let j = -1; j <= n + 1; j++) { const a = clamp(i0 + clamp(i, 0, n) * by, 0, d.rows - 1), b = clamp(j0 + clamp(j, 0, n) * by, 0, d.cols - 1), rim = i < 0 || j < 0 || i > n || j > n; pos[k++] = d.n0 + a * d.step - N; pos[k++] = H[a * d.cols + b] + d.low - (rim ? drop : 0); pos[k++] = d.e0 + b * d.step - E; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(index(n)); g.computeBoundingSphere(); g.boundingSphere.radius += 300; const o = new THREE.Mesh(g, m); o.renderOrder = 3; o.matrixAutoUpdate = false; o.matrixWorldNeedsUpdate = true; group.add(o); return o;
  }
  const squares = []; for (let i = 0; i < rows - 1; i += BIG) for (let j = 0; j < cols - 1; j += BIG) squares.push({ i, j, e: d.e0 + j * step, n: d.n0 + i * step, level: -1, mesh: null });
  const size = BIG * step;
  // Each big square is one sheet far off, or four where you are nearer, so the fine ones are only where they count.
  const parts = squares.flatMap(q => [0, 1].flatMap(a => [0, 1].map(b => ({ i: q.i + a * BIG / 2, j: q.j + b * BIG / 2, level: -1, mesh: null, of: q })))).filter(p => p.i < rows - 1 && p.j < cols - 1);
  const gap = (o, size, e, n) => { const a = d.e0 + o.j * step, b = d.n0 + o.i * step; return Math.hypot(Math.max(a - e, 0, e - a - size), Math.max(b - n, 0, n - b - size)); };
  const put = (o, level, n) => { o.mesh?.removeFromParent(); o.mesh?.geometry.dispose(); o.mesh = null; o.level = level; if (level >= 0) { const by = LEVELS[level][0]; o.mesh = sheet(d, H, o.i, o.j, n / by, by, step * by * .7, mat); } };
  if (R) { // the far ranges, a little low where the land itself lies on top of them
    const field = []; let at = 0; const next = () => { const c = R.heights.charCodeAt(at++); return c > 92 ? c - 36 : c - 35; }, C = R.cols, Z = new Int32Array(R.rows * C), h = new Float32Array(Z.length), W = Math.ceil(C / 2) * 2, woods = new Uint8Array(R.rows * W);
    for (let i = 0; i < Z.length; i++) { let u = next(); if (u === 90) u = (next() * 90 + next()) * 90 + next(); const j = i % C, up = i >= C ? Z[i - C] : 0; Z[i] = (u & 1 ? -(u + 1) / 2 : u / 2) + up + (j ? Z[i - 1] : 0) - (i >= C && j ? Z[i - C - 1] : 0); h[i] = Z[i] / R.unit; }
    for (let i = 0; i < R.trees.length; i++) { const c = R.trees.charCodeAt(i), v = c > 92 ? c - 36 : c - 35; woods[i * 2] = v / 9 | 0; woods[i * 2 + 1] = v % 9; }
    const e1 = d.e0 + (cols - 1) * step, n1 = d.n0 + (rows - 1) * step, low = h.slice(), m = look(relief(R, h, woods, W), R, d.snow, true); all.push(m);
    for (let i = 0; i < R.rows; i++) for (let j = 0; j < C; j++) { const e = R.e0 + j * R.step, n = R.n0 + i * R.step, in_ = Math.min(e - d.e0, e1 - e, n - d.n0, n1 - n); if (in_ > -R.step) low[i * C + j] -= 90 + clamp(in_ / 1500) * 900; }
    for (let i = 0; i < R.rows - 1; i += 32) for (let j = 0; j < C - 1; j += 32) { const e = R.e0 + j * R.step, n = R.n0 + i * R.step, s = 32 * R.step; if (e > d.e0 + 1500 && n > d.n0 + 1500 && e + s < e1 - 1500 && n + s < n1 - 1500) continue; sheet(R, low, i, j, 32, 1, 0, m); }
  }
  const last = [1e9, 1e9];
  return { data: d, group,
    // The same land, laid out as the map of one resort has it.
    stand(course) {
      L = course.land; const [s, x] = L.fromEarth(E, N), c = Math.cos(L.bearing), n = Math.sin(L.bearing); group.position.set(x, -L.me.top, s); group.rotation.y = -L.bearing; group.updateMatrixWorld(true);
      for (const m of all) { const u = m.uniforms; u.core.value.set(E, N); u.turn.value.set(c, n); u.bare.value = d.snow ? d.snow - L.me.top : -1e5; }
    },
    // Finer squares come as you come closer: `most` of them at a time.
    follow(s, x, most = 1) {
      const [e, n] = L.onEarth(s, x); if (most < 9 && !this.owed && Math.hypot(e - last[0], n - last[1]) < 60) return; last[0] = e; last[1] = n; let made = 0; this.owed = false;
      const level = far => LEVELS.findIndex(l => far < l[1]), want = (o, l, n) => { if (o.level === l) return; if (made >= most) { this.owed = true; return; } made++; put(o, l, n); };
      for (const q of squares) { const near = gap(q, size, e, n) < LEVELS[1][1], own = parts.filter(p => p.of === q); if (near) { for (const p of own) want(p, Math.min(1, level(gap(p, size / 2, e, n))), BIG / 2); if (own.every(p => p.mesh) && q.mesh) put(q, -1); } else { want(q, 2, BIG); if (q.mesh) for (const p of own) if (p.mesh) put(p, -1); } }
    },
    // Weather closes the view: `near` and `far` are where the haze begins and where there is nothing left to see. Clear air has no end.
    clear(near, far) { for (const m of all) m.uniforms.mist.value.set(near, far); },
    // Rock on the snow close by, where it is as steep as the shader's. `l` is how long the slope there is.
    stone(s, x, l) { const [e, n] = L.onEarth(s, x), k = ease((1 - 1 / l + .12 * (noise(e / 9, n / 9) * .6 + noise(e / 2.7, n / 2.7) * .4 - .5) - .24) / .11); if (k < .02) return null; const g = .8 + .5 * noise(e / 1.9, n / 1.9), c = [.47 * g, .44 * g, .43 * g]; c.k = k * .9; return c; },
    dispose() { group.removeFromParent(); group.traverse(o => o.geometry?.dispose()); for (const m of all) { m.uniforms.map.value.dispose(); m.dispose(); } }
  };
}
