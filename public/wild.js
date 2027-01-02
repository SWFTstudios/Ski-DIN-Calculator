/* What grows between the firs: bare aspens and birches in stands of their own, and dry grass and bushes poking out of the snow wherever no
   groomer goes. The pictures are grown in Blender (tools/scans/wild.py). Each plant is one flat card that always turns to whoever looks at it,
   the sun included, so it throws a full shadow. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { RICH, LEAFY, THIN, NOISE } from './rich.js';
import { fetchSheet } from './scans.js';
const roll = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }, ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const soft = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j); return (roll(i, j) * (1 - u) + roll(i + 1, j) * u) * (1 - v) + (roll(i, j + 1) * (1 - u) + roll(i + 1, j + 1) * u) * v; };
/* How many of the trees on a mountain are leafless: aspens in Colorado and Utah, paper birches in Quebec, a few fell birches in Lapland. The
   shares are Claude's guess, not a count. High California has next to none. */
export const LEAFLESS = { copper: .16, breckenridge: .16, keystone: .16, buttermilk: .34, parkcity: .36, tremblant: .32, ruka: .14, mammoth: 0, bigbear: 0 }, shareOf = mountain => LEAFLESS[mountain] ?? .08;
// Aspens spread from the root, so they stand in groups: whether the one at x, z belongs to such a group.
export const leafless = (x, z, share) => share > 0 && soft(x / 38 + 7.3, z / 38 + 2.9) * .62 + soft(x / 13, z / 13) * .38 + (roll(x, z) - .5) * .12 < .22 + share * .72;

const blank = () => { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; }, time = { value: 0 };
function turning(m, columns, sway) {
  m.onBeforeCompile = s => {
    s.uniforms.time_ = time; s.uniforms.clear_ = RICH.clear; s.uniforms.air_ = RICH.air;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float pick;uniform float time_;')
      .replace('#include <uv_vertex>', `vec3 root_=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
        vMapUv=(mapTransform*vec3((pick+(fract(root_.x*7.31)<.5?uv.x:1.-uv.x))/${columns}.,uv.y,1.)).xy;`)
      .replace('#include <project_vertex>', `vec3 side_=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0])+1e-5);
        vec3 at_=root_+side_*position.x*length(instanceMatrix[0].xyz)+vec3(0.,position.y*length(instanceMatrix[1].xyz),0.);
        at_+=side_*${sway}*position.y*position.y*length(instanceMatrix[1].xyz)*(sin(time_*1.7+root_.x*.35+root_.z*.21)+.5*sin(time_*4.3+root_.x*1.9));
        vec4 mvPosition=viewMatrix*vec4(at_,1.);gl_Position=projectionMatrix*mvPosition;`);
    if (m.isMeshBasicMaterial) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float clear_;uniform vec3 air_;' + NOISE).replace('#include <map_fragment>', THIN + '#include <map_fragment>\ndiffuseColor.rgb*=air_;');
    else s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', 'if(diffuseColor.a<.4)discard;'); // three.js lends the shadow the plant's own limit, and grass has none
  };
  m.customProgramCacheKey = () => 'turning' + columns + sway + m.type; return m;
}
const kinds = {};
// Blades are finer than a dot, so they are blended over the snow, far ones first. The page behind the picture must not shine through, so its own see-through value is left alone.
const FAINT = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
const kind = (name, columns, wide, high, sway, faint) => kinds[name] ||= (() => {
  const map = blank(), g = new THREE.BufferGeometry(), m = turning(new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, ...(faint ? FAINT : { alphaTest: .3, ...LEAFY }) }), columns, sway), dark = turning(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, side: THREE.DoubleSide }), columns, sway);
  g.setAttribute('position', new THREE.Float32BufferAttribute([-wide / 2, 0, 0, wide / 2, 0, 0, wide / 2, high, 0, -wide / 2, high, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
  fetchSheet(name, t => { m.map = dark.map = t; map.dispose(); }); return { g, m, dark, columns };
})();
function stand(k, most, cast) { const g = k.g.clone(); g.setAttribute('pick', new THREE.InstancedBufferAttribute(new Float32Array(most), 1)); const o = new THREE.InstancedMesh(g, k.m, most); o.customDepthMaterial = k.dark; o.castShadow = cast; return o; }

const d = new THREE.Object3D(), tint = new THREE.Color();
// Bare trees where `list` says, the same list the firs take.
export function makeAspens(list, parent, cast = true) {
  if (!list.length) return null; const k = kind('aspens', 3, 4.2, 8.4, '.00025'), o = stand(k, list.length, cast), pick = o.geometry.attributes.pick;
  list.forEach((t, i) => { d.position.set(t.x, t.y, t.z); d.scale.set(t.k * 1.12 * (t.w > 1 ? 1.5 : 1), t.k * 1.12, 1); d.updateMatrix(); o.setMatrixAt(i, d.matrix); const v = .82 + .2 * roll(t.x, t.k); o.setColorAt(i, t.c ? tint.setRGB(...t.c).multiplyScalar(v) : tint.setScalar(v)); pick.array[i] = Math.floor(roll(t.z, t.x) * 3) % 3; });
  o.computeBoundingSphere(); o.boundingSphere.radius += 9; parent.add(o); return o;
}

/* Grass and bushes round the camera. The hillside is cut in squares; what grows in one follows from its place alone, so it is there again when
   you come back. */
const TILE = 12, STEP = 1.2;
export function sprouts(course, a, b) { // everything that grows in one square: {s, x, k, pick}
  const out = []; if (course.decor?.indoor || course.city || course.street) return out;
  for (let i = 0; i < TILE / STEP; i++) for (let j = 0; j < TILE / STEP; j++) {
    const p = a * TILE / STEP + i, q = b * TILE / STEP + j, s = (p + roll(p, q)) * STEP, x = (q + roll(q + 31, p)) * STEP, r = roll(p + 11, q + 5); const out_ = course.land && course.land.inside(s, x) < 1; if (out_ ? course.woods(s, x) < .04 : s < 4 || s > course.length || course.decor?.wild && s < 2100 + 260 * roll(p >> 3, q >> 3)) continue; // nothing grows on the high rock
    const patch = soft(s / 7 + 40, x / 7 + 90) * .65 + soft(s / 23, x / 23 + 11) * .35; if (patch < .47) continue; // it grows in patches, bare snow between them
    const loose = course.snow(s, x); if (loose < .3) continue; // the groomer keeps a trail clean, and people the base
    if (r > ease((patch - .45) / .2) * (loose > .8 ? .4 : .95)) continue; // deep snow buries most of it
    const bush = roll(q, p + 77) < .13; out.push({ s, x, k: .4 + .8 * roll(p + 3, q + 9) ** 1.6, pick: (bush ? 0 : 2) + (roll(p, q + 19) < .5 ? 0 : 1) });
  }
  return out;
}
export function makeWild(scene) {
  let mesh = null, on = null, most = 0; const tiles = new Map(), last = new THREE.Vector3(1e9, 0, 0);
  return {
    // `ground(s, x)`: where the snow lies. `glow(s, x)`: the light there at night. `reach` in metres, 0 for none, and at most `cap` plants.
    follow(course, ground, glow, at, reach, cap, clock) {
      time.value = clock % 3600; if (!reach) { if (mesh) mesh.visible = false; on = null; return; }
      if (most !== cap) { if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.dispose(); } mesh = stand(kind('grass', 4, .72, .72, '.05', true), most = cap, true); mesh.setColorAt(0, tint.set('#fff')); mesh.frustumCulled = false; scene.add(mesh); on = null; }
      mesh.visible = true; if (on !== course) { on = course; tiles.clear(); last.x = 1e9; }
      if (Math.hypot(at.x - last.x, at.z - last.z) < 3) return; last.copy(at);
      const s0 = at.z, x0 = at.x - course.centre(s0), found = []; if (course.decor?.look) { mesh.visible = false; return; } // nothing grows in a toy store
      for (let a = Math.floor((s0 - reach) / TILE); a <= (s0 + reach) / TILE; a++) for (let b = Math.floor((x0 - reach) / TILE); b <= (x0 + reach) / TILE; b++) {
        const id = a + ' ' + b; let t = tiles.get(id); if (!t) { t = sprouts(course, a, b); for (const o of t) { o.at = [course.centre(o.s) + o.x, ground(o.s, o.x) - .05, o.s]; o.c = glow?.(o.s, o.x); } tiles.set(id, t); }
        for (const o of t) { const l = Math.hypot(o.at[0] - at.x, o.s - s0); if (l < reach) found.push([l, o]); }
      }
      if (tiles.size > 260) tiles.clear(); // it all grows back the same
      found.sort((a, b) => a[0] - b[0]); if (found.length > most) found.length = most; found.reverse();
      const pick = mesh.geometry.attributes.pick;
      found.forEach(([l, o], i) => { const far = 1 - ease((l - reach * .8) / (reach * .2)), k = o.k * (o.pick < 2 ? 1.8 : 1) * Math.max(.02, far); d.position.set(...o.at); d.scale.set(k, k, 1); d.updateMatrix(); mesh.setMatrixAt(i, d.matrix); const v = .8 + .25 * roll(o.s, o.x); mesh.setColorAt(i, o.c ? tint.setRGB(...o.c).multiplyScalar(v) : tint.setScalar(v)); pick.array[i] = o.pick; });
      mesh.count = found.length; mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = pick.needsUpdate = true;
    }
  };
}
