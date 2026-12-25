/* The riders' faces: six real head shapes on one mesh, one skin picture that takes any skin tone, and hair and beards grown in layers.
   tools/face/build.py makes the files, from MakeHuman's free (CC0) head. Sizes are in body heights, in the same space as kit.js. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { LAY, shine } from './stuff.js';
export const PEOPLE = ['one', 'two', 'three', 'four', 'five', 'six'];
let mesh = null, picture = null;
export function unpackFace(buffer) {
  const n = new DataView(buffer).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, n))), T = { int16: Int16Array, uint16: Uint16Array, uint8: Uint8Array }, a = {};
  for (const [k, [at, size, type]] of Object.entries(h.parts)) a[k] = new T[type](buffer, 4 + n + at, size); return mesh = { ...h, ...a };
}
export async function fetchFace(base = '/cloth/') {
  const get = async (f, as) => { const r = await fetch(base + f); if (!r.ok) throw Error('No ' + f); return r[as](); };
  if (!picture) { const img = await createImageBitmap(await get('face.webp', 'blob'), { imageOrientation: 'flipY' }); picture = new THREE.Texture(img); picture.flipY = false; picture.colorSpace = THREE.NoColorSpace; picture.generateMipmaps = true; picture.minFilter = THREE.LinearMipmapLinearFilter; picture.anisotropy = 8; picture.needsUpdate = true; }
  if (!mesh) unpackFace(await get('face.cloth', 'arrayBuffer'));
}
export const faceReady = () => !!mesh;

/* One face, H tall. `inside(p)` moves a point in under the hat, goggles or neck tube. Returns the skin, and the hair and beard if there are any. */
export function makeFace(H, look, inside, { hair, beard, lite, hidden } = {}) {
  const n = mesh.count, who = Math.max(0, PEOPLE.indexOf(look.head)), S = mesh.shapes.subarray(who * n * 3, who * n * 3 + n * 3), pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), wear = mesh.wear, p = [0, 0, 0], under = new Uint8Array(n), seen = [];
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) p[k] = S[i * 3 + k] * mesh.scale; inside(p); under[i] = hidden?.(p) ? 1 : 0; pos[i * 3] = p[0] * H; pos[i * 3 + 1] = p[1] * H; pos[i * 3 + 2] = p[2] * H; uv[i * 2] = mesh.uv[i * 2] / 65535 * 2; uv[i * 2 + 1] = mesh.uv[i * 2 + 1] / 65535 * 2; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('wear', new THREE.BufferAttribute(wear, 3, true)); g.setIndex(new THREE.BufferAttribute(mesh.index, 1)); g.computeVertexNormals();
  for (let i = 0; i < mesh.index.length; i += 3) { const [a, b, c] = mesh.index.subarray(i, i + 3); if (!(under[a] && under[b] && under[c])) seen.push(a, b, c); } // what is `hidden` under the hat, goggles or neck tube is never drawn
  { const N = g.attributes.normal, at = new Map(), v = [0, 1, 2]; // the seam at the back shares its normals, so it doesn't show
    for (let i = 0; i < n; i++) { const k = S[i * 3] + ',' + S[i * 3 + 1] + ',' + S[i * 3 + 2], j = at.get(k); if (j === undefined) at.set(k, i); else { const s = v.map(q => N.array[i * 3 + q] + N.array[j * 3 + q]), l = Math.hypot(...s) || 1; for (const q of v) N.array[i * 3 + q] = N.array[j * 3 + q] = s[q] / l; } } }
  g.setIndex(seen);
  const grow = (slot, long, L) => { // the same skin again, L times, each a little further out
    const pick = [], idx = [], to = new Map(), I = mesh.index; for (let i = 0; i < I.length; i += 3) if (pos[I[i] * 3 + 1] < .036 * H && wear[I[i] * 3 + slot] + wear[I[i + 1] * 3 + slot] + wear[I[i + 2] * 3 + slot] > 60) for (let k = 0; k < 3; k++) { let q = to.get(I[i + k]); if (q === undefined) { to.set(I[i + k], q = pick.length); pick.push(I[i + k]); } idx.push(q); }
    const m = pick.length, P = new Float32Array(m * L * 3), N = new Float32Array(m * L * 3), W = new Float32Array(m * L * 3), U = new Float32Array(m * L * 2), all = [], nor = g.attributes.normal.array;
    for (let l = 0; l < L; l++) { const t = (l + .3) / L; pick.forEach((i, k) => { const o = l * m + k, w = wear[i * 3 + slot] / 255, d = t * long * H * (.35 + .65 * w); for (let q = 0; q < 3; q++) { P[o * 3 + q] = pos[i * 3 + q] + nor[i * 3 + q] * d - (q === 1 ? d * t * (slot === 1 ? .55 : .15) : 0); N[o * 3 + q] = nor[i * 3 + q]; } W[o * 3] = t; W[o * 3 + 1] = w; W[o * 3 + 2] = wear[i * 3] / 255; U[o * 2] = uv[i * 2]; U[o * 2 + 1] = uv[i * 2 + 1]; }); for (const i of idx) all.push(i + l * m); }
    const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.BufferAttribute(P, 3)); f.setAttribute('normal', new THREE.BufferAttribute(N, 3)); f.setAttribute('wear', new THREE.BufferAttribute(W, 3)); f.setAttribute('uv', new THREE.BufferAttribute(U, 2)); f.setIndex(all); return f; };
  return { skin: g, hair: hair && grow(2, .0075, lite ? 3 : 6), beard: beard && grow(1, .0145, lite ? 4 : 8) };
}

export function skinOf(look) {
  const m = new THREE.MeshStandardMaterial({ color: look.skin, roughness: 1, metalness: 0 }), who = PEOPLE.indexOf(look.head), u = { stubble: { value: look.face === 'beard' ? .9 : who < 3 ? .5 : 0 }, hairs: { value: new THREE.Color(look.hair || '#2a1d16') } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u, { face: { value: picture } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 wear;varying float vOpen;varying vec2 vFace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOpen=wear.x;vFace=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vOpen;varying vec2 vFace;uniform sampler2D face;uniform float stubble;uniform vec3 hairs;')
      .replace('#include <color_fragment>', `#include <color_fragment>
vec2 fx=dFdx(vFace),fy=dFdy(vFace),half_=vec2(.5,1.);float u_=clamp(fract(vFace.x),.002,.998);vec3 tint_=textureGrad(face,vec2(u_*.5,vFace.y),fx*half_,fy*half_).rgb*2.;
vec2 at_=vec2(.5+u_*.5,vFace.y);vec3 more_=textureGrad(face,at_,fx*half_,fy*half_).rgb;
diffuseColor.rgb*=pow(tint_,vec3(1.25));diffuseColor.rgb=mix(diffuseColor.rgb,hairs,more_.b*stubble*.62);
float open_=smoothstep(.0,.8,vOpen);diffuseColor.rgb*=mix(vec3(.34,.2,.17),vec3(1.),open_);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(.98-more_.g*.86,.26,.9);')
      .replace('#include <normal_fragment_maps>', `{ vec2 e_=vec2(1./1024.,1./512.);float h0=more_.r,hx=textureGrad(face,at_+vec2(e_.x,0.),fx*half_,fy*half_).r-h0,hy=textureGrad(face,at_+vec2(0.,e_.y),fx*half_,fy*half_).r-h0;
normal=press(normal,vec2(-hx,-hy)*2.6,fx,fy); }`)
      .replace('#include <normal_pars_fragment>', '#include <normal_pars_fragment>\n' + LAY.slice(LAY.indexOf('vec3 press')))
      // Light goes a little way into skin and comes out red, which softens the edge of every shadow
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{ float w_=dot(normalize(vNormal),directionalLights[0].direction);reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*vec3(.11,.03,.015)*smoothstep(-.35,.05,w_)*(1.-smoothstep(.05,.6,w_)); }
#endif`); shine(s); };
  m.customProgramCacheKey = () => 'skin'; return m;
}
/* Hair is many thin layers with holes in them: each strand is a dot that gets smaller toward its tip. */
export function furOf(tone, curl = 0) {
  const m = new THREE.MeshStandardMaterial({ color: tone, roughness: .75, metalness: 0, side: THREE.DoubleSide }); m.defines = { ...m.defines, CURL: curl.toFixed(2) };
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 wear;varying vec3 vWear;varying vec2 vFace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWear=wear;vFace=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWear;varying vec2 vFace;').replace('#include <color_fragment>', `#include <color_fragment>
{ vec2 q=vFace*vec2(230.,118.);float t=vWear.x;q+=vec2(sin(q.y*.55+floor(q.x*.2)*1.7+t*3.)*(.5+CURL*1.6),t*(1.6-CURL)+cos(q.x*.4)*CURL);vec2 i=floor(q),f=fract(q)-.5;float r=fract(sin(dot(i,vec2(12.98,78.23)))*43758.5),far=smoothstep(.35,1.1,max(fwidth(vFace.x)*230.,fwidth(vFace.y)*118.));
  f+=(vec2(r,fract(r*17.3))-.5)*.5;float keep=mix(step(length(f),.62*(1.-t*.72)*smoothstep(0.,.35,vWear.y)*(.65+.5*r)),step(t*.9+.05,vWear.y*(.75+.25*r)),far);if(keep<.5)discard;
  diffuseColor.rgb*=mix(.32,1.25,t)*(.7+.6*r)*mix(.6,1.,vWear.z); }`); shine(s); };
  m.customProgramCacheKey = () => 'fur'; return m;
}
