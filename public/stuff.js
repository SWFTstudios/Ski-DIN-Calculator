/* What things are made of. Every material is a small repeating patch, worked out here in code, so there is nothing to download. All the patches
   sit in one stacked texture, and each point of a rider's gear says which one it uses, so a whole helmet or boot still draws in one go. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
// name: [layer, size of one patch in metres, how strongly it catches the light, base roughness, metal]
export const STUFF = { plastic: [0, .05, .35, .42, 0], knit: [1, .034, 1.1, .96, 0], leather: [2, .032, .9, .62, 0], nylon: [3, .03, .7, .74, 0], webbing: [4, .018, 1, .8, 0], fleece: [5, .05, 1.2, 1, 0], metal: [6, .04, .4, .3, 1], skin: [7, .026, .5, .56, 0],
  rubber: [8, .03, .8, .85, 0], denim: [9, .022, .9, .95, 0], canvas: [10, .02, .9, .9, 0], hair: [11, .03, 1, .7, 0], shell: [0, .05, .3, .2, 0], print: [3, .03, .4, .6, 0] };
const NAMES = Object.keys(STUFF), N = 256;
export const isStuff = k => k in STUFF, stuffId = k => NAMES.indexOf(k);
// Says what a shape is made of. join() in kit.js keeps it for every point.
export const of = (kind, g) => { g.userData.stuff = kind; return g; };
/* Shapes that don't say are guessed from their colour: the few greys and golds used for metal, near black for rubber and straps. */
const METAL = new Set(['#aeb4b8', '#b9bec2', '#8f969b', '#e2b23c', '#a87a1e', '#9aa3aa', '#d8d6cf']);
export const guess = tone => typeof tone === 'string' && METAL.has(tone) ? 'metal' : typeof tone === 'string' && /^#1[0-9a-f]1[0-9a-f]1[0-9a-f]$/i.test(tone) ? 'rubber' : 'plastic';

/* ---------- the patches ---------- each is a height and a shade, 0 to 1, that repeats without a seam */
const mix = (a, b, t) => a + (b - a) * t, sm = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }, hash = (x, y, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 2246822519); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const noise = (u, v, a, b, s) => { const x = u * a, y = v * b, i = Math.floor(x), j = Math.floor(y), f = sm(x - i), g = sm(y - j), h = (p, q) => hash((p % a + a) % a, (q % b + b) % b, s); return mix(mix(h(i, j), h(i + 1, j), f), mix(h(i, j + 1), h(i + 1, j + 1), f), g); };
const cells = (u, v, n, s) => { const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const I = ((i + p) % n + n) % n, J = ((j + q) % n + n) % n, d = Math.hypot(i + p + hash(I, J, s) - x, j + q + hash(I, J, s + 9) - y); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a; };
const thread = (t, k = 1) => Math.abs(Math.sin(t * Math.PI)) ** k, weave = (u, v, n, over = 1, step = 1) => { const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), up = ((i * step + j) % (over + 1) + over + 1) % (over + 1) < over; return up ? [.45 + .55 * thread(x, .7) * (.75 + .25 * thread(y / 1, .5)), 1] : [.35 + .45 * thread(y, .7), 0]; };
const PATCH = [
  (u, v) => [.5 + .3 * (noise(u, v, 40, 40, 1) - .5) + .25 * (noise(u, v, 90, 90, 2) - .5), 1 - .05 * noise(u, v, 12, 12, 3)],
  (u, v) => { const n = 11, r = 15, x = u * n, c = x - Math.floor(x) - .5, y = v * r + Math.abs(c) * 1.25, f = y - Math.floor(y), leg = 1 - Math.min(1, Math.abs(Math.abs(c) - .25) / .25) ** 2.2, h = leg * (.55 + .45 * Math.sin(f * Math.PI)), fuzz = noise(u, v, 90, 90, 4); return [h * .85 + fuzz * .15, .62 + .38 * h + .08 * (fuzz - .5)]; },
  (u, v) => { const c = cells(u + .02 * noise(u, v, 8, 8, 5), v, 19, 6), k = sm(c / .28); return [k * (.75 + .25 * noise(u, v, 40, 40, 7)), .78 + .22 * k + .1 * (noise(u, v, 6, 6, 8) - .5)]; },
  (u, v) => { const [h] = weave(u, v, 48), g = Math.max(sm(1 - Math.abs(((u * 6) % 1) - .5) * 24), sm(1 - Math.abs(((v * 6) % 1) - .5) * 24)); return [.35 * h + .5 * g + .12 * noise(u, v, 9, 9, 9), .9 + .1 * h - .06 * g]; },
  (u, v) => { const d = thread(v * 14 + Math.abs(((u * 4) % 1) - .5) * 3, .8), h = d * (.7 + .3 * thread(u * 40)); return [h, .68 + .32 * h]; },
  (u, v) => { const a = noise(u, v, 22, 22, 10), b = noise(u + .03 * a, v + .05 * a, 60, 60, 11), c = noise(u, v, 120, 120, 12), h = .45 * a + .35 * b + .2 * c; return [h, .7 + .42 * h]; },
  (u, v) => { const s = noise(u, v, 6, 128, 13) * .6 + noise(u, v, 3, 60, 14) * .4; return [s, .9 + .1 * s]; },
  (u, v) => { const c = cells(u, v, 30, 15), k = sm(c / .3), p = noise(u, v, 70, 70, 16); return [.7 * k + .3 * p, .93 + .07 * k]; },
  (u, v) => { const n = 12, x = u * n + (Math.floor(v * n) % 2) * .5, d = Math.hypot(((x % 1) + 1) % 1 - .5, ((v * n) % 1) - .5); return [sm((.42 - d) / .16) * .8 + .2 * noise(u, v, 60, 60, 17), .86 + .14 * noise(u, v, 30, 30, 18)]; },
  (u, v) => { const n = 36, t = ((u + v) * n % 1 + 1) % 1, h = thread(t, .8), slub = noise(u, v, 90, 8, 19); return [h * (.8 + .2 * thread(v * n * 2)), .66 + .3 * h + .22 * (slub - .5)]; },
  (u, v) => { const [h, up] = weave(u, v, 22); return [h, .74 + .2 * h + .06 * up + .1 * (noise(u, v, 44, 6, 20) - .5)]; },
  (u, v) => { const w = u + .04 * Math.sin(v * Math.PI * 4) + .03 * noise(u, v, 5, 5, 21), s = noise(w, v, 70, 5, 22) * .6 + noise(w, v, 128, 9, 23) * .4; return [s, .55 + .7 * s]; },
  // cloth that has been worn: soft creases that cross each other, seen from much further off than the weave
  (u, v) => { const r = (a, s) => 1 - Math.abs(noise(u + .05 * noise(u, v, 4, 4, s + 50), v + .05 * noise(u, v, 4, 4, s + 60), a, a, s) * 2 - 1), h = .5 * r(5, 24) ** 2 + .32 * r(10, 25) ** 2 + .18 * r(21, 26) ** 2; return [h * .8, .9 + .16 * h - .08 * noise(u, v, 3, 3, 27)]; }
];
export const CREASED = 12;
let made; // built the first time something is drawn
export function patches() {
  if (made) return made; const px = new Uint8Array(N * N * 4 * PATCH.length), H = new Float32Array(N * N), C = new Float32Array(N * N);
  PATCH.forEach((f, k) => { for (let j = 0, i = 0; j < N; j++) for (let x = 0; x < N; x++, i++) [H[i], C[i]] = f((x + .5) / N, (j + .5) / N);
    for (let j = 0, i = 0; j < N; j++) for (let x = 0; x < N; x++, i++) { const at = (p, q) => H[(q + N) % N * N + (p + N) % N], o = (k * N * N + i) * 4; px[o] = Math.max(0, Math.min(255, 128 + (at(x - 1, j) - at(x + 1, j)) * 170)); px[o + 1] = Math.max(0, Math.min(255, 128 + (at(x, j - 1) - at(x, j + 1)) * 170)); px[o + 2] = Math.max(0, Math.min(255, C[i] * 200)); px[o + 3] = H[i] * 255; } });
  made = new THREE.DataArrayTexture(px, N, N, PATCH.length); made.wrapS = made.wrapT = THREE.RepeatWrapping; made.magFilter = THREE.LinearFilter; made.minFilter = THREE.LinearMipmapLinearFilter; made.generateMipmaps = true; made.anisotropy = 1; made.needsUpdate = true; return made;
}
/* Shader: lays a patch on a surface from whichever side it faces most, so nothing needs unwrapping. `p` is in metres on the resting shape. */
export const LAY = `uniform highp sampler2DArray patches;
vec4 lay(float layer,float size,vec3 p,vec3 n,out vec2 ux,out vec2 uy){ vec3 a=abs(n),dx=dFdx(p)/size,dy=dFdy(p)/size;vec2 at;
  if(a.x>a.y&&a.x>a.z){at=p.zy;ux=dx.zy;uy=dy.zy;}else if(a.y>a.z){at=p.xz;ux=dx.xz;uy=dy.xz;}else{at=p.xy;ux=dx.xy;uy=dy.xy;}
  return max(dot(ux,ux),dot(uy,uy))>.04?textureLod(patches,vec3(.5,.5,layer),8.):textureGrad(patches,vec3(at/size,layer),ux,uy); }
vec3 press(vec3 N,vec2 t,vec2 ux,vec2 uy){ vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),a=cross(py,N),b=cross(N,px);vec3 S=a*ux.x+b*uy.x,T=a*ux.y+b*uy.y;float d=max(dot(S,S),dot(T,T));return d<=0.?N:normalize((S*t.x+T*t.y)*inversesqrt(d)+N); }
`;
/* Smooth things show the hill around them: snow below, sky above, taken from the light that is really there, so it goes dark at night. */
const SHINE = `#include <lights_fragment_maps>
#if NUM_HEMI_LIGHTS > 0
{ vec3 r=reflect(-geometryViewDir,normal),up=hemisphereLights[0].direction;float h=dot(r,up),k=smoothstep(-.12-material.roughness*.6,.12+material.roughness*.6,h);
  radiance+=mix(hemisphereLights[0].groundColor*.95,hemisphereLights[0].skyColor*mix(1.15,.5,clamp(h,0.,1.)),k)*mix(1.,.3,material.roughness)*(1.-.45*exp(-h*h*90.)*(1.-material.roughness))*RECIPROCAL_PI*(2.+2.4*metalnessFactor); }
#endif`;
export const shine = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', SHINE); };
const table = i => `float[${NAMES.length}](${NAMES.map(k => STUFF[k][i].toFixed(4)).join(',')})`;

/* The one material for hard and soft gear. Colours come from the points; `more` can add to the shader. */
export function gear({ side = THREE.FrontSide, more, key = '' } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side });
  m.onBeforeCompile = s => { s.uniforms.patches = { value: patches() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float stuff;varying vec3 vAt,vOut;flat varying float vStuff;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt=position;vOut=normal;vStuff=stuff;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt,vOut;flat varying float vStuff;').replace('#include <color_fragment>', `#include <color_fragment>
int k_=int(vStuff+.5);vec2 ux_,uy_;vec4 laid=lay(${table(0)}[k_],${table(1)}[k_],vAt,vOut,ux_,uy_);diffuseColor.rgb*=laid.b*1.275;`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=clamp(${table(3)}[k_]+(.5-laid.a)*.22,.08,1.);`).replace('#include <metalnessmap_fragment>', `float metalnessFactor=${table(4)}[k_];`)
      .replace('#include <normal_fragment_maps>', `normal=press(normal,(laid.rg*255.-128.)/127.*${table(2)}[k_]*(gl_FrontFacing?1.:-1.),ux_,uy_);`)
      .replace('#include <normal_pars_fragment>', '#include <normal_pars_fragment>\n' + LAY); shine(s); more?.(s); };
  m.customProgramCacheKey = () => 'gear' + key; return m;
}
