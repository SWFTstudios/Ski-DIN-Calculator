/* Light that belongs to a place. The sun, the sky and one shadow picture round the rider (mountain.js) light every spot on a mountain the same way.
   This adds what makes a spot feel like somewhere: pools of lamplight, soft shade beside big things, long shadows out to where you can see, dark
   rooms, and colour thrown up from the floor.
   How: a picture of the ground, 960 metres to a side, travels with the rider. `bake` works out what light reaches each spot of it, once, a tile at a
   time. Every lit material then looks its own spot up there, so a thousand lamps cost a phone no more than one. The numbers a place gives are in
   docs/lighting.md. */
import * as T from './vendor/three-0.170.0.module.min.js';
import { villageOf } from './village.js';
import { roomAt } from './inside.js';
export const N = 320, CELL = 3, TILE = 16, SPAN = N * CELL, SIDE = TILE * CELL; // cells to a side, metres to a cell, cells to a tile, metres to a side, metres to a tile
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = t => { t = clamp(t); return t * t * (3 - 2 * t); }, half = T.DataUtils.toHalfFloat, wrap = (i, n) => ((i % n) + n) % n;

/* ---------- what reaches a spot ----------
   lamps: {s, x, up, colour, power, reach}. blocks: {s, x, r, tall, cone}, things that stand in the light. walls: {x, tall}, along the whole hill.
   dark: {s0, s1, x0, x1, level}. sun: the way to it, or null. All in metres. */
// How much of a wide, even ceiling of light something hides from a spot `d` metres from its edge: how wide it looks times how high it stands.
export const hides = (r, tall, d) => { d = Math.max(d, .05); return Math.asin(Math.min(1, r / (r + d))) / Math.PI * tall * tall / (tall * tall + d * d); };
// A lamp `up` metres high seen from the floor `d` metres to its side. Gone at `reach`.
export const pool = (up, reach, d) => d >= reach ? 0 : (1 + (d / up) ** 2) ** -1.5 * (1 - (d / reach) ** 2) ** 2;
export function lightAt({ lamps = [], blocks = [], walls = [], dark = [], sun = null, ground }, s, x) {
  const g = ground(s, x), out = { ground: g, lamp: [0, 0, 0], up: 0, open: 1, shadow: 0, top: 0, level: 1 }; let sum = 0;
  for (const b of blocks) {
    const ds = b.s - s, dx = b.x - x, d = Math.hypot(ds, dx) - b.r; if (d < b.tall * 3) out.open *= 1 - hides(b.r * (b.cone ? .7 : 1), b.tall, d);
    if (sun && d > 0) { const flat = Math.hypot(sun[0], sun[2]), along = (dx * sun[0] + ds * sun[2]) / flat; if (along > 0) {
      const top = b.tall + (b.ground ??= ground(b.s, b.x)) - g - Math.max(0, along - b.r * .5) * sun[1] / flat; if (top > 0) {
        const off = Math.abs(dx * sun[2] - ds * sun[0]) / flat, r = b.cone ? b.r * clamp(top / b.tall) : b.r, soft = .8 + along * .06, k = ease((r + soft / 2 - off) / soft) * ease(top / 2); if (k > 0) { out.shadow = 1 - (1 - out.shadow) * (1 - k); out.top = Math.max(out.top, top * k); } } } }
  }
  for (const w of walls) { const d = Math.abs(w.x - x); out.open *= 1 - .5 * w.tall ** 2 / (w.tall ** 2 + d * d); if (sun && (w.x - x) * sun[0] > 0) { const top = w.tall - d * sun[1] / Math.abs(sun[0]); if (top > 0) { out.shadow = Math.max(out.shadow, ease(top / 9)); out.top = Math.max(out.top, top); } } }
  for (const l of lamps) { const k = l.power * pool(l.up, l.reach, Math.hypot(l.s - s, l.x - x)); if (k > 0) { for (let i = 0; i < 3; i++) out.lamp[i] += k * l.rgb[i]; out.up += k * l.up; sum += k; } }
  out.up = sum ? out.up / sum : 20;
  // Something that hides the ceiling hides some of the lamps too.
  for (let i = 0; i < 3; i++) out.lamp[i] *= .35 + .65 * out.open;
  for (const r of dark) { const edge = 8, k = ease((s - r.s0 + edge / 2) / edge) * ease((r.s1 - s + edge / 2) / edge) * ease((x - r.x0 + edge / 2) / edge) * ease((r.x1 - x + edge / 2) / edge); out.level *= 1 - k * (1 - r.level); }
  return out;
}

/* ---------- the pictures every material reads ----------
   lamp: lamplight, and how open the spot is. lie: height of the ground, sun shadow, how high that shadow reaches, how high the lamps hang.
   floor: the colour of the ground, and how light the room is. */
const own = v => { v.clone = () => v; return v; }; // three.js gives each material its own copy of these, unless a copy is the thing itself
const picture = (type, Kind) => { const t = new T.DataTexture(new Kind(N * N * 4), N, N, T.RGBAFormat, type); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return own(t); };
const maps = { lamp: picture(T.HalfFloatType, Uint16Array), lie: picture(T.HalfFloatType, Uint16Array), floor: picture(T.UnsignedByteType, Uint8Array) };
const U = { lampMap: maps.lamp, lieMap: maps.lie, floorMap: maps.floor, lieOf: own(new T.Vector4()), // on, slope of the hill, middle x, middle z
  mean: own(new T.Vector4(0, 0, 0, 1)), shadeOf: own(new T.Vector4()), extra: own(new T.Vector4()) }; // shadeOf: middle and reach of the shadow picture. extra: rich, bounce, gloss, soft shade
export const LIT = Object.fromEntries(Object.entries(U).map(([k, value]) => ['place_' + k, { value }]));
for (const k of ['phong', 'lambert', 'standard', 'physical', 'toon']) if (T.ShaderLib[k]) Object.assign(T.ShaderLib[k].uniforms, LIT);
T.ShaderChunk.lights_pars_begin += `
uniform sampler2D place_lampMap,place_lieMap,place_floorMap;uniform vec4 place_lieOf,place_mean,place_shadeOf,place_extra;
float place_tone(vec4 c){return dot(c.rgb,vec3(.35,.45,.2));}`;
const PLACE = `
#if defined( RE_IndirectDiffuse )
if(place_lieOf.x>0.){
  vec3 at_=cameraPosition-vViewPosition*mat3(viewMatrix), n_=normal*mat3(viewMatrix), v_=geometryViewDir*mat3(viewMatrix);
  vec2 u_=at_.xz/${SPAN.toFixed(1)}, far_=abs(at_.xz-place_lieOf.zw);
  float in_=smoothstep(${(SPAN * .47).toFixed(1)},${(SPAN * .38).toFixed(1)},max(far_.x,far_.y));
  vec4 lamp_=mix(place_mean,texture2D(place_lampMap,u_),in_), lie_=texture2D(place_lieMap,u_), floor_=vec4(1.);
  // Flat ground needs the floor picture only where there are dark rooms.
  if(n_.y<.8||place_shadeOf.w>0.)floor_=texture2D(place_floorMap,u_);
  float h_=max(0.,at_.y-lie_.x-place_lieOf.y*at_.z)*in_, level_=mix(1.,floor_.a,in_);
  // Long shadows, beyond where the shadow picture reaches.
  vec2 out_=abs(at_.xz-place_shadeOf.xy);
  float dim_=1.-lie_.y*in_*smoothstep(.5,-1.5,h_-lie_.z)*smoothstep(place_shadeOf.z*.82,place_shadeOf.z*.98,max(out_.x,out_.y));
  reflectedLight.directDiffuse*=dim_*level_;reflectedLight.directSpecular*=dim_*level_;
  // Soft shade: beside big things, and low down on whatever stands on the floor.
  float open_=mix(1.,mix(lamp_.a,1.,smoothstep(0.,16.,h_)),place_extra.w), low_=1.-.5*place_extra.w*exp(-h_*.8)*(1.-max(n_.y,0.));
  vec3 soft_=reflectedLight.indirectDiffuse*(1.-(1.-open_)*vec3(1.06,1.,.84))*low_*level_; // shade keeps more of the blue
  // Lamps hang above: strongest from the side of the brightest pool.
  vec3 to_=vec3(0.,1.,0.);
  if(place_extra.x>0.){ float a_=place_tone(lamp_)+.02;to_=normalize(vec3(clamp((place_tone(texture2D(place_lampMap,u_+vec2(${(7 / SPAN).toFixed(6)},0.)))-a_)/a_,-1.,1.)*1.6*in_,1.,clamp((place_tone(texture2D(place_lampMap,u_+vec2(0.,${(7 / SPAN).toFixed(6)})))-a_)/a_,-1.,1.)*1.6*in_)); }
  float face_=max(0.,dot(n_,to_)*.6+.4), high_=mix(1.,clamp(lie_.w/max(lie_.w-h_,lie_.w*.6),1.,1.65)*smoothstep(1.5,.9,h_/max(lie_.w,1.)),in_);
  vec3 glow_=lamp_.rgb*high_*low_;
  soft_+=glow_*face_*BRDF_Lambert(material.diffuseColor);
  // Light that comes back up off the floor, in the floor's colour.
  float under_=(.5-.5*n_.y)*exp(-h_*.07)*place_extra.y*in_;
  soft_+=floor_.rgb*floor_.rgb*(glow_*.8+ambientLightColor+vec3(.9)*level_*open_)*under_*BRDF_Lambert(material.diffuseColor);
  reflectedLight.indirectDiffuse=soft_;
  #ifdef PHONG
    // Hard, shiny things show the lamps as highlights, and the bright ceiling along their edges.
    float shine_=smoothstep(30.,70.,material.specularShininess)*place_extra.z;
    if(shine_>0.){ vec3 hv_=normalize(to_+v_);reflectedLight.directSpecular+=glow_*pow(max(dot(n_,hv_),0.),material.specularShininess*1.6)*.55*shine_;
      vec3 r_=reflect(-v_,n_);float edge_=pow(1.-max(dot(n_,v_),0.),4.);reflectedLight.indirectSpecular+=(place_mean.rgb*1.1+vec3(.55,.58,.62)*level_)*edge_*smoothstep(-.1,.7,r_.y)*open_*.6*shine_; }
  #endif
}
#endif`;
T.ShaderChunk.lights_fragment_end += PLACE;

/* ---------- keeping the picture round the rider ---------- */
const rgb = c => new T.Color(c).toArray();
/* `place`: {lamps, walls, dark, near(s, x, far) blocks near a spot, ground(s, x), floor(s, x) colour or null, slope}. Colours are as light, not as on screen. */
export function makePlace() {
  let place = null, sun = null, tiles = [], fresh = false, slow = false, gloss = 1, shown = 0; const have = new Map(), mid = { i: 1e9, j: 1e9 };
  function bake(i, j) { // the tile i along x and j along s
    const s0 = j * SIDE, x0 = i * SIDE, c = [s0 + SIDE / 2, x0 + SIDE / 2], lamps = place.lamps.filter(l => Math.abs(l.s - c[0]) < SIDE / 2 + l.reach && Math.abs(l.x - c[1]) < SIDE / 2 + l.reach), dark = place.dark.filter(r => r.s1 > s0 - 9 && r.s0 < s0 + SIDE + 9),
      o = { ground: place.ground, walls: place.walls, dark, lamps, sun, blocks: place.near(c[0], c[1], SIDE * .75 + 40).filter(b => Math.abs(b.s - c[0]) < SIDE / 2 + b.r + b.tall * 2.2 && Math.abs(b.x - c[1]) < SIDE / 2 + b.r + b.tall * 2.2) };
    const A = maps.lamp.image.data, B = maps.lie.image.data, C = maps.floor.image.data, a = wrap(i * TILE, N), b = wrap(j * TILE, N);
    for (let v = 0; v < TILE; v++) for (let u = 0; u < TILE; u++) {
      const s = s0 + (v + .5) * CELL, x = x0 + (u + .5) * CELL, q = lightAt(place.indoors?.(s, x) ? { ...o, blocks: [] } : o, s, x), k = ((b + v) * N + a + u) * 4, f = place.floor(s, x);
      A[k] = half(q.lamp[0]); A[k + 1] = half(q.lamp[1]); A[k + 2] = half(q.lamp[2]); A[k + 3] = half(q.open);
      B[k] = half(q.ground - place.slope * s); B[k + 1] = half(q.shadow); B[k + 2] = half(q.top); B[k + 3] = half(q.up);
      for (let n = 0; n < 3; n++) C[k + n] = 255 * Math.sqrt(clamp(f ? f[n] * f.k + .9 * (1 - f.k) : .9)); C[k + 3] = 255 * q.level;
    }
  }
  return {
    // A new place, or null for none. `towards` is the way to the sun.
    set(next, towards, gentle) { place = next; sun = towards; have.clear(); tiles = []; mid.i = 1e9; fresh = !!next && !gentle; slow = false; U.lieOf.x = next ? 1 : 0; if (!next) return; U.lieOf.y = next.slope; U.mean.set(...next.mean, next.open ?? .9); U.extra.y = next.bounce ?? 1; U.extra.w = next.soft ?? 1; gloss = next.gloss ?? 1;
      // Until a spot is worked out it is open, and too far down to matter.
      for (let i = 0; i < N * N * 4; i += 4) { for (let n = 0; n < 3; n++) { maps.lamp.image.data[i + n] = half(next.mean[n]); maps.floor.image.data[i + n] = 240; } maps.lamp.image.data[i + 3] = half(next.open ?? .9); maps.lie.image.data.set([half(-6e4), 0, 0, half(20)], i); maps.floor.image.data[i + 3] = 255; } if (gentle) for (const t of Object.values(maps)) t.needsUpdate = true; },
    // The sun has moved on a little. Every shadow is worked out again on the side, and the new ones show all at once.
    turn(towards) { if (!place || fresh || slow) return false; sun = towards; have.clear(); tiles = []; mid.i = 1e9; slow = true; return true; },
    get on() { return !!place; },
    // How light the room is that you are in, for the sky behind it.
    level: (s, x) => place?.dark.length ? lightAt({ dark: place.dark, ground: () => 0 }, s, x).level : 1,
    // Where the shadow picture lies, and whether this device draws the richer light.
    shade(x, z, reach, rich) { U.shadeOf.set(x, z, reach, place?.dark.length ? 1 : 0); U.extra.x = rich ? 1 : 0; U.extra.z = gloss * (rich ? 1 : .6); },
    // The rider has moved. Tiles that came into reach are worked out for a few milliseconds a frame, and shown together.
    follow(s, x) {
      if (!place) return; const i = Math.floor(x / SIDE + .5), j = Math.floor(s / SIDE + .5), R = N / TILE / 2;
      if (i !== mid.i || j !== mid.j) { mid.i = i; mid.j = j; tiles = [];
        for (let a = i - R; a < i + R; a++) for (let b = j - R; b < j + R; b++) { const k = wrap(a, R * 2) * 64 + wrap(b, R * 2); if (have.get(k) !== a * 4096 + b) tiles.push([Math.hypot(a + .5 - i, b + .5 - j), a, b, k]); } tiles.sort((a, b) => a[0] - b[0]); shown = tiles.length; if (tiles.length > R * 8 && !slow) fresh = true; }
      // The ones round you come at once, the rest while you ride.
      const some = tiles.length > 0, until = performance.now() + (slow ? 1 : 3); let n = fresh ? 60 : 1; while (tiles.length && (n-- > 0 || performance.now() < until)) { const [, a, b, k] = tiles.shift(); bake(a, b); have.set(k, a * 4096 + b); }
      if (some && (fresh || !tiles.length || !slow && shown - tiles.length > 80)) { for (const t of Object.values(maps)) t.needsUpdate = true; U.lieOf.z = i * SIDE; U.lieOf.w = j * SIDE; fresh = slow = false; shown = tiles.length; }
    }
  };
}

/* ---------- what each made-up world is lit by ---------- */
const lamp = l => ({ ...l, rgb: rgb(l.colour) });
const SIGNS = { gate: [1.1, 30], string: [1.25, 34], bigtree: [2, 60] };
/* The Toy Store: big lamps on long cables over the whole floor, and light from every string of bulbs, sign and Christmas tree. */
function toyLamps(course) {
  const out = [], put = (s, x, up, colour, power, reach, kind) => out.push(lamp({ s, x, up, colour, power, reach, kind }));
  for (let s = 110, i = 0; s < course.length - 60; s += 78, i++) for (let j = -3; j <= 3; j++) { const x = j * 118 + (i % 2 ? 59 : 0) - 30; if (Math.abs(x) < 340 && !(course.blocks || []).some(b => b[3] > 26 && Math.hypot(b[0] - s, b[1] - x) < b[2] + 7)) put(s, x, 40, ['#ffd3a1', '#ffe2ba', '#ffc78c'][(i + j + 6) % 3], 4.6, 88, 'pendant'); }
  for (const o of course.sights) { if (o.kind === 'string' && !o.flags) put(o.s, o.x, 13, '#ffb25e', SIGNS.string[0], SIGNS.string[1], 'string'); if (o.kind === 'gate') put(o.s, o.x, o.tall, o.colour, SIGNS.gate[0], SIGNS.gate[1], 'sign'); if (o.kind === 'bigtree') put(o.s, o.x, o.tall * .6, '#ffcf70', SIGNS.bigtree[0], SIGNS.bigtree[1], 'tree'); }
  // Light under the shelves, all the way down both sides.
  for (let s = 0; s < course.length; s += 40) for (const k of [-1, 1]) put(s, k * 368, 16, '#ff9d52', 1.5, 52, 'shelf');
  return out;
}
const LOOKS = { toys: c => ({ lamps: toyLamps(c), walls: [{ x: -378, tall: 86 }, { x: 378, tall: 86 }], mean: [.9, .66, .4], open: .82, bounce: 1.1 }) };
/* Real mountains: every tree and every building stands in the light. Trees are {x, z, k, w} as drawn (makeFirs), 8.4 metres tall and 3 across at size 1. */
const TREE = t => ({ s: t.z ?? t.s, x: t.x, r: 1.7 * t.k * (t.w || 1), tall: 8.4 * t.k, cone: true });
function woods(course, group) {
  const out = []; if (!course.open) group.traverse(o => { if (o.trees) out.push(...o.trees.map(TREE)); });
  for (const b of villageOf(course)?.bases || []) for (const w of b.walls) { if (!w.solid) continue; // a building is a row of round posts as wide as its short side
    const long = Math.max(w.w, w.d), r = Math.min(w.w, w.d) / 2, turn = w.way + (w.w > w.d ? Math.PI / 2 : 0), n = Math.max(1, Math.round(long / r / 1.4)); for (let i = 0; i < n; i++) { const u = n > 1 ? (i / (n - 1) - .5) * (long - 2 * r) : 0, s = w.s + u * Math.cos(turn); out.push({ s, x: course.centre(w.s) + w.x + u * Math.sin(turn), r, tall: Math.min(14, 5 + r) }); } }
  return out;
}
/* Everything `makePlace` needs to know about a course, or null where this has nothing to add. `mountain` is what is drawn of it. */
export function litBy(course, mountain) {
  const look = LOOKS[course.decor?.look], own = course.lights?.length ? course.lights : null; if (mountain.hall || course.city || course.decor?.look && !look && !own) return null;
  const real = !look && !own, o = look ? look(course) : own ? { lamps: own.map(l => lamp({ ...l, power: l.power * (l.up > 10 ? 3 : 1.1) })), walls: course.lightWalls || [], mean: [.5, .45, .4], open: .88 } : { lamps: [], walls: [], mean: [0, 0, 0], open: .97, bounce: 0, gloss: 0 };
  const blocks = (course.blocks || []).map(([s, x, r, tall]) => ({ s, x, r, tall })).concat(real ? woods(course, mountain.group) : []), file = new Map(), G = 60, key = (a, b) => a * 4096 + b + 2048, end = Math.min(course.length, 1e5);
  for (const b of blocks) { const k = key(Math.floor(b.s / G), Math.floor(b.x / G)); if (!file.has(k)) file.set(k, []); file.get(k).push(b); }
  return { dark: course.dark || [], ...o, slope: (course.height(end - 60, 0) - course.height(60, 0)) / (end - 120), ground: course.open ? course.ground : (s, x) => mountain.ground(s, x - course.centre(s)), floor: mountain.floor || (() => null),
    // In a room you can walk into, the building round you is no shade: its own lamps are on.
    indoors: real ? (s, x) => !!roomAt(course, s, x - (course.open ? 0 : course.centre(s))) : null,
    near(s, x, far) { const out = real && course.open ? course.around(s, x, far).filter(t => t.a !== undefined).map(TREE) : []; for (let a = Math.floor((s - far) / G); a <= (s + far) / G; a++) for (let b = Math.floor((x - far) / G); b <= (x + far) / G; b++) { const l = file.get(key(a, b)); if (l) out.push(...l); } return out; } };
}

/* ---------- the lamps themselves ---------- */
/* The hanging lamps, a soft glow round every lamp, and on strong devices the light you can see in the air under one. */
export function drawLamps(course, place) {
  const g = new T.Group(), d = new T.Object3D(), c = new T.Color(), SEEN = 640, many = (geo, m, list, put, tinted = true) => { const o = new T.InstancedMesh(geo, m, Math.max(1, list.length)); o.frustumCulled = false; if (list.length) g.add(o); // with nothing in it there is no colour to read, and the shader would not compile
    // Only the lamps near enough to see.
    o.near = at => { let i = 0; for (const l of list) { if (Math.abs(l.s - at) > SEEN) continue; d.position.set(l.x, l.y, l.s); d.scale.set(1, 1, 1); put?.(l); d.updateMatrix(); o.setMatrixAt(i, d.matrix); if (tinted) o.setColorAt(i, c.setRGB(...l.rgb)); i++; } o.count = i; o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; }; return o; };
  const all = place.lamps.map(l => ({ ...l, y: course.ground(l.s, l.x) + l.up })), hung = all.filter(l => l.kind === 'pendant');
  const shade = new T.LatheGeometry([[0, 3.4], [.7, 3.2], [1.5, 2.6], [3.7, 1.2], [5.1, -.1]].map(p => new T.Vector2(...p)), 16);
  const big = () => d.scale.setScalar(1.35);
  many(shade, new T.MeshPhongMaterial({ color: '#d8423a', shininess: 80, specular: '#555', side: T.DoubleSide }), hung, big, false);
  many(new T.CylinderGeometry(.09, .09, 90, 4).translate(0, 48, 0), new T.MeshBasicMaterial({ color: '#4a3a34' }), hung, null, false);
  many(new T.SphereGeometry(1.7, 9, 7).translate(0, .3, 0), new T.MeshBasicMaterial({ color: new T.Color(2.2, 2, 1.7) }), hung, big);
  const air = (vertex, fragment) => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, side: T.DoubleSide, uniforms: { see: { value: 700 }, power: { value: 1 } }, vertexShader: 'varying vec2 u_;varying vec3 c_;varying float k_;uniform float see;' + vertex, fragmentShader: 'varying vec2 u_;varying vec3 c_;varying float k_;uniform float power;' + fragment + '\n' });
  const halo = many(new T.PlaneGeometry(2, 2), air(`void main(){u_=position.xy;c_=instanceColor;vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float d=-p.z,w=length(instanceMatrix[0].xyz);k_=smoothstep(see,see*.3,d)*smoothstep(3.,14.,d);p.xy+=position.xy*w;p.z+=min(w*.3,d*.3);gl_Position=projectionMatrix*p;}`,
    `void main(){float r=length(u_);float a=pow(max(0.,1.-r),2.6)*.55+pow(max(0.,1.-r*3.),2.)*.5;gl_FragColor=vec4(c_*a*k_*power,0.);}`), all.filter(l => !['shelf', 'sign', 'strip', 'window'].includes(l.kind)), l => d.scale.setScalar(l.kind === 'pendant' ? 13 : l.kind === 'tree' ? 26 : 9));
  const beam = many(new T.CylinderGeometry(4.6, 24, 38, 28, 1, true).translate(0, -19, 0), air(`varying vec3 n_;varying vec3 v_;void main(){u_=uv;c_=instanceColor;mat4 m=modelViewMatrix*instanceMatrix;vec4 p=m*vec4(position,1.);n_=mat3(m)*normal;v_=p.xyz;k_=smoothstep(see*.75,see*.2,-p.z)*smoothstep(6.,40.,-p.z);gl_Position=projectionMatrix*p;}`,
    `varying vec3 n_;varying vec3 v_;void main(){float e=abs(dot(normalize(n_),normalize(v_)));gl_FragColor=vec4(c_*pow(e,2.2)*pow(u_.y,1.7)*.20*k_*power,0.);}`), hung);
  for (const o of [halo, beam]) o.renderOrder = 6; g.beam = beam;
  let was = 1e9; g.follow = s => { if (Math.abs(s - was) > 40) { was = s; for (const o of g.children) o.near(s); } };
  return g;
}
