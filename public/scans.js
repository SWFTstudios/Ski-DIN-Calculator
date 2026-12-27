/* Real surfaces for the buildings, windows and trees: scans of weathered boards, stone, slate and trodden snow, photographs of real rooms, and firs grown
   from scanned twigs. All of it is Poly Haven's, free for any use (CC0), and made into these few files by tools/scans/.
   Nothing waits for the files. Until they arrive, or without them, a surface is plain and the trees are the painted ones. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { RICH } from './rich.js';
// In the order they lie in scans.webp and relief.webp, and how many metres of wall one picture covers.
export const SURFACES = { wood: 2.8, clap: 2, log: 2.4, stone: 2.4, roof: 3, deck: 2, trod: 2.6, rock: 4 }, KINDS = Object.keys(SURFACES), N = 512, ROOMS = 4;
// How many boards lie side by side in a picture, where the first gap is, and whether they stand up. Each board is slid along by its own amount, so no wall repeats.
const BOARDS = { wood: [9, .54, true], clap: [13, .17], log: [14, .75], deck: [13, .36] };
const dot = (r, g, b, colour) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); if (colour) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
const slots = {}; let small = false, ready = null;
export const slot = kind => slots[kind] ||= { scan: { value: dot(186, 186, 186, true) }, relief: { value: dot(128, 128, 215) }, here: { value: 0 } };
export const rooms = { value: dot(150, 112, 70, true) };
const wrapped = (t, colour, sharp = small ? 2 : 4) => { if (colour) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = sharp; t.needsUpdate = true; return t; };
const load = async url => { const r = await fetch(url); if (!r.ok) throw Error('No ' + url); return r.blob(); };
// A cut of a picture as a texture, straight from the file, so nothing passes through a canvas. It hangs upside down, since browsers don't agree on flipping a cut: the shaders turn it over.
const cut = async (blob, x, y, w, h, to = w, tall = h * to / w) => new THREE.Texture(await createImageBitmap(blob, x, y, w, h, { resizeWidth: to, resizeHeight: tall, resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
const upright = t => { t.flipY = false; return t; };
// `light`: pictures of half the size, for phones.
export const fetchScans = (light = small) => ready ||= (async () => {
  small = light; const [a, b, c] = await Promise.all(['/scans.webp', '/relief.webp', '/rooms.webp'].map(load)), S = small ? N / 2 : N;
  { const t = upright(await cut(c, 0, 0, 1024, 256 * ROOMS, small ? 512 : 1024)); wrapped(t, true, 1); rooms.value = t; }
  for (const [k, kind] of KINDS.entries()) {
    const map = wrapped(upright(await cut(a, 0, k * N, N, N, S)), true), img = await createImageBitmap(b, 0, k * N, N * 3, N, { resizeWidth: S * 3, resizeHeight: S }), cv = document.createElement('canvas'); cv.width = S * 3; cv.height = S;
    const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, S * 3, S).data, o = new Uint8Array(S * S * 4);
    for (let j = 0, i = 0; j < S; j++) for (let q = j * S * 3, n = 0; n < S; n++, i += 4) { o[i] = d[(q + n) * 4]; o[i + 1] = d[(q + S + n) * 4]; o[i + 2] = d[(q + 2 * S + n) * 4]; o[i + 3] = 255; }
    img.close(); cv.width = cv.height = 1; const s = slot(kind); s.scan.value = map; s.relief.value = wrapped(new THREE.DataTexture(o, S, S)); s.here.value = 1; await new Promise(ok => setTimeout(ok)); // a breath between them, so riding never stutters
  }
})().catch(e => { ready = null; console.warn(e); });

/* ---------- trees ---------- */
const FIRS = [320, 640]; let firs = null, bough = null; const tree = t => { wrapped(upright(t), true, 4); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.repeat.y = -1; t.offset.y = 1; return t; };
// Gives `done` the pictures of the three light firs, or of the three under heavy snow.
export const fetchFirs = (laden, done) => { firs ||= load('/firs.webp'); firs.then(b => Promise.all([0, 1, 2].map(i => cut(b, (i + (laden ? 3 : 0)) * FIRS[0], 0, ...FIRS)))).then(ts => done(ts.map(tree))).catch(e => { firs = null; console.warn(e); }); };
// The snowy spruces as solid shapes, for the ones right beside you, made from the very trees in the pictures (`python tools/scans/make.py spruces`).
// Each: how many points and corners, then 12 bytes a point (place in millimetres, which way it faces, how much sky it sees, its spot in bough.webp or 255 for snow), then the corners.
let spruces = null; const SNOW = [.602, .558]; // a white spot in bough.webp
export const readSpruces = b => { const v = new DataView(b), out = []; for (let o = 0; o < b.byteLength;) { const n = v.getUint32(o, true), m = v.getUint32(o + 4, true), g = { position: new Float32Array(n * 3), normal: new Float32Array(n * 3), uv: new Float32Array(n * 2), deep: new Float32Array(n), index: new Uint16Array(m) }; o += 8;
  for (let i = 0; i < n; i++, o += 12) { for (let k = 0; k < 3; k++) { g.position[i * 3 + k] = v.getInt16(o + k * 2, true) / 1000; g.normal[i * 3 + k] = v.getInt8(o + 6 + k) / 127; } g.deep[i] = v.getUint8(o + 9) / 255; for (let k = 0; k < 2; k++) { const t = v.getUint8(o + 10 + k); g.uv[i * 2 + k] = t === 255 ? SNOW[k] : t / 254; } }
  for (let i = 0; i < m; i++, o += 2) g.index[i] = v.getUint16(o, true); out.push(g); } return out; };
export const fetchSpruce = (i, done) => { (spruces ||= load('/spruces.bin').then(b => b.arrayBuffer()).then(readSpruces)).then(l => done(l[i])).catch(e => { spruces = null; console.warn(e); }); };
export const fetchBough = done => { (bough ||= load('/bough.webp')).then(b => cut(b, 0, 0, 320, 320)).then(t => done(tree(t))).catch(e => { bough = null; console.warn(e); }); };

// Three bare aspens side by side, and two bushes and two tufts of dry grass. Each file stays one picture (wild.js).
const sheets = {}; export const fetchSheet = (name, done) => { (sheets[name] ||= load(`/${name}.webp`).then(b => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).then(b => tree(new THREE.Texture(b)))).then(done).catch(e => { delete sheets[name]; console.warn(e); }); };

// The mountains round a resort, for mountain.js. Only one is kept at a time on the graphics chip by whoever asks.
export const fetchView = async url => { const t = upright(new THREE.Texture(await createImageBitmap(await load(url), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }))); t.wrapS = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; };

/* ---------- shaders ----------
   Every mesh made in villageview.js carries `lamp`: the colour of the lamps and fires that shine on this spot, and its height above the ground, in tenths of a metre. */
export const NOISE = 'float vh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(vh(i),vh(i+vec2(1,0)),f.x),mix(vh(i+vec2(0,1)),vh(i+1.),f.x),f.y);}';
// What you see in a pane of glass or on polished metal: the sky and the mountains that are really drawn round you, and snow below.
const MIRROR = `uniform sampler2D pano;uniform vec3 low,mid,high,haze,sun_;uniform float fells,gone,lamps;
  vec3 mirror(vec3 r){float y=max(r.y,0.);vec3 c=mix(mix(low,mid,smoothstep(0.,.3,y)),high,smoothstep(.2,.95,y));
    float e=degrees(asin(clamp(r.y,-1.,1.)));vec4 m=textureLod(pano,vec2(atan(r.x,r.z)/6.2831853,clamp(((r.y>0.?fells:1.)*e+20.)/54.,.002,.998)),0.);
    c=mix(c,mix(m.rgb/max(m.a,.001),haze,gone),m.a);c=mix(c,mix(haze,vec3(.9,.93,.98),.5)*(1.-.88*smoothstep(.8,1.,lamps)),smoothstep(-.01,-.09,r.y));return pow(c,vec3(2.2));}`;
const outside = (s, sun) => { Object.assign(s.uniforms, { pano: RICH.pano, low: RICH.sky.low, mid: RICH.sky.mid, high: RICH.sky.high, haze: RICH.sky.haze, gone: RICH.sky.gone, fells: RICH.fells, lamps: RICH.lamps, sun_: { value: sun } }); };
const SPOT = '\n#include <worldpos_vertex>\n{mat3 w=mat3(modelMatrix);vAt=(modelMatrix*vec4(transformed,1.)).xyz;vUp=normalize(w*objectNormal);}';
/* Boards, stone and slate that have stood out in the weather. `kind` is a surface, or 'plain' for painted things, 'snow', 'ice' or 'pane'. */
export function aged(m, kind, sun, light = false) { // `light`: for phones, fewer sums for each dot
  const pick = t => light ? `textureLod(${t},st,lod_)` : `textureGrad(${t},st,dx_,dy_)`, cuts = BOARDS[kind], s = SURFACES[kind], own = s ? slot(kind) : null, snow = kind === 'snow', shiny = kind === 'pane' || kind === 'ice';
  m.onBeforeCompile = sh => {
    if (own) Object.assign(sh.uniforms, own); outside(sh, sun);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 lamp;varying vec4 vLamp;varying vec3 vAt,vUp;varying vec2 vWall;').replace('#include <worldpos_vertex>', SPOT + 'vLamp=lamp*vec4(2.,2.,2.,25.5);vWall=uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vLamp;varying vec3 vAt,vUp;varying vec2 vWall;${NOISE}${MIRROR}${own ? 'uniform sampler2D scan,relief;uniform float here;' : ''}float white_=0.;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float far_=smoothstep(.12,.01,length(fwidth(vAt)));
        ${own ? `vec2 st=vWall*vec2(1.,-1.)/${s.toFixed(2)};vec2 dx_=dFdx(st),dy_=dFdy(st);${light ? `float lod_=log2(max(length(dx_),length(dy_))*${N / 2}.)-.35;` : ''}
        ${cuts ? `float board=floor(st.${cuts[2] ? 'x' : 'y'}*${cuts[0]}.-${cuts[1]});vec2 own_=vec2(board,${cuts[2] ? 'floor(vUp.x*2.+.5)' : 'floor(vUp.z*2.+.5)'});st.${cuts[2] ? 'y' : 'x'}+=vh(own_)*7.;` : ''}
        vec3 k_=${pick('scan')}.rgb*2.${cuts ? '*mix(.9,1.1,vh(own_+3.7))' : ''},tilt_=${pick('relief')}.xyz;
        // No two metres have aged the same: big soft patches, and streaks where water runs down.
        float old=${light ? 'vn(vec2(vAt.x*.8+vAt.z*.8,vAt.y*.3))' : 'vn(vec2(vAt.x+vAt.z,vAt.y)*.42)*.6+vn(vec2(vAt.x*1.7+vAt.z*1.7,vAt.y*.22))*.4'};${kind === 'wood' ? '// Old timber turns grey, and from afar the boards run together.\n        k_=mix(k_,vec3(dot(k_,vec3(.33))),.3);k_=mix(k_,vec3(.72),.55*(1.-far_));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33))),.28);' : ''}diffuseColor.rgb*=k_*mix(.74,1.2,old);` : ''}
        ${snow ? '' : `// Snow blows against the foot of a wall and settles on whatever faces up.
        if(vUp.y>.5${own ? '||vLamp.w<.5' : ''}){ float n=vn(vAt.xz*2.3+vAt.y)*.6+${light ? '.2' : 'vn(vAt.xz*9.+vAt.y*7.)*.4'}, up=smoothstep(.55,.85,vUp.y);
          white_=${kind === 'deck' ? 'up*smoothstep(.52,.72,n)*.8' : kind === 'pane' || kind === 'ice' ? '0.' : `max(${own ? 'smoothstep(.42*n+.05,.32*n-.12,vLamp.w)*step(-.5,vLamp.w)' : '0.'},up*smoothstep(.45,.62,n)*${own ? '.85' : '.3'})`};
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.90,.96),white_); }`}`)
      .replace('#include <specularmap_fragment>', own ? 'float specularStrength=(1.35-1.25*tilt_.z)*(1.-white_);' : 'float specularStrength=1.;')
      .replace('#include <normal_fragment_maps>', own ? `{ // Lean the surface by the scan, along its own directions.
          vec3 p1=dFdx(-vViewPosition),p2=dFdy(-vViewPosition);vec2 t1=dFdx(vWall),t2=dFdy(vWall);vec3 a=cross(p2,normal),b=cross(normal,p1),T=a*t1.x+b*t2.x,B=a*t1.y+b*t2.y;float l=max(dot(T,T),dot(B,B));
          vec2 d=(tilt_.xy*2.-1.004)*1.25*here*(1.-.8*white_);normal=normalize(normal+(l>0.?(T*d.x+B*d.y)/sqrt(l):vec3(0.))); }`
        : snow ? `{ vec3 ax=(viewMatrix*vec4(1.,0.,0.,0.)).xyz,az=(viewMatrix*vec4(0.,0.,1.,0.)).xyz;vec2 q=vAt.xz*2.6+vAt.y;float e=.25,h=vn(q)${light ? '' : ',g=vn(q*4.3)'};
          normal=normalize(normal-ax*((vn(q+vec2(e,0.))-h)*.55${light ? '' : '+(vn(q*4.3+vec2(e,0.))-g)*.4*far_'})-az*((vn(q+vec2(0.,e))-h)*.55${light ? '' : '+(vn(q*4.3+vec2(0.,e))-g)*.4*far_'})); }` : '')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>${snow ? '\nreflectedLight.directDiffuse*=vec3(1.16,1.13,1.08);reflectedLight.indirectDiffuse*=vec3(.90,.86,.80);' : ''}`)
      .replace('#include <opaque_fragment>', `outgoingLight+=diffuseColor.rgb*vLamp.rgb*lamps;
        ${snow ? 'outgoingLight=mix(outgoingLight,.68+.32*(1.-exp((.68-outgoingLight)/.32)),step(.68,outgoingLight));' : ''}
        ${shiny ? `{ vec3 v=normalize(vAt-cameraPosition),n=normalize(vUp);float f=pow(1.-abs(dot(v,n)),5.);outgoingLight=mix(outgoingLight,mirror(reflect(v,n)),${kind === 'ice' ? '.25+.6*f' : 'mix(.34,.10,lamps)+.6*f'}); }` : ''}
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'aged ' + kind + light; return m;
}
/* A window. Behind the glass is a box of a room with a photograph of a real one on its walls, floor and ceiling, seen from where you stand, so it shifts as you go by.
   `uv` is the spot on the room's front, in metres from the middle of its floor. `color` is the room's width, height and depth. `pane` is the spot on the
   window, 0 to 1. `lamp` is which room, how brightly it is lit, which way the photograph is turned, and a number of its own. */
export function glassy(m, sun) {
  m.onBeforeCompile = sh => {
    outside(sh, sun); sh.uniforms.rooms = rooms; sh.uniforms.fine = RICH.fine;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 lamp;attribute vec3 room;attribute vec2 pane;varying vec4 vLamp;varying vec3 vAt,vUp,vRoom;varying vec2 vWall,vPane;').replace('#include <project_vertex>', '#include <project_vertex>\nvAt=(modelMatrix*vec4(transformed,1.)).xyz;vUp=normalize(mat3(modelMatrix)*normal);vLamp=lamp;vWall=uv;vRoom=room;vPane=pane;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vLamp;varying vec3 vAt,vUp,vRoom;varying vec2 vWall,vPane;uniform sampler2D rooms;${NOISE}${MIRROR}`).replace('#include <map_fragment>', `
      vec3 V=normalize(vAt-cameraPosition),N=normalize(vUp),T=normalize(cross(vec3(0.,1.,0.),N)),d=vec3(dot(V,T),V.y,max(1e-3,-dot(V,N)));
      vec3 half_=vec3(vRoom.x*.5,vRoom.y,vRoom.z),far_=(vec3(d.x>0.?half_.x:-half_.x,d.y>0.?half_.y:0.,half_.z)-vec3(vWall,0.))/(d+vec3(1e-5));
      vec3 q=vec3(vWall,0.)+d*min(far_.x,min(far_.y,far_.z))-vec3(0.,min(1.5,vRoom.y*.42),vRoom.z*.45);
      float seed=vLamp.w,kind=floor(vLamp.x*255.+.5),on=vLamp.y,sharp=length(fwidth(vAt));q.y*=1.5/min(1.5,vRoom.y*.42)*min(1.,2.8/vRoom.y);
      vec2 st=vec2(atan(q.x,q.z)/6.2831853+vLamp.z,clamp(asin(clamp(normalize(q).y,-1.,1.))/1.5707963+.5,.02,.98));
      // Straight up or down the photograph closes to a point, so it is blurred there.
      vec3 c=textureLod(rooms,vec2(st.x,(kind+1.-st.y)/${ROOMS}.),clamp(log2(sharp*120.),0.,4.)+clamp(-.3-2.*log2(length(q.xz)/length(q)+.01),0.,6.)).rgb;
      c=mix(c,textureLod(rooms,vec2(.5,(kind+.42)/${ROOMS}.),7.).rgb,smoothstep(.45,.75,normalize(q).y)); // a plain ceiling
      // The room is brighter at the back than by the glass, where the light goes out.
      c*=mix(.5,1.25,clamp(min(far_.x,min(far_.y,far_.z))/vRoom.z,0.,1.))*mix(vec3(1.),vec3(1.12,.94,.74),step(.5,fract(seed*7.)));
      if(kind>1.5){ // bedrooms have curtains, some of them drawn
        float open=mix(.02,.42,fract(seed*13.7));if(fract(seed*5.3)>.86)open=.0;float x=abs(vPane.x-.5),fold=.72+.28*sin(vPane.x*62.+seed*40.+sin(vPane.y*5.)*.8);
        vec3 cloth=mix(vec3(.62,.50,.36),mix(vec3(.45,.20,.15),vec3(.32,.38,.42),step(.5,fract(seed*3.1))),step(.45,fract(seed*9.)))*fold;c=mix(c,cloth*.75,smoothstep(open-.012,open+.012,x)); }
      c*=mix(on*.46+.05,on*1.55+.012,lamps);
      // Glass is never quite flat, so the mountains in it bend a little from pane to pane.
      vec3 n=normalize(N+T*(vh(vec2(seed,1.))-.5)*.035+vec3(0.,(vh(vec2(seed,2.))-.5)*.03+(vn(vPane*3.+seed*9.)-.5)*.02,0.)),r=reflect(V,n);
      float f=pow(1.-max(0.,dot(-V,n)),5.);c=mix(c,mirror(r),mix(.36,.06,lamps)+.6*f);c+=vec3(1.,.93,.8)*smoothstep(.9994,.9999,dot(r,sun_))*3.*(1.-gone);
      // Frost in the corners.
      vec2 g=min(vPane,1.-vPane);float rime=smoothstep(.16,.0,g.x*.9+vPane.y*.55+.12*vn(vAt.xy*22.+vAt.z*22.));c=mix(c,vec3(.72,.78,.86)*mix(1.,.3,lamps),rime*.6);
      diffuseColor.rgb=c;`); };
  m.customProgramCacheKey = () => 'glassy'; return m;
}
