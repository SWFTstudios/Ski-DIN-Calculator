/* What the mountain looks like: snow, firs, peaks, lift, park features, lodge. Every shape is made here in code, so there
   are no pictures or models to download. The snow surface comes from course.js, the same one the rider rides on. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const random = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
const fbm = (x, y, n = 4) => { let a = .5, s = 0; for (; n--; a /= 2, x = x * 2.03 + 11, y = y * 2.03 + 7) s += a * noise(x, y); return s; };
export const SUN = V(-.72, .52, .3).normalize(), HAZE = '#c4d8f3';
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

/* ---------- light ---------- */
export function makeLight(scene) {
  scene.background = new THREE.Color(HAZE); scene.fog = new THREE.Fog(HAZE, 90, 620);
  const sky = new THREE.HemisphereLight('#c3dbff', '#aebfe0', 2.15), sun = new THREE.DirectionalLight('#fff0d6', 2.35);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .035;
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 10, far: 130 });
  scene.add(sky, sun, sun.target);
  return { sky, sun, follow(p) { const q = 48 / 1024; sun.target.position.set(Math.round(p.x / q) * q, p.y, Math.round(p.z / q) * q); sun.position.copy(sun.target.position).addScaledVector(SUN, 70); } };
}

/* ---------- sky and far peaks ----------
   A whole mountain range, worked out by the graphics chip once at the start and kept as a picture wrapped round the camera. */
const LOW = -20, HIGH = 34;
export function makeFar(gl) {
  const NOISE = `float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}`;
  const pano = new THREE.WebGLRenderTarget(4096, 640, { depthBuffer: false, generateMipmaps: false }), flat = new THREE.Scene(), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  pano.texture.wrapS = THREE.RepeatWrapping;
  const paint = new THREE.ShaderMaterial({ uniforms: { sun: { value: SUN } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `precision highp float;varying vec2 u;uniform vec3 sun;${NOISE}
    float land(vec2 p,int oct){float r=length(p),k=clamp((r-2.2)/7.,0.,1.),a=.5,s=0.,w=1.;vec2 q=p*.42+vec2(3.1,8.4);q+=.55*vec2(n(p*.5),n(p*.5+7.));
      for(int i=0;i<9;i++){if(i>=oct)break;float v=1.-abs(2.*n(q)-1.);v*=v*w;w=clamp(v*1.9,0.,1.);s+=a*v;a*=.5;q=mat2(1.6,1.2,-1.2,1.6)*q+vec2(5.,3.);}
      return -.62+.42*smoothstep(0.,.45,k)+1.95*pow(k,.95)*s*mix(.7,1.2,n(p*.23+4.));}
    void main(){float a=u.x*6.2831853,e=radians(mix(${LOW}.,${HIGH}.,u.y));vec2 d=vec2(sin(a),cos(a));float slope=tan(e),t=1.7,last=t,y=0.;bool hit=false;
      for(int i=0;i<210;i++){y=slope*t;float g=land(d*t,6);if(y<g){hit=true;break;}last=t;t+=max(.012,(y-g)*.42)+t*.0035;if(t>17.)break;}
      if(!hit){gl_FragColor=vec4(0.);return;}
      for(int i=0;i<7;i++){float m=.5*(last+t);if(slope*m<land(d*m,8))t=m;else last=m;}
      vec2 p=d*t;y=land(p,9);float q=.004+.0016*t;vec3 m=normalize(vec3(land(p-vec2(q,0.),9)-land(p+vec2(q,0.),9),2.*q,land(p-vec2(0.,q),9)-land(p+vec2(0.,q),9)));
      float lit=clamp(dot(m,sun)*1.55+.12,0.,1.),shade=1.;for(int i=1;i<9;i++){vec3 s=vec3(p.x,y,p.y)+sun*.07*float(i);if(land(s.xz,6)>s.y)shade*=.72;}lit*=shade;
      vec3 snow=mix(vec3(.50,.63,.86),vec3(1.,.985,.95),smoothstep(0.,.85,lit)),rock=mix(vec3(.25,.30,.42),vec3(.56,.52,.50),lit);
      float steep=1.-m.y,bare=smoothstep(.36,.60,steep+.24*(n(p*34.)-.5)+.12*(n(p*90.)-.5));vec3 c=mix(snow,rock,bare*.85);
      float line=-.02+.16*n(p*3.)+.08*n(p*17.),wood=smoothstep(line+.05,line-.05,y)*smoothstep(.62,.4,steep);
      float clear=smoothstep(.63,.72,.5*n(p*vec2(9.,5.)+2.)+.28*n(p*31.)+.22*n(p*83.));c=mix(c,mix(vec3(.07,.13,.19),vec3(.16,.23,.27),lit)*(0.7+.6*n(p*150.)),wood*(1.-.8*clear));
      c=mix(c,vec3(.72,.82,.95),clamp(1.-exp(-(t-1.)*.085),0.,.8)*(1.-.35*smoothstep(-.3,1.2,y)));gl_FragColor=vec4(c,1.);}` });
  flat.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), paint)); 
  // Drawn in strips, so no single piece of work is long enough for an older phone to give up on it.
  pano.scissorTest = true; const clears = gl.autoClear; gl.autoClear = false;
  for (let i = 0; i < 16; i++) { pano.scissor.set(i * 256, 0, 256, 640); gl.setRenderTarget(pano); gl.render(flat, eye); gl.getContext().flush(); }
  gl.setRenderTarget(null); gl.autoClear = clears; paint.dispose();
  const far = new THREE.Group(), dome = new THREE.Mesh(new THREE.SphereGeometry(860, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: { sun: { value: SUN }, pano: { value: pano.texture } },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `precision highp float;varying vec3 d;uniform vec3 sun;uniform sampler2D pano;${NOISE}
      void main(){vec3 q=normalize(d);float y=max(q.y,0.);
        vec3 c=mix(vec3(.80,.88,.97),vec3(.46,.66,.92),smoothstep(0.,.3,y));c=mix(c,vec3(.13,.33,.71),smoothstep(.2,.95,y));
        float s=max(dot(q,sun),0.);c+=vec3(1.,.86,.62)*(pow(s,6.)*.14+pow(s,60.)*.25+smoothstep(.9992,.9996,s));
        vec2 p=q.xz/(y+.16)*vec2(1.1,2.6);float w=n(p*1.3)*.5+n(p*2.9+4.)*.3+n(p*6.1)*.2;
        c=mix(c,vec3(1.),smoothstep(.52,.86,w)*.55*smoothstep(.05,.3,y));
        vec4 m=texture2D(pano,vec2(atan(q.x,q.z)/6.2831853,clamp((degrees(asin(q.y))-(${LOW}.))/${HIGH - LOW}.,.002,.998)));
        c=mix(c,m.rgb/max(m.a,.001),m.a);
        // These colours are picked as they should look on screen. Hand them on as light, so the sky matches with motion blur on or off.
        gl_FragColor=sRGBTransferEOTF(vec4(c,1.));
        #include <colorspace_fragment>
      }` }));
  dome.renderOrder = -3; dome.frustumCulled = false; far.add(dome); return far;
}

/* ---------- firs: painted once, then stood up as three crossed cards ---------- */
function paintFir(seed) {
  const [cv, x] = canvas(256, 512), R = random(seed), W = 128, top = 14, foot = 486, wide = 84 + R() * 26, full = .8 + R() * .5;
  x.lineCap = 'round'; x.strokeStyle = '#2b2430'; x.lineWidth = 9; x.beginPath(); x.moveTo(W, 90); x.lineTo(W, 508); x.stroke();
  for (let y = foot; y > top; y -= 5.2) {
    const t = (y - top) / (foot - top), reach = wide * t ** .82 * (.72 + .28 * Math.sin(y * .21 + seed)) + 4;
    for (let k = 0; k < 9 + 8 * t; k++) {
      const side = R() * 2 - 1, out = side * reach * (.55 + .45 * R()), droop = Math.abs(out) * (.3 + .2 * R()) * full, y0 = y - 12 * R(), lit = clamp(.5 - out / reach * .5), d = .25 + .75 * Math.abs(side);
      x.strokeStyle = `rgb(${18 + 26 * lit * d | 0},${38 + 34 * lit * d | 0},${46 + 22 * lit * d | 0})`; x.lineWidth = 3 + 5 * t * R();
      x.beginPath(); x.moveTo(W + out * .1, y0 - 5); x.quadraticCurveTo(W + out * .6, y0 + droop * .2, W + out, y0 + droop); x.stroke();
      if (R() < .5) { // snow lies on the top of the branch, bright on the sunny side
        const s = lit > .5 ? [240, 244, 250] : [150, 178, 220]; x.strokeStyle = `rgba(${s},${.55 + .4 * R()})`; x.lineWidth = 1.6 + 3.4 * t * R();
        x.beginPath(); x.moveTo(W + out * .35, y0 + droop * .06 - 5); x.quadraticCurveTo(W + out * .66, y0 + droop * .2 - 5, W + out * .95, y0 + droop * .86 - 4); x.stroke();
      }
    }
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
let firs = null;
export function makeFirs(list, parent, cast = true) { // list of {x,y,z,k,a}
  firs ||= [3, 11, 29].map(s => new THREE.MeshBasicMaterial({ map: paintFir(s), alphaTest: .42, side: THREE.DoubleSide, alphaToCoverage: true }));
  const g = new THREE.BufferGeometry(), p = [], u = [], q = []; [0, 1, 2].forEach(i => { const a = i * Math.PI / 3, x = Math.cos(a) * 2.1, z = Math.sin(a) * 2.1, b = i * 4; p.push(-x, 0, -z, x, 0, z, x, 8.4, z, -x, 8.4, -z); u.push(0, 0, 1, 0, 1, 1, 0, 1); q.push(b, b + 1, b + 2, b, b + 2, b + 3); });
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(q);
  const d = new THREE.Object3D(), tint = new THREE.Color();
  return firs.map((m, v) => { const own = list.filter((t, i) => i % 3 === v); if (!own.length) return null; const mesh = new THREE.InstancedMesh(g, m, own.length); mesh.castShadow = cast;
    mesh.place = () => { own.forEach((t, i) => { d.position.set(t.x, t.y, t.z); d.rotation.y = t.a; d.scale.set(t.k * (t.w || 1), t.k, t.k * (t.w || 1)); d.updateMatrix(); mesh.setMatrixAt(i, d.matrix); }); mesh.instanceMatrix.needsUpdate = true; };
    own.forEach((t, i) => mesh.setColorAt(i, tint.setScalar(.8 + .3 * hash(t.x, t.k)))); mesh.place(); mesh.computeBoundingSphere(); parent.add(mesh); return mesh; }).filter(Boolean);
}

/* ---------- snow ---------- */
function bump(height, size, repeat, power) { // a normal map from a height function that tiles
  const [cv, x] = canvas(size, size), d = x.createImageData(size, size), w = (a) => (a + size) % size, H = new Float32Array(size * size); for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) H[j * size + i] = height(i / size, j / size);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const dx = (H[j * size + w(i - 1)] - H[j * size + w(i + 1)]) * power, dy = (H[w(j + 1) * size + i] - H[w(j - 1) * size + i]) * power, l = Math.hypot(dx, dy, 1); d.data.set([128 + 127 * dx / l, 128 + 127 * dy / l, 128 + 127 / l, 255], 4 * (j * size + i)); }
  x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.anisotropy = 8; return t;
}
const tile = (x, y, f, seed) => { const g = (i, j) => hash(((i % f) + f) % f + seed, ((j % f) + f) % f + seed * 2), u = x * f, v = y * f, i = Math.floor(u), j = Math.floor(v), a = ease(u - i), b = ease(v - j); return mix(mix(g(i, j), g(i + 1, j), a), mix(g(i, j + 1), g(i + 1, j + 1), a), b); };
let snowMats = null;
export function snowMaterials() {
  if (snowMats) return snowMats;
  // Corduroy: the ridges a groomer leaves, running down the hill. 26 ridges in 2.4 m.
  const cord = bump((x, y) => .5 * Math.sin(x * 26 * 2 * Math.PI) * (.6 + .4 * tile(x, y, 8, 5)) + 1.2 * tile(x, y, 24, 3) + .7 * tile(x, y, 64, 9), 256, 1, .5);
  const powder = bump((x, y) => 7 * tile(x, y, 4, 2) + 4.2 * tile(x, y, 9, 7) + 1.7 * tile(x, y, 26, 4) + .6 * tile(x, y, 70, 1), 256, 1, .55);
  const lines = riddenSnow(), mat = (normalMap, k, wild) => {
    const m = new THREE.MeshPhongMaterial({ color: '#ffffff', vertexColors: true, normalMap, normalScale: new THREE.Vector2(k, k), specular: '#2a3444', shininess: 26 });
    m.onBeforeCompile = s => { s.uniforms.lines = { value: lines }; s.uniforms.wild = { value: wild };
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
varying vec3 vSnow;varying vec2 vPatch;${HASH}
float sn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sh(i),sh(i+vec2(1,0)),f.x),mix(sh(i+vec2(0,1)),sh(i+1.),f.x),f.y);}`).replace('#include <project_vertex>', '#include <project_vertex>\nvSnow=(modelMatrix*vec4(transformed,1.)).xyz;vPatch=vec2(sn(vSnow.xz*vec2(.16,.05)),sn(vSnow.xz*vec2(.4,.16)+7.)); // slow changes, so once a corner is enough');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + SNOW)
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 rode=ridden(vSnow.xz);diffuseColor.rgb*=1.-rode.z;`)
        .replace('#include <normal_fragment_maps>', `vec3 plain_=normal;
          #include <normal_fragment_maps>
          normal=normalize(mix(normal,plain_,(1.-wild)*worn_*.8)); // riders flatten the groomer's ridges
          { vec3 ax=(viewMatrix*vec4(1.,0.,0.,0.)).xyz,az=(viewMatrix*vec4(0.,0.,1.,0.)).xyz;normal=normalize(normal-ax*rode.x-az*rode.y); }`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          // Sun on snow is a warm white. Shade is a soft grey blue, never as blue as the sky that lights it.
          reflectedLight.directDiffuse*=vec3(1.16,1.13,1.08);reflectedLight.indirectDiffuse*=vec3(.90,.86,.80);
          reflectedLight.directSpecular+=glitter(vSnow,normalize(vViewPosition))*reflectedLight.directDiffuse;`)
        .replace('#include <opaque_fragment>', `// Slopes that face the sun ease towards white, so their texture still shows.
          outgoingLight=mix(outgoingLight,.68+.32*(1.-exp((.68-outgoingLight)/.32)),step(.68,outgoingLight));
          #include <opaque_fragment>`); };
    m.customProgramCacheKey = () => 'snow'; return m; };
  return snowMats = [mat(cord, .42, 0), mat(powder, .8, 1)];
}
/* Snow that people have ridden: long shallow lines that wander down the hill, scuffs across them, and a rough grain.
   Red and green are the way it tilts, blue is how deep it is. The picture tiles, eight metres to a side. */
function riddenSnow() {
  const N = 512, [cv, x] = canvas(N, N), R = random(91), H = new Float32Array(N * N);
  x.fillStyle = '#808080'; x.fillRect(0, 0, N, N); x.lineCap = 'round';
  const stroke = (pts, w, tone, a) => { x.strokeStyle = `rgba(${tone},${tone},${tone},${a})`; x.lineWidth = w; for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { x.beginPath(); pts.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a + ox, b + oy)); x.stroke(); } };
  const line = (x0, bend, turns, phase, from = 0, to = N) => Array.from({ length: 41 }, (_, i) => { const y = from + (to - from) * i / 40; return [x0 + bend * Math.sin((y / N * turns + phase) * 2 * Math.PI), y]; });
  for (let n = 0; n < 12; n++) { // a groove with the snow it pushed up beside it. Whole turns only, so the ends meet.
    const p = line(R() * N, 4 + 22 * R() ** 2, 1, R()), wide = R() < .35, w = wide ? 9 + 7 * R() : 2.2 + 1.4 * R(), a = .1 + .22 * R();
    for (const o of wide ? [0] : [0, 9 + 5 * R()]) { const q = p.map(([a, b]) => [a + o, b]); stroke(q.map(([a, b]) => [a + w * .85, b]), 2.4, 235, a * .8); stroke(q, w, 40, a); }
  }
  for (let n = 0; n < 46; n++) { const y = R() * N, l = 20 + 70 * R(); stroke(line(R() * N, 5 + 16 * R(), .6, R(), y, y + l), 1.5 + 5 * R() ** 2, R() < .6 ? 55 : 220, .08 + .16 * R()); }
  const d = x.getImageData(0, 0, N, N), o = d.data, w = a => (a + N) % N;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = i / N, v = j / N; H[j * N + i] = (o[4 * (j * N + i)] / 255 - .5) * 3.1 + 1.15 * tile(u, v, 7, 3) + .5 * tile(u, v, 23, 8) + .26 * tile(u, v, 64, 5) + .2 * tile(u, v, 171, 2) + .12 * R(); }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const h = H[j * N + i], dx = H[j * N + w(i + 1)] - H[j * N + w(i - 1)], dy = H[w(j + 1) * N + i] - H[w(j - 1) * N + i];
    o.set([128 + 127 * clamp(dx * 1.3, -1, 1), 128 + 127 * clamp(dy * 1.3, -1, 1), 255 * clamp(.5 - (h - 1.1) * .42), 255], 4 * (j * N + i)); }
  const t = new THREE.DataTexture(new Uint8Array(o.buffer.slice(0)), N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const HASH = `float sh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}`;
const SNOW = `uniform sampler2D lines;uniform float wild;varying vec3 vSnow;varying vec2 vPatch;float worn_;
${HASH}
// xy: how the surface tilts, z: how much darker it is. Two sizes of the same picture, one mirrored, so the eye never finds the repeat.
vec3 ridden(vec2 p){
  float big=vPatch.x,mid=vPatch.y;worn_=smoothstep(.22,.62,big*.65+mid*.35);
  vec3 a=texture2D(lines,p/8.).xyz,b=texture2D(lines,vec2(.37-p.x,p.y)/vec2(13.7,19.)).xyz;
  a.xy=a.xy*2.-1.004;b.xy=(b.xy*2.-1.004)*vec2(-1.,1.);
  float ka=mix(.26,.56,worn_),kb=.46*mix(.4,1.,mid);
  return vec3(a.xy*ka+b.xy*kb,(a.z-.42)*.085*ka/.6+(b.z-.42)*.09*kb/.5+(big-.5)*.022+(mid-.5)*.018);
}
// Single crystals that catch the sun as you move past. Each cell is about one pixel, so they stay points of light at any distance.
float glitter(vec3 p,vec3 eye){
  float px=max(length(dFdx(p.xz)),length(dFdy(p.xz)));if(px>.22)return 0.;float cell=.012*exp2(ceil(log2(max(1.,px/.010))));vec2 c=mod(floor(p.xz/cell),1024.);
  float r=sh(c),turn=dot(eye,vec3(37.,53.,41.))+r*40.;return step(.955,sh(c+71.))*pow(max(0.,sin(turn)),24.)*1.1*(1.-smoothstep(.03,.22,px));
}`;

export function makeMountain(course) {
  const decor = course.decor, see = decor.see || 620; // metres you can see through the haze
  const all = new THREE.Group(), R = random(4242), M = (c, o) => new THREE.MeshPhongMaterial({ color: c, specular: '#222831', shininess: 30, ...o }), steel = M('#39424f'), wood = M('#6d4a33'), dark = M('#1c2433'), snowCap = M('#f4f8ff');
  const world = (s, x, y) => V(course.centre(s) + x, y, s), END = course.length + 170;
  // Seen from high above, the base must not end in a straight edge: past the lodge and out to the sides it rolls off into the woods.
  const edge = (s, e) => { const wild = 22 * fbm(s / 30, e / 30 + 9), k = Math.max((s - course.finish - 112 - wild) / 60, ease((s - course.finish + 60) / 60) * (e - 62 - wild) / 70); return k > 0 ? 34 * k * k : 0; };
  // Away from the trail the ground is only scenery: forest rising on the left, falling away to the valley on the right.
  const ground = (s, x) => { const e = Math.abs(x) - course.half(s) - 6; if (decor.see && s > course.finish - 60) return course.height(s, x) - edge(s, e);
    if (e <= 0 || course.real) return course.height(s, x);
    const rim = course.height(s, Math.sign(x) * (course.half(s) + 6)), k = ease(e / 14); return rim + k * (x > 0 ? .17 : -.12) * e + (fbm(s / 26, x / 26 + 40) - .47) * 5 * k; };
  const out = [1, 3, 6, 10, 15, 22, 31, 44, 64, 95, 150];
  const lips = course.features.filter(f => f.kind !== 'roller').map(f => f.s + f.lip);
  function chunk(a, b, step, dx) {
    const rows = []; for (let s = a; s < b - .01; s += step) rows.push(s); rows.push(b);
    if (step < 1) for (const l of lips) if (l > a && l < b) rows.push(l, l + .03); rows.sort((p, q) => p - q);
    const n = Math.ceil(38 / dx) * 2, W = n + 1 + out.length * 2, pos = [], uv = [], col = [], trail = [], off = [];
    rows.forEach((s, j) => { const h = course.half(s) + 1.2, cx = course.centre(s); for (let i = 0; i < W; i++) {
      const k = i - out.length, x = k < 0 ? -h - out[-k - 1] : k > n ? h + out[k - n - 1] : -h + 2 * h * k / n, y = ground(s, x) + (k < 0 || k > n ? (noise(s * .8, x * .8) - .5) * .22 : 0);
      pos.push(cx + x, y, s); uv.push(x / 2.4, s / 2.4);
      // Groomer passes leave a faint seam every five metres, and riders scrape the takeoffs a little bluer.
      const seam = Math.abs(((x + 2.5) / 5 % 1 + 1) % 1 - .5) > .485 ? .95 : 1, worn = 1 - .05 * noise(s * .33, x * .5), v = k < 0 || k > n ? .985 : seam * worn; col.push(v * .975, v * .988, v);
      if (j && i) { const q = j * W + i; (k > 0 && k <= n ? trail : off).push(q - W - 1, q - 1, q - W, q - W, q - 1, q); }
    } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex([...trail, ...off]); g.addGroup(0, trail.length, 0); g.addGroup(trail.length, off.length, 1); g.computeVertexNormals();
    const m = new THREE.Mesh(g, snowMaterials()); m.receiveShadow = true; return m;
  }
  const LONG = 40, chunks = []; for (let a = -40; a < END; a += LONG) chunks.push({ a, fine: null, coarse: null });

  /* forest */
  const stands = []; if(!decor.indoor)for (let a = -40; a < END; a += 80) { const list = []; for (let i = 0; i < 190; i++) { const s = a + R() * 80, side = R() < .5 ? -1 : 1, e = 3.6 + 64 * R() ** 1.7, x = side * (course.half(s) + e);
      if ((x < 0 && Math.abs(e - 9.5) < 4.5) || s < 14 && s > -14 && e < 16 || s > course.finish - 26 && e < 44 || noise(s / 19, x / 19) < .27) continue; list.push({ x: course.centre(s) + x, y: ground(s, x) - .25, z: s, k: .8 + 1.15 * R() ** 1.3 * (.55 + .45 * ease(e / 14)), a: R() * 3 }); } makeFirs(list, all); stands.push(list); }
  if (decor.see) { const list = []; for (let i = 0; i < 900; i++) { const s = course.finish - 40 + R() * (END - course.finish + 36), x = (R() * 2 - 1) * (course.half(s) + 150), e = Math.abs(x) - course.half(s);
      if (s < course.finish + 116 && e < 48) continue; list.push({ x: course.centre(s) + x, y: ground(s, x) - .25, z: s, k: .9 + 1.1 * R(), a: R() * 3 }); } makeFirs(list, all); }

  const box = (w, h, d, m, x, y, z, parent = all) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; parent.add(b); return b; };
  const rod = (r, h, m, x, y, z, parent = all) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 10), m); b.position.set(x, y, z); b.castShadow = true; parent.add(b); return b; };
  const place = (s, x, y = ground(s, x)) => { const g = new THREE.Group(); g.position.copy(world(s, x, y)); g.rotation.y = Math.atan(course.bend(s)); all.add(g); return g; };
  const board = (text, w, h, back, ink, sub) => { const [cv, x] = canvas(512, Math.round(512 * h / w)), H = cv.height; x.fillStyle = back; x.fillRect(0, 0, 512, H); x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'; let z = H * (sub ? .46 : .62); do x.font = `700 ${z}px Saira, system-ui, sans-serif`; while (x.measureText(text).width > 470 && (z -= 4)); x.fillText(text, 256, H * (sub ? .38 : .53)); if (sub) { x.font = `600 ${H * .2}px system-ui, sans-serif`; x.fillText(sub, 256, H * .76); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide })); };

  if(decor.indoor){
    // Group repeating panels by finish to keep draw calls low on phones.
    const batches=new Map(),part=(color,x,y,z,w,h,d,tilt=0)=>{
      if(!batches.has(color))batches.set(color,[]);
      const obj=new THREE.Object3D();
      obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.x=tilt;obj.updateMatrix();
      batches.get(color).push(obj.matrix);
    };
    for(let a=-36;a<444;a+=12){
      const z=a+6,y=(course.base(a)+course.base(a+12))/2;
      const tilt=Math.atan((course.base(a)-course.base(a+12))/12), d=12/Math.cos(tilt)+.18;
      part('#162438',0,y+17,z,66,.45,d,tilt);
      part('#405773',0,y+16,z,65,.62,.35);
      for(const x of [-24,-12,0,12,24]){
        part('#344861',x,y+16.45,z,.22,.48,d,tilt);
        part('#e1faff',x,y+15.55,z,5,.11,.52);
      }
      for(const sign of [-1,1]){
        const accent=sign>0?'#21cbe2':'#ff5987';
        part('#647a95',sign*32,y+6,z,.5,23,d,tilt);
        part('#243850',sign*31.5,y+7,z,.55,19,.5);
        part('#20334c',sign*31.4,y+3,z,.5,5,d,tilt);
        part(accent,sign*31,y+5.7,z,.35,.33,d,tilt);
        part(accent,sign*13,y+15.6,z,.16,.16,d,tilt);
      }
    }
    for(const z of [-35,442])part('#243850',0,course.base(z)+6,z,66,24,.6);
    for(const [color,matrices] of batches){
      const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial({color}),matrices.length);
      matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));all.add(mesh);
    }
    for(const s of [35,113,199,292]){
      const panel=board(s===292?'EAST RUTHERFORD':'PARK AFTER DARK',15,2.4,'#122338','#ffffff',s===292?'FINISH':'NEW JERSEY    /    INDOOR SESSION');
      panel.rotation.y=Math.PI;panel.position.set(0,course.base(s)+13,s);all.add(panel);
    }
  }

  /* lift: towers and chairs up the left side */
  const liftX = s => -(course.half(s) + 9.5), cable = [], towers = []; for (let s = 6; s <= course.finish + 14; s += 56) { const g = place(s, liftX(s)); rod(.2, 9.4, steel, 0, 4.5, 0, g); const pad = rod(.34, 1.9, M('#f06a1f'), 0, .95, 0, g); pad.receiveShadow = true; box(4.6, .24, .34, steel, 0, 9.2, 0, g); towers.push(world(s, liftX(s), ground(s, liftX(s)) + 9.3)); }
  const path = new THREE.CatmullRomCurve3(towers), wire = (o) => { const p = path.getPoints(towers.length * 6).map(v => V(v.x + o, v.y, v.z)); return new THREE.Line(new THREE.BufferGeometry().setFromPoints(p), new THREE.LineBasicMaterial({ color: '#26303f' })); }; all.add(wire(2.1), wire(-2.1));
  const seats = Math.round(path.getLength() / 15), chairParts = [[new THREE.BoxGeometry(.07, 2, .07).translate(0, -1, 0), steel], [new THREE.BoxGeometry(1.7, .1, .5).translate(0, -2.05, 0), dark], [new THREE.BoxGeometry(1.7, .55, .08).translate(0, -1.75, .26), M('#c8372a')]].map(([g, m]) => { const x = new THREE.InstancedMesh(g, m, seats * 2); x.frustumCulled = false; all.add(x); return x; }), dummy = new THREE.Object3D(), spot = V();
  const lut = path.getSpacedPoints(400), along = u => { const f = clamp(u, 0, .9999) * 400, i = f | 0; return spot.copy(lut[i]).lerp(lut[i + 1], f - i); };

  /* park features */
  const sweep = (pts, prof, m) => { // carry a cross-section along a path
    const p = [], q = [], n = prof.length; pts.forEach(o => prof.forEach(([x, y]) => p.push(o.x + x, o.y + y, o.z)));
    for (let i = 1; i < pts.length; i++) for (let j = 0; j < n; j++) { const a = (i - 1) * n + j, b = (i - 1) * n + (j + 1) % n; q.push(a, a + n, b, b, a + n, b + n); }
    for (const o of [0, (pts.length - 1) * n]) for (let j = 1; j < n - 1; j++) q.push(...(o ? [o, o + j + 1, o + j] : [o, o + j, o + j + 1]));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(q); const f = prof.length < 6 ? g.toNonIndexed() : g; f.computeVertexNormals(); const x = new THREE.Mesh(f, m); x.castShadow = true; x.receiveShadow = true; all.add(x); return x; };
  const ribbon = (pts, w, m) => { const p = [], q = []; pts.forEach(([a, b], i) => { p.push(a.x, a.y + .018, a.z, b.x, b.y + .018, b.z); if (i) { const k = i * 2; q.push(k - 2, k, k - 1, k - 1, k, k + 1); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(q); g.computeVertexNormals(); const x = new THREE.Mesh(g, m); x.receiveShadow = true; all.add(x); };
  const dye = M('#3f7fe0', { side: THREE.DoubleSide, transparent: true, opacity: .62 });
  for (const f of course.features) {
    const on = (s, x) => world(s, f.x + x, course.height(s, f.x + x));
    if (f.kind === 'jump') { // blue dye marks the lip and the landing, the way park crews do it
      const w = f.width / 2 - .1, L = f.s + f.lip - .02; ribbon([0, 1, 2, 3, 4, 5, 6].map(i => [on(L - .16, -w + w * i / 3), on(L, -w + w * i / 3)]), 0, dye);
      for (const side of [-w, w]) ribbon(Array.from({ length: 12 }, (_, i) => { const s = f.s + f.lip * (.3 + .69 * i / 11); return [on(s, side - .06), on(s, side + .06)]; }), 0, dye);
      const K = f.s + f.knuckle; ribbon([0, 1, 2, 3, 4, 5, 6].map(i => [on(K - .12, -w + w * i / 3), on(K + .12, -w + w * i / 3)]), 0, dye);
      const sign = place(f.s - 3, f.x + (f.x > 6 ? -1 : 1) * (w + 2.1)); rod(.035, 1.5, steel, 0, .75, 0, sign); const b = board(f.size, .8, .8, '#f28a1c', '#111a2c'); b.position.set(0, 1.55, 0); b.rotation.y = Math.PI; sign.add(b);
    }
    if (f.kind !== 'rail') continue;
    const pts = [], paint = M(f.colour, { shininess: 70, specular: '#667' }); const steps = Math.ceil((f.off - f.on) / .3);
    for (let i = 0; i <= steps; i++) {
      const s = f.s + f.on + (f.off - f.on) * i / steps;
      pts.push(world(s, f.x, course.railY(f, s)));
    }
    if (f.box) { const w = f.w / 2; sweep(pts, [[-w, -.02], [-w, -.3], [w, -.3], [w, -.02]], paint); sweep(pts, [[-w + .03, 0], [-w + .03, -.02], [w - .03, -.02], [w - .03, 0]], M('#e9eef5', { shininess: 90, specular: '#8898aa' })); for (const s of [-1, 1]) sweep(pts, [[s * w - .025, .004], [s * w - .025, -.05], [s * w + .025, -.05], [s * w + .025, .004]], steel); }
    else { const r = f.w / 2; sweep(pts, Array.from({ length: 12 }, (_, i) => [Math.cos(-i * Math.PI / 6) * r, Math.sin(-i * Math.PI / 6) * r - r]), paint); }
    for (let d = f.on + .4; d < f.off; d += 3.1) { const s = f.s + d, top = course.railY(f, s) - (f.box ? .3 : f.w * .7), g = course.height(s, f.x) - .3; for (const x of f.box ? [-f.w * .36, f.w * .36] : [0]) { const p = world(s, f.x + x, (top + g) / 2); box(f.box ? .07 : .1, top - g, f.box ? .07 : .22, steel, p.x, p.y, p.z); } }
  }

  /* resort: start hut, signs, snow guns, fences, finish arch, lodge */
  const house = (g, w, h, d, wall, roof = '#39424f') => { box(w, h, d, wall, 0, h / 2, 0, g); const sh = new THREE.Shape([new THREE.Vector2(-w / 2 - .7, 0), new THREE.Vector2(0, w * .3), new THREE.Vector2(w / 2 + .7, 0)]), r = (t, m, y) => { const e = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: d + 1.4, bevelEnabled: false }), m); e.scale.y = t; e.position.set(0, h + y, -d / 2 - .7); e.castShadow = true; g.add(e); }; r(1, M(roof), 0); r(1.02, snowCap, .22); };
  if(!decor.indoor){ const g = place(-9, 9); house(g, 6, 3, 5, wood); for (const x of [-1.6, 1.6]) box(1.1, 1.1, .1, M('#ffd98a', { emissive: '#ffb84d', emissiveIntensity: .45 }), x, 1.7, 2.55, g); const b = board(decor.title, 5, .8, '#173a8f', '#ffffff'); b.position.set(0, 3.1, 2.6); g.add(b); }
  const sign = (s, x, text, sub, back) => { const g = place(s, x); for (const k of [-.9, .9]) rod(.05, 2.2, wood, k, 1.1, 0, g); const b = board(text, 2.2, 1, back, '#ffffff', sub); b.position.set(0, 1.9, -.07); b.rotation.y = Math.PI; g.add(b); box(2.3, 1.1, .08, wood, 0, 1.9, 0, g); };
for (const o of decor.signs) sign(...o);
  for (const s of decor.guns) { const g = place(s, course.half(s) + 3.2); rod(.07, 2.6, M('#e9b91c'), 0, 1.3, 0, g); const b = rod(.42, .95, M('#e4e8ee'), 0, 2.8, 0, g); b.rotation.set(1.2, 0, .5); }
  const poles = [], netA = []; for (const [a, b, side] of decor.nets) for (let s = a; s < b; s += 4) { const x = side * (course.half(s) + 1.6); poles.push(world(s, x, ground(s, x) + .6)); if (s + 4 < b) { const x2 = side * (course.half(s + 4) + 1.6); netA.push([world(s, x, ground(s, x) + .25), world(s + 4, x2, ground(s + 4, x2) + .25)]); } }
  { const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(.03, .03, 1.5, 6), M('#d6371f'), poles.length); poles.forEach((p, i) => { dummy.position.copy(p); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); }); m.computeBoundingSphere(); all.add(m);
    const [cv, x] = canvas(64, 64); x.strokeStyle = '#f0641e'; x.lineWidth = 5; for (let i = -64; i < 128; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 64, 64); x.moveTo(i + 64, 0); x.lineTo(i, 64); x.stroke(); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; const p = [], u = [], q = []; netA.forEach(([a, b], i) => { p.push(a.x, a.y, a.z, b.x, b.y, b.z, b.x, b.y + .95, b.z, a.x, a.y + .95, a.z); u.push(0, 0, 5, 0, 5, 1, 0, 1); q.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(q); all.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .2, side: THREE.DoubleSide }))); }
  { const s = course.finish, g = place(s, 0); for (const x of [-9, 9]) box(1, 6.4, 1, M('#d6371f'), x, 3, 0, g); const b = board('FINISH', 19, 1.9, '#d6371f', '#ffffff'); b.position.set(0, 6.1, -.55); b.rotation.y = Math.PI; g.add(b); box(19, 1.9, .9, M('#d6371f'), 0, 6.1, 0, g); }
  if(!decor.indoor){ const g = place(course.finish + 98, 2); house(g, 30, 7, 13, wood); const glass = M('#ffdc94', { emissive: '#ffb347', emissiveIntensity: .55 }); for (let i = 0; i < 7; i++) for (const y of [2, 5]) box(2.5, 1.6, .12, glass, -12 + i * 4, y, -6.55, g); box(32, .3, 4, wood, 0, .9, -8.4, g); const b = board(decor.lodge, 9, 1.3, '#1c2433', '#ffffff'); b.position.set(0, 8.4, -7.3); b.rotation.y = Math.PI; g.add(b); const h2 = place(course.finish + 78, -26); house(h2, 11, 4.4, 9, M('#8a2f22')); const h3 = place(course.finish + 84, 31); house(h3, 13, 5, 9, M('#4d5b70')); }
  if(!decor.indoor){ const cols = ['#d6371f', '#1b46d1', '#f2b21d', '#23a36b', '#ffffff', '#1c2433'].map(c => M(c)); for (let i = 0; i < 26; i++) { const s = course.finish + 40 + 44 * R(), x = (R() < .5 ? -1 : 1) * (9 + 20 * R()), g = place(s, x), tall = 1.5 + .35 * R(), c = cols[R() * 6 | 0]; g.rotation.y = R() * 6; const b = new THREE.Mesh(new THREE.CapsuleGeometry(.2, tall * .28, 3, 8), c); b.position.y = tall * .66; b.castShadow = true; const l = new THREE.Mesh(new THREE.CapsuleGeometry(.14, tall * .36, 3, 8), cols[5]); l.position.y = tall * .28; const h = new THREE.Mesh(new THREE.SphereGeometry(.13, 10, 8), cols[R() * 6 | 0]); h.position.y = tall * .95; g.add(b, l, h); } }

  let clock = 0;
  return { group: all, ground, see, dispose() { all.removeFromParent();
    if(decor.indoor)all.traverse(o=>{if(o.isInstancedMesh&&o.material.isMeshBasicMaterial)o.material.dispose();}); all.traverse(o => { o.geometry?.dispose(); o.isInstancedMesh && o.dispose(); }); }, build(from, to, rough) { for (const c of chunks) if (c.a < to && c.a + LONG > from) { if (!rough) c.fine ||= add(chunk(c.a, c.a + LONG, .5, .7)); c.coarse ||= add(chunk(c.a, c.a + LONG, 2.5, 3.2)); } },
    // `back` is how far up the hill behind you the snow has to be there. Only a camera looking back up needs more than a little.
    update(s, dt, back = LONG + 60) {
      clock += dt; let budget = 2; // make new snow a little at a time so nothing stutters
      for (const c of chunks) { const d = c.a - s, near = d > -LONG - 40 && d < 90, seen = d > -back && d < Math.min(900, see + 140);
        if (seen && !c.coarse && budget-- > 0) c.coarse = add(chunk(c.a, c.a + LONG, 2.5, 3.2)); if ((near || d > 0 && d < 170) && !c.fine && budget-- > 0) c.fine = add(chunk(c.a, c.a + LONG, .5, .7));
        if (c.fine) c.fine.visible = near; if (c.coarse) c.coarse.visible = seen && !(near && c.fine); }
      for (let i = 0; i < seats * 2; i++) { const up = i < seats, u = ((i % seats) / seats + (up ? -1 : 1) * clock * .0021 + 9) % 1, p = along(u); dummy.position.set(p.x + (up ? 2.1 : -2.1), p.y, p.z); dummy.rotation.set(0, up ? 0 : Math.PI, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); chairParts.forEach(m => m.setMatrixAt(i, dummy.matrix)); }
      chairParts.forEach(m => m.instanceMatrix.needsUpdate = true);
    } };
  function add(m) { all.add(m); return m; }
}

// Night laps. Keep lights fixed to the hill so the shading moves over the
// riders, including while a replay camera is orbiting or facing uphill.
export function makeNight(scene,light,far){
  const group=new THREE.Group(), haze=scene.background.clone();
  scene.add(group);
  group.visible=false;
  const rng=random(82), points=new Float32Array(3600*3);
  for(let i=0;i<points.length;i++)points[i]=rng();
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(points,3));
  const u={seconds:{value:0},pixels:{value:720}};
  // World-space snowfall in a periodic volume. Only wrap at the faded edges.
  const snow=new THREE.Points(geo,new THREE.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float seconds,pixels;
      varying float alpha;
      void main(){
        float seed=position.y;
        vec3 box=vec3(24.,18.,24.);
        vec3 p=position*box+vec3(.68*seconds+.36*sin(seconds+seed*200.),-(1.1+seed)*seconds,.25*seconds);
        vec3 delta=mod(p-cameraPosition+box*.5,box)-box*.5;
        vec4 v=viewMatrix*vec4(cameraPosition+delta,1.);
        float d=length(delta);
        alpha=smoothstep(.24,.85,d)*(1.-smoothstep(6.,9.,d))*(.32+.65*seed);
        gl_PointSize=clamp(pixels*(.008+.019*seed)/max(.2,-v.z),1.,34.);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying float alpha;
      void main(){
        float a=1.-smoothstep(.12,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(.89,.94,1.,alpha*a);
      }`
  }));
  snow.frustumCulled=false;
  group.add(snow);
  const [c,ctx]=canvas(128,128), halo=ctx.createRadialGradient(64,64,0,64,64,64);
  for(const [stop,color] of [[0,'#fff'],[.03,'#ffffffed'],[.07,'#ffffff80'],[.25,'#ffffff32'],[1,'#ffffff00']])halo.addColorStop(stop,color);
  ctx.fillStyle=halo;ctx.fillRect(0,0,128,128);
  const glow=new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
  const post=new THREE.CylinderGeometry(.075,.13,10,6),metal=new THREE.MeshLambertMaterial({color:0x364050});
  const lamps=Array.from({length:3},()=>{
    const g=new THREE.Group(), pole=new THREE.Mesh(post,metal), bulb=new THREE.PointLight(0xfff2dd,180,32,2);
    const flare=new THREE.Sprite(glow);
    pole.position.y=-5;flare.scale.setScalar(14);
    g.add(pole,bulb,flare);group.add(g);
    return {g,bulb};
  });
  const fill=new THREE.PointLight(0xe1edff,12,10,2);
  group.add(fill);
  return (on,course,cam,see,time,height,quality,steady)=>{
    if(group.visible!==on){
      group.visible=on;far.visible=!on;
      scene.background.copy(haze);if(on)scene.background.setHex(0x101726);
      scene.fog.color.copy(scene.background);scene.fog.near=on?4:90;
      light.sky.intensity=on?.35:2.15;light.sun.intensity=on?.26:2.35;
      light.sun.color.set(on?'#aecbff':'#fff0d6');
    }
    scene.fog.far=on?76:see;
    if(!on)return;
    fill.position.copy(cam.position);fill.position.y+=.4;
    u.seconds.value=time;u.pixels.value=height;
    snow.visible=!course.decor.indoor;
    geo.setDrawRange(0,steady?450:[3600,2000,900][quality]);
    const z=cam.position.z, mid=Math.round((z-22)/34);
    lamps.forEach(({g,bulb},i)=>{
      const n=mid+i-1,s=n*34+22;
      g.visible=!course.decor.indoor&&s>=0&&s<course.finish;
      if(!g.visible)return;
      const x=(n%2?1:-1)*(course.half(s)+.5);
      g.position.set(course.centre(s)+x,course.height(s,x)+9,s);
      bulb.intensity=260*clamp((51-Math.abs(z-s))/16);
    });
  };
}
