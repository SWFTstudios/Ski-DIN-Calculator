/* Developing a photo or a video: every slider of the photo editor (darkroom.js), the looks made of them, and the graphics card work.
   An edit is a short list of numbers, never changed pixels, so it can always be taken back, copied to another photo or used on each
   picture of a video. Nothing here touches the page. How it fits together: docs/photo-editor.md. */

/* key: [name, lowest, highest, group, shown in the simple set]. Zero is always "nothing done". */
export const SPEC = {
  exposure: ['Exposure', -100, 100, 'light', 1], contrast: ['Contrast', -100, 100, 'light', 1], highlights: ['Highlights', -100, 100, 'light', 1], shadows: ['Shadows', -100, 100, 'light', 1], whites: ['Whites', -100, 100, 'light'], blacks: ['Blacks', -100, 100, 'light'],
  temp: ['Warmth', -100, 100, 'color', 1], tint: ['Tint', -100, 100, 'color'], vibrance: ['Vibrance', -100, 100, 'color', 1], saturation: ['Saturation', -100, 100, 'color', 1], mono: ['Black and white', 0, 1, 'color'],
  texture: ['Texture', -100, 100, 'effects', 1], clarity: ['Clarity', -100, 100, 'effects', 1], dehaze: ['Dehaze', -100, 100, 'effects', 1], fade: ['Fade', 0, 100, 'effects', 1], glow: ['Glow', 0, 100, 'effects'], halo: ['Film glow', 0, 100, 'effects'],
  vignette: ['Vignette', -100, 100, 'effects', 1], vigMid: ['Vignette size', -100, 100, 'effects'], vigRound: ['Vignette roundness', -100, 100, 'effects'], grain: ['Grain', 0, 100, 'effects', 1], grainSize: ['Grain size', -100, 100, 'effects'],
  sharpen: ['Sharpening', 0, 100, 'detail', 1], edges: ['Only on edges', 0, 100, 'detail'], denoise: ['Noise reduction', 0, 100, 'detail', 1],
  blur: ['Background blur', 0, 100, 'lens', 1], haze: ['Distance haze', 0, 100, 'lens', 1], soft: ['Lens softness', 0, 100, 'lens'], fringe: ['Color fringe', 0, 100, 'lens'], bend: ['Lens bend', -100, 100, 'lens'],
  balance: ['Balance', -100, 100, 'grade'], blend: ['Blending', -100, 100, 'grade']
};
// The color mixer: eight colors, each with a hue, a saturation and a brightness. `at` is where it sits on the color wheel.
export const COLORS = [['Red', 0], ['Orange', 30], ['Yellow', 58], ['Green', 120], ['Aqua', 180], ['Blue', 220], ['Purple', 275], ['Magenta', 320]];
COLORS.forEach(([n], i) => { SPEC['h' + i] = [`${n} hue`, -100, 100, 'mixer']; SPEC['s' + i] = [`${n} saturation`, -100, 100, 'mixer']; SPEC['l' + i] = [`${n} brightness`, -100, 100, 'mixer']; });
// Color grading: a wheel each for the shadows, the middle, the bright parts and all of it.
export const WHEELS = [['a', 'Shadows'], ['b', 'Midtones'], ['c', 'Highlights'], ['d', 'Everything']];
WHEELS.forEach(([k, n]) => { SPEC[k + 'Hue'] = [`${n} color`, 0, 360, 'grade']; SPEC[k + 'Sat'] = [`${n} strength`, 0, 100, 'grade']; SPEC[k + 'Lum'] = [`${n} brightness`, -100, 100, 'grade']; });
export const GROUPS = { light: 'Light', color: 'Color', curve: 'Curve', mixer: 'Color mixer', grade: 'Color grading', effects: 'Effects', detail: 'Detail', lens: 'Lens' };
// What a mask can change, in the order the graphics card wants them.
export const LOCAL = ['exposure', 'contrast', 'highlights', 'shadows', 'whites', 'blacks', 'temp', 'tint', 'saturation', 'clarity', 'texture', 'dehaze', 'sharpen', 'hue', 'color', 'colorHue'];
const MORE = { hue: ['Hue', -100, 100], color: ['Paint a color', 0, 100], colorHue: ['Which color', 0, 360] };
export const specOf = k => SPEC[k] || MORE[k];
export const MASKS = 6, LINE = [[0, 0], [1, 1]], CHANNELS = ['m', 'r', 'g', 'b'];

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const points = ps => { const out = (Array.isArray(ps) ? ps : []).filter(p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)).map(p => p.map(v => clamp(v, 0, 1))).sort((a, b) => a[0] - b[0]).filter((p, i, a) => !i || p[0] - a[i - 1][0] > .004).slice(0, 16); return out.length > 1 ? out : LINE; };
const straight = ps => ps.length === 2 && ps.every((p, i) => p[0] === i && p[1] === i);
/* Keeps only what this version knows, inside its limits, and leaves out everything that does nothing. */
export function tidy(d, list = Object.keys(SPEC)) {
  const out = {}; if (!d || typeof d !== 'object') return out;
  for (const k of list) { const s = specOf(k), v = +d[k]; if (Number.isFinite(v) && v) out[k] = Math.round(clamp(v, s[1], s[2]) * 10) / 10; }
  if (d.curve && list.length > LOCAL.length) { const c = {}; for (const k of CHANNELS) { const p = points(d.curve[k]); if (!straight(p)) c[k] = p; } if (Object.keys(c).length) out.curve = c; }
  return out;
}
/* A smooth line through the points that never swings past them (monotone cubic), as 256 steps. */
export function curve(ps) {
  ps = points(ps); const n = ps.length, d = [], m = [], out = new Float32Array(256);
  for (let i = 0; i < n - 1; i++) d.push((ps[i + 1][1] - ps[i][1]) / (ps[i + 1][0] - ps[i][0]));
  for (let i = 0; i < n; i++) m.push(!i ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
  for (let i = 0; i < n - 1; i++) { if (!d[i]) { m[i] = m[i + 1] = 0; continue; } const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b; if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; } }
  for (let x = 0, i = 0; x < 256; x++) { const v = x / 255; if (v <= ps[0][0]) { out[x] = ps[0][1]; continue; } if (v >= ps[n - 1][0]) { out[x] = ps[n - 1][1]; continue; } while (v > ps[i + 1][0]) i++;
    const h = ps[i + 1][0] - ps[i][0], t = (v - ps[i][0]) / h, t2 = t * t, t3 = t2 * t; out[x] = clamp((2 * t3 - 3 * t2 + 1) * ps[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ps[i + 1][1] + (t3 - t2) * h * m[i + 1], 0, 1); }
  return out;
}
export function curveTable(c = {}, then) { const on = (t, v) => { const p = v * 255, a = Math.floor(p), b = Math.min(255, a + 1); return t[a] + (t[b] - t[a]) * (p - a); }; if (then) { const a = curveTable(c), b = curveTable(then); for (let i = 0; i < 1024; i++) if (i % 4 < 3) a[i] = b[a[i] * 4 + i % 4]; return a; } const m = curve(c.m), one = CHANNELS.slice(1).map(k => curve(c[k])), out = new Uint8Array(1024); for (let i = 0; i < 256; i++) { one.forEach((t, n) => { out[i * 4 + n] = Math.round(on(t, m[i]) * 255); }); out[i * 4 + 3] = 255; } return out; }

/* ---------- looks ---------- */
/* Ready-made looks. The first group copies what a real camera does to light: it can't hold the brightest snow, blue skies come out paler
   than a game draws them, shadows pick up the sky, nothing is perfectly sharp, and there is always some grain. */
const look = (id, name, group, dev) => ({ id, name, group, dev });
export const LOOKS2 = [
  look('real', 'Real camera', 'Real', { exposure: 6, contrast: 6, highlights: -14, shadows: 34, blacks: 9, temp: 3, vibrance: -10, saturation: -7, h5: -10, s5: -34, l5: 16, s0: -12, l0: 5, s4: -20, l4: 6, aHue: 218, aSat: 11, cHue: 44, cSat: 5, clarity: 7, texture: -8, haze: 20, glow: 10, halo: 5, soft: 30, sharpen: 22, edges: 30, fringe: 7, vignette: -9, grain: 15, grainSize: -35, curve: { m: [[0, .018], [.25, .235], [.5, .505], [.78, .815], [1, .985]] } }),
  look('phone', 'Good phone', 'Real', { exposure: 8, contrast: 4, highlights: -34, shadows: 46, whites: 8, temp: 2, vibrance: 6, s5: -20, h5: -14, l5: 10, s0: -8, clarity: 16, texture: 8, sharpen: 44, edges: 20, soft: 18, haze: 12, grain: 7, grainSize: -60, glow: 4 }),
  look('long', 'Long lens', 'Real', { exposure: 4, contrast: -4, shadows: 30, blacks: 12, vibrance: -12, saturation: -6, h5: -14, s5: -36, l5: 18, haze: 46, blur: 34, soft: 26, sharpen: 20, edges: 45, glow: 14, vignette: -14, grain: 16, grainSize: -30, aHue: 214, aSat: 13, cHue: 40, cSat: 6 }),
  look('film', '35 mm film', 'Real', { exposure: 10, contrast: 4, highlights: -22, shadows: 22, temp: 9, tint: 4, saturation: -8, h5: -26, s5: -32, l5: 12, h3: 14, s3: -24, s0: -6, aHue: 176, aSat: 14, bHue: 32, bSat: 6, cHue: 48, cSat: 12, fade: 20, halo: 26, glow: 12, soft: 42, grain: 36, grainSize: 5, vignette: -12, fringe: 8, curve: { m: [[0, .04], [.22, .215], [.55, .58], [.85, .885], [1, .97]] } }),
  look('slide', 'Slide film', 'Real', { exposure: -2, contrast: 24, highlights: -8, shadows: 8, vibrance: 14, h5: -8, s5: -8, l5: -4, s0: 6, aHue: 232, aSat: 12, cHue: 50, cSat: 6, soft: 32, halo: 12, sharpen: 16, grain: 20, grainSize: -30, vignette: -18, fringe: 6 }),
  look('throw', 'Disposable', 'Real', { exposure: 16, contrast: 20, highlights: 8, shadows: 12, temp: 12, tint: -8, saturation: 4, s5: -26, h5: -30, aHue: 190, aSat: 22, cHue: 46, cSat: 16, fade: 24, halo: 34, glow: 18, soft: 74, fringe: 34, bend: 14, grain: 56, grainSize: 30, vignette: -46 }),
  look('silver', 'Black and white', 'Real', { mono: 1, contrast: 22, shadows: 14, whites: 10, clarity: 18, l5: -46, l4: -30, l0: 14, l1: 12, soft: 28, halo: 6, grain: 38, vignette: -20, sharpen: 16 }),
  look('instant', 'Instant print', 'Real', { exposure: 10, contrast: -14, highlights: -26, shadows: 20, temp: 6, tint: 6, saturation: -18, s5: -30, h5: -34, aHue: 205, aSat: 24, cHue: 42, cSat: 22, fade: 46, glow: 22, soft: 64, grain: 20, grainSize: 20, vignette: -28 }),
  look('helmet', 'Helmet cam', 'Real', { contrast: 18, highlights: -18, shadows: 20, vibrance: 14, clarity: 26, sharpen: 60, texture: 10, bend: 34, fringe: 14, vignette: -16, grain: 10, grainSize: -50, h5: -10, s5: -12 }),
  look('blue', 'Bluebird', 'Mood', { exposure: 6, contrast: 16, highlights: -20, shadows: 16, whites: 14, temp: -4, vibrance: 22, l5: -14, s5: 8, h5: -8, clarity: 14, dehaze: 12 }),
  look('gold', 'Golden hour', 'Mood', { exposure: 4, contrast: 8, highlights: -24, shadows: 18, temp: 38, tint: 8, vibrance: 12, s5: -30, aHue: 262, aSat: 20, cHue: 36, cSat: 38, glow: 26, halo: 14, vignette: -18, haze: 24 }),
  look('dawn', 'First chair', 'Mood', { contrast: -6, highlights: -20, shadows: 18, temp: -14, tint: 14, saturation: -12, aHue: 236, aSat: 28, cHue: 340, cSat: 18, haze: 30, glow: 16, fade: 14 }),
  look('storm', 'Storm day', 'Mood', { exposure: 2, contrast: -16, highlights: -30, saturation: -38, temp: -12, dehaze: -30, haze: 60, aHue: 212, aSat: 12, grain: 22, soft: 30, vignette: -14 }),
  look('steel', 'Steel', 'Mood', { contrast: 26, highlights: -18, shadows: -8, saturation: -34, s0: 26, s1: 20, temp: -12, aHue: 206, aSat: 22, clarity: 34, texture: 14, vignette: -28, grain: 18 }),
  look('teal', 'Blockbuster', 'Mood', { contrast: 22, highlights: -20, shadows: 6, saturation: -6, h5: -34, s5: -12, aHue: 192, aSat: 34, cHue: 32, cSat: 26, balance: 10, vignette: -26, halo: 12 }),
  look('mag', 'Faded mag', 'Mood', { exposure: 4, contrast: -10, highlights: -14, saturation: -20, fade: 48, aHue: 158, aSat: 12, cHue: 52, cSat: 18, temp: 6, grain: 28, soft: 28 }),
  look('dark', 'Dark and quiet', 'Mood', { exposure: -22, contrast: 18, highlights: -38, shadows: 6, saturation: -22, l5: -36, s5: -20, temp: -6, clarity: 12, vignette: -40, aHue: 218, aSat: 16, grain: 20 }),
  look('pop', 'Loud', 'Mood', { exposure: 6, contrast: 20, vibrance: 44, saturation: 8, clarity: 18, sharpen: 34, whites: 14 })
];
/* A look at part strength. Curves are pulled towards the straight line. */
export function part(dev, k) {
  const out = {}; for (const [n, v] of Object.entries(dev)) if (n === 'curve') out.curve = Object.fromEntries(Object.entries(v).map(([c, ps]) => [c, ps.map(([x, y]) => [x, clamp(x + (y - x) * k, 0, 1)])])); else out[n] = /Hue$|^mono$/.test(n) ? v : v * k;
  return tidy(out);
}
/* How a photo is lit, from a small copy of it: 0 to 1, how bright the darkest, middle and brightest parts are, and how much color there is. */
export function measure(px) {
  const h = new Uint32Array(256), c = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)]; let sat = 0, n = 0;
  for (let i = 0; i < px.length; i += 4) { const [r, g, b] = [px[i], px[i + 1], px[i + 2]]; h[Math.round(.299 * r + .587 * g + .114 * b)]++; c[0][r]++; c[1][g]++; c[2][b]++; const top = Math.max(r, g, b); sat += top ? (top - Math.min(r, g, b)) / top : 0; n++; }
  const at = q => { let s = 0; for (let i = 0; i < 256; i++) if ((s += h[i]) >= n * q) return i / 255; return 1; };
  return { h, c, low: at(.005), dark: at(.1), mid: at(.5), light: at(.9), top: at(.995), color: n ? sat / n : 0 };
}
/* What a person would reach for first. Snow is meant to be bright, so a bright photo is left bright. */
export function auto(m) {
  const want = m.mid < .5 ? .46 : Math.min(.66, m.mid), ev = clamp(Math.log2((want + .02) / (m.mid + .02)) * 1.5, -1, 1.6);
  return tidy({ exposure: ev * 25, whites: clamp((.965 - m.top) * 160, -20, 45), blacks: clamp((.02 - m.low) * 190, -35, 8), highlights: -clamp((m.light - .72) * 130, 0, 45), shadows: clamp((.26 - m.dark) * 130, 0, 42), contrast: clamp((.52 - (m.light - m.dark)) * 50, -6, 20), vibrance: clamp((.34 - m.color) * 70, -4, 22) });
}

/* ---------- the graphics card ---------- */
const HEAD = `precision highp float;varying vec2 v;
float rnd(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*41.3);}
float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
vec3 lin(vec3 c){return mix(c/12.92,pow((max(c,0.)+.055)/1.055,vec3(2.4)),step(.04045,c));}
vec3 gam(vec3 c){c=max(c,0.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
`;
const COPY = HEAD + `uniform sampler2D image;uniform vec2 go;uniform float lit;
void main(){vec3 c=vec3(0.);float s=0.;for(int i=-6;i<=6;i++){float w=exp(-float(i*i)/14.);vec3 k=texture2D(image,v+go*float(i)).rgb;if(lit>.5)k*=smoothstep(.72,1.,luma(k));c+=k*w;s+=w;}gl_FragColor=vec4(c/s,1.);}`;
/* A wide open lens, worked out from how far away everything is (scene.r, 0 near to 1 the sky). Without that map, things go soft away from the point in focus. */
const LENS = HEAD + `uniform sampler2D image,scene;uniform float amount,mapped;uniform vec3 focus;uniform vec2 shape;
float coc(vec2 u,vec2 edge){
  if(mapped>.5){vec4 s=texture2D(scene,u);float a=exp(s.r*7.49),b=exp(focus.z*7.49);return clamp(abs(1.-b/a)*1.35,0.,1.)*(1.-smoothstep(edge.x,edge.y,s.g));}
  return smoothstep(.10,.62,length((u-focus.xy)*shape/min(shape.x,shape.y)));
}
void main(){
  vec3 c0=texture2D(image,v).rgb;float mine=coc(v,vec2(.3,.7)),R=.026*amount;vec3 c=lin(c0)*.4;float sum=.4,turn=6.2832*rnd(gl_FragCoord.xy);
  for(int i=0;i<56;i++){
    float r=sqrt((float(i)+.5)/56.),a=turn+float(i)*2.39996;vec2 u=v+vec2(cos(a),sin(a))*r*R*min(shape.x,shape.y)/shape;float k=coc(u,vec2(.0,.2)),w=smoothstep(r-.12,r+.02,mapped>.5?min(k,max(mine,k*step(texture2D(scene,u).r,texture2D(scene,v).r-.012))):mine);
    vec3 q=lin(texture2D(image,u).rgb);w*=1.+5.*smoothstep(.55,1.,luma(q));c+=q*w;sum+=w;
  }
  gl_FragColor=vec4(gam(c/sum),1.);
}`;
const DEVELOP = HEAD + `uniform sampler2D image,near,wide,far_,table,scene;uniform vec2 px;uniform float mapped;
uniform vec4 P0,P1,P2,P3,P4;uniform vec3 mixer[8];uniform vec3 wheel[4];uniform vec3 lift;uniform vec2 gradeAt;uniform vec4 L[24];
${Array.from({ length: MASKS }, (_, i) => `uniform sampler2D k${i};`).join('')}uniform float count;
vec3 rgb(float h){return clamp(abs(fract(h+vec3(0.,2./3.,1./3.))*6.-3.)-1.,0.,1.);}
float gap(float a,float b){a=abs(a-b);return min(a,360.-a);}
vec3 turned(vec3 c,float a){vec3 k=vec3(.57735);float s=sin(a),o=cos(a);return c*o+cross(k,c)*s+k*dot(k,c)*(1.-o);}
void main(){
  vec4 A=P0,B=P1,C=P2;float sharp=P3.x,hue=0.;vec3 paint=vec3(0.);float painted=0.;
  ${Array.from({ length: MASKS }, (_, i) => `if(count>${i}.5){float m=texture2D(k${i},v).r;A+=L[${i * 4}]*m;B+=L[${i * 4 + 1}]*m;C+=L[${i * 4 + 2}]*m;sharp+=L[${i * 4 + 3}].x*m;hue+=L[${i * 4 + 3}].y*m;float a=L[${i * 4 + 3}].z*m;if(a>0.){paint=mix(paint,rgb(L[${i * 4 + 3}].w),a/(a+painted+1e-4));painted=max(painted,a);}}`).join('\n  ')}
  // A: exposure contrast highlights shadows. B: whites blacks warmth tint. C: saturation clarity texture dehaze. P3: sharpening, edges, noise, fade. P4: vibrance, mono, haze.
  vec3 c=texture2D(image,v).rgb;
  if(P3.z>0.){float l=luma(c),s=1.;vec3 q=c;for(int i=0;i<16;i++){float a=float(i)*2.39996,r=sqrt(float(i)+.6)*.95;vec3 k=texture2D(image,v+vec2(cos(a),sin(a))*r*px).rgb;float w=exp(-pow((luma(k)-l)/(.015+.10*P3.z),2.));q+=k*w;s+=w;}c=mix(c,q/s,min(1.,P3.z*1.4));}
  vec3 n1=texture2D(near,v).rgb,n2=texture2D(wide,v).rgb,n3=texture2D(far_,v).rgb;float raw=luma(c),d1=raw-luma(n1),d2=raw-luma(n2);
  if(sharp>0.){float y=0.;y+=luma(texture2D(image,v+vec2(px.x,0.)).rgb)+luma(texture2D(image,v-vec2(px.x,0.)).rgb)+luma(texture2D(image,v+vec2(0.,px.y)).rgb)+luma(texture2D(image,v-vec2(0.,px.y)).rgb);float e=raw-y*.25,on=mix(1.,smoothstep(.01,.06,abs(e)),P3.y);c+=clamp(e*sharp*2.2*on,-.12,.12);}
  // Haze in the distance: far things lose contrast and take the color of the air.
  if(P4.z>0.){float s=mapped>.5?texture2D(scene,v).r:0.,g=mapped>.5?texture2D(scene,v).g:0.,a=mapped>.5?smoothstep(.45,.93,s)*(1.-g)*(1.-.45*smoothstep(.985,1.,s)):smoothstep(.35,.9,luma(n3))*.35;c=mix(c,vec3(.80,.855,.91),a*.42*P4.z);}
  if(abs(C.w)>.001){float h=min(n3.r,min(n3.g,n3.b));if(C.w>0.){float k=C.w*.62*h;c=(c-vec3(.9,.93,.97)*k)/(1.-k);c=mix(vec3(luma(c)),c,1.+.18*C.w);}else c=mix(c,vec3(.82,.855,.89),-C.w*.5*(.35+.65*h));}
  vec3 q=lin(c);
  q*=exp2(vec3(.42,.03,-.52)*B.z+vec3(.11,-.22,.11)*B.w);
  q*=exp2(A.x*4.);q=mix(q,mix(q,.62+.38*(1.-exp(-(q-.62)/.38)),step(.62,q)),clamp(A.x*4.,0.,1.));
  c=gam(q);
  // Bright and dark parts are judged from the area around them, except across an edge, so no glow appears around a dark rider on snow.
  float l=luma(c),s0=exp2(A.x*1.7),b0=luma(n2)*s0,lg=mix(l,b0,.8*exp(-pow((l-b0)*5.,2.)));
  float mh=smoothstep(.38,1.,lg),ms=1.-smoothstep(.0,.58,lg);
  c=A.z<0.?c*(1.+A.z*.42*mh):1.-(1.-c)*(1.-.5*A.z*mh);
  c=A.w>0.?c*(1.+1.15*A.w*ms*(1.-.5*lg))+.03*A.w*ms:c*(1.+.62*A.w*ms);
  c*=1.+.3*B.x*smoothstep(.35,1.,l);c+=.13*B.y*(1.-smoothstep(0.,.42,l));
  c+=clamp(d2,-.3,.3)*C.y*1.05*clamp(4.2*l*(1.-l)+.1,0.,1.)+clamp(d1,-.2,.2)*C.z*1.3;
  c=clamp(c,0.,1.);
  c=A.y>0.?mix(c,c*c*(3.-2.*c),A.y*.85):mix(c,.47+(c-.47)*.45,-A.y);
  c=vec3(texture2D(table,vec2(c.r*.99609+.00195,.5)).r,texture2D(table,vec2(c.g*.99609+.00195,.5)).g,texture2D(table,vec2(c.b*.99609+.00195,.5)).b);
  float top=max(c.r,max(c.g,c.b)),low=min(c.r,min(c.g,c.b)),ch=top-low;l=luma(c);
  if(ch>.004){
    float h=top==c.r?mod((c.g-c.b)/ch,6.):top==c.g?(c.b-c.r)/ch+2.:(c.r-c.g)/ch+4.;h*=60.;vec3 m=vec3(0.);float s=0.,w;
    ${COLORS.map(([, a], i) => `w=max(0.,1.-gap(h,${a}.)/${[30, 30, 46, 62, 50, 48, 50, 42][i]}.);w*=w*(3.-2.*w);m+=mixer[${i}]*w;s+=w;`).join('')}
    m/=max(s,.001);m*=smoothstep(.01,.12,ch);c=turned(c,m.x*.5);c=mix(vec3(luma(c)),c,1.+m.y*(m.y>0.?.9:1.));c*=1.+m.z*.75*smoothstep(0.,.5,ch/max(top,.01));
  }
  if(abs(hue)>.001)c=turned(c,hue*3.1416);
  float sat=ch/max(top,.001),skin=max(0.,1.-gap(top==c.r?60.*mod((c.g-c.b)/max(ch,.001),6.):180.,22.)/30.);
  c=mix(vec3(luma(c)),c,max(0.,(1.+C.x*(C.x>0.?.9:1.))*(1.+P4.x*(P4.x>0.?1.1*(1.-sat)*(1.-.5*skin):.75))));
  if(P4.y>.5)c=vec3(luma(c));
  if(painted>0.)c=mix(c,mix(vec3(luma(c)),paint,.55)*mix(1.,.35+luma(c)*1.1,.8),painted*.85);
  l=clamp(luma(c),0.,1.);float e=.5+gradeAt.x*.3,soft=.30+.2*gradeAt.y,ws=1.-smoothstep(e-soft-.1,e+soft-.1,l),wh=smoothstep(e-soft+.1,e+soft+.1,l),wm=max(0.,1.-abs(l-e)/(.34+soft*.4));
  c+=wheel[0]*ws+wheel[1]*wm+wheel[2]*wh+wheel[3];c*=1.+lift.x*ws*.8+lift.y*wm*.5+lift.z*wh*.35;
  c=c*(1.-.17*P3.w)+.095*P3.w;
  gl_FragColor=vec4(clamp(c,0.,1.),1.);
}`;
/* The last pass works on the finished frame: cropped, turned, bent by the glass, with its glow, its dark corners and its grain. */
const FINISH = HEAD + `uniform sampler2D image,glowing;uniform mat3 place;uniform vec2 size,unit;uniform vec4 F0,F1;uniform float seed,bare;uniform float round_;
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rnd(i),rnd(i+vec2(1.,0.)),f.x),mix(rnd(i+vec2(0.,1.)),rnd(i+1.),f.x),f.y);}
vec2 at(vec2 u){return (place*vec3(u,1.)).xy;}
vec3 pic(vec2 u){return texture2D(image,at(u)).rgb;}
void main(){
  // F0: bend, fringe, softness, glow. F1: film glow, vignette, its size, grain. unit: one 1600th of the picture, and the grain's size.
  vec2 u=v,asp=size/max(size.x,size.y),p=(u-.5)*asp;float r2=dot(p,p)*2.;
  if(abs(F0.x)>.001){float k=F0.x*.34;p*=(1.+k*r2)/(1.+max(k,0.)*dot(asp,asp)*.5);u=p/asp+.5;}
  vec3 c;vec2 away=(u-.5)*F0.y*.0042*(.25+r2);
  if(F0.z>.001||F0.y>.001){vec2 o=unit.x/size*F0.z*1.25;c=vec3(0.);for(int i=0;i<5;i++){vec2 q=i==0?vec2(0.):i==1?vec2(o.x,o.y*.4):i==2?vec2(-o.x*.4,o.y):i==3?vec2(-o.x,-o.y*.4):vec2(o.x*.4,-o.y);float w=i==0?.34:.165;c+=vec3(pic(u+q-away).r,pic(u+q).g,pic(u+q+away).b)*w;}}
  else c=pic(u);
  vec2 su=at(u);if(bare>.5&&(su.x<0.||su.y<0.||su.x>1.||su.y>1.)){gl_FragColor=vec4(.05,.055,.06,1.);return;}
  if(F0.w+F1.x>.001){vec3 g=texture2D(glowing,su).rgb;c=1.-(1.-c)*(1.-clamp(g*F0.w*.62,0.,1.));c+=vec3(.75,.20,.045)*max(0.,luma(g)*1.25-luma(c)*.35)*F1.x*.75;}
  if(abs(F1.y)>.001){vec2 k=(v-.5)*mix(vec2(1.),asp/min(asp.x,asp.y),clamp(round_*.5+.5,0.,1.))*2.;float e=smoothstep(.45+.5*F1.z,1.75+.45*F1.z,length(k));c=F1.y<0.?c*(1.+F1.y*e*.95):mix(c,vec3(1.),F1.y*e*.9);}
  if(F1.w>.001){vec2 g=v*size/unit.y;float n=(vn(g+seed*17.3)*.5+vn(g*1.9+seed*9.1+40.)*.3+rnd(floor(v*size)+seed*3.7)*.2-.5)*2.,l=luma(c);vec3 t=vec3(vn(g*1.1+seed+90.),vn(g*1.1+seed+170.),vn(g*1.1+seed+250.))-.5;c+=(n+t*.5)*F1.w*.155*(.28+1.5*l*(1.-l)*1.6)*(1.-.55*smoothstep(.8,1.,l));}
  c+=(rnd(gl_FragCoord.xy+seed)-.5)/255.;
  gl_FragColor=vec4(clamp(c,0.,1.),1.);
}`;

/* `crop`: {x, y, w, h, angle, flipX, flipY}. The frame is w by h of the photo (1 is its full width, and its full height), turned by `angle`
   degrees around the middle of the photo, with its own middle x, y away from there. This gives the way from the finished picture back to the photo. */
export const WHOLE = Object.freeze({ x: 0, y: 0, w: 1, h: 1, angle: 0, flipX: false, flipY: false });
export function placing(c, sw, sh) {
  const a = (c.angle || 0) * Math.PI / 180, co = Math.cos(a), si = Math.sin(a), W = c.w * sw * (c.flipX ? -1 : 1), H = c.h * sh * (c.flipY ? -1 : 1), X = c.x * sw, Y = c.y * sh;
  // out (0..1, from the top left) to photo (0..1, from the top left)
  const e = X - W / 2, f = Y - H / 2; return [co * W / sw, si * W / sh, -si * H / sw, co * H / sh, .5 + (co * e - si * f) / sw, .5 + (si * e + co * f) / sh];
}
export const through = ([a, b, c, d, e, f], x, y) => [a * x + c * y + e, b * x + d * y + f];
export const back = ([a, b, c, d, e, f], x, y) => { const k = a * d - b * c; x -= e; y -= f; return [(d * x - c * y) / k, (a * y - b * x) / k]; };
/* Makes the frame small enough to hold no empty corner. */
export function inside(c, sw, sh) {
  const ok = k => { const m = placing({ ...c, w: c.w * k, h: c.h * k }, sw, sh); return [[0, 0], [1, 0], [0, 1], [1, 1]].every(([x, y]) => through(m, x, y).every(v => v > -1e-6 && v < 1 + 1e-6)); };
  const mid = through(placing(c, sw, sh), .5, .5); if (mid.some(v => v < .02 || v > .98)) return inside({ ...c, x: c.x * .8, y: c.y * .8 }, sw, sh);
  if (ok(1)) return c; let a = 0, b = 1; for (let i = 0; i < 22; i++) { const k = (a + b) / 2; ok(k) ? a = k : b = k; } return { ...c, w: c.w * a, h: c.h * a };
}
/* The box a turned photo needs, as a crop that shows all of it. */
export function around(c, sw, sh) { const a = (c.angle || 0) * Math.PI / 180, co = Math.abs(Math.cos(a)), si = Math.abs(Math.sin(a)); return { ...WHOLE, angle: c.angle || 0, w: (co * sw + si * sh) / sw, h: (si * sw + co * sh) / sh }; }

export function makeDeveloper(canvas = document.createElement('canvas')) {
  let gl = null, progs, tex, size_ = [0, 0], bufs = {}, blurred = '', stamp = 0;
  const make = (kind, src) => { const s = gl.createShader(kind); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); return s; };
  function setup() {
    gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: true }); if (!gl) throw new Error('no webgl'); progs = {}; bufs = {}; tex = {}; size_ = [0, 0]; blurred = '';
    const vs = make(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}');
    for (const [k, s] of Object.entries({ COPY, LENS, DEVELOP, FINISH })) { const p = gl.createProgram(); gl.attachShader(p, vs); gl.attachShader(p, make(gl.FRAGMENT_SHADER, s)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p)); progs[k] = { p, at: {} }; }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }
  canvas.addEventListener?.('webglcontextlost', e => { e.preventDefault(); gl = null; stamp++; });
  const newTex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const put = (name, src, format) => { gl.activeTexture(gl.TEXTURE0); tex[name] ||= newTex(); gl.bindTexture(gl.TEXTURE_2D, tex[name]); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, format || gl.RGB, format || gl.RGB, gl.UNSIGNED_BYTE, src); };
  const buf = (name, w, h) => { const b = bufs[name]; if (b && b.w === w && b.h === h) return b; if (b) { gl.deleteTexture(b.t); gl.deleteFramebuffer(b.f); } gl.activeTexture(gl.TEXTURE0); const t = newTex(), f = gl.createFramebuffer(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return bufs[name] = { w, h, t, f }; };
  function pass(name, to, textures, values) {
    const o = progs[name]; gl.useProgram(o.p); gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null); gl.viewport(0, 0, to ? to.w : canvas.width, to ? to.h : canvas.height);
    const loc = k => k in o.at ? o.at[k] : o.at[k] = gl.getUniformLocation(o.p, k); Object.entries(textures).forEach(([k, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc(k), i); });
    for (const [k, v] of Object.entries(values)) { const l = loc(k); if (!l) continue; if (typeof v === 'number') gl.uniform1f(l, v); else if (k === 'place') gl.uniformMatrix3fv(l, false, v); else if (k === 'mixer' || k === 'wheel') gl.uniform3fv(l, v); else if (k === 'L') gl.uniform4fv(l, v); else gl['uniform' + v.length + 'f'](l, ...v); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const soften = (from, name, w, h, spread) => { const a = buf(name + '1', w, h), b = buf(name, w, h); pass('COPY', a, { image: from }, { go: [spread / w, 0], lit: name === 'lit' ? 1 : 0 }); pass('COPY', b, { image: a.t }, { go: [0, spread / h], lit: 0 }); return b; };
  return {
    canvas, get most() { if (!gl) setup(); return gl.getParameter(gl.MAX_TEXTURE_SIZE); }, get lost() { return stamp; },
    /* The photo itself, and the map of how far away things are (red) and where the rider is (green), if there is one. */
    image(src, w, h) { if (!gl) setup(); put('image', src); size_ = [w, h]; blurred = ''; },
    scene(src) { if (!gl) setup(); if (src) put('scene', src); else if (tex.scene) { gl.deleteTexture(tex.scene); delete tex.scene; } blurred = ''; },
    mask(i, src) { if (!gl) setup(); put('mask' + i, src, gl.LUMINANCE); },
    /* dev: the sliders. masks: [{dev}] in the order of mask(i). crop: see placing(). w, h: the size to give. focus: [x, y, distance]. */
    draw({ dev = {}, masks = [], crop = WHOLE, w, h, focus = [.5, .5, .4], seed = 1, bare = false }) {
      if (!gl) setup(); const g = k => (dev[k] || 0) / 100, [sw, sh] = size_, big = Math.max(sw, sh); if (!tex.blank) put('blank', new ImageData(1, 1));
      const scene = tex.scene || tex.blank, mapped = tex.scene ? 1 : 0, key = [g('blur'), focus].join();
      let base = tex.image; if (g('blur') > 0) { const b = buf('lens', sw, sh); if (blurred !== 'b' + key) pass('LENS', b, { image: tex.image, scene }, { amount: g('blur'), mapped, focus: [focus[0], 1 - focus[1], focus[2]], shape: [sw, sh] }); base = b.t; }
      if (blurred !== 'b' + key) { const k = n => [Math.max(8, Math.round(sw / big * n)), Math.max(8, Math.round(sh / big * n))]; soften(base, 'near', ...k(800), .62); const b = soften(bufs.near.t, 'wide', ...k(256), 1); soften(b.t, 'far', ...k(64), 1.1); blurred = 'b' + key; }
      const table = curveTable(dev.curve, dev.after); gl.activeTexture(gl.TEXTURE0); tex.table ||= newTex(); gl.bindTexture(gl.TEXTURE_2D, tex.table); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, table);
      const L = new Float32Array(96); masks.slice(0, MASKS).forEach((m, i) => LOCAL.forEach((k, n) => { L[i * 16 + n] = (m.dev?.[k] || 0) / (k === 'colorHue' ? 360 : 100) * (k === 'exposure' ? .5 : 1); }));
      const tone = (k, s) => { const a = (dev[k + 'Hue'] || 0) / 60, x = [0, 4, 2].map(o => Math.min(1, Math.max(0, Math.abs((a + o) % 6 - 3) - 1))), y = .299 * x[0] + .587 * x[1] + .114 * x[2]; return x.map(v => (v - y) * g(k + 'Sat') * s); };
      const made = buf('made', sw, sh), un = big / 1600;
      pass('DEVELOP', made, { image: base, near: bufs.near.t, wide: bufs.wide.t, far_: bufs.far.t, table: tex.table, scene, ...Object.fromEntries(Array.from({ length: MASKS }, (_, i) => ['k' + i, tex['mask' + i] || tex.blank])) }, {
        px: [Math.max(1, un) / sw, Math.max(1, un) / sh], mapped, count: Math.min(MASKS, masks.length), P0: [g('exposure') * .5, g('contrast'), g('highlights'), g('shadows')], P1: [g('whites'), g('blacks'), g('temp'), g('tint')], P2: [g('saturation'), g('clarity'), g('texture'), g('dehaze')],
        P3: [g('sharpen'), g('edges'), g('denoise'), g('fade')], P4: [g('vibrance'), dev.mono || 0, g('haze'), 0], mixer: new Float32Array(COLORS.flatMap((_, i) => [g('h' + i), g('s' + i), g('l' + i)])), wheel: new Float32Array([...tone('a', .34), ...tone('b', .3), ...tone('c', .3), ...tone('d', .3)]), lift: [g('aLum') + g('dLum'), g('bLum') + g('dLum'), g('cLum') + g('dLum')], gradeAt: [g('balance'), g('blend')], L });
      let glowing = tex.blank; if (g('glow') + g('halo') > 0) glowing = soften(made.t, 'lit', Math.max(8, Math.round(sw / big * 200)), Math.max(8, Math.round(sh / big * 200)), 1.15).t;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      // the screen counts from the bottom, a photo from the top
      const [a, b, c, d, e, f] = placing(crop, sw, sh), place = new Float32Array([a, -b, 0, -c, d, 0, c + e, 1 - d - f, 1]), one = Math.max(w, h) / 1600;
      pass('FINISH', null, { image: made.t, glowing }, { place, size: [w, h], unit: [one, one * (1.5 + 1.1 * g('grainSize'))], F0: [g('bend'), g('fringe'), g('soft'), g('glow')], F1: [g('halo'), g('vignette'), g('vigMid'), g('grain')], round_: g('vigRound'), seed, bare: bare ? 1 : 0 });
      return canvas;
    },
    free() { gl?.getExtension('WEBGL_lose_context')?.loseContext(); gl = null; }
  };
}
