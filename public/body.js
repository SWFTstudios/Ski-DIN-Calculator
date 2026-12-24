/* The rider's body as one smooth surface. It is sculpted once from rounded shapes in a relaxed A-pose, then bent by bones.
   Units are metres for a rider of height H and build g (1 is average). +x is the rider's left, +z is the way the chest faces.
   The middle of the hips is the origin. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
export const BONES = ['pelvis', 'chest', 'thighL', 'thighR', 'shinL', 'shinR', 'upperL', 'upperR', 'foreL', 'foreR'];
export const REGIONS = ['core', 'shoulders', 'arms', 'hips', 'thighs', 'knees', 'shins', 'neck'];
const SPLAY = .17, ARM = .85; // how far the legs and arms stand away from the body in the sculpting pose
const cache = new Map();

export function sculpt(H, g, L, R) {
  const key = [H, g].map(n => n.toFixed(2)).join(); if (cache.has(key)) return cache.get(key);
  const w = Math.sqrt(g), sh = R.sh * 1.12, limb = (x, y, a, l) => ({ x, y, dx: Math.sin(a), dy: -Math.cos(a), l });
  const thigh = limb(R.hipW, 0, SPLAY, L.thigh), shin = limb(thigh.x + thigh.dx * thigh.l, thigh.y + thigh.dy * thigh.l, SPLAY, L.shin), upper = limb(sh, L.torso * .86, ARM, L.up), fore = limb(upper.x + upper.dx * upper.l, upper.y + upper.dy * upper.l, ARM, L.fore);
  const on = (b, x, y) => ((x - b.x) * b.dx + (y - b.y) * b.dy) / b.l; // how far along a limb, 0 at the top joint
  // A limb with a radius that changes along it: r is a list of [where, thickness]
  const cone = (b, x, y, z, r, ox = 0, oz = 0) => { const t = clamp(on(b, x, y), r[0][0], r.at(-1)[0]); let i = 1; while (i < r.length - 1 && t > r[i][0]) i++; const k = clamp((t - r[i - 1][0]) / (r[i][0] - r[i - 1][0])), q = mix(r[i - 1][1], r[i][1], k * k * (3 - 2 * k)) * H; return Math.hypot(x - b.x - b.dx * b.l * t - ox * H, y - b.y - b.dy * b.l * t, z - oz * H) - q; };
  const egg = (x, y, z, cx, cy, cz, a, b, c) => { const p = (x - cx * H) / (a * H), q = (y - cy * H) / (b * H), r = (z - cz * H) / (c * H), l = Math.hypot(p, q, r); return (l - 1) * Math.min(a, b, c) * H * (l > 1 ? 1 : .9); };
  const T = L.torso / H, hem = -.1; // the jacket ends at mid seat
  const field = (x0, y, z) => {
    const x = Math.abs(x0), h = y / H;
    // pelvis, glutes and legs
    let legs = egg(x, y, z, 0, .012, -.004, .094 * w, .07, .068 * g);
    legs = smin(legs, egg(x, y, z, .044 * w, -.034, -.042 * g, .054 * w, .058, .05 * g), .05 * H);
    let leg = cone(thigh, x, y, z, [[0, .062 * g], [.35, .063 * g], [.8, .058 * w], [1, .057 * w]], 0, .002);
    leg = smin(leg, cone(shin, x, y, z, [[0, .057 * w], [.28, .058 * w], [.62, .058 * w], [.86, .063], [1.06, .06]], 0, -.004), .02 * H);
    legs = smin(legs, leg, .035 * H) - .006 * H;
    // loose cloth gathers behind the knee and over the boot
    const t = on(thigh, x, y), u = on(shin, x, y); legs -= .0022 * H * Math.sin(h * 150 + z / H * 34 + Math.sin(x / H * 40)) * ease(.8, 1, t) * ease(.4, .05, u) + .0045 * H * Math.sin(u * 40 + z / H * 16 + x / H * 9) * ease(.62, .82, u);
    legs = Math.max(legs, (u - 1.07) * shin.l);
    // waist, ribs, shoulders, neck
    let top = egg(x, y, z, 0, T * .3, .002, .094 * w, .11, .072 * g);
    top = smin(top, egg(x, y, z, 0, T * .66, -.002, .102 * w, .108, .077 * w), .06 * H);
    top = smin(top, egg(x, y, z, .046 * w, T * .74, .026, .052, .05, .042), .04 * H);        // chest
    top = smin(top, egg(x, y, z, .05 * w, T * .8, -.032, .05, .062, .036), .04 * H);          // shoulder blades
    top = smin(top, egg(x, y, z, sh / H * .5, T * .97, -.008, .066, .024, .034), .045 * H); // slope of the neck into the shoulder
    top = smin(top, egg(x, y, z, 0, -.045, -.01, .122 * w, .125, .1 * g), .06 * H);           // jacket over the hips
    let arm = cone(upper, x, y, z, [[0, .049 * w], [.35, .047 * w], [1, .043 * w]]);
    arm = smin(arm, cone(fore, x, y, z, [[0, .043 * w], [.3, .043 * w], [.8, .041], [1, .034]]), .02 * H);
    arm = Math.max(arm, (on(fore, x, y) - .96) * fore.l); // open at the wrist
    top = smin(top, arm, .028 * H) - .01 * H;
    const e = on(fore, x, y); top -= .002 * H * (Math.sin((x + y) / H * 150) * ease(.7, 1, on(upper, x, y)) * ease(.45, .1, e) + 1.6 * Math.sin(e * 30 + z / H * 20) * ease(.6, .8, e) * ease(sh * 1.2, sh * 1.6, x) + Math.sin(h * 130 + x / H * 40) * ease(.13, .05, h) * ease(-.03, .02, h));
    top = Math.max(top, hem * H - y);
    const neck = Math.max(egg(x, y, z, 0, T + .03, .004, .047, .055, .05), -(y - T * .9 * H));
    return [Math.min(top, neck), legs, neck < top];
  };
  /* Surface nets: find the cells the surface passes through, put one point in each, and join neighbours. */
  const s = .0145 * H, lo = [-.41 * H, -.53 * H, -.165 * H * Math.max(1, g)], N = [Math.ceil(.82 * H / s), Math.ceil((L.torso + .6 * H) / s), Math.ceil(.33 * H * Math.max(1, g) / s)], id = (i, j, k) => i + (N[0] + 1) * (j + (N[1] + 1) * k);
  const D = new Float32Array((N[0] + 1) * (N[1] + 1) * (N[2] + 1));
  for (let k = 0; k <= N[2]; k++) for (let j = 0; j <= N[1]; j++) for (let i = 0; i <= N[0]; i++) { const [a, b] = field(lo[0] + i * s, lo[1] + j * s, lo[2] + k * s); D[id(i, j, k)] = Math.min(a, b); }
  const P = [], cell = new Int32Array(D.length).fill(-1), quads = [], corner = []; for (let c = 0; c < 8; c++) corner.push([c & 1, c >> 1 & 1, c >> 2]);
  for (let k = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) {
    const v = corner.map(([a, b, c]) => D[id(i + a, j + b, k + c)]); let n = 0, m = [0, 0, 0]; if (v.every(d => d < 0) || v.every(d => d >= 0)) continue;
    for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b) && v[a] < 0 !== v[a | b] < 0) { const t = v[a] / (v[a] - v[a | b]); corner[a].forEach((q, x) => m[x] += q + (corner[a | b][x] - q) * t); n++; }
    cell[id(i, j, k)] = P.length; P.push([lo[0] + (i + m[0] / n) * s, lo[1] + (j + m[1] / n) * s, lo[2] + (k + m[2] / n) * s]);
  }
  for (let k = 1; k < N[2]; k++) for (let j = 1; j < N[1]; j++) for (let i = 1; i < N[0]; i++) { const d = D[id(i, j, k)] < 0;
    for (const [e, a, b] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]]]) { if (D[id(i + e[0], j + e[1], k + e[2])] < 0 === d) continue;
      const q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([m, n]) => cell[id(i - a[0] * m - b[0] * n, j - a[1] * m - b[1] * n, k - a[2] * m - b[2] * n)]); quads.push(d ? q : q.reverse()); } }
  const pos = [], nor = [], si = [], sw = [], col = [], part = [], cloth = [], wear = [];
  for (const [x, y, z] of P) {
    const e = s * .7, f = (a, b, c) => { const q = field(a, b, c); return Math.min(q[0], q[1]); }, nx = f(x + e, y, z) - f(x - e, y, z), ny = f(x, y + e, z) - f(x, y - e, z), nz = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(nx, ny, nz) || 1;
    pos.push(x, y, z); nor.push(nx / l, ny / l, nz / l);
    const ax = Math.abs(x), right = x < 0 ? 1 : 0, [a, b, isNeck] = field(x, y, z), isTop = a < b, h = y / H, _ = cloth.push(clamp((h - hem - .008) / .016, -1, 1)), t = on(thigh, ax, y), u = on(shin, ax, y), v = on(upper, ax, y), q = on(fore, ax, y), W = new Float32Array(10);
    const off = Math.abs((ax - upper.x) * upper.dy - (y - upper.y) * upper.dx), arm = isTop ? ease(-.12, .26, v) * ease(.1 * H, .07 * H, off) * ease(sh * .5, sh * .92, ax) : 0, elbow = ease(-.17, .17, q);
    const leg = mix(ease(.03, .34, t) * ease(.012, -.05, h), ease(.1, .48, t) * ease(-.045, -.115, h), ease(.01 * H, -.05 * H, z)), // the seat stays with the pelvis
      knee = ease(-.16, .16, u), bend = ease(-.02, .62 * T, h);
    W[6 + right] = arm * (1 - elbow); W[8 + right] = arm * elbow; const rest = 1 - arm; W[2 + right] = rest * leg * (1 - knee); W[4 + right] = rest * leg * knee; W[1] = rest * (1 - leg) * bend; W[0] = rest * (1 - leg) * (1 - bend);
    // seen from between the legs, both thighs share the middle
    if (!isTop && ax < .014 * H) { const m = W[2 + right] * .5 * (1 - ax / (.014 * H)); W[2 + right] -= m; W[3 - right] += m; }
    const best = [...W.keys()].sort((m, n) => W[n] - W[m]).slice(0, 4), sum = best.reduce((n, i) => n + W[i], 0) || 1; si.push(...best); sw.push(...best.map(i => W[i] / sum));
    // Where the point is on its garment: how far down the leg or arm (0 to 2), and which way it faces round that limb. The material draws pockets, seams and folds from this.
    const legSide = (ax - thigh.x - thigh.dx * thigh.l * t) / (.066 * H), down = isTop ? (arm > .3 ? clamp(v) + clamp(q, 0, 1.1) : 0) : clamp(t) + clamp(u, 0, 1.1); wear.push(down, isTop ? x / H : legSide, isTop ? arm : z / (.066 * H));
    part.push(isNeck ? 7 : isTop ? (arm > .72 ? 2 : h > T * .62 ? 1 : h > .045 ? 0 : 3) : u > .22 ? 6 : t > .74 ? 5 : t > .24 && h < -.07 ? 4 : 3);
    const seam = isTop ? (h < hem + .014 ? .84 : 1) * (q > .84 && arm > .7 ? .86 : 1) : (u > 1.03 ? .8 : 1) * mix(1, .7, ease(-.03, -.09, h) * ease(.03 * H, 0, ax)), under = .88 + .12 * clamp(ny / l + 1); col.push(seam * under, seam * under, seam * under);
  }
  // Triangles are grouped by body part so one part can light up on its own. `cloth` is above 0 on the jacket and below 0 on the
  // pants, which lets the material draw the hem as a clean line instead of following the triangles.
  const groups = new Map();
  for (const q of quads) for (const tri of [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]) { const k = part[tri[0]]; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(...tri); }
  const geo = new THREE.BufferGeometry(), idx = [], kinds = []; geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('cloth', new THREE.Float32BufferAttribute(cloth, 1)); geo.setAttribute('wear', new THREE.Float32BufferAttribute(wear, 3)); geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  for (const [k, list] of groups) { geo.addGroup(idx.length, list.length, kinds.length); for (const i of list) idx.push(i); kinds.push(REGIONS[k]); }
  geo.setIndex(idx);
  // Where each bone sits in the sculpting pose. A bone's own -Y runs down the limb.
  const at = (b, s) => new THREE.Matrix4().makeRotationZ(s * (b === thigh || b === shin ? SPLAY : ARM)).setPosition(s * b.x, b.y, 0), I = () => new THREE.Matrix4();
  const bind = [I(), I(), at(thigh, 1), at(thigh, -1), at(shin, 1), at(shin, -1), at(upper, 1), at(upper, -1), at(fore, 1), at(fore, -1)];
  const made = { geo, kinds, bind }; cache.set(key, made); if (cache.size > 12) { const first = cache.keys().next().value; cache.delete(first); }
  return made;
}

/* What the clothes are made of. Everything is worked out per pixel from the sculpting pose, so folds, seams and prints stay put when the rider moves.
   cut: 0 shell, 1 hoodie, 2 puffer, 3 knit. print: 0 plain, 1 camo. `air` is the wind in the cloth: how hard it flaps, which way it trails, and the time. */
const CUTS = { shell: 0, hoodie: 1, puffer: 2, knit: 3 };
const CLOTH = `uniform vec3 jacket,pants,second;uniform float cut,camo,tall,within;varying float vCloth;varying vec3 vWear,vRest;
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float band(float d,float w){return 1.-smoothstep(w*.5,w,abs(d));}
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float lineAt=0.,tone=1.;
// How high the cloth stands off the body, in body heights. Sets the darker lines of seams and zips on the way.
float drape(){
  vec3 p=vRest;float side=clamp(p.x*16.,-1.,1.),y=0.;lineAt=0.;tone=1.;
  if(vCloth<0.){
    float d=vWear.x,out_=vWear.y,front=vWear.z,rag=n3(p*vec3(26.,15.,26.)+side*9.);
    float knee=exp(-pow((d-1.02)*4.,2.)),stack=smoothstep(1.55,1.9,d);
    y+=(n3(vec3(p.x*34.,p.y*13.+p.x*18.*side,p.z*34.))-.5)*.011;                                 // long soft folds down the leg
    y+=knee*(.5+.5*sin((p.y+abs(front)*.012)*230.+rag*7.))*.0042*(1.2-front*.6);       // creases round the knee
    y+=stack*(.5+.5*sin(d*46.+rag*6.+front*1.2))*.0062;                                            // cuffs stacking on the boot
    vec2 q=vec2(front*.95,(d-.62)*3.5);float edge=box(q,vec2(.62,.62),.12),pocket=step(.25,out_);  // cargo pocket on the outside of the thigh
    y+=pocket*(1.-smoothstep(-.05,.03,edge))*.0045;float flap=box(q-vec2(0.,-.42),vec2(.66,.2),.06);y+=pocket*(1.-smoothstep(-.03,.03,flap))*.003;
    lineAt=max(lineAt,pocket*max(band(edge,.05),band(flap,.05)*.8));
    lineAt=max(lineAt,band(front+.1,.045)*step(.3,out_)*.5*step(.95,d));                            // side seam
    lineAt=max(lineAt,step(.35,front)*max(band(d-.86-.05*out_*out_,.012),band(d-1.24+.05*out_*out_,.012))*.6); // knee panel
    tone*=1.-.13*step(.35,front)*step(.86+.05*out_*out_,d)*step(d,1.24-.05*out_*out_);
    lineAt=max(lineAt,band(d-1.99,.02)*.55);
  } else {
    float arm=vWear.z,d=vWear.x,mid=abs(p.x),f=step(0.,p.z);
    float soft=n3(vec3(p.x*30.,p.y*16.,p.z*30.)+4.),hang=1.-smoothstep(.06,.2,p.y);
    if(cut>1.5&&cut<2.5){                                                                          // puffer: fat baffles with a tight stitch between
      float along=arm>.5?d*4.2:p.y*21.+n3(p*30.)*.12,k=abs(fract(along)-.5)*2.;y+=(1.-k*k*k)*.0125+(soft-.5)*.004;lineAt=max(lineAt,smoothstep(.86,1.,k)*.75);
    } else if(cut>2.5){ float rib=sin((arm>.5?vWear.x*150.:p.y*560.))*sin(atan(p.x,p.z)*110.);y+=rib*.0006+(soft-.5)*.009; }
    else { float pull=n3(vec3(p.x*15.+p.y*20.*side,p.y*10.,p.z*20.)); y+=(soft-.5)*mix(.012,.014,cut)+pull*pull*mix(.02,.017,cut); }
    y+=arm*smoothstep(1.5,1.8,d)*(.5+.5*sin(d*44.+soft*6.))*.0045;                                   // sleeves bunch above the mitt
    y+=arm*exp(-pow((d-1.)*5.,2.))*(.5+.5*sin(d*60.+soft*8.))*.0035;                                  // and at the elbow
    y+=(1.-arm)*hang*(.5+.5*sin(p.x*90.+soft*7.))*.0028;
    float body_=1.-smoothstep(.1,.4,arm);
    if(cut<.5||cut>1.5&&cut<2.5) lineAt=max(lineAt,body_*f*band(p.x,.006));                          // centre zip
    if(cut<.5){ lineAt=max(lineAt,body_*f*band(mid-.052-(p.y-.15)*.12,.005)*step(.09,p.y)*step(p.y,.225)); // chest zips
      lineAt=max(lineAt,body_*(1.-f)*band(p.y-.225+mid*.25,.005)*.6);lineAt=max(lineAt,body_*f*band(mid-.07-(.02-p.y)*.35,.005)*step(-.045,p.y)*step(p.y,.03)); }
    if(cut>.5&&cut<1.5){ vec2 q=vec2(p.x,p.y+.018);float k=max(mid*.72+max(q.y,0.)*.75-.071,abs(q.y)-.047);y+=body_*f*(1.-smoothstep(-.004,.002,k))*.0045;lineAt=max(lineAt,body_*f*band(k,.004)*.8); // kangaroo pocket
      float cord=band(mid-.02-.012*sin(p.y*30.),.0045)*step(.165,p.y)*step(p.y,.27);y+=body_*f*cord*.004;tone*=1.+body_*f*cord*1.4; }
    if(cut>.5&&cut<1.5||cut>2.5){ float rib=smoothstep(.0,.004,-.078-p.y)+arm*smoothstep(1.86,1.88,d);y+=rib*sin(atan(p.x,p.z+.001)*90.)*.0007;tone*=1.-.12*min(rib,1.); }
    else lineAt=max(lineAt,band(p.y+.088,.004)*.5);
  }
  return y;
}
vec3 woodland(vec3 c){ // four tones, soft edged blobs
  vec3 p=vRest*vec3(17.,12.,17.);p+=n3(p*2.1)*.9;float a=n3(p),b=n3(p*1.25+7.3),d=n3(p*1.7+19.);
  vec3 o=c;o=mix(o,c*vec3(1.42,1.4,1.36),smoothstep(.56,.585,b));o=mix(o,c*vec3(.56,.58,.52),smoothstep(.55,.575,a));o=mix(o,c*vec3(.2,.21,.2),smoothstep(.66,.685,d));return o; }`;
export function clothe(look, skin, region, air, within) {
  const bare = region === 'neck', m = new THREE.MeshPhongMaterial({ color: bare ? skin : '#ffffff', vertexColors: true, specular: '#10141c', shininess: look.cut === 'puffer' ? 26 : 8 });
  if (bare) return m;
  const u = { jacket: { value: new THREE.Color(look.jacket) }, pants: { value: new THREE.Color(look.pants) }, second: { value: new THREE.Color(look.second || look.jacket) }, cut: { value: CUTS[look.cut] || 0 }, camo: { value: look.print === 'camo' ? 1 : 0 }, tall: { value: look.H }, air, within };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float cloth;attribute vec3 wear;uniform vec4 air;uniform float tall;varying float vCloth;varying vec3 vWear,vRest;').replace('#include <begin_vertex>', `#include <begin_vertex>
vCloth=cloth;vWear=wear;vRest=position/tall;`).replace('#include <skinning_vertex>', `#include <skinning_vertex>
{ // loose cloth flaps in the wind and lags behind a spin
  float loose=cloth<0.?smoothstep(.5,2.,wear.x):max(wear.z*smoothstep(.6,1.6,wear.x)*.6,smoothstep(.02,-.1,vRest.y));
  float a=air.w*17.+vRest.y*46.+sign(vRest.x)*1.7,b=air.w*23.+vRest.y*31.+vRest.z*40.;
  transformed+=objectNormal*(sin(a)*.6+sin(b)*.4)*air.x*loose*.013;
  transformed+=vec3(transformed.z,0.,-transformed.x)*air.y*loose*.05;transformed.y+=air.z*loose*.03; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + CLOTH)
      .replace('#include <color_fragment>', `#include <color_fragment>
if(within>.5&&vCloth>0.&&vWear.z<.93&&vRest.y>-.02)discard; // your own chest never blocks the helmet view
float lift=drape(),edge=fwidth(vCloth)*.75+.0001;vec3 top=jacket;
if(cut>1.5&&cut<2.5)top=vRest.y>.2?second:jacket;
vec3 low=camo>.5?woodland(pants):pants;
diffuseColor.rgb*=mix(low,top,smoothstep(-edge,edge,vCloth))*tone*mix(1.,.42,clamp(lineAt,0.,1.));
diffuseColor.rgb*=.93+.14*n3(vRest*420.);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1);
  vec2 dh=vec2(dFdx(lift),dFdy(lift))*tall*step(fwidth(vCloth),.5);vec3 grad=sign(det)*(dh.x*r1+dh.y*r2);normal=normalize(abs(det)*normal-clamp(grad,-2.2*abs(det),2.2*abs(det))); }`); };
  m.customProgramCacheKey = () => 'suit';
  return m;
}
