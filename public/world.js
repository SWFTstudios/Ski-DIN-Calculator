/* The 3D stage. Modes: ride (one run down the mountain), show (your rider standing), demo (one trick on a loop).
   The mountain itself is in course.js (shape) and mountain.js (looks). `hill` is a small practice slope for the demos. */
import {makeCloudSea} from './cloudsea.js';
import {helmet,headRun,lookingAt} from './pov.js';
import * as STILL from './stills.js';
import {along} from './headcam.js';
import {pieceAt,throwFor,throwSki,yardSale,tickThrows,guessDin} from './yard.js';
import {closed,stepping} from './fitted.js';
import {spawn,advance,animateRide,neutral,cancelTrick,release,loadPad,thumbPad,doubleTap,pilot,buckle,bindings,haul,regrip,sit,crawl,hop,skin,NEARBY,stopAngle,wield,depthOf,catchEdge} from './freeride.js';
import {sighted,bent} from './sight.js';
import {makeRest,VIEWS,makeLook,makeFollower,makeHand,strength,carried,chase,firstPerson,eyes,makeLens,exposure} from './views.js';
import {aim as aimAction,aimSelf,aimCell,memory,inside as fromInside,onHead,makeActionLens} from './actionview.js';
import {makeCrew,CREW as POSTED} from './crew.js';
import './angles.js';
const CREW=[...POSTED,'follow','angle'];
import {makeSplit} from './split.js';
import {makeParkView} from './parkview.js';
import {named} from './parks.js';
import {realms} from './realm.js';
import {makeGates} from './raceview.js';
import {makeArrow} from './wayarrow.js';
import {nearestSpot,nextMark,waymarks} from './arena.js';
import {judge,makeMatch} from './contest.js';
import {makeContestView} from './contestview.js';
import {roar} from './arena.js';
import {bibColour} from './bib.js';
import {makeCourse,RUNS,loadRun,hasRun,wayOf,rootOf,turnsOf,partAt,mountainOf} from './course.js';
import {spotAt} from './city.js';
import {clipBoxes,makeClip} from './rooms.js';
import {PLACES,rejoin,begin,bodies,gone,turnUp as onTheirs,howMany,place as findSpot,spotOf,step as rideOn,suits} from './crowd.js';
import {makeSocial,hillId} from './social.js';
import {makeCrowdLife} from './crowdlife.js';
import {secsOf} from './gestures.js';
import {atBase,newDay,placeOf,wanted} from './population.js';
import {vistaOf,ALSO} from './vista.js';
import {makeWild,shareOf,sprouts} from './wild.js';
import {makeCrowdView,nextBody} from './crowdview.js';
import {isHerd,makeHerd} from './herd.js';
import {makeBaseView} from './baseview.js';
import {REACH} from './people.js';
import {makeReady} from './ready.js';
import {makeShopView} from './shopview.js';
import { clip, deckAt, makeDoor, roomAt } from './inside.js';
import { makeInsideView } from './insideview.js';
import {makeCloseUp} from './closeup.js';
import {eyeTo,join,standing} from './meet.js';
import {makeHangout} from './hangout.js';
import {makeDoable} from './reach.js';
import {carry} from './hangview.js';
import {SAL_IS,makeFriends,whosHere} from './smalltalk.js';
import {makeNeeds} from './needs.js';
import {makeContacts} from './contacts.js';
import {makeTape,makePlayer,distanceIndex} from './replay.js';
import {makeStudy,guestOf,cleanStyle,inWords} from './style.js';
import {pack,open as unpack,makeInbox,plain} from './net.js';
import {makeGhosts,makeLine,openLine} from './ghostline.js';
import {makeMarker,rewind} from './marker.js';
import {AIR} from './wildview.js';
import {NEAR,NEXT,across} from './wilds.js';
import {SUN,makeFar,makeFirs,makeLight,makeMountain,snowMaterials} from './mountain.js';
import {makeWet,makeBreath} from './wet.js';
import {icing,makeShards,SAYS as SNOWED} from './snowman.js';
import {seenThrough,hasLens} from './headgear.js';
import {soft as softHat} from './wear.js';
import {CHOICES,PLAIN,STEPS,guess,makeTuner,pixels,roof} from './graphics.js';
import {RICH,makeSolid,seePast} from './rich.js';
import {drawLamps,makePlace,litBy} from './lighting.js';
import {airAt,airAtHour,isDark,litHour,skyFor,clean as cleanAir} from './weather.js';
import {RATE} from './clock.js';
import {makeBeams} from './beams.js';
import {FLAKES,makeSnowfall} from './snowfall.js';
import {DEEP,makeClouds,makeTrench} from './powder.js';
import {makePrints} from './prints.js';
import { breeze } from './flow.js';
import {makeRoam} from './roamview.js';
import {makeArrivals,ARRIVALS} from './arrival.js';import {makeLiftEar} from './liftsound.js';import {underfoot} from './onfoot.js';
import {keepOut,nearest,villageOf} from './village.js';
import {makeHunt} from './finds.js';
import {FULL as FULL_PILE,helpOut,makeDigger} from './dig.js';
import {makeOutline,shovel} from './shovelview.js';
import {makeSleds,parkedBy} from './sled.js';
import {carryOver} from './convoy.js';
import {makeSledView,roost} from './sledview.js';
import {makeFindsView} from './findsview.js';
import {makePatrolView} from './patrolview.js';
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { makeRider, restAs, perform, RUN, JUMP, RAIL, jumpGround, mogul, dial, grabInfo, pace as speedOf, PIPE, pipeAt } from './rider.js';
const CLEAR = { time: 'own', sky: 'blue' }, SLOPE = .2, LOOP = 144, mod = (a, n) => ((a % n) + n) % n;
const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export function makeWorld(canvas, { hud, labels, input, run, taped, hear, turned, crossed, graphics = 'auto', weather: weatherNow, hour = () => null, helmetLamp, arriving, cheer, each }) {
  const device = { phone: /iPhone|iPad|iPod|Android/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1, memory: navigator.deviceMemory, cores: navigator.hardwareConcurrency };
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: device.phone ? 'low-power' : 'high-performance' }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .15, 900);
  const ACTIONCAM=globalThis.ACTIONCAM, actionLens=makeActionLens(gl), actionMem=memory(), selfMem={}, cellMem={};
  let action=ACTIONCAM.clean(), rate=1, owed=0, drawn=false, held=0, quiet=true; // drawn: the ride has been in the picture once, see loading.js. quiet: no pictures at all, until begin() and while a film changes from one run to the next
  const HOLD=1500; // ms the last picture may stay while a new place is got ready. After that you see what is there, never a game that stands still
  const gate_=makeReady(gl), renderLens=makeLens(gl,(sc,c)=>{if(mode!=='ride'||reel||forced){gate_.flush();return true;}const ok=gate_.look(sc,c,!(running&&(P.v>1||P.foot))&&!P.tumble,drawn?undefined:25);if(!ok&&!running){clearTimeout(owed);owed=setTimeout(once,30);}if(ok)held=0;/* Under the loading pictures the hill is drawn a few pieces at a time. */if(!drawn){drawn=ok&&!far.busy;return ok||gate_.more(6);}return ok||performance.now()>held;}), reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let solo=false, airSlow=1; // airSlow: how much slower time runs in the air and on a rail, for the trick runs (trickrun.js). Only ever when you ride alone
  let calm, shaking, handT=0, roll=0, cut=false, wear=true, watery=true, selfWipe=true; const wet=makeWet(); let lensWet=null; const offHead=()=>softHat(me.o)?P.lost:P.lost&~128; // a helmet stays on in a crash
  // Who moves with you in the picture: you, then the nearest riders.
  const lean=(p,up=new THREE.Vector3())=>up.set(0,1,p.surface==='air'?0:-p.grade).normalize();
  const riding=()=>[{r:me,p:P},...[...bots,...friends.values()].filter(b=>b.r?.root.visible).sort((a,b)=>Math.abs(a.p.s-P.s)-Math.abs(b.p.s-P.s))].slice(0,4).map(b=>({r:b.r,air:b.p.surface==='air',up:lean(b.p)}));
  { const c = gl.getContext(), x = c.getExtension('WEBGL_debug_renderer_info'); device.gpu = String(c.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : c.RENDERER)); }
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
  const light = makeLight(scene), far = makeFar(gl), feet = new THREE.Vector3(); scene.add(far);
  let where = wayOf(run) && hasRun(run) ? run : 'laps', course = makeCourse(wayOf(where)), turns = turnsOf(where), turn = null;
  const M = c => new THREE.MeshLambertMaterial({ color: c }), snow = M('#ffffff'), steel = M('#101a3c'), hot = M('#ff5a2b'), blue = M('#1b46d1'), R = rnd(77);

  /* the slope: everything inside `hill` is flat, and the group is tilted */
  const hill = new THREE.Group(); hill.rotation.x = SLOPE; scene.add(hill);
  const pg = new THREE.PlaneGeometry(200, 260, 50, 60); pg.rotateX(-Math.PI / 2); { const p = pg.attributes.position; for (let i = 0; i < p.count; i++) { const e = Math.max(0, Math.abs(p.getX(i)) - 11.5); p.setY(i, Math.min(e * .16, 9) + (e ? (R() - .3) * .7 : 0) - .05); } pg.computeVertexNormals(); }
  const [cord, powder, trodden] = snowMaterials(), tinted = (g, k) => { const n = g.attributes.position.count, p = g.attributes.position, u = g.attributes.uv; g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(k), 3)); for (let i = 0; i < n; i++) u.setXY(i, p.getX(i) / 2.4, p.getZ(i) / 2.4); return g; };
  const ground = new THREE.Mesh(tinted(pg, .97), powder), piste = new THREE.Mesh(tinted(new THREE.PlaneGeometry(22, 200).rotateX(-Math.PI / 2), .97), cord); ground.receiveShadow = piste.receiveShadow = true; hill.add(ground, piste);

  const trees = Array.from({ length: 76 }, (_, i) => ({ x: (i % 2 ? 1 : -1) * (14.5 + R() ** 1.5 * 32), y: 0, z: 0, s: R() * LOOP, k: .7 + R() * .8, a: R() * 3 })), firs = makeFirs(trees, hill); firs.forEach(m => m.frustumCulled = false);

  /* chairlift */
  const PY = 5, CH = 12, LX = -11.6, pylons = Array.from({ length: PY }, () => { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.CylinderGeometry(.16, .24, 7, 8).translate(0, 3.5, 0), steel), b = new THREE.Mesh(new THREE.BoxGeometry(3.4, .18, .3).translate(0, 7, 0), steel); g.add(a, b); hill.add(g); return g; });
  [-1.5, 1.5].forEach(o => { const w = new THREE.Mesh(new THREE.BoxGeometry(.045, .045, 240), steel); w.position.set(LX + o, 7.05, 0); w.userData.wire = 1; hill.add(w); });
  const wires = hill.children.filter(c => c.userData.wire), chairs = Array.from({ length: CH }, (_, i) => { const g = new THREE.Group(); [[.07, 1.8, .07, 0, -.9, 0, steel], [1.5, .1, .5, 0, -1.85, 0, hot], [1.5, .55, .08, 0, -1.55, -.24, hot]].forEach(([w, h, d, x, y, z, m]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); }); hill.add(g); g.userData = { up: i % 2, s: i * LOOP / CH }; return g; });

  /* park features */
  const strip = (f, d0, d1, w, m, n = 26) => { const sh = new THREE.Shape(); sh.moveTo(d0, 0); for (let i = 0; i <= n; i++) { const d = d0 + (d1 - d0) * i / n; sh.lineTo(d, f(d)); } sh.lineTo(d1, 0); const g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); g.rotateY(-Math.PI / 2); return new THREE.Mesh(tinted(g, .97), m); };
  const edge = (w, d, y, m = blue) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, .02, .16), m); b.position.set(0, y + .015, d); return b; };
  function feature(kind, m = {}) {
    const g = new THREE.Group(), white = cord; // the same snow as the piste
    if (kind === 'jump') g.add(strip(jumpGround, 6, JUMP.lip, 3.6, white), strip(jumpGround, 10.6, JUMP.end, 5, white), edge(3.6, 9.9, JUMP.h), edge(5, JUMP.knuckle, JUMP.table));
    else if (kind === 'drop') { g.add(strip(d => d < 9.2 ? 2.6 : 0, -30, 9.2, 9, white, 2)); const r = new THREE.Mesh(new THREE.DodecahedronGeometry(1.7, 0), M('#6f8fe0')); r.scale.set(2.5, .9, .5); r.position.set(0, 1.15, 9.1); g.add(r); }
    else if (kind === 'rail') { const off = RAIL.off + (m.long || 0), start = m.side ? 6.4 : RAIL.on, len = off - start + 1.2, mid = (off + start) / 2 - .1; if(!m.side)g.add(strip(d => .34 * Math.min(1, Math.max(0, (d - 6) / 2)) ** 1.4, 6, 8, 2, white, 8));
      if (m.box) { const b = new THREE.Mesh(new THREE.BoxGeometry(.62, RAIL.h - .03, len), blue), top = new THREE.Mesh(new THREE.BoxGeometry(.5, .03, len), M('#ffffff')); b.position.set(0, (RAIL.h - .03) / 2, mid); top.position.set(0, RAIL.h - .015, mid); g.add(b, top); }
      else { const b = new THREE.Mesh(new THREE.CapsuleGeometry(.075, len, 4, 10).rotateX(Math.PI / 2), hot); b.position.set(0, RAIL.h - .075, mid); g.add(b); [-.42, 0, .42].forEach(k => { const l = new THREE.Mesh(new THREE.BoxGeometry(.09, RAIL.h - .1, .09), steel); l.position.set(0, (RAIL.h - .1) / 2, mid + k * len); g.add(l); }); } }
    else if (kind === 'bumps') { const pl = new THREE.PlaneGeometry(9, 42, 54, 210).rotateX(-Math.PI / 2).translate(0, 0, 13), p = pl.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, mogul(p.getX(i), p.getZ(i)) * Math.max(0, 1 - Math.max(0, Math.abs(p.getX(i)) - 3.4)) + .01); pl.computeVertexNormals(); g.add(new THREE.Mesh(tinted(pl, .97), powder)); }
    else if (kind === 'gates') { const w = (m.freq || 2) * .3, a = m.amp || 2; for (let i = 0; i < 9; i++) { const d = (Math.PI / 2 + Math.PI * (i - 1)) / w, side = Math.sin(d * w); if (d < -8 || d > 40) continue; const pole = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1.7, 6), i % 2 ? hot : blue); pole.position.set(side * (a - .75), .85, d); g.add(pole); } }
    else if (kind === 'trees') for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1, t = new THREE.Group(); [[1.1, 1.8, 1.3, '#24498f'], [.8, 1.6, 2.3, '#2c56a8'], [.5, 1.2, 3.1, '#f7faff']].forEach(([r, h, y, c]) => { const q = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), M(c)); q.position.y = y; t.add(q); }); t.position.set(s * (4 + (i * 7 % 3)), 0, i * 4.4 - 6); g.add(t); }
    else if (kind === 'pipe') { // both walls, seen only from the inside, so the camera can stand anywhere
      const n = 22, len = 80, top = PIPE.flat + PIPE.r * PIPE.top;
      for (const s of [1, -1]) { const p = new THREE.PlaneGeometry(1, len, n, 40).rotateX(-Math.PI / 2).translate(0, 0, 14), q = p.attributes.position; for (let i = 0; i < q.count; i++) { const [x, y] = pipeAt((q.getX(i) * s + .5) * top); q.setX(i, x * s); q.setY(i, y + .012); } p.computeVertexNormals();
        const lip = new THREE.Mesh(new THREE.BoxGeometry(.07, .05, len), blue), [x, y] = pipeAt(top); lip.position.set(s * x, y, 14); g.add(new THREE.Mesh(tinted(p, .8), powder), lip); } }
    if (m.k) g.scale.set(Math.sqrt(m.k), m.k, m.k); hill.add(g); return g;
  }
  const beams = makeBeams(scene); let lampOn = helmetLamp !== false;
  /* The weather and time of day you picked, or the ones a take was recorded in. Lessons are always given on a clear day. */
  let air = cleanAir(weatherNow), reelAir = null, now_ = null, building = false; 
  // Time goes by on real mountains. Places with a light of their own keep it: Ruka by night, the made-up mountains, the city and the halls.
  const sked = () => { if (solo || building) return CLEAR; const a = reelAir || air; if (a.time !== 'go') return a; const d = course.decor, h = reelAir ? (reelAir.hour ?? 13) + (reel?.t || 0) * RATE / 60 : hour(); return h === null || d.night || d.time || d.indoor || course.city ? { ...a, time: 'own' } : { ...a, hour: h }; };
  // As it looks right now, for a recording: the light can be a little behind the clock (litHour).
  const airNow = () => { const { hour: h, ...a } = sked(); return a.time !== 'go' ? a : mountain.dark ? { ...a, time: 'night' } : { ...a, hour: Math.min(litHour(h, false), 18.99) }; };
  const darkness = (a, c) => { const dark = a.time === 'own' ? !!c.decor.night : a.time === 'go' ? isDark(a.hour) : a.time === 'night'; return dark && skyFor(a.sky, true) === 'mist' && !c.city && !c.open ? 'mist' : dark; };
  const scenery = (c, name = where) => { RICH.leafless = shareOf(mountainOf(name) || ALSO[rootOf(name)]); const dark = darkness(sked(), c), m = c.open ? makeRoam(c, dark) : makeMountain(c, dark); m.dark = dark; return m; }; let mountain = scenery(course); scene.add(mountain.group); cam.far = Math.max(900, mountain.see); // a made-up giant shows from further away

  /* snow spray and soft shadows */
  const PN = 1600, pp = new Float32Array(PN * 3).fill(-99), pv = Array.from({ length: PN }, () => [0, 0, 0, 0]), pgm = new THREE.BufferGeometry(); pgm.setAttribute('position', new THREE.BufferAttribute(pp, 3)); const puff = new THREE.Points(pgm, new THREE.PointsMaterial({ map: flake(), color: '#ffffff', size: .3, transparent: true, opacity: .62, depthWrite: false }));
  const snowClose = { value: 0 }; // 1 in a film: there, snow thrown at the lens is allowed to cover it
  // Snow in the air is a few soft puffs among a lot of fine grains. Each one has its own size and thins out as it falls, and near the camera, so it never hides you.
  const pk = new Float32Array(PN * 3); pgm.setAttribute('grain', new THREE.BufferAttribute(pk, 3));
  puff.material.onBeforeCompile = s => { s.uniforms.close = snowClose; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 grain;uniform float close;varying float vBig;varying float vSeed;varying float vThin;varying float vShade;').replace('gl_PointSize = size;', 'gl_PointSize = size*grain.x;vThin=grain.y*smoothstep(mix(.6,.08,close),mix(2.8,.5,close),-mvPosition.z);vShade=grain.z;').replace('#include <logdepthbuf_vertex>', 'vBig=close*smoothstep(9.,50.,gl_PointSize);vSeed=fract(grain.z*91.7+grain.x*37.3);\n#include <logdepthbuf_vertex>');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vThin;varying float vShade;varying float vBig;varying float vSeed;\nfloat hash_(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}\nfloat lump_(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash_(i),hash_(i+vec2(1.,0.)),f.x),mix(hash_(i+vec2(0.,1.)),hash_(i+1.),f.x),f.y);}').replace('#include <map_particle_fragment>', '#include <map_particle_fragment>\ndiffuseColor.a*=vThin;if(vBig>.01){vec2 q_=gl_PointCoord+vSeed*50.;float c_=lump_(q_*5.)*.55+lump_(q_*13.)*.3+lump_(q_*31.)*.15;diffuseColor.a*=mix(1.,.8*smoothstep(.36,.66,c_)+.5*step(.93,hash_(floor(q_*46.))),vBig);}diffuseColor.rgb*=mix(vec3(.72,.8,.93),vec3(1.),vShade);'); };
  puff.frustumCulled = false; scene.add(puff); let pi = 0;
  // The soft dot is worked out here, not painted on a canvas: iPhone browsers add faint colour noise to canvases, which showed up as rainbow speckles.
  function flake() { const n = 32, d = new Uint8Array(n * n * 4).fill(255); for (let i = 0; i < n * n; i++) { const r = Math.hypot(i % n - 15.5, Math.floor(i / n) - 15.5) / 16; d[i * 4 + 3] = 255 * Math.max(0, r < .35 ? 1 - r / .35 * .31 : .69 * (1 - (r - .35) / .65)); }
    const t = new THREE.DataTexture(d, n, n); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = t.needsUpdate = true; return t; }
  /* Snow thrown up at a point in the world, carried along by `vx,vz` and falling at the real rate. `deep` is how soft the snow is there
     (course.snow). Groomed snow is a thin fan of fine ice grains that drops at once. Cut-up snow throws lumps. Deep powder goes up as
     big soft clouds that hang behind you. `edge` spreads it along a line, for skis thrown sideways, and `fall` is how fast the hill drops. */
  const spray = (x, y, z, n, vx = 0, vz = 0, up = 1, deep = 0, edge = null, fall = 0) => {
    const chop = 4 * deep * (1 - deep), puffs = (edge ? .5 : .18) + .45 * deep * deep, fan = edge ? .5 * Math.hypot(vx, vz) : 0; // off a sideways edge it opens out like a fan
    for (let i = 0; i < n * 5; i++) {
      pi = (pi + 1) % PN; const soft = Math.random() < puffs, lump = !soft && Math.random() < Math.max(chop * .4, edge ? .45 : 0), u = edge ? Math.random() * 2 - 1 : 0, on = edge && soft ? 1.3 : 1, high = edge && !soft ? .85 : edge ? 1.05 + .2 * deep : 1, wide = edge ? .18 : .5;
      pk[pi * 3 + 2] = edge || deep > .5 ? Math.random() ** 1.3 : .5 + Math.random() * .5; // the side of a cloud away from the sun is blue grey, and that is what shows against white snow
      pk[pi * 3] = soft ? (.8 + Math.random() * .9) * ((edge ? 1.35 : .85) + (edge ? .4 : .9) * deep) : lump ? .2 + Math.random() * .24 : .07 + Math.random() * .13;
      pp.set([x + (edge ? edge[0] * u : 0) + (Math.random() - .5) * wide, y + .05, z + (edge ? edge[1] * u : 0) + (Math.random() - .5) * wide], pi * 3);
      pv[pi] = [vx * on + (Math.random() - .5) * 1.8 + (edge ? edge[0] * u * fan : 0), up * (.8 + Math.random() * 1.7) * (lump ? .75 : 1) * high + fall, vz * on + (Math.random() - .5) * 1.8 + (edge ? edge[1] * u * fan : 0), (.35 + Math.random() * .4) * (soft ? (edge ? 1.6 : 1) + (edge ? .5 : 1.1) * deep : 1), edge ? .75 - .3 * deep : .32 + .22 * deep * deep];
    } };
  const at = new THREE.Vector3(), demoSpray = (x, y, z, n) => { at.set(x, y, z); hill.localToWorld(at); spray(at.x, at.y, at.z, n, 0, .5); };
  /* The marks your skis leave. Two ribbons that forget their oldest end. */
  const TN = 420, tp = new Float32Array(TN * 24), tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); { const q = []; for (let i = 0; i < TN * 2; i++) { const a = i * 4; q.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } tg.setIndex(q); }
  // Across a track: the snow pushed up on each side, a sharp shaded edge, and a pressed floor.
  { const u = new Float32Array(TN * 16); for (let i = 0; i < TN * 2; i++) u.set([0, i, 1, i, 0, i + 1, 1, i + 1], i * 8); tg.setAttribute('uv', new THREE.BufferAttribute(u, 2)); }
  function groove() { const c = document.createElement('canvas'); c.width = 64; c.height = 1; const x = c.getContext('2d'), d = x.createImageData(64, 1), bell = (a, m, w) => Math.exp(-(((a - m) / w) ** 2));
    for (let i = 0; i < 64; i++) { const a = i / 63, lit = bell(a, .07, .06) * .75 + bell(a, .95, .05) * .5, dark = bell(a, .2, .07) * .62 + bell(a, .84, .07) * .4 + (a > .2 && a < .84 ? .22 : 0), k = lit > dark; d.data.set(k ? [255, 253, 248, 255 * Math.min(1, lit)] : [118, 136, 168, 255 * Math.min(1, dark)], i * 4); }
    x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
  const track = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ map: groove(), transparent: true, opacity: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); track.frustumCulled = false; scene.add(track);
  let ti = 0, lastMark = null;
  /* Where poles bit the snow: a small dent, pulled long in the direction you pushed yourself. The oldest ones are used again. */
  const HOLES = 120, holes = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 10).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#7688a8', transparent: true, opacity: .6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), HOLES), holeAt = new THREE.Object3D(); holes.frustumCulled = false; let hole = 0;
  const fill = () => { holeAt.scale.setScalar(0); holeAt.updateMatrix(); for (let i = 0; i < HOLES; i++) holes.setMatrixAt(i, holeAt.matrix); holes.instanceMatrix.needsUpdate = true; }; fill(); scene.add(holes);
  // A pole that is dragged scratches a thin line, laid down in short pieces.
  const LINES = 480, lines = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#7688a8', transparent: true, opacity: .42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), LINES), lineTo = new THREE.Vector3(); lines.frustumCulled = false; let line = 0;
  const smooth = () => { holeAt.scale.setScalar(0); holeAt.updateMatrix(); for (let i = 0; i < LINES; i++) lines.setMatrixAt(i, holeAt.matrix); lines.instanceMatrix.needsUpdate = true; }; smooth(); scene.add(lines);
  function scratch(p, r, on) {
    const from = r.scored ||= [null, null];
    for (const i of [0, 1]) {
      const t = r.prods?.[i], down = on && t?.on > 0 && r.driven[i] < .5; if (!down) { from[i] = null; continue; }
      const { x, z } = t.at, y = mountain.ground(z, x - course.centre(z)); if (t.hit > .3) spray(x, y, z, 1.2 + p.soft, 0, 0, .3 + .2 * p.soft, p.soft);
      const was = from[i], far = was ? Math.hypot(x - was.x, z - was.z) : 9; if (far > 3) { from[i] = new THREE.Vector3(x, y, z); continue; } if (far < .3) continue;
      holeAt.position.set((x + was.x) / 2, (y + was.y) / 2 + .01, (z + was.z) / 2); holeAt.lookAt(lineTo.set(x, y + .01, z)); holeAt.scale.set(.011 + .02 * p.soft, 1, far * 1.04); holeAt.updateMatrix(); line = (line + 1) % LINES; lines.setMatrixAt(line, holeAt.matrix); lines.instanceMatrix.needsUpdate = true; was.set(x, y, z);
      if (Math.random() < .1 * Math.min(1, p.v / 8)) spray(x, y, z, .4, 0, 0, .22, p.soft);
    }
  }
  // Poles at work: a crunch of grains as each tip bites, a little more while you lean on it, and a flick behind you as it comes out.
  const biteAt = new THREE.Vector3(), biteBy = new THREE.Vector3();
  function bite(p, r, way) {
    if (!r.poles.length) return; const on = p.surface === 'snow' && !p.foot, had = r.bit ||= [0, 0]; scratch(p, r, on);
    for (const i of [0, 1]) {
      const now = on ? r.driven[i] : 0, was = had[i]; had[i] = now; if (now < .5 && was < .5) continue;
      r.body.localToWorld(biteAt.copy(r.tips[i])); const x = biteAt.x, z = biteAt.z, y = mountain.ground(z, x - course.centre(z)), soft = p.soft, sx = Math.sin(way), sz = Math.cos(way);
      if (now >= .5 && was < .5) {
        spray(x, y, z, 2.6 + soft, -sx * .3, -sz * .3, .45 + .3 * soft, soft);
        const e = .5, up = biteBy.set(-(mountain.ground(z, x + e - course.centre(z)) - y) / e, 1, -(mountain.ground(z + e, x - course.centre(z + e)) - y) / e).normalize(), wide = .028 + .05 * soft;
        holeAt.position.set(x, y + .012, z); holeAt.quaternion.setFromUnitVectors(holeAt.up, up); holeAt.rotateY(way); holeAt.scale.set(wide, 1, wide * 2.4); holeAt.updateMatrix(); hole = (hole + 1) % HOLES; holes.setMatrixAt(hole, holeAt.matrix); holes.instanceMatrix.needsUpdate = true;
      } else if (now < .5) spray(x, y, z, 2.6 + 2 * soft, -sx * 1.2 + sx * p.v * .3, -sz * 1.2 + sz * p.v * .3, .8 + .5 * soft, soft);
      else if (Math.random() < .12 + .3 * soft) spray(x, y, z, .4, -sx * .5, -sz * .5, .35, soft);
    }
  }
  // In deep snow you leave a trench instead, and throw up clouds (powder.js). Everyone on this screen has their own.
  const clouds = makeClouds(scene), trenches = new Set(), prints = makePrints(scene, trodden, (x, z) => mountain.drawn(z, x - course.centre(z)), SUN);
  const wipe = () => { tp.fill(0); tg.attributes.position.needsUpdate = true; lastMark = null; fill(); smooth(); clouds.clear(); prints.clear(); mine.lay = null; trenches.forEach(t => t.clear()); };
  const lying = (p, own, far) => { if (own.lay && Math.hypot(p.s - own.lay.s, p.x - own.lay.x) > far) own.lay = null; return !!own.lay; };
  function trench(p, r, own) {
    // Crawling, or sliding along on your side, you plough one wide furrow.
    const flat = p.tumble > 0 ? .4 : p.prone > .5 ? .29 : 0, soft = flat ? course.snow(p.s, p.x) : p.soft;
    const sled = p.sled >= 1, soft_ = sled ? course.snow(p.s, p.x) : soft, in_ = (flat || (sled ? !(p.sledAir > 0) : p.surface === 'snow' && !p.foot) && !(p.down > .2)) && !p.pipe && soft_ > DEEP; if (!in_) { own.trench?.cut(null); return false; }
    // Back on your feet you are still in the hole you made lying down: nothing new is cut until you are out of it.
    if (flat) own.lay = { s: p.s, x: p.x }; else if (lying(p, own, 1.2)) { own.trench?.cut(null); return true; }
    if (!own.trench) trenches.add(own.trench = makeTrench(scene, powder, (x, z) => mountain.ground(z, x - course.centre(z)), SUN));
    const { side, half, way } = wake(p, r), k = Math.min(1, (soft_ - DEEP) / .3), x = course.centre(p.s) + p.x, z = p.s, edge = p.edge, bank = .05 + .05 * Math.min(1, p.v / 12), y = p.y - (sled ? .05 : p.sink), d = mountain.ground(z, p.x) - y;
    own.trench.light(mountain.tint && ((z, x) => mountain.tint(z, x - course.centre(z))));
    // The outside of a turn gets the pile. `edge` is above zero when you turn left, so the outside is on the right.
    own.trench.cut({ x, z, vx: Math.sin(way), vz: Math.cos(way), w: sled ? .44 : flat || half, d: Math.max(.03, d * k), floor: r.board || flat ? 1.02 : .9, left: k * (bank + .13 * Math.max(0, -edge)), right: k * (bank + .13 * Math.max(0, edge)) });
    own.trench.send(); return true;
  }
  // Which way you are going, which way is out of the turn, and how wide a path your skis or board push through the snow.
  function wake(p, r) {
    const way = p.turn + (course.turned ? course.turned(p.s) : Math.atan(course.bend(p.s))), out = -(Math.sign(p.edge) || 1), across = Math.abs(Math.sin(r.board ? p.yaw - p.turn : p.slash * 1.4));
    return { way, side: [Math.cos(way) * out, -Math.sin(way) * out], half: (r.board ? .2 : .27) + .05 * Math.abs(p.edge) + across * (r.board ? .55 : .6) };
  }
  // The floodlit runs are the only dark place. The practice slope and the rider screens keep their daylight.
  let night = 0, aired = '', crept = 0; const laid = new THREE.Vector3(); const flakes = makeSnowfall(scene), hue = new THREE.Color();
  const wallClock = () => reel ? (reelAir?.at || 0) + reel.t : Date.now() / 1000;
  far.easy = () => mode === 'ride' && !reel && !forced && !split.on;
  far.fresh = () => { aired = ''; }; // the real mountains have arrived: light them
  // The light that belongs to this place: its lamps, shade and long shadows (lighting.js).
  const ambience = makePlace(); let gentle = false /* the light round you comes in a piece at a time */, lampsOf = null, lit_ = null;
  function lay(c) {
    lit_ = c && mountain;
    const p = c && litBy(c, mountain); if (p || ambience.on) ambience.set(p, night ? null : SUN.toArray(), gentle); gentle = false;
    if (p?.lamps.length && lampsOf !== mountain) { lampsOf = mountain; mountain.lamps = drawLamps(c, p); mountain.group.add(mountain.lamps); }
  }
  let room_ = 1;
  const shine = () => { const l = ambience.level(cam.position.z, cam.position.x); room_ += (l - room_) * .1; if (Math.abs(l - room_) < .003) room_ = l; far.dim(room_); light.dim(room_); if (lit_ && lit_ !== mountain) lay(course); if (!ambience.on) return; const t = light.sun.target.position; ambience.follow(P.s, course.centre(P.s) + P.x); ambience.shade(t.x, t.z, STEPS[step].shade ? STEPS[step].reach : 0, STEPS[step].rich); if (lampsOf === mountain) { mountain.lamps.follow(P.s); mountain.lamps.beam.visible = STEPS[step].rich > 0; } };
  // Where the land goes on to the horizon, clear air has no end. Haze that the weather brings closes it in as it always did.
  function outlook(o) { const open = o.see >= mountain.see * .98; course.land && mountain.air(...open ? [1e6, 2e6] : [o.see * .5, o.see]); if (open) { scene.fog.near = 0; scene.fog.far = AIR; } }
  let skew = 0; const UP_ = new THREE.Vector3(0, 1, 0); // how far round north has gone since you dropped in, from crossing onto maps that lie another way
  function sky() {
    const ride = mode === 'ride', a = ride ? sked() : CLEAR, hall = ride && !!mountain.hall, on = ride && mountain.night, key = [a.time, a.sky, on, hall, ride, mountain.see, where].join();
    const goes = a.time === 'go' && !on, h = goes ? litHour(a.hour, false) : 0, creep = Math.floor(h * 120); far.creep();
    if (key === aired && a.sky !== 'change' && creep === crept) return; crept = creep; const fresh = key !== aired; aired = key; night = on;
    // Daylight on a floodlit trail that nobody has asked to be anything else is still its own night.
    const see = ride ? mountain.see : 620, o = now_ = goes ? airAtHour(h, skyFor(a.sky, mountain.mist), wallClock(), see) : airAt({ time: on ? 'night' : a.time === 'own' || a.time === 'night' ? ride && course.decor.time || 'day' : a.time, sky: hall ? 'blue' : skyFor(a.sky, mountain.mist) }, wallClock(), see);
    if (fresh || goes) SUN.set(...o.sun).normalize().applyAxisAngle(UP_, skew);
    if (fresh) { lay(ride ? course : null); laid.copy(SUN); } else if (goes && laid.distanceTo(SUN) > .06 && ambience.turn(SUN.toArray())) laid.copy(SUN);
    scene.userData.night = !!on || o.cover > .5; light.air(o, hall, o.see); far.wide(ride && mountain.wide); if (ride && mountain.wide) outlook(o); if (ride) far.look(hall ? null : vistaOf(rootOf(where), mountainOf(where))); far.air(o, on, ride && mountain.north, ride && !on, ride && course.decor.newyork, hall || !ride || course.decor.street); far.visible = !hall;
    // Powder, spray and tracks are not lit by the lamps, so they get the light of the hour here.
    const k = o.dust, put = (c, v) => c.setRGB(...v, THREE.SRGBColorSpace);
    put(puff.material.color, k); put(track.material.color, on ? [.667, .706, .792] : k); holes.material.color.set(on ? '#3c465e' : '#7688a8'); clouds.colour(on ? '#aeb8cc' : put(hue, k));
  }
  // The mountain is only built again when it goes from day to night or back: the floodlights and the light on the snow are part of it.
  function settle(show = !running) {
    if (!mountain.hall && darkness(sked(), course) !== mountain.dark) { goMountain(where, course); wipe(); mine.stand = {}; /* prints and tracks were painted in the old light */ if (mode === 'ride') mountain.build(P.s - 60, P.s + 130); }
    if (show && me) once();
  }
  // Night falls, or day breaks, while you stand still for a moment, never while you ride. Until then the light waits (litHour in weather.js).
  let idle = 0;
  function nightfall(dt) {
    if (mountain.hall || darkness(sked(), course) === mountain.dark || P.v > .3 || P.surface !== 'snow' || P.rail || P.tumble || P.fix || match || race || gate || split.on || reel || hang.talk || arrivals.on) { idle = 0; return; }
    if ((idle += dt) > 2) { idle = 0; settle(false); }
  }
  // Snow in the air, for the picture `cam` is about to take. `real` is 0 when the camera has just jumped.
  const under = () => !!course.city?.roof && course.city.roof(cam.position.z, cam.position.x, cam.position.y - 1) < 1e6; // no snow falls under a roof
  const snowing = (cam, real, tall = canvas.clientHeight) => flakes.show(cam, mode === 'ride' && !mountain.hall && !den && !under() && now_ ? now_.fall : 0, FLAKES[step], now_?.flakes, real, tall);
  const mine = { get last() { return lastMark; }, set last(v) { lastMark = v; } };
  /* Boots, mittens, knees and wherever you sit or lie leave prints (prints.js), and powder puffs up as they go in and come out. */
  function steps(p, r, own, dt) {
    const down = p.tumble > 0 && !(p.rise > .5), low = p.prone > .5, sat = p.seat > .7; own.stand ||= {};
    if (!p.foot && !down && !sat || p.sled > 0) { own.stand = {}; return; }
    const soft = course.snow(p.s, p.x), thick = depthOf(soft), furrow = soft > DEEP && (down || low || lying(p, own, 1)); // in the furrow there is nothing left to print on
    prints.light(mountain.tint && ((z, x) => mountain.tint(z, x - course.centre(z))));
    for (const [kind, i, x, y, z, yaw] of r.parts({ feet: p.foot && !low && !furrow, knees: low && !furrow, hands: (low || down || sat) && !furrow, seat: sat && !furrow, side: down && !furrow })) {
      const body = kind === 'seat' || kind === 'side', gone = prints.touch(own.stand, kind + i, kind, x, y, z, yaw, dt, { least: -.025, firm: body ? .035 : kind === 'knee' ? .016 : .02, most: body ? .3 : .5 });
      if (thick > .15 && Math.abs(gone) > .06) spray(x, y + Math.abs(gone), z, gone < 0 ? 2 : 1, Math.sin(yaw) * p.v * .7, Math.cos(yaw) * p.v * .7, gone < 0 ? .75 : .45, soft);
    }
  }
  /* Standing still in a storm you slowly turn into a snowman, and moving bursts it (snowman.js). Friends and replays bring their own number, so for them `live` is off. */
  const shards = makeShards(scene), roofed = p => !!den && p === P || !!course.city?.roof && course.city.roof(p.s, p.x, p.y + 1) < 1e6;
  function snowIn(p, r, dt, live = true) {
    const was = r.iced || 0, got = live ? icing(p, dt, roofed(p) ? 0 : outside.fall || 0) : '', k = p.iced || 0;
    if (got === 'done' && p === P) { p.msg = SNOWED; p.ttl = 5; }
    if (k < was - .1 && was > .12) {
      const at = r.burst(); if (Math.abs(p.s - r.icedAt) > 3) at.length = 0; // put somewhere else, not broken out
      if (p.msg === SNOWED) p.ttl = 0; const way = p.turn + (course.open ? p.base || 0 : course.turned(p.s)), vx = Math.sin(way) * p.v, vz = Math.cos(way) * p.v;
      shards.burst(at, vx, vz, was); for (const [x, y, z, big] of at) spray(x, y, z, Math.ceil(7 * was), vx * .5, vz * .5, .9 + big, .6);
      if (p === P && at.length) (cues ||= []).push(['scoop', .5 + .5 * was], ['bite', .4 * was]);
    }
    r.iced = k; r.icedAt = p.s; r.ice(k, outside.wind);
  }
  function mark(p = P, r = me, own = mine, dt = 1 / 60) {
    steps(p, r, own, dt); r.caked.step(dt, p, p.surface === 'air' ? 0 : depthOf(p.foot || p.tumble > 0 ? course.snow(p.s, p.x) : p.soft), outside.fall || 0); snowIn(p, r, dt, !(reel && p === P));
    const sled = p.sled >= 1;
    if (trench(p, r, own) || p.surface !== 'snow' && !sled || p.v < .4 || p.sledAir > 0) { own.last = null; return; }
    if (!sled !== !own.sled) { own.sled = sled; own.last = null; }
    const cx = course.centre(p.s), flat = Math.cos(p.wall || 0), up = Math.sin(p.wall || 0), w = r.board ? .13 : .05, now = (sled ? [-.49, 0, .49] : r.board ? [0] : [-.13, .13]).map(o => { const off = Math.abs(p.slash), a = (off > .12 ? p.turn : p.yaw) + p.base, c = Math.cos(a), s = Math.sin(a), wide = sled ? o ? .15 : .4 : p.tumble > 0 ? .6 : w * (1 + 3 * Math.abs(Math.sin(p.yaw - p.turn)) + p.brake * 2 + 1.6 * p.soft) + 1.3 * Math.abs(Math.sin(off * 1.4)); return [-1, 1].map(k => { const x = p.x + (o + k * wide / 2) * c * flat, z = p.s - (o + k * wide / 2) * s; return [cx + x - .014 * up, course.height(z, x) + .014 * flat, z]; }); });
    if (own.last && Math.hypot(p.s - own.last.s, p.x - own.last.x) < .28) return;
    if (own.last) now.forEach(([a, b], i) => { const [c, d] = own.last.now[i]; tp.set([...c, ...d, ...a, ...b], (ti % (TN * 2)) * 12); ti++; });
    own.last = { s: p.s, x: p.x, now }; tg.attributes.position.needsUpdate = true;
  }
  const shGeo = new THREE.CircleGeometry(.42, 18).rotateX(-Math.PI / 2), shMat = new THREE.MeshBasicMaterial({ color: '#3558b8', transparent: true, opacity: .26, depthWrite: false });
  let mode = 'ride'; const photo = new THREE.PerspectiveCamera(34, 1.6, .05, 900), ray = new THREE.Raycaster();
  const addRider = o => { const r = makeRider(o); r.shadow = new THREE.Mesh(shGeo, shMat); r.root.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); (mode === 'ride' ? scene : hill).add(r.root, r.shadow); return r; };

  /* ---------- state ---------- */
  let ajarNow = 0, ajarTo = 0, focus = '', lit = '', me = null, bots = [], demo = null, clock = 0, speed = 1, orbit = { a: .5, v: 0 }, running = false, raf = 0, last = 0, still = false;
  let capture; let indoorLane=RUNS.bigsnow.lanes[0][1];const laneName=x=>RUNS.bigsnow.lanes.find(l=>l[1]===x)?.[0]||'Open slope'; const P = spawn(course,4,course.decor.indoor?indoorLane:0); P.startLine=course.decor.indoor?laneName(indoorLane):"Course"; let lastAir = 0;
  const browse={on:false,k:0,eye:null,at:null,me:true}; let sightOpen = 0, view = 'mid', left = null, hold = 0; /* how firmly a drag has hold of the camera: it eases in and out, so nothing jumps */ const gaze = makeLook(), follower = makeFollower(), hand = makeHand(), mem = eyes(), filmed = () => arrivals?.films(), firstView = () => mode === 'ride' && view === 'eye' && !filmed() && !browse.on, actionView = () => mode === 'ride' && view === 'action' && !filmed(), selfView = () => mode === 'ride' && view === 'self' && !!reel, cellView = () => mode === 'ride' && view === 'cell' && !!reel, handView = () => selfView() || cellView();
  const snowAt = (x, z) => mountain.ground(z, x - course.centre(z)); // the height of the snow at a spot in the world
  // Arriving by helicopter, before the ride (arrival.js). While you are aboard the ride waits, and until you have landed its camera has the picture.
  let arrivals = null; const onArrive = o => arriving?.(o);
  // Skis or board on your feet, on your shoulder, or lying in the snow where you left them.
  const slopeUp = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), faceQ = new THREE.Quaternion();
  function kit() {
    if (me.bare !== (P.foot || P.flung > 0)) { me.bare = P.foot || P.flung > 0; me.equip(!me.bare); }
    const lies = me.bare && !(P.sled > 0) && !P.haul && !(P.lost & 3) && P.kit;
    strew(P, me);
    if (left && (!lies || left.of !== me)) { left.removeFromParent(); left = null; }
    if (lies) {
      if (!left) { scene.add(left = me.leave()); left.of = me; }
      const { s, x } = lies, h = (a, b) => mountain.ground(s + a, x + b);
      left.position.set(course.centre(s) + x, h(0, 0) - .02, s);
      restAs(left, lies, faceQ.setFromUnitVectors(UP, slopeUp.set(h(0, -.4) - h(0, .4), .8, h(-.4, 0) - h(.4, 0)).normalize()), lies.heading + lies.turn + course.turned(s), 1 / 60);
    }
    const shut = closed(P, me.onFeet.quick), at = me.into; me.clamps(shut);
    // Boots go into the bindings that lie there one at a time, and come out of them the same way instead of jumping (rider.js moves the legs along).
    if (!P.foot) at.w = [1, 1]; else { const w = P.fix ? stepping(P, me.onFeet.quick) : [0, 0], k = Math.exp(-Math.max(0, Math.min(.1, P.sway - at.t || 0)) * 9 - P.v * .5); at.w = P.haul || !left ? w : w.map((v, i) => Math.max(v, at.w[i] * k)); }
    at.t = P.sway; at.shut = shut.bind; at.on = !!left && P.foot && !P.tumble; if (at.on) { left.updateMatrixWorld(true); left.traverse(m => { if (m.userData.bind !== undefined) at.at[m.userData.bind].copy(m.matrixWorld); }); }
  }
  // Gear that came off in a crash: flying, sliding, then lying in the snow until it is picked up.
  const mess = new Map();
  function strew(p, r) {
    let on = mess.get(r); if (!p.lost) { if (on) { on.forEach(m => m?.removeFromParent()); mess.delete(r); } return; }
    if (!on) mess.set(r, on = []);
    for (let i = 0; i < 8; i++) {
      const o = p.lost >> i & 1 ? throwFor(p, i) : null; if (!o) { if (on[i]) on[i].visible = false; continue; }
      const m = on[i] ||= r.piece(i), f = pieceAt(o, i, course.height); if (!m.parent) scene.add(m); m.visible = true;
      m.position.set(course.centre(f.s) + f.x, f.y, f.s); const h = (a, b) => course.height(f.s + a, f.x + b);
      if (f.down) m.quaternion.setFromUnitVectors(UP, slopeUp.set(h(0, -.3) - h(0, .3), .6, h(-.3, 0) - h(.3, 0)).normalize()); else m.quaternion.identity();
      m.quaternion.multiply(faceQ.setFromEuler(tumbleE.set(f.pitch, f.yaw + course.turned(f.s), f.roll)));
    }
  }
  const tidy = r => { sledView.gone(r); mess.get(r)?.forEach(m => m?.removeFromParent()); mess.delete(r); }; // before a rider is taken away
  const tumbleE = new THREE.Euler(0, 0, 0, 'YXZ');
  // A friend's phone only says what they have lost. Where it lands is worked out here, from how fast they were going.
  function dropped(p, dt) {
    const fresh = p.lost & ~(p.hadLost || 0); p.hadLost = p.lost; const way = p.turn + p.base, vel = [p.v * Math.sin(way), 1, p.v * Math.cos(way)], at = [p.x, p.y + .8, p.s];
    if (fresh & 1) throwSki(p, 0, at, vel); if (fresh & 2) throwSki(p, 1, at, vel); if (fresh & 252 && !p.yard) { const l = p.lost; p.lost &= 3; yardSale(p, at, vel, { poles: true }); p.lost = l; }
    if (!p.lost) p.off0 = p.off1 = p.yard = null; tickThrows(p, dt);
  }
  function lens() { me?.inside(firstView()||actionView()&&fromInside(action)||!!demo?.eye); me?.camera?.ghost(selfView()); me?.cell?.ghost(cellView()); const near = demo?.eye ? .025 : firstView() || actionView() || handView() ? .05 : .15; if (cam.near !== near) { cam.near = near; cam.updateProjectionMatrix(); } }
  /* Recording and replays. `tape` is the line being recorded. `reel` is one being played back: the ride physics rest, and the
     recorded state goes through the same rider, snow and cameras instead. */
  let self=null, cell=null, tape=null, reel=null, forced=null, worn=null; // `worn` is the clip's action camera settings now in use
  /* Turning off onto another trail while you ride. A little before each turn-off the other way down is made ready. Keep to its side, or tap its
     name, and the hill ahead becomes that trail. Everything up to there is the same, so your speed, points and recording go on. */
  const ASK=170;
  let race=null; // the gates that stand on the hill
  const reach=()=>{cam.far=mountain.wide?60000:Math.max(900,mountain.see);cam.updateProjectionMatrix();};
  reach();
  function goMountain(name,made,built){
    race?.dispose();race=null;arrivals.stop();where=name;skew=0;far.face(0);turn=null;turns=turnsOf(name);const shown=mountain.group.visible;mountain.dispose();course=made||makeCourse(wayOf(name));mountain=built||scenery(course);mountain.group.visible=shown;scene.add(mountain.group);aired='';reach();
  }
  /* Over the top and down the other side. Resorts that are neighbours share the land between them (wilds.js). Well before you reach the next one its
     map is made ready, and as you come to the edge of it you are on it: the same snow, speed and direction, in its numbers. */
  let over=null;const ridden=new Map(); // maps you have been on since you dropped in, so the way back is quick
  const forget=()=>{over?.hill?.dispose();over=null;};
  function beyond(){
    const land=course.land;if(!land||reel||match||solo||split.on||gate||mode!=='ride'||arrivals.holds()){forget();return;}
    const n=land.coming(P.s,P.x);if(!n||n.far>NEAR||n.far>land.gone(P.s,P.x)){forget();return;}
    if(over?.run!==n.run){
      forget();const o=over={run:n.run,made:null,hill:null,ready:false};
      loadRun(n.run).then(()=>{if(over===o)o.made=ridden.get(n.run)||makeCourse(wayOf(n.run));}).catch(e=>{console.warn(e);o.made=false;});return;
    }
    if(!over.made)return;
    // Its snow and trees are laid out round where you will be, a piece a frame, so nothing stops when you get there.
    if(!over.hill){over.hill=scenery(over.made,n.run);return;}
    const at=across(land,over.made.land).spot(P.s,P.x);over.ready=!over.hill.ready(...at)||over.ready;
    if(!over.ready&&n.far>40||n.far>NEXT||n.far+40>land.gone(P.s,P.x)||P.surface==='air'&&n.far>40||P.rail||P.tumble||P.down||P.fix||P.sledAir>0||P.sled>0&&P.sled<1)return; // not in the middle of getting on or off a snowmobile
    const {made,hill}=over;over=null;cross(n.run,made,hill);
  }
  function cross(to,made,built){
    const from=course, P0=[P.s,P.x], k=across(from.land,made.land), q=new THREE.Quaternion().setFromAxisAngle(UP_,k.turn), turned_=skew+k.turn, tilt=follower.tilt;
    ridden.set(where,course);ridden.set(to,made);endTape();goMountain(to,made,built);gentle=true;skew=turned_;far.face(skew);stood=null;
    k.move(P);if(P.kit)[P.kit.s,P.kit.x]=k.spot(P.kit.s,P.kit.x);if('sledY' in P)P.sledY=null;
    P.nextRail=P.missed=P.approach=P.takeoff=null;if(P.surface!=='air')P.y=course.height(P.s,P.x);course.at(P);
    for(const v of [cam.position,look]){[v.z,v.x]=k.spot(v.z,v.x);v.y+=k.up;}
    cam.quaternion.premultiply(q);for(const m of [mem,actionMem,cellMem]){m.q?.premultiply(q);if(m.way!==undefined)m.way+=k.turn;}selfMem.dir?.applyQuaternion(q);selfMem.spin?.applyQuaternion(q);
    follower.reset();follower.tilt=tilt;gaze.track=null;
    // Your crew come over with you, where they are and as fast as they go.
    const along_=bots.filter(b=>b.lead&&!b.gone&&!b.out&&!team_.has(b)&&Math.hypot(b.p.s-P0[0],b.p.x-P0[1])<150);
    scatter();for(const b of along_){carryOver(b,k,course);b.out=b.first=false;b.shown=true;if(b.r)b.r.moved=null;}
    wipe();mine.stand={};mountain.build();crossed?.(from,course);
  }
  /* In free roam the lifts run. Stop where one loads and you can ride it up: it asks the same way a turn-off does. */
  /* The marker, and the little flag that shows where it stands. It is planted beside your line, so you don't ride through it. */
  const marker=makeMarker();let flag=null;
  function plant(){
    const on=marker.at&&marker.at.run===where&&mode==='ride'&&!reel&&!split.on&&!solo;
    if(!on){if(flag)flag.visible=false;return;}
    if(!flag){
      flag=new THREE.Group();const pole=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,1.5,6),new THREE.MeshStandardMaterial({color:0x15191b,roughness:.6})), cloth=new THREE.Mesh(new THREE.PlaneGeometry(.52,.32),new THREE.MeshStandardMaterial({color:0xceff29,roughness:.8,side:THREE.DoubleSide}));
      pole.position.y=.75;cloth.position.set(.27,1.32,0);flag.add(pole,cloth);scene.add(flag);
    }
    const {s,x,base,turn}=marker.at, way=base+turn, fs=s-1.2*Math.sin(way), fx=x+1.2*Math.cos(way);
    flag.position.set(course.centre(fs)+fx,snowAt(course.centre(fs)+fx,fs)-.05,fs);flag.visible=true;
  }
  /* Things to pick up and things to find (finds.js). In a replay the poms pop again, but nothing is earned twice. */
  const hunt=makeHunt(), finds=makeFindsView(scene);let cheers=null;
  function seek(dt,f){
    cheers=null;if(split.on||solo||mode!=='ride'){finds.hide();return;}
    if(hunt.course!==course)hunt.enter(course,where);
    const list=hunt.step(P,dt,{live:!f,pay:!match,hide:!match&&!f});finds.step(hunt,P,list,dt,{calm:calm??reduced.matches,ground:snowAt,hide:!match&&!f,light:STEPS[step].rich?1:.6});
    if(list.length){if(!f)cheer?.(list,hunt.total);cheers=list.map(e=>e.kind==='found'?[e.f.item?'gear':'mitten',course.made?1:.6]:e.kind==='pom'?['pom',1,{row:e.row}]:e.kind==='smash'?['crash',1,e.o]:[e.kind,e.kind==='points'&&!course.made?.75:1,{n:e.n||0}]);}
    // Two soft notes from the side something is hidden on: once as you come near and once when it is right there. It never repeats, see whisper() in finds.js.
    else if(!f&&!match&&dt){const near=hunt.whisper(P,dt);if(near){const a=near.o.s-P.s,b=near.o.x-P.x,w=P.turn+(course.open?P.base||0:0);cheers=[['twinkle',(course.made?1:.7)*(near.n>1?1:.6),{pan:-(b*Math.cos(w)-a*Math.sin(w))/(near.d+3)}]];}}
  }
  const CREW_ID=['pip','moss','juno','tuck'];let cues=null; // small sounds asked for from outside
  let boarding=0, stood=null; // the lift you are getting on, and where you last dropped in
  function atLift(dt){
    const l=!P.rail&&P.surface==='snow'&&!P.fix&&!P.foot&&P.v<9?course.liftAt(P.s,P.x):null;
    if(boarding){if((boarding-=dt)>0)return;boarding=0;if(!l)return;if(l.heli){turn=null;turned?.(l);return;}const {points,stats,time}=P, spot=course.spots.find(o=>o.lift&&o.name===l.name);put(spot);Object.assign(P,{points,stats,time,going:true});P.msg=l.name;P.ttl=1.65;turn=null;turned?.(true);return;}
    turn=l?{lift:l,title:l.name,level:'blue',side:0}:null;
  }
  // Stand at one of the places you can drop in, facing the way down.
  function put(o,v=0){
    arrivals.stop();    if(course.spots.includes(o)||o.course===course)stood=o;
    scatter();
    Object.assign(P,spawn(course,o.s,o.x),{base:o.base,v,going:v>0});P.startLine=o.name;course.at(P);
    P.grade=course.pitch(P.s,P.x);P.vy=P.v*P.grade/Math.hypot(1,P.grade);tp.fill(0);lastMark=null;prints.clear();mine.stand={};lastAir=0;roll=0;Object.assign(mem,eyes());gaze.a=gaze.e=0;left?.removeFromParent();left=null;
    mountain.build();snap=true;
  }
  function atTurn(dt){
    if(course.open&&!reel&&!P.done&&!match){atLift(dt);return;}
    if(match||solo||split.on||friends.size||reel||gate||P.done||P.foot){turn=null;return;}
    if(!turn){
      const t=turns.find(t=>P.s<t.s-60&&P.s>t.s-ASK-90);if(!t)return;
      const mine=turn={...t,at:0,made:null,wanted:0,going:0};
      loadRun(t.to).then(()=>{if(turn!==mine)return;mine.made=makeCourse(wayOf(t.to));mine.at=partAt(course,mine.made,t.s);}).catch(e=>{console.warn(e);if(turn===mine)mine.made=false;});
      return;
    }
    const t=turn;if(P.s>t.s-34||P.s<t.s-ASK-140){turns=turns.filter(o=>o.s>P.s+60);turn=null;return;}
    if(!t.made)return;
    t.near=P.s>t.at-120;t.on=t.wanted||(P.x*t.side>course.half(P.s)*.38?1:0);
    if(t.going){if((t.going-=dt)>0)return;}
    else if(P.s<t.at-4||!t.on||P.surface!=='snow'||P.rail||P.down)return;
    else{t.going=.13;return;} // a moment for the snow to blow across the picture
    if(P.surface!=='snow'||P.rail){t.going=.01;return;}
    goMountain(t.to,t.made);if(tape)tape.run=t.to;
    P.nextRail=P.missed=P.approach=null;P.y=course.height(P.s,P.x);
    // Riders further down were on the other trail. They come back on this one.
    for(const b of bots)if(!b.out&&b.p.s>P.s+8){b.out=true;b.shown=false;b.wait=Math.random()*2;}
    mountain.build(P.s-60,P.s+130);turned?.();
  }
  function endTape(){if(!tape)return null;const take=tape.done();if(take&&tape.run)take.run=tape.run;tape=null;taped?.(take);return take;}
  /* A film can be cut from several runs. Each is one of the film's `parts`, with a `base`: where its time begins in the film's recordings.
     Only one is on the hill at a time. The others wait, read and ready, so a cut to them is quick. */
  const runAt=(parts,src)=>parts.findLast(x=>src>=x.base-5)||parts[0];
  // Everyone else as they were before the replay's first moment.
  const clean=()=>{bots.forEach(b=>{b.p=spawn(course,0,0);b.p.board=b.sport==='board';b.p.goofy=!!b.goofy;});crowd.hide(bots);};
  function thread(x){
    let s=reel.seats.get(x);
    seatAs(x.guests||[]);teamUp(x.crew||null);
    if(!s||s.course!==course)reel.seats.set(x,s={course,me:makePlayer(x.me),bots:x.bots.map(makePlayer),crew:makeCrew(x,course)});
    Object.assign(reel,{x,me:s.me,bots:s.bots,crew:s.crew,post:-1,owed:0,was:null});
  }
  // The weather a run was ridden in.
  const airOf=x=>({...cleanAir(x.air),at:x.air?.at||0});
  function swapRun(x){
    const r=reel;if(r.x===x)return false;
    compare(null);quiet=true;reelAir=airOf(x);
    try{
      if(x.run!==where){reel=null;api.setRun(x.run,r.seats.get(r.parts.find(y=>y.run===x.run&&r.seats.has(y)))?.course);reel=r;}
      if(JSON.stringify(x.rider)!==JSON.stringify(r.x.rider))api.setMe({ ...x.rider, handy: true });
      clean();thread(x);settle(false);
    }finally{reel=r;quiet=false;}
    return true;
  }
  const inRun=(f,by)=>f&&by?FILMER.shift(f,-by):f;
  function cutTo(f){
    // Before the first run (a title card) the picture under it stays where it is.
    if(f.src<0){f.src=reel.now||0;f.dt=0;return;}
    const x=runAt(reel.parts,f.src);if(swapRun(x)){f.cut=true;f.dt=0;}
    f.src=reel.now=Math.max(0,Math.min(x.length,f.src-x.base));if(f.filmer)f.filmer=inRun(f.filmer,x.base);
  }
  let ghost=null, focal=5;
  function compare(other){
    if(ghost){
      ghost.model.dispose();ghost.tint.dispose();ghost=null;
    }
    if(!other||!reel||other.run!==where)return;
    const model=makeRider(other.rider);
    const tint=new THREE.MeshBasicMaterial({color:0x00c7ee,transparent:true,opacity:.32,depthWrite:false});
    model.root.traverse(o=>{if(o.isMesh){o.material=tint;o.castShadow=false;}});
    model.root.visible=false;
    scene.add(model.root);
    ghost={model,tint,at:distanceIndex(other.me),read:makePlayer(other.me),state:spawn(course),last:null};
  }
  function drawGhost(f){
    if(!ghost)return;
    const {model,state}=ghost, time=f.exporting?null:ghost.at(P.s);
    model.root.visible=time!==null&&ghost.read(state,time,course);
    if(!model.root.visible){ghost.last=null;return;}
    const cut=f.cut||ghost.last===null||time<ghost.last||time-ghost.last>.25;
    if(cut)model.moved=null;
    animateRide(state,model,course);carry(state,model);
    if(cut)model.rest();
    ghost.last=time;
  }
  function rerun(f){
    P.meet=P.eyes=P.lens=null;
    reel.t=f.src;
    const dt=f.dt;
    if(f.shot&&f.shot!==worn){const now=ACTIONCAM.clean(f.shot);worn=f.shot;if(JSON.stringify(now)!==JSON.stringify(action)){action=now;f.cut=true;lens();}}
    if(f.cam!==view){view=f.cam;lens();f.cut=true;}
    gaze.a=f.look[0];gaze.e=f.look[1];gaze.idle=9;
    if(JSON.stringify([f.cell?.model,f.cell?.shot,f.cell?.hand,f.cell?.ultra])!==JSON.stringify([cell?.model,cell?.shot,cell?.hand,cell?.ultra]))f.cut=true;cell=f.cell||null;
    const was=P.surface, sunk=P.sink;P.pole=0;P.cell=''; // older takes know of neither
    reel.me(P,f.src,course);P.sinkV=dt>0&&!f.cut?(P.sink-sunk)/dt:0;P.view=gaze.a;P.behind=course.open?0:f.cut?P.turn:P.behind+(P.turn-P.behind)*(1-Math.exp(-2.6*dt));P.soft=P.surface==='snow'&&!P.pipe?course.snow(P.s,P.x):0;self=f.self;
    if(view==='self'&&self)P.poleLen=self.len; // the pole is not in the picture, so it can be made longer or shorter afterwards
    if(view==='cell'&&cell)CELL.carry(P,cell);
    if(f.cut){
      snap=true;wipe();roll=0;Object.assign(mem,eyes());pv.forEach((q,i)=>{q[3]=0;pp[i*3+1]=-99;});
      lastAir=P.surface==='air'?Math.max(0,P.y-course.height(P.s,P.x)):0;mountain.build(P.s-60,P.s+130);if(CREW.includes(view))mountain.build(P.s-420,P.s-60,true);
      left?.removeFromParent();left=null;me.bare=P.foot||P.flung>0;me.equip(!me.bare);me.moved=null;
    }
    outline.show(null);kit();if(view==='angle'&&ANGLES.LIST[f.angle?.id]?.reach)P.lens=reel.crew.shot(view,f.src,{look:f.look,size:f.size,much:0,angle:f.angle}).eye; // some shots are about the hand that comes at the glass
    animateRide(P,me,course);carry(P,me);shovel(P,me);sledShow();me.shadow.visible=false;
    if(f.cut)me.rest();
    drawGhost(f);
    // Snow is thrown up 60 times a second of the ride, however many pictures are drawn in that time.
    if(f.cut){reel.owed=0;reel.was=null;me.iced=P.iced||0;me.ice(me.iced,outside.wind);}
    else if(dt>0){
      if(reel.was===null)reel.was=was;reel.owed+=dt*60;
      for(let i=0;i<4&&reel.owed>.999;i++){reel.owed--;effects(reel.was);reel.was=P.surface;}
      reel.owed%=1;mark(P,me,mine,dt);
    }
    others=bots.filter((b,i)=>{const p=b.p, ok=reel.bots[i]?.(p,f.src,course);if(ok&&p.shown)return true;if(b.r)b.r.root.visible=false;return false;});
    crowd.draw(others,course,bodies({phone:device.phone,step}),1.2); // friends may stand right by the lens
  }
  // The grab you get when one hand is busy with the camera pole.
  const freed=(board,id)=>{const s=me?.o.selfie?.on?me.o.selfie:me?.o.cell;return s?.on?SELFIE.free({pole:1,poleHand:s.hand,board,goofy:!!me.o.goofy},id):me?.boom?SELFIE.free({boom:1,board,goofy:!!me.o.goofy},id):id;};
  // What the ride needs to know about whoever is on the skis.
  function fit(p,r){
    p.capture=capture;
    p.skiHalf=r.half;
    p.mono=!p.taught&&!!r.plank.mono;p.skiWidth=p.mono?r.plank.waist:(r.o.waist||88)/1000;
    p.gear=p.taught?null:r.ride;p.give=r.plank.give;p.rests=r.plank.rests;p.boots=p.taught?null:r.onFeet.mount;p.elastic=p.taught?1:r.onFeet.give;p.clicks=r.onFeet.quick; // boots and bindings (fitted.js), and
    // how their own skis or board ride (shapes.js), bend and touch the snow. Lessons are the same for everyone
    p.level=p.taught||r.o.assist||'beginner';p.help=p.taught?null:r.o.help||null;p.free=r.o.tricks!=='guided'&&!p.lab;p.goofy=!!r.o.goofy;p.board=r.board;p.boom=!!r.boom;p.kg=(r.o.kg||74)+10;p.tall=((r.o.cm||175)/175)**2;p.dinFit=r.o.dinFit||guessDin(r.o.kg||74,p.level);p.din=r.o.din||p.dinFit;p.quickKit=!!r.o.quick;wield(p,r.o.selfie?.on?r.o.selfie:r.o.cell);
  }
  /* Looking back (api.back): in your goggles you turn your head, in every other view the camera is in front of you for as long as you hold.
     A lens on your chest or your skis can't look back, so that one is the near camera meanwhile. */
  let wantBack=false, lent='';
  function lookBack(){
    const on=wantBack&&running&&mode==='ride'&&!reel&&!rest&&!split.on&&!browse.on&&life.aim===null&&!filmed()&&!(P.sled>0);P.peek=on;if(on===gaze.back)return;
    gaze.back=on;if(on&&view==='action'&&!onHead(action)){lent=view;view='near';lens();}else if(!on&&lent){view=lent;lent='';snap=true;lens();}
    if(!eyeish()||P.foot)turned_=true;
  }
  let turned_=false; // the next picture is a cut: a swing half way round at this speed would only make you dizzy
  function player(dt){
    P.own=true;P.onward=!match&&!solo&&!split.on&&!course.decor?.indoor&&!course.city&&!course.street;P.rooms=!(split.on||solo||reel);if(dt)input?.(dt,P); // nothing steers this rider but whoever holds the controls
    gaze.step(dt,P,view==='eye'||view==='action'&&fromInside(action));if(dt&&life.aim!==null)gaze.follow(life.aim,dt,view==='eye'||view==='action'&&fromInside(action),afoot());P.view=gaze.a;lookBack(dt);
    fit(P,me);
    const was=P.surface;P.others=[...bots.filter(b=>b.shown).map(b=>b.p),...[...friends.values()].filter(f=>f.here).map(f=>f.p)];
    P.eyed=view==='eye'||view==='action'&&fromInside(action)?1:0;{const a=sked();P.chilly=a.time==='night'||/snow|storm|cold/.test(a.sky||'')?1:0;} // habits.js: in first person nothing moves your head for you
    advance(P,course,dt,me.board,me.o.poles);
    if(P.done&&P.onward&&!P.foot&&!course.open)keepOut(villageOf(course)?.walls,P); // on skis you glide along a lodge, not through it
    P.twoTap=P.surface==='air'&&P.held?doubleTap(P):'';
    if(dt&&!solo&&!split.on){marker.watch(P,where,course);study?.watch(P,course,dt,/^own\d/.test(where)?'':mountainOf(where)||rootOf(where));}
    if(dt)hang.step(dt);if(dt&&P.gestT>0&&!hang.on&&(!P.foot||(P.gestT+=dt/secsOf(P.gest))>=1))P.gestT=P.gest=0;dig.step(dt);if(dt){sleds.step(dt);for(const q of called())if(Math.hypot(q.s-P.s,q.x-P.x)<90)sledSnow(q,true);}outline.show(dig.plan());kit(); // away from the base a wave has to end too
    together();animateRide(P,me,course);carry(P,me);shovel(P,me);sledShow();me.shadow.visible=false;
    effects(was);if(dt)mark(P,me,mine,dt);
    hud(P);
  }
  function effects(was,p=P,r=me){
    const x=r.root.position.x,way=p.turn+course.turned(p.s), vz=p.v*Math.cos(way)*.55,vx=p.v*Math.sin(way)*.55*Math.cos(p.wall||0); // which way you are going in the world, bends included
    if(p.sled>0){sledSnow(p);return;}
    bite(p,r,way);
    if(p.surface==='snow'&&p.v>1.4){
      const deep=p.soft, thick=Math.max(0,Math.min(1,(deep-DEEP)/.35)), fall=Math.min(0,p.vy)*.6, fast=Math.min(1,p.v/12), across=Math.max(Math.abs(p.slash),p.stumKind===4?.8*p.stum:0), edge=Math.abs(p.edge), rest=p.brake*(1-across);
      // Deep snow: a wall of it off the outside of each turn, a wash past the shins between them, and a burst when you drop into it.
      if(thick){const {way,side,half}=wake(p,r), drop=Math.max(0,Math.min(1,(p.sinkV||0)/1.1-.25));
        clouds.ride({x,y:mountain.ground(p.s,p.x),z:p.s,vx:Math.sin(way)*p.v,vz:Math.cos(way)*p.v,v:p.v,vy:p.v*(course.height(p.s+Math.cos(p.turn),p.x+Math.sin(p.turn))-course.height(p.s,p.x)),deep:thick,edge:Math.min(1,edge+across*.7),side,half,burst:was==='air'?1+(p.plunge||0):drop,wall:p.plunge>.12&&p.touchAge<.55?p.plunge*(1-p.touchAge/.55):0});
        {const on=r.board?.8:.95, fx=Math.sin(way), fz=Math.cos(way), s=p.s+fz*on, y=mountain.ground(s,p.x+fx*on);clouds.tips({x:x+fx*on,y,z:s,vx:fx*p.v,vz:fz*p.v,down:p.v*Math.min(0,course.height(p.s+Math.cos(p.turn),p.x+Math.sin(p.turn))-course.height(p.s,p.x)),board:r.board,half:r.board?.12:.17,k:thick*fast*(.35+.65*edge)});}}
      // Sideways skis push a wall of snow ahead of them, off the whole length of the edge. The faster you were going, the higher it goes.
      if(across>.15){
        const a=way+stopAngle(p,r.board), half=r.half*.85, go=p.v*(1-.3*deep);
        spray(x+Math.sin(way)*.25,p.y,p.s+Math.cos(way)*.25,Math.ceil(across*p.brake*(3+8*fast)),Math.sin(way)*go,Math.cos(way)*go,(.7+p.v*.2)*(1+.3*deep),deep,[Math.sin(a)*half,Math.cos(a)*half],fall);
      }
      // Edges throw snow to the outside of the turn, and hardly any at walking pace. A wedge pushes a little out of the way, low down.
      if(p.v>2&&(edge>.34-.2*deep||rest>.25))spray(x,p.y,p.s,Math.floor((edge*2.4*(1+.6*deep)*(1-.6*thick)+rest*2.4)*fast**1.5+Math.random()),vx-Math.sign(p.edge)*2.6*edge*Math.cos(p.base),vz+rest+Math.sign(p.edge)*2.6*edge*Math.sin(p.base),(1+.5*deep)*(1-.4*rest),deep,null,fall);
      // Laid out over the top of a mound, the edge cuts deep and throws a cloud off the crest that hangs there after you.
      if(p.sweep>.25){const k=-Math.sign(p.sweepSide||1), side=[Math.cos(way)*k,-Math.sin(way)*k];
        clouds.ride({x:x+side[0]*.1,y:p.y+.3,z:p.s+side[1]*.1,vx:Math.sin(way)*p.v*.6,vz:Math.cos(way)*p.v*.6,v:9,deep:1.6*p.sweep,edge:p.sweep*.8,side:side.map(v=>v*.35),half:r.half,burst:0,wall:0});
        if(Math.random()<.5)spray(x,p.y,p.s,2,vx*.4+side[0],vz*.4+side[1],1,deep,null,.8);}
      if(Math.abs(p.pivotRate)>1)spray(x,p.y,p.s,2,vx-p.pivotRate*.5,vz,.55,deep);
      // On the nose or tail, the bent end of the skis pushes a little snow up where it digs in.
      if(!p.board&&Math.abs(p.press)>.7&&Math.random()<p.v/14)spray(course.centre(p.s)+p.x,p.y,p.s,1,vx,vz*1.25,.45,deep);
      if(was==='air')spray(x,p.y,p.s,Math.round((8+30*p.impact)*(1+.4*deep)),vx,vz,(.7+p.impact)*(1+.3*deep),deep);
      if(p.down>.2)spray(x+Math.sin(way)*.3,p.y,p.s+Math.cos(way)*.3,Math.round(7*fast+Math.random()),vx*1.35,vz*1.35,.5+1.5*fast,deep,[Math.cos(way)*.45,-Math.sin(way)*.45]); // ploughing along, a wave of snow ahead of you
    }
    // Floating low over a knuckle, the end that scrapes or the hand that drags throws up a thin line of snow.
    if(p.surface==='air'&&p.v>2){
      const y=course.height(p.s,p.x)+.02, tip=(p.trail<0?-1:1)*p.skiHalf*.92, by=Math.random();
      if(p.skim>.3&&by<.35+p.v/18)spray(x+Math.sin(p.yaw+course.turned(p.s))*tip,y,p.s+Math.cos(p.yaw+course.turned(p.s))*tip,1,vx*1.1,vz*1.1,.5,p.soft);
      if(p.hands>.7&&by<.8)spray(x+(p.board?Math.cos(way)*(p.goofy?-.6:.6):.25*p.handSide),y,p.s+(p.board?0:p.handFront>.5?.6:-.55),1,vx,vz,.45,p.soft);
    }
    slams(p,r,x,vx,vz);
  }
  // Each time the body hits, snow is knocked out from under it: low and wide on a groomed run, a cloud in powder.
  function slams(p,r,x,vx,vz){
    const n=Math.round(p.thuds||0), fresh=p.tumble>0&&n>(r.thuds??n);r.thuds=n;if(!fresh)return;
    const k=p.thud||0, deep=course.snow(p.s,p.x), y=mountain.ground(p.s,p.x);
    const way=p.turn+course.turned(p.s);for(const a of [way+Math.PI/2,way])spray(x,y,p.s,Math.round((5+18*k)*(1+.5*deep)),vx*1.2,vz*1.2,(1+2*k)*(1+.3*deep),deep,[Math.sin(a)*.6,Math.cos(a)*.6]);
    if(deep>DEEP){for(const a of [0,1])clouds.ride({x,y,z:p.s,vx:Math.sin(way)*p.v,vz:Math.cos(way)*p.v,v:p.v,deep:Math.min(1,(deep-DEEP)/.35),edge:0,side:[Math.cos(way)*(a?1:-1),-Math.sin(way)*(a?1:-1)],half:.5,burst:k});}
  }
  // The same, much thinner, for everyone else on the hill.
  function plume(p,r,dt){
    if(p.tumble>0){const way=p.turn+course.turned(p.s);slams(p,r,r.root.position.x,Math.sin(way)*p.v*.55,Math.cos(way)*p.v*.55);return;}
    if(p.sled>0){sledSnow(p,true);return;}if(p.surface!=='snow')return;
    const deep=course.snow(p.s,p.x), hard=Math.abs(p.slash)>.4;
    // Follow-cam view. Use the same downhill velocity and outside edge as
    // the main rider, with fewer particles and a short distance fade.
    if(deep>DEEP && p.v>2 && !p.foot && !p.pipe){
      const near=Math.min(1,Math.max(0,(32-Math.hypot(p.x-P.x,p.s-P.s))/14));
      if(near>0){
        const way=p.turn+course.turned(p.s),fx=Math.sin(way),fz=Math.cos(way);
        const out=-(Math.sign(p.edge)||1), edge=Math.min(1,Math.abs(p.edge)+(hard?.45:0));
        clouds.ride({x:r.root.position.x,y:mountain.ground(p.s,p.x),z:p.s,v:p.v,
          vx:fx*p.v,vz:fz*p.v,vy:p.v*(course.height(p.s+Math.cos(p.turn),p.x+Math.sin(p.turn))-course.height(p.s,p.x)),
          deep:near*Math.min(1,(deep-DEEP)/.35),edge,side:[fz*out,-fx*out],
          half:(r.board?.2:.27)+(hard?.24:0),few:true,frames:dt*60});
      }
    }
    if(Math.abs(p.edge)>.4||p.brake>.3||deep>.5&&p.v>5&&Math.random()<.5)spray(r.root.position.x,p.y,p.s,hard?3:1,0,p.v*(hard?.9:.5),hard?1.5:1,deep);
  }
  /* The other riders on the hill (crowd.js), each with their own skill and line. Once you leave one behind they drop in again somewhere else. */
  let others=[], crowded='real', clothed=false, day=newDay(), dayAt=null, want=0, counted=0;
  const crowd=makeCrowdView({scene,cam,ready:r=>!gate_.missing(r.root),build:b=>{b.r=addRider({...b,lite:'face'});b.r.shadow.visible=false;if(b.bibId)b.r.bib(b.bibId);if(mode!=='ride')scene.add(b.r.root);}});
  // With friends, everyone sees the same computer riders, and each phone moves its share of them (herd.js).
  const herd=makeHerd(()=>bots);
  const ahead_=(s,x)=>{const w=(P.base||0)+P.turn, d=(s-P.s)*Math.cos(w)+(x-P.x)*Math.sin(w);return d>0&&d<140;}; // looking back, you will see what is ahead again in a moment
  const sight=new THREE.Vector3(), unseen=(s,x)=>{if(gaze.back&&ahead_(s,x))return false;sight.set(course.centre(s)+x,course.height(s,x)+1,s).project(cam);return sight.z>1||Math.abs(sight.x)>1.15||Math.abs(sight.y)>1.3;};
  const empty=()=>{for(const b of [...team_.keys()])done_(b);herd.clear();bots.forEach(b=>{b.shown=false;b.out=true;b.wait=0;b.first=true;b.waits=false;});others=[];crowd.hide(bots);};
  // Everyone finds a new place on the hill, because you have just arrived somewhere else.
  const scatter=()=>{for(const b of [...team_.keys()])done_(b);herd.clear();bots.forEach(b=>{b.out=true;b.shown=false;b.wait=0;b.first=true;b.waits=false;});};
  // Making a rider takes a moment, so it is done one at a time while you stand still or are in the menu, before anyone needs them.
  let warming=0;
  const warm=()=>{
    clearTimeout(warming);warming=0;
    if(!clothed||reel||match||split.on)return;
    const all=bots.filter(b=>!b.vacant&&!b.gone), cap=device.phone||step<2?9:16;
    const {next,drop}=nextBody(all,others,cap);
    if(!next||running&&P.v>=.5)return;
    if(drop)undo(drop);
    crowd.ready([next]);
    warming=setTimeout(warm,running?240:150);
  };
  /* Friends' riders (style.js) have three places of their own at the end of the list, so a saved replay still finds everyone else by their place in it.
     `roster` is every friend whose style you have. Each time you come to a mountain, some of those who have ridden it turn up. */
  const SEATS=3, MAYBE=.65;let study=null, roster=[], met=null;
  const undo=b=>{if(b.r){tidy(b.r);b.r.shadow.removeFromParent();b.r.root.removeFromParent();b.r.dispose();b.r=null;}};
  const seat=(i,g)=>{
    const was=bots[i], el=was.el;undo(was);
    if(el){el.hidden=true;el.firstChild.textContent=g?g.name+'’s rider':'';if(typeof FLAGS!=='undefined')FLAGS.on(el.firstChild,g?.flag);}
    bots[i]={...g||{vacant:true},seat:true,el,r:null,p:was.p,out:true,first:true,wait:0,shown:false,gap:1e9};
  };
  const seatAs=ids=>{const from=bots.length-SEATS;let fresh=false;for(let j=0;j<SEATS;j++)if((bots[from+j].guest||'')!==(ids[j]||'')){const g=roster.find(g=>g.guest===ids[j]);if(!g&&bots[from+j].vacant)continue;seat(from+j,g);fresh=true;}if(fresh)warm();};
  /* Your story crew are the first four in the list (squad.js). `team` is what you made of each: their look, what they ride, `pal` when they ride with
     you, and `gone` while you are the one riding as them. A replay brings back the crew as they were in it. */
  let team=null, worn_=null, born=[];const crewKey=o=>{const {pal,gone,mine,mind,...look}=o;return JSON.stringify(look);};
  function teamUp(list){
    if(!bots.length)return;let fresh=false;worn_=list;
    born.forEach((home,i)=>{
      const o=list?.[i]||home, {pal,gone,mine,mind,...look}=o;let b=bots[i];
      if(b.key!==crewKey(o)){undo(b);bots[i]=b={...structuredClone(look),key:crewKey(o),el:b.el,r:null,p:b.p,out:true,first:true,wait:0,shown:false,gap:1e9};fresh=true;}
      b.p.board=b.sport==='board';b.p.goofy=!!b.goofy;b.made=mine?o:null;if(mind&&b.mind?.able!==mind.able)b.mind={...mind};b.gone=!!gone;if(b.gone){b.out=true;b.shown=false;if(b.r)b.r.root.visible=false;}
      if(!!b.lead!==!!pal){b.lead=pal?{p:P,...PLACES[i],unseen}:null;b.pace=undefined;b.hold=false;b.lost=0;b.restIn=30+Math.random()*60;b.resting=0;if(pal){b.out=b.first=true;b.shown=false;b.wait=0;}}
      if(b.el)b.el.firstChild.textContent=pal?b.name:b.name+', robot';
    });
    if(fresh)warm();
  }
  // They come on top of the crowd and never leave you: whoever is out of sight and far off turns up again behind you.
  function crewOut(dt){
    for(let i=0;i<born.length;i++){
      const b=bots[i];if(!b.lead||b.gone)continue;b.by=null;
      if(!b.out){const far=Math.hypot(b.p.s-P.s,b.p.x-P.x);b.lost=far>75&&unseen(b.p.s,b.p.x)||b.stood>9&&P.v>3||far>260||P.foot&&!(P.sled>0)&&far>40&&unseen(b.p.s,b.p.x)?(b.lost||0)+dt:0;if(b.lost>1.5){b.out=true;b.shown=false;b.wait=0;b.lost=0;}}
      if(!b.out||(b.wait-=dt)>0)continue;
      const at=rejoin(b,i,course,P,unseen);if(!at){b.wait=.6;if((b.tries=(b.tries||0)+1)>4)b.first=false;continue;}
      begin(b,course,at);b.p.v=at.v;b.p.vy=at.v*b.p.grade/Math.hypot(1,b.p.grade);b.rel=undefined;onTheirs(b,course);b.r?.caked.clear();b.out=b.first=false;b.tries=0;
    }
  }
  // Right beside you, waiting for you to push off.
  const beside=b=>{
    const w=(P.base||0)+P.turn, to=[2.6,-2.6,4.2,-4.2].map(d=>({s:P.s+1.2*Math.cos(w)-d*Math.sin(w),x:P.x+1.2*Math.sin(w)+d*Math.cos(w),base:P.base||0})).find(o=>!course.block?.(o.s,o.x)&&(course.open||Math.abs(o.x)<course.half(o.s)-1));if(!to)return;
    begin(b,course,to);b.p.v=b.p.vy=0;b.out=b.first=false;b.waits=true;
  };
  function muster(){
    if(tape||reel||!bots.length||bots.some(b=>b.racing))return;const at=mountainOf(where)||rootOf(where);if(at===met)return;met=at;
    // Not someone who is here in person.
    const here=[...friends.values()].map(f=>f.name);seatAs(roster.filter(g=>g.style.places.includes(at)&&!here.includes(g.name)&&Math.random()<MAYBE).map(g=>[Math.random(),g.guest]).sort((a,b)=>a[0]-b[0]).slice(0,device.phone?2:SEATS).map(o=>o[1]));
  }
  // How many belong near you just now, from how busy this resort really is and what kind of trail you are on (population.js).
  function count(dt){
    const at=placeOf(where,mountainOf(where));if(at!==dayAt){dayAt=at;day=newDay();counted=0;}
    if((counted-=dt)>0)return;counted=1.5;const here=spotOf(course,P);want=wanted(at,day,here,crowded);
    turnUp=bots.filter(b=>!b.seat&&!b.lead&&!b.gone).map(b=>[b,Math.random()**(1/Math.max(.02,suits(b,here.level)*(social.heat(hillId(b.name))>1.6?3:1)))]).sort((a,b)=>b[1]-a[1]).map(o=>o[0]);
  }
  let turnUp=[];
  // The people at the base nearest to you (basefolk.js). They stay whoever you ride with; only Nobody sends them home.
  // Somebody at the side of the trail who waits for you (favorsui.js). One at a time, in a body of their own.
  const askers=makeCrowdView({scene,cam,most:1,build:b=>{b.r=addRider({...b,lite:true});b.r.shadow.visible=false;if(mode!=='ride')scene.add(b.r.root);}});let asker=null;
  function waitFor(o){
    if(asker){askers.hide([asker]);if(asker.key!==o?.key)undo(asker);if(!o){asker=null;return;}}if(!o)return;
    let n=0;for(const k of o.key)n=n*31+k.charCodeAt(0)>>>0;const some=bots.filter(b=>!b.guest&&!b.lead&&!b.crew&&!['blackout','night','crew'].includes(b.kit)), like=some[n%(some.length||1)];if(!like)return;
    if(asker?.key!==o.key)asker={...like,r:null,key:o.key,guest:null,by:null,gap:1e9,bib:null,bibId:null};
    const p=asker.p=spawn(course,o.s,o.x);p.board=asker.sport==='board';p.goofy=!!asker.goofy;p.yaw=p.heading=-Math.sign(o.x||1)*1.1;p.dig=o.dig?.85:0;p.y=course.height(o.s,o.x)-p.dig;
  }
  function drawAsker(){if(!asker||split.on||reel)return;if(!asker.r&&clothed&&asker.gap<140&&P.v<30)askers.ready([asker]);askers.draw([asker],course,1);}
  // Ski patrol and the ropes over closed trails (patrolview.js). patrolui.js says who stands where and who comes after you.
  const patrolling=makePatrolView({scene,cam,P,course:()=>course,ground:(s,x)=>course.height(s,x),undo:b=>undo(b),build:b=>{b.r=addRider({...b,lite:true});b.r.shadow.visible=false;if(mode!=='ride')scene.add(b.r.root);},looks:sport=>bots.filter(b=>!b.guest&&!b.lead&&!b.crew&&!b.vacant&&(b.sport==='board')===(sport==='board')&&!['blackout','night','crew'].includes(b.kit))});
  const NOBODY=[], baseBodies=()=>makeCloseUp({cam,most:()=>device.phone?step<2?4:6:step<2?5:8,keep:device.phone?8:12,cloth:(r,dt)=>r.cloth(dt,outside),ready:r=>!gate_.missing(r.root),make:o=>{const r=addRider(o);r.shadow.visible=false;if(mode!=='ride')scene.add(r.root);return r;}}), town=makeBaseView({scene,cam,most:device.phone?150:270,reach:device.phone?REACH.phone:REACH.computer,close:baseBodies()});let townOf=null;
  function atTown(dt,eye){
    const v=nearest(villageOf(course),P.s,P.x)?.base||null, room=device.phone?step<2?80:140:step<2?130:265;
    if(townOf?.v!==v||townOf.c!==course||townOf.crowded!==crowded||townOf.room!==room){townOf={v,c:course,crowded,room};town.fill(course,v,v?atBase(placeOf(where,mountainOf(where)),day,room,crowded,v.big):0,mountain.ground,v&&castOf(v.name));}
    drawAsker();patrolling.frame(dt,!(split.on||reel||solo||match||friends.size));town.draw(dt,{me:P,hidden:unseen,eye,tall:me?.H,alone:!!den||split.on||!!reel,round:split.on||!!reel,clear:duo&&!duo.none&&browse.k>.3&&browse.eye?inShot:null});crowdUp();if(venue.on)venue.draw(dt,{eye:cam.position,riders:match?[P,...match.rivals.map(r=>r.b.p),...[...friends.values()].filter(f=>f.here).map(f=>f.p)]:[P],room:fans()});atLodge(dt);
    const crowd=(den?indoors:town).folk;P.folk=P.foot&&crowd?crowd.folk.filter(o=>o.doing!=='in'&&!o.up&&Math.abs(o.s-P.s)<3&&Math.abs(o.x-P.x)<3):NOBODY;P.bend=P.foot&&den?den.base.bend:null;P.walls=P.foot?(den?den.base:villageOf(course))?.walls||NOBODY:NOBODY; // handling.js: you turn a shoulder to get by, in the lodges too
  }
  // Hands that meet and eyes that find each other (meet.js): with whoever you talk to at the base, or a friend online who stands in front of you.
  function together(){
    P.meet=P.eyes=null;for(const o of friends.values())o.p.meet=o.p.eyes=null;if(!P.foot||P.tumble||P.sled>0)return;const with_=(den?indoors:town).close?.you(P,me.H,course);if(with_){P.meet=with_.meet;P.eyes=with_.eyes;return;}
    let f=null;for(const o of friends.values())if(o.here&&o.p.foot&&!(o.p.sled>0)&&Math.hypot(o.p.s-P.s,o.p.x-P.x)<(f?f.d:3))f={o,d:Math.hypot(o.p.s-P.s,o.p.x-P.x)};if(!f)return;
    const {o}=f, a=standing(P,me.H,course.centre(P.s)), b=standing(o.p,o.r.H,course.centre(o.p.s)), [mine_,theirs]=join(a,b);P.meet=mine_;P.eyes=eyeTo(a,b);o.p.meet=theirs;o.p.eyes=eyeTo(b,a);
  }
  /* The room inside the lodge you are at (inside.js, insideview.js): its door, and a crowd of its own. People walk in and out between that one and the
     one outside. `den` is the room you stand in, or null. */
  const lodge=makeInsideView({scene}), indoors=makeBaseView({scene,cam,most:44,close:baseBodies()}), door=makeDoor({P,haul:p=>haul(p,course),course:()=>course});let den=null, seen=null, kept=null;indoors.shade(false);
  const goods=makeShopView({cam,make:o=>{const r=addRider(o);r.shadow.visible=false;if(mode!=='ride')scene.add(r.root);return r;}});
  const live=()=>!(split.on||solo||reel)&&P.foot&&!(P.sled>0)&&!P.tumble&&!P.seated&&!(P.seat>0)&&!P.crawling&&!hang.busy;
  function atLodge(dt){
    door.step(dt,{me:live(),others:[...[...friends.values()].filter(f=>f.here&&f.p.foot).map(f=>f.p),...(town.folk?.folk||[]).filter(p=>p.shut),...(indoors.folk?.folk||[]).filter(p=>p.shut)].map(p=>[p.s,p.x])});
    const r=lodge.update(course,cam.position,dt,running?3:12,door.angle);den=r&&P.foot?roomAt(course,P.s,P.x):null;
    const [ga,gb]=r?r.into(P.s,P.x):[99,99];goods.update(P.foot&&Math.hypot(ga,gb-(r?.S.door||0))<(goods.room===r?26:17)?r:null,course,dt,{held:hang.goods.ware,board:!!me?.board,phone:device.phone});if(!r){if(seen){seen=null;kept=null;indoors.hide();}return;}
    const many=crowded==='off'?0:Math.round((r.store?[5,7,8,9]:[5,14,22,30])[r.b.big]*(device.phone?.55:step<2?.6:1)), key=r.name+many;
    if(seen!==r||kept!==key){seen=r;kept=key;const staff=r.spots.filter(o=>o.do==='serve'), who=castOf(r.name+' INSIDE'), sells=i=>/ (shop|till) /.test(staff[i]?.group||'');
      indoors.fill(course,r.base,many,()=>r.y+r.S.floor,(i,own)=>own&&sells(i)?SAL_IS:who(i,own));}
    const [a,b,c]=[1.25,0,-1.3].map(z=>r.outof(0,r.S.door+z)), shut=()=>r.open<.7;
    if(town.folk)town.folk.gate=p=>p.spot?.group===r.b.name+' lodge '+r.i&&town.base===r.b?{out:a,mid:b,in:c,shut,to:()=>seen===r&&indoors.folk}:null;
    if(indoors.folk)indoors.folk.gate=()=>({out:c,mid:b,in:a,shut,to:()=>town.base===r.b&&town.folk});
    indoors.draw(dt,{me:P,hidden:()=>false,eye:cam.position,tall:me?.H,alone:!den||split.on||!!reel,clear:browse.k>.3&&browse.eye?inShot:null});
  }
  // The camera comes in with you and stays on this side of the walls.
  const boxedIn=makeClip(), keepIn=(eye,at,real)=>{if(course.city?.inside){const head=[P.x,P.y+1.35*Math.sqrt(P.tall||1),P.s], floor=(s,x)=>course.height(s,x), way=course.turned(P.s)+P.turn;if(real===undefined)clipBoxes(course.city,floor,head,eye);else{if(snap)boxedIn.reset();boxedIn.step(course.city,floor,head,eye,[P.v*Math.sin(way),P.vy||0,P.v*Math.cos(way)],real);}return eye;}if(den&&lodge.now?.seen){const head=[course.centre(P.s)+P.x,P.y+1.5*Math.sqrt(P.tall||1),P.s], k=clip(den,head,eye);
    if(at)for(let i=0;i<3;i++)at[i]+=(head[i]-(i===1?.35:0)-at[i])*(1-k);}return eye;}; // boxed in, it looks at you
  // The same people are there every time (smalltalk.js), your friends among them first.
  const pals=makeFriends(), castOf=name=>whosHere(name,pals.list(name).map(f=>f.id.split('#')[1]).filter(k=>/^\d+$/.test(k)).map(Number).slice(0,24));
  // Things to do at the base while you are off your skis (hangout.js).
  /* While you shop the camera goes to the thing you look at, or round to your front when you have it on (shopping.js). It eases there and back. */
  const inShot=(x,z)=>{const {eye:e,at:a}=browse, u=a.x-e.x, v=a.z-e.z;if(hang.teller&&Math.hypot(x-a.x,z-a.z)<.6)return false;const k=Math.max(0,Math.min(1,((x-e.x)*u+(z-e.z)*v)/(u*u+v*v||1)));return hang.partner?k<.88&&Math.hypot(x-e.x-u*k,z-e.z-v*k)<1.2:Math.hypot(x-e.x-u*k,z-e.z-v*k)<.8;}; // who stands between the camera and what you look at
  // Someone with a part of the story to tell gets the picture to themselves.
  const keeper=()=>{const p=hang.teller;if(!p)return null;const [a,z]=den.into(p.s,p.x), [b,c]=den.into(P.s,P.x), d=Math.hypot(b-a,c-z)||1, u=(b-a)/d, v=(c-z)/d, f=den.S.floor;return {at:[a,f+1.3,z],eye:[a+u*1.75+v*.4,f+1.6,z+v*1.75-u*.4],me:false};};
  /* Talking with somebody: the picture moves round to the side, so you see both of you and what you do with your hands and faces. It comes back when you say goodbye.
     Of a few places it takes the first with nothing in the way. With none, the camera stays where it was and the words are on the card. */
  let duo=null;const put3=o=>[course.centre(o.s)+o.x,o===P||den?P.y:o.y??course.height(o.s,o.x),o.s];
  function talkShot(){
    const p=hang.partner;if(!p||split.on||solo||reel||filmed()||course.city?.inside){duo=null;hang.over=false;return null;}
    // In first person you stay behind your own eyes: they turn to whoever you talk to, once, and after that you look where you like.
    if(view==='eye'){if(duo?.p!==p||!duo.own)duo={p,none:true,own:true,till:2};hang.over=true;return null;}if(duo?.own)duo=null;
    const a=put3(P), b=put3(p), m=a.map((v,i)=>(v+b[i])/2), d=Math.max(.6,Math.hypot(b[0]-a[0],b[2]-a[2])), u=[(b[0]-a[0])/d,(b[2]-a[2])/d], wide=Math.max(cam.aspect<1?0:4.6,(d/2+.7)/(.4245*cam.aspect));
    const spotOf=(side,D,lean)=>{const x=-u[1]*side-u[0]*lean, z=u[0]*side-u[1]*lean, n=Math.hypot(x,z);return [m[0]+x/n*D,m[2]+z/n*D];};
    if(duo?.p!==p){const side=Math.sign((cam.position.x-m[0])*-u[1]+(cam.position.z-m[2])*u[0])||1;duo={p,none:true};
      search:for(const k of [1,.85,.7])for(const [sd,lean] of [[side,.35],[-side,.35],[side,0],[-side,0],[side,.8],[-side,.8]]){const [x,z]=spotOf(sd,wide*k,lean);let ok=true;for(let i=2;i<7&&ok;i++){const q=i/6, X=m[0]+(x-m[0])*q, Z=m[2]+(z-m[2])*q;ok=!hang.blocked(Z,X-course.centre(Z))&&(den||mountain.ground(Z,X-course.centre(Z))<m[1]+1.2);}
        if(ok&&den)ok=clip(den,[m[0],m[1]+1.3,m[2]],[x,m[1]+1.5,z])>.97;if(ok){duo={p,sd,lean,D:wide*k};break search;}}}
    hang.over=!duo.none;if(duo.none)return null;
    const [x,z]=spotOf(duo.sd,duo.D,duo.lean);return {eye:new THREE.Vector3(x,Math.max(m[1]+1.45,den?-1e9:mountain.ground(z,x-course.centre(z))+.7),z),at:new THREE.Vector3(m[0],m[1]+.95+(cam.aspect<1?.06:.035)*.849*duo.D,m[2])};
  }
  /* What the two of you say, over your heads. The tail (`--t`) points at whoever talks, also when the bubble has to stay inside the picture. */
  const words=['','you'].map(c=>{const q=document.createElement('q'), n=document.createElement('b'), t=document.createElement('span');q.className='bubble ours '+c;q.hidden=true;n.translate=false;q.append(n,t);document.getElementById('crewTags')?.append(q);return {q,n,t,was:'',at:0};});
  function sayAbove(){
    const own=!!duo?.own&&view==='eye';let t=hang.over&&(own||browse.k>.5)&&mode==='ride'?hang.talk:null;if(!t?.over)t=null;let floor=1e9, box=null;const w=canvas.clientWidth, h=canvas.clientHeight;
    for(const [i,o] of words.entries()){const text=t?i?t.you:t.line:'', p=i?P:hang.partner;if(!text||!p){if(!o.q.hidden){o.q.hidden=true;o.was='';}continue;}
      if(text!==o.was){o.was=text;o.n.textContent=i?'':t.name;o.n.hidden=!!i;o.t.textContent=text;o.q.classList.toggle('long',text.length>110);o.at=performance.now();o.q.hidden=false;o.q.style.animation='none';o.w=o.q.offsetWidth;o.h=o.q.offsetHeight;o.q.style.animation='';}
      const q=put3(p), tall=i?me.H:(p.look.cm||172)/100;v3.set(q[0],q[1]+tall*(p.h||i&&P.hang===1?.82:1.04)+.04,q[2]).project(cam);const [bx,by]=own?bent(v3.x,v3.y,sightOpen,cam):[v3.x,v3.y];let X=(bx+1)/2*w, Y=(1-by)/2*h;
      if(own&&i){const c=document.getElementById('chat')?.getBoundingClientRect(), r=canvas.getBoundingClientRect();X=w/2;Y=(c?.height?c.top-r.top:h*.7)-2;}else if(own&&v3.z>1){X=X<w/2?w:0;Y=h*.4;} // your own words come from below, just over the card
      const tx=X;let x=Math.max(10,Math.min(w-10-o.w,X-o.w/2)), y=Math.max(66,Y-12-o.h), up=false;
      // Next to theirs if there is room on your side, else above it.
      const hits=()=>box&&x<box[2]+8&&x+o.w>box[0]-8&&y<box[3]+8&&y+o.h>box[1]-8;if(hits()){const x2=X<(box[0]+box[2])/2?box[0]-10-o.w:box[2]+10;if(x2>=10&&x2+o.w<=w-10&&tx>x2+14&&tx<x2+o.w-14)x=x2;}
      if(box&&x<box[2]+8&&x+o.w>box[0]-8&&y<box[3]+8&&y+o.h>box[1]-8){y=box[1]-o.h-10;up=true;}
      o.q.classList.toggle('last',!!i&&(performance.now()-o.at>5000||y<8));o.q.classList.toggle('up',up);o.q.style.setProperty('--t',Math.max(20,Math.min(o.w-26,X-x)).toFixed(0)+'px');o.q.style.translate=`${x.toFixed(1)}px ${y.toFixed(1)}px`;if(!i)box=[x,y,x+o.w,y+o.h];}
  }
  // Your eyes go to the face of whoever you just started to talk to. Look around yourself and they are yours again.
  function meetEyes(real){
    if(!duo?.own||!duo.till||view!=='eye')return;if(gaze.drag||gaze.x||gaze.y||(duo.till-=real)<=0){duo.till=0;return;}
    const q=put3(duo.p), tall=(duo.p.look.cm||172)/100*(duo.p.h?.75:.9), f=cam.getWorldDirection(v3), x=q[0]-cam.position.x, y=q[1]+tall-.12-cam.position.y, z=q[2]-cam.position.z, k=1-Math.exp(-real*6);
    const off=Math.atan2(x,z)-Math.atan2(f.x,f.z);gaze.a+=Math.atan2(Math.sin(off),Math.cos(off))*k;gaze.e+=(Math.atan2(y,Math.hypot(x,z))-Math.asin(f.y))*k;gaze.idle=0;gaze.home=false;gaze.limit(true,afoot());
  }
  let whole=false; // your head is back on while the camera is away from your eyes
  function shopShot(real,fov){
    const s=den&&!reel?hang.goods.shot(me.H,cam.aspect<.8)||keeper():null, two=s?null:talkShot();if(s){hang.over=false;duo=null;}if(!!(s||two)!==browse.on){browse.on=!!(s||two);lens();}
    if(two){const k=browse.k>.02?1-Math.exp(-real*5):1;if(!browse.eye){browse.eye=two.eye.clone();browse.at=two.at.clone();}browse.eye.lerp(two.eye,k);browse.at.lerp(two.at,k);browse.me=true;}
    if(s){const out=([x,y,z])=>{const [a,b]=den.outof(x,z);return new THREE.Vector3(course.centre(a)+b,den.y+y,a);}, at=out(s.at), eye=out(s.eye), k=browse.k>.02?1-Math.exp(-real*5):1;if(!browse.eye){browse.eye=eye.clone();browse.at=at.clone();}browse.eye.lerp(eye,k);browse.at.lerp(at,k);browse.me=s.me;}
    browse.k=Math.max(0,Math.min(1,browse.k+(s||two?real*1.7:-real*2.2)));if(!browse.k){if(browse.eye){browse.eye=browse.at=null;me.root.visible=true;}return fov;}
    const k=browse.k*browse.k*(3-2*browse.k), was=cam.quaternion.clone();cam.position.lerp(browse.eye,k);cam.up.set(0,1,0);cam.lookAt(browse.at);cam.quaternion.copy(was.slerp(cam.quaternion.clone(),k));cam.updateMatrixWorld();
    if(browse.k>.3){me.inside(false);whole=true;}else if(whole){whole=false;lens();}
    me.root.visible=browse.me||browse.k<.3;return fov+(46-fov)*k;
  }
  const doable=makeDoable(); // what other things in the world put on your buttons (reach.js)
  const hang=makeHangout({P,friends:pals,haul:p=>haul(p,course),height:(s,x)=>deckAt(course,s,x)??course.height(s,x),size:()=>me?.H||1.75,door,room:()=>den&&den===seen?den:null,place:()=>split.on||solo||reel||!town.base||!town.folk||townOf?.c!==course?null:den&&den===seen&&indoors.folk?{base:den.base,folk:indoors.folk}:{base:town.base,folk:town.folk},
    mates:()=>[...friends.values()].filter(f=>f.here).map(f=>({s:f.p.s,x:f.p.x,gest:f.p.gestT>0?f.p.gest:0,name:f.name})),about:()=>hang.about?.()||{},lift:()=>hang.lift?.(),shop:()=>hang.shop?.()});
  /* Shovels (dig.js): your own booters and trails on an open mountain. `team_` is the crew who dig with you, each at a job of their own. */
  const outline=makeOutline(scene,(s,x)=>mountain.ground(s,x)), team_=new Map(), bare_=new Map();let tellDig=null;
  const dig=makeDigger({P,course:()=>course,where:()=>where,store:(()=>{try{return localStorage;}catch{return null;}})(),
    able:()=>mode==='ride'&&!!course.open&&!split.on&&!solo&&!reel&&!match&&!P.taught&&!P.lab&&!den&&!hang.busy&&!haunts.here&&!arrivals?.holds(),
    say:(msg,ttl)=>Object.assign(P,{msg,ttl}),send:m=>tellDig?.(m),helpers:()=>[...team_.keys()].filter(b=>b.p.spadeK>.9).length,
    heardCut:()=>(cues||=[]).push(['bite',.55]),thrown:f=>{(cues||=[]).push(['scoop',.6]);toss(P,f);}});
  doable.add(p=>dig.acts(p));
  /* Snowmobiles (sled.js, sledview.js) on an open mountain: two at every lift, and the one you left somewhere. On it you look about as you do on skis. */
  const sledView=makeSledView({scene,ground:(s,x)=>mountain.ground(s,x),centre:s=>course.centre(s)}), afoot=()=>P.foot&&!(P.sled>0);
  const sleds=makeSleds({P,course:()=>course,where:()=>where,store:(()=>{try{return localStorage;}catch{return null;}})(),
    able:()=>mode==='ride'&&!!course.open&&!split.on&&!solo&&!reel&&!match&&!gate&&!P.taught&&!P.lab&&!den&&!hang.busy&&!haunts.here&&!arrivals?.holds(),
    say:(msg,ttl)=>Object.assign(P,{msg,ttl}),hidden:(s,x)=>unseen(s,x),heard:name=>(cues||=[]).push([name,.8]),
    afoot:()=>{Object.assign(P,{foot:true,surface:'foot',kit:{s:P.s,x:P.x,turn:P.turn,heading:0},vy:0,low:false,held:null,grabbed:''});}});
  doable.add(p=>sleds.acts(p));
  // Yours, those of friends, and the ones by the lifts.
  function sledShow(){
    sledView.under(P,me);for(const b of bots)if(b.r)sledView.under(b.p,b.r);if(!course.open){sledView.parked([]);return;}
    const out=[P,...[...friends.values()].filter(f=>f.here).map(f=>f.p),...others.map(b=>b.p)].map(p=>{const o=parkedBy(p);return o&&p===P&&sleds.comes?{...o,steer:sleds.comes.sledSteer}:o;}).filter(Boolean), far_=others.filter(b=>b.p.sled>=1&&!b.p.tumble&&!b.r?.root.visible&&b.gap>3.6).map(b=>({s:b.p.s,x:b.p.x,w:(b.p.base||0)+b.p.turn})), by=(o,far)=>out.some(q=>Math.hypot(q.s-o.s,q.x-o.x)<far)||P.sled>0&&Math.hypot(P.s-o.s,P.x-o.x)<far;
    sledView.parked([...far_,...out,...split.on||solo||match?[]:sleds.ready().filter(o=>!by(o,1.4))].filter(o=>Math.hypot(o.s-cam.position.z,course.centre(o.s)+o.x-cam.position.x)<260).slice(0,16));sledView.lit(!!mountain.dark);
  }
  // Called ones throw snow too while they drive up, yours and your crew's.
  const called=()=>[sleds.comes,...others.map(b=>b.comes?.p)].filter(Boolean);
  const sledSnow=(p,few=false)=>{const deep=Math.max(0,Math.min(1,(course.snow(p.s,p.x)-DEEP)/.35));roost(p,{x:course.centre(p.s)+p.x,y:mountain.ground(p.s,p.x),spray,clouds,deep,few});};
  // Snow off the blade, onto the pile.
  function toss(p,f){const u=f.lip*.75, s=f.s+u*f.c, x=f.x+u*f.n, ds=s-p.s, dx=x-p.x;spray(course.centre(p.s)+p.x+dx*.35,p.y+.75,p.s+ds*.35,5,dx*.9,ds*.9,.75,.35);spray(course.centre(s)+x,course.height(s,x)+.1,s,3,0,0,.3,.6);}
  /* Your crew see you digging and come over. Gives true while this one is busy with it, so nobody rides them meanwhile. */
  function lend(b,dt,people){
    let job=team_.get(b);const p=b.p, f=dig.site&&course.works?.shape(dig.site.id), near=Math.hypot(p.s-P.s,p.x-P.x);
    if(!job&&!(b.lead&&f&&P.spadeK>.5&&f.dug.n<FULL_PILE-3&&near<18&&p.v<.6&&p.surface==='snow'&&!p.seated&&!(p.seat>0)&&!p.tumble&&!p.fix&&team_.size<3))return false;
    if(!job&&b.r){const g=b.r.leave?.();if(g){scene.add(g);g.position.set(course.centre(p.s)+p.x,mountain.ground(p.s,p.x)-.02,p.s);g.rotation.y=(p.base||0)+p.turn+(p.board?p.yaw-p.turn:0);bare_.set(b,g);}}
    const was=Math.floor((p.spadeT||0)+.34);job=helpOut(p,job||null,f,dt,course,people,!P.foot&&P.v>5||near>45);if(f&&p.spadeK>.6&&Math.floor(p.spadeT+.34)>was)toss(p,f);
    if(job)team_.set(b,job);else done_(b);return !!job;
  }
  function done_(b){team_.delete(b);bare_.get(b)?.removeFromParent();bare_.delete(b);if(b.p.foot)Object.assign(b.p,{foot:false,spade:0,spadeK:0,spadeT:0});}
  /* The people around you are solid, remember what you do and throw snowballs (crowdlife.js). Everybody's memory of you stays on this device. */
  const social=makeSocial({friends:pals}), life=makeCrowdLife({P,scene,social,spray,host:document.getElementById('crewTags'),quiet:()=>!!hang.talk||document.getElementById('radio')?.hidden===false /* one voice at a time: small talk waits while you talk to somebody, and for the radio (radio.js) */,course:()=>course,tall:()=>me?.H||1.75,ground:(s,x)=>deckAt(course,s,x)??mountain.ground(s,x),
    hurtBase:(f,what,hit)=>town.folk?.knock(f,what==='down',hit.ns,hit.nx),
    splat:(k,at)=>{if(!at){if(firstView()&&watery)wet.splat(.55);return;}const d=Math.hypot(at[0]-cam.position.x,at[1]-cam.position.y,at[2]-cam.position.z);P.splatK=k*Math.max(0,1-d/30);P.splats=(P.splats||0)+1;},
    side:(x,z)=>v3.set(x,cam.position.y,z).applyMatrix4(cam.matrixWorldInverse).x,
    spot:(x,y,z,exact=false)=>{const w=canvas.clientWidth, h=canvas.clientHeight;v3.set(x,y,z).project(cam);if(v3.z>1)return null;const [a,b]=bent(v3.x,v3.y,sightOpen,cam), X=(a+1)/2*w, Y=(1-b)/2*h;if(exact)return X<0||X>w||Y<0||Y>h?null:[X,Y];const m=Math.min(136,w*.3+16);return X<-40||X>w+40||Y<40||Y>h-20?null:[Math.max(m,Math.min(w-m,X)),Math.max(96,Y)];}});
  hang.social=social;hang.needs=makeNeeds();hang.contacts=makeContacts({friends:pals,needs:hang.needs});hang.bases=()=>(villageOf(course)?.bases||[]).map(b=>b.name);
  /* A tap on somebody (not a drag): you want something from them. At the base that is a talk (hangout.js), on the hill they say hello and your snowball goes to them.
     `x` and `y` are on the picture. Whoever is drawn closest to your finger, within about a fingertip. */
  function tapOn(x,y){
    if(mode!=='ride'||reel||split.on||solo||P.lab||P.taught||browse.on||P.tumble>0)return false;const w=canvas.clientWidth, h=canvas.clientHeight, put=(a,b,c)=>{v3.set(a,b,c).project(cam);if(v3.z>1)return null;const [i,j]=bent(v3.x,v3.y,sightOpen,cam);return [(i+1)/2*w,(1-j)/2*h];};
    const list=[...hang.folk.map(f=>({f,p:f,y:den?P.y:f.y??course.height(f.s,f.x),tall:(f.look.cm||172)/100*(f.h?.8:1)})),...life.people.filter(o=>o.b&&!o.away).map(o=>({o,p:o.p,y:o.p.y,tall:o.tall}))];let best=null, least=1e9;
    for(const o of list){const d=Math.hypot(o.p.s-P.s,o.p.x-P.x);if(d>28)continue;const X=course.centre(o.p.s)+o.p.x, a=put(X,o.y,o.p.s), b=put(X,o.y+o.tall,o.p.s);if(!a||!b)continue;
      const tallPx=Math.hypot(b[0]-a[0],b[1]-a[1]), k=Math.max(0,Math.min(1,((x-a[0])*(b[0]-a[0])+(y-a[1])*(b[1]-a[1]))/(tallPx*tallPx||1))), off=Math.hypot(x-a[0]-(b[0]-a[0])*k,y-a[1]-(b[1]-a[1])*k)-tallPx*.17;if(off>24)continue;const cost=Math.max(0,off)+d*.6;if(cost<least){least=cost;best=o;}}
    if(!best)return false;if(best.f){if(!hang.call(best.f))return false;const o=life.people.find(o=>o.f===best.f);if(o&&hang.calling)life.pick(o,true);}else life.pick(best.o);return true;
  }
  let called_='', askAt=0;const trailName=()=>{if(performance.now()<askAt)return called_;askAt=performance.now()+600;const t=course.open?course.near(P.s,P.x)?.t?.title:RUNS[where]?.name?.split(' · ').pop();return called_=t||'';};
  function living(dt){const live=mode==='ride'&&!reel&&!solo&&!split.on&&!P.taught&&!P.lab&&!haunts.here, near=live&&!den&&town.folk&&townOf?.c===course?town.folk.folk.filter(f=>Math.abs(f.s-P.s)<24&&Math.abs(f.x-P.x)<24):[];
    life.step(dt,{live:live&&!den,hill:others,folk:near,trail:live?trailName():'',match,online:friends.size>0});}
  // Well behind you and not catching up: you won't see them again, so someone else can turn up instead.
  const passed=b=>{const w=(P.base||0)+P.turn;return (b.p.s-P.s)*Math.cos(w)+(b.p.x-P.x)*Math.sin(w)<-45&&b.p.v<P.v+1;};
  function others_(dt){
    if(worn_!==team)teamUp(team);const alone=crowded==='off';if(!alone)muster();count(dt);crewOut(dt);const most=Math.min(want,howMany(crowded,{phone:device.phone,step})), pals=[...friends.values()].filter(f=>f.here).map(f=>f.p), people=[P,...pals,...others.map(b=>b.p)], now=wall();
    const toPal=(s,x)=>pals.reduce((d,p)=>Math.min(d,Math.hypot(p.s-s,p.x-x)),1e9), hidden=(s,x)=>unseen(s,x)&&toPal(s,x)>80;herd.step(now,dt,course,spawn,p=>Math.hypot(p.s-P.s,p.x-P.x)>70&&toPal(p.s,p.x)>70);const settled=!pals.length||herd.settled(now);
    // Riders a friend's phone moves count too, when they are near enough to be company.
    let looked=0, n=bots.filter(b=>!b.out&&!b.seat&&!b.lead&&(!b.by||Math.hypot(b.p.s-P.s,b.p.x-P.x)<260)).length;
    for(const b of bots)if(!b.out&&!b.by&&!b.seat&&!b.lead&&(alone||gone(b,course,P,hidden)||passed(b)&&hidden(b.p.s,b.p.x))&&(alone||toPal(b.p.s,b.p.x)>80)){b.out=true;b.shown=false;b.wait=Math.random()*5;n--;}
    // Friends' riders come on top of the crowd, however quiet the trail is. Only you see yours, so they are not shared with the group.
    for(const b of bots)if(b.seat&&!b.out&&(alone||gone(b,course,P,unseen)||passed(b)&&unseen(b.p.s,b.p.x))){b.out=true;b.shown=false;b.wait=15+Math.random()*45;}
    for(const b of bots)if(!alone&&b.seat&&!b.vacant&&b.out&&(b.wait-=dt)<=0&&!looked++){
      const spot=findSpot(b,course,P,unseen,b.first);if(!spot){b.wait=.5+Math.random();if((b.tries=(b.tries||0)+1)>6)b.first=false;continue;}
      begin(b,course,spot,b.first);b.r?.caked.clear();b.out=b.first=false;b.tries=0;
    }
    // Whoever suits this trail best turns up first.
    for(const b of turnUp){
      if(!b.out||n>=most||!settled||pals.length&&!herd.mine(bots.indexOf(b),now)||(b.wait-=dt)>0||b.with&&(!b.mate||b.mate.out)||!b.first&&looked++)continue; // looking for a place takes a moment, so one at a time
      const m=b.mate, spot=m&&!m.out&&Math.hypot(m.p.s-P.s,m.p.x-P.x)>(b.first?30:60)&&(b.first||hidden(m.p.s,m.p.x))?{s:m.p.s-6*Math.cos(m.p.base+m.p.turn),x:m.p.x-6*Math.sin(m.p.base+m.p.turn),base:m.p.base}:findSpot(b,course,P,hidden,b.first);
      if(!spot||!b.first&&toPal(spot.s,spot.x)<80){b.wait=.4+Math.random();b.tries=(b.tries||0)+1;if(b.tries>6)b.first=false;continue;}
      begin(b,course,spot,b.first);b.r?.caked.clear();b.out=b.first=false;b.tries=0;n++;
    }
    for(const b of bots){if(b.out)continue;if(!b.by){if(b.waits){b.resting=.5;if(P.v>1.2||P.done)b.waits=false;}if(!lend(b,dt,people))rideOn(b,course,dt,people);b.shown=true;const on=b.step_;if(on?.fresh&&!on.puff){on.puff=true;if(b.gap<90)for(let i=0;i<4;i++)spray(course.centre(b.p.s)+b.p.x,mountain.ground(b.p.s,b.p.x)+.2,b.p.s,8,Math.cos(i*1.57)*2.2,Math.sin(i*1.57)*2.2,1.3,.7);}}else if(!b.shown)continue;if(b.gap<45&&b.r?.root.visible){plume(b.p,b.r,dt);b.r.caked.step(dt,b.p,b.p.surface==='air'?0:depthOf(b.p.soft),outside.fall||0);snowIn(b.p,b.r,dt);}}
    others=bots.filter(b=>!b.out&&b.shown);
    // A friend costs as much to draw as a computer rider with a full body, so they come out of the same allowance.
    crowd.draw(others,course,Math.max(1,Math.max(P.v<.5?4:0,bodies({phone:device.phone,step}))-pals.length));
    if(!warming&&clothed&&P.v<.5&&others.some(b=>!b.r&&b.gap<75))warming=setTimeout(warm,240);
  }
  /* Friends riding with you from their own phones. Their moves arrive over the network (net.js) and go through the same rider as yours.
     The five nearest are drawn. The computer riders are the same for all of you (herd.js). Friends online pass through each other, the computer riders don't. */
  const friends=new Map(), clock0=performance.now(), wall=()=>(performance.now()-clock0)/1000;
  let gate=false;
  /* A contest (contest.js): the rivals are computer riders who take the place of everyone else on the hill. Going anywhere else ends it. */
  let match=null, late=0;const venue=makeContestView({scene}), arrow=makeArrow({scene,cam});
  // The arrow over the next gate, jump or finish (wayarrow.js). Not in a replay, and not once you are over the line.
  function pointOn(dt){
    const m=reel||P.done?null:match?match.over?null:nextMark(match.marks||=waymarks(match.event,match.way,course,match.me.lane),match.me.went,P.v,match.event.kind==='slalom'):race?nextMark(race.marks,P.s,P.v):null;
    if(!m){arrow.hide();return;}
    const o=nearestSpot(m,P.x);arrow.draw(dt,{x:course.centre(o.s)+o.x,y:mountain.ground(o.s,o.x)+m.up,z:o.s},calm??reduced.matches,match&&match.event.kind!=='slalom'&&!m.finish?2.5:0);
  }
  // Bibs for you, the rivals, and friends you are lined up with (bib.js). A body made later puts its own on.
  let bibs=null;
  function bibUp(o){
    bibs=o||null;me?.bib(o?.me);
    for(const b of bots){const id=o&&match?.rivals.some(r=>r.b===b)?o.of(b):null;if(!id&&!b.bibId)continue;b.bibId=id;b.bib=id?bibColour(id):null;b.r?.bib(id);}
    friends.forEach(f=>f.r.bib(o&&match?.alone?o.of(f):null));
  }
  const fans=()=>device.phone?step<2?18:36:step<2?30:90;
  // A street event has its crowd whenever you ride there, and it hears your tricks.
  let ear=null;
  function crowdUp(){
    const dress=!match&&!solo&&!reel&&course.decor?.dress||null;if(match)return;
    if(venue.of!==dress&&(dress||venue.of)){venue.clear();ear=null;if(dress){venue.street(dress,course,mountain.ground,device.phone||step<2?2:1);ear=judge();}}
    if(!ear)return;const fell=ear.falls, got=ear.watch(P);if(got)venue.cheer(Math.max(.4,roar(got.worth)));else if(ear.falls>fell)venue.cheer(.3);
  }
  function endMatch(){if(!match)return;match.rivals.forEach(r=>{r.b.racing=null;});match=null;venue.clear();bibUp(null);empty();}
  function contest_(dt){
    const over=match.over;match.step(match.alone&&gate?0:dt,P);if(!match.alone&&gate&&match.t>=0)gate=false;
    // The crowd hears of everything, but mostly of what happens near you.
    for(const o of match.roars()){const k=o.p===P?1:Math.max(0,1-Math.hypot(o.p.s-P.s,o.p.x-P.x)/160);if(k>.1)venue.cheer((o.fell?.35:roar(o.worth))*k);}
    if(match.over&&!over)venue.cheer(1);
    // Once you are down and have had a moment to watch, the rest of the field is ridden to the end quickly, out of sight.
    if(match.over&&match.since>(match.race?3:1.6)&&!match.settled){late=1;match.settle(5);}
    venue.open(match.t,dt);venue.brush([P,...match.rivals.filter(r=>!r.stands).map(r=>r.b.p)],dt);others=match.turns?match.rivals.filter(r=>r.stands).map(r=>r.b):late?[]:match.rivals.filter(r=>r.b.went<match.way.long+70).map(r=>r.b);
    for(const b of bots){b.shown=others.includes(b);if(b.shown&&dt&&b.gap<45&&b.r?.root.visible){plume(b.p,b.r,dt);b.r.caked.step(dt,b.p,b.p.surface==='air'?0:depthOf(b.p.soft),outside.fall||0);snowIn(b.p,b.r,dt);}}
    if(others.length)crowd.draw(others,course,Math.max(3,bodies({phone:device.phone,step})));else crowd.hide(bots);
  }
  // Everyone to the gate for the next run, you included.
  function matchUp(){
    endTape();const at=match.line();if(!at)return false;late=0;
    if(course.open)put({name:'Contest',s:at.s,x:at.x,base:at.base});
    else{Object.assign(P,spawn(course,at.s,at.x));P.grade=course.pitch(P.s,P.x);P.vy=0;P.heading=P.yaw=0;wipe();lastAir=0;roll=0;Object.assign(mem,eyes());gaze.a=gaze.e=0;left?.removeFromParent();left=null;mountain.build(P.s-60,P.s+130);}
    P.startLine='Contest';turn=null;turns=[];empty();match.rivals.forEach(r=>{r.b.shown=true;r.b.out=false;r.b.gap=1;});gate=true;snap=true;venue.gates(match.turns||match.alone?[{x:match.me.lane}]:[{x:match.me.lane},...match.rivals.filter(r=>!r.stands&&!(match.event.jump&&r.place>5)).map(r=>({x:r.b.lane,wait:r.wait}))]);venue.poles(match.poles,match.me.lane);return true;
  }
  function company(dt,gap=s=>Math.abs(s-P.s),clear=true){
    const now=wall(), list=[...friends.values()];
    for(const f of list){f.here=f.run===where&&f.inbox.play(f.p,now,course,dt);f.gap=f.here?gap(f.p.s):1e9;}
    list.sort((a,b)=>a.gap-b.gap).forEach((f,i)=>{
      if(f.up)return; // on the lift with you (rideup.js)
      f.r.root.visible=f.here&&i<5&&f.gap<160;if(!f.r.root.visible){sledView.under(f.p,f.r);return;}
      const bare=f.p.foot||f.p.flung>0;if(f.bare!==bare){f.bare=bare;f.r.equip(!bare);}
      f.p.clicks=f.r.onFeet.quick;f.r.clamps(closed(f.p,f.p.clicks));
      dropped(f.p,dt);animateRide(f.p,f.r,course);carry(f.p,f.r);shovel(f.p,f.r);strew(f.p,f.r);
      if(dt&&f.gap<45){plume(f.p,f.r,dt);steps(f.p,f.r,f.mark||={},dt);f.r.caked.step(dt,f.p,f.p.surface==='air'?0:depthOf(course.snow(f.p.s,f.p.x)),outside.fall||0);snowIn(f.p,f.r,dt,false);}
      if(clear&&f.r.root.position.distanceTo(cam.position)<3.6)f.r.root.visible=false; // nobody blocks the view
      sledView.under(f.p,f.r);
    });
    return list;
  }
  // Somebody for the small map (minimap.js): a friend online, the computer rider of a friend, one of your story crew, or a rival in a contest.
  const mate=(b,kind,color='')=>({kind,color,name:b.name||'',s:b.p.s,x:b.p.x});
  const meet=(id,o)=>{const r=makeRider({...o,lite:true});r.shadow=new THREE.Mesh(shGeo,shMat);r.root.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});r.root.visible=false;scene.add(r.root);
    const p=spawn(course,0,0);p.board=r.board;p.goofy=!!o.goofy;return {id,r,p,name:o.name||'',el:o.el,run:o.run,inbox:makeInbox(),here:false,gap:1e9};};
  // Lines friends have shared, ridden by see-through riders (ghostline.js). The computer riders stay away while one is on this run.
  const haunts=makeGhosts({scene,cam,P,course:()=>course,ground:(s,x)=>mountain.ground(s,x),run:()=>where});
  const shadow = (r, o) => { const y = o && o.air ? 0 : r.root.position.y; r.shadow.position.set(r.root.position.x, Math.max(0, y) + .006, r.root.position.z); r.shadow.visible = !(o && (o.grind || o.wall !== undefined)); };

  function layout(s) { // recycle scenery around distance s
    ground.position.z = Math.round(s / 5.2) * 5.2; piste.position.z = Math.round(s / 48) * 48;
    trees.forEach(t => { t.z = s - 40 + mod(t.s - s + 40, LOOP); t.y = Math.min((Math.abs(t.x) - 12) * .16, 9) - .35; }); firs.forEach(m => m.place());
    pylons.forEach((p, i) => p.position.set(LX, 0, s - 40 + mod(i * 36 - s + 40, PY * 36))); wires.forEach(w => w.position.z = s + 40);
    chairs.forEach(c => { const m = c.userData.s + clock * 2.2 * (c.userData.up ? -1 : 1); c.position.set(LX + (c.userData.up ? 1.5 : -1.5), 7.05, s - 40 + mod(m - s + 40, LOOP)); });
  
  }

  mountain.build(-60, 130);
  const v3 = new THREE.Vector3(), look = new THREE.Vector3(), camTo = new THREE.Vector3(), lookTo = new THREE.Vector3(); let snap = true;
  function aim(x, y, z, lx, ly, lz, k) { camTo.set(x, y, z); lookTo.set(lx, ly, lz); if (mode !== 'ride') { hill.localToWorld(camTo); hill.localToWorld(lookTo); } if (snap) { cam.position.copy(camTo); look.copy(lookTo); snap = false; } else { cam.position.lerp(camTo, k); look.lerp(lookTo, k); } cam.lookAt(look); }

  function frame(now) {
    raf = running ? requestAnimationFrame(frame) : 0; const real = Math.max(0, Math.min(.05, (now - last) / 1000 || .016)); if(device.phone&&!reel&&now>last&&now-last<9.5)return; last = now; // a 120 Hz phone draws every second one, which is plenty and keeps it cooler. After a long pause a frame can be stamped earlier than the last one
    const fps=running&&reel?.on.fps?.();if(!fps||fps>=60){draw(real);return;}
    // A video at 24 or 30 pictures a second is previewed that way too: hold each one until the next is due.
    waited+=real;const n=Math.floor((waited+.002)*fps);if(n>0){waited=Math.max(0,waited-n/fps);draw(n/fps);}
  }
  let waited=0;
  /* Paused, the hill stays alive behind the menu: hanging snow and loose cloth move very slowly and the camera drifts round you. Thirty pictures
     a second are plenty for that, and after two minutes with nobody there it stops, to spare the battery. */
  const LINGER=.12, AWAY=120;let rest=null, resting=0;
  const alive=()=>rest&&!running&&!still&&(circling||!(calm??reduced.matches))&&rest.idle<AWAY;
  const linger=()=>{if(!resting&&alive())resting=requestAnimationFrame(now=>{resting=0;if(!alive())return;const real=(now-last)/1000;if(real>.03&&!document.body.classList.contains('inDarkroom')){last=now;draw(Math.min(.05,Math.max(0,real)));}linger();});};
  arrivals = makeArrivals({ scene, P, me: () => me, course: () => course, ground: snowAt, spray, dust: clouds.blow,
    // Riding up: who sits beside you, the ground around the lift, and letting everyone go at the top.
    rebuild() { mountain.build(); }, cut() { snap = true; }, friends(n) { scatter(); others = []; crowd.hide(bots); const crewed = bots.some(b => b.lead && !b.gone); if (crowded === 'off' && !crewed || solo || friends.size || haunts.here || !clothed) return []; const list = bots.filter(b => crewed ? b.lead && !b.gone : !b.gone).slice(0, Math.min(n, device.phone ? 2 : 3)); list.forEach(b => { if (!b.r) crowd.ready([b]); }); return list.filter(b => b.r); },
    crew(ids) { return ids.map((id, seat) => ({ id, seat })).filter(a => a.id !== null && friends.has(a.id)).map(a => { friends.get(a.id).up = 1 + a.seat; return { seat: a.seat, get r() { return friends.get(a.id)?.r; } }; }); },
    mates() { const list = solo || friends.size || !clothed ? [] : bots.filter(b => b.lead && !b.gone); list.forEach(b => { if (!b.r) crowd.ready([b]); }); return list.filter(b => b.r).map(b => ({ r: b.r, b })); }, set(o, v) { gate = false; endTape(); put(o, v); },
    loose(list, c, places) { friends.forEach(f => { f.up = false; }); list.forEach((b, i) => { b.r.root.visible = false; if (c !== course || mode !== 'ride') return; const w = P.base || 0, [a, k] = places?.[i] || [[3.2, -1.5], [-3.4, .5], [5.8, 1.5], [-6, -.6]][i]; begin(b, course, { s: P.s + k * Math.cos(w) - a * Math.sin(w), x: P.x + k * Math.sin(w) + a * Math.cos(w), base: w }); b.p.v = b.p.vy = 0; b.resting = places ? .3 + .6 * i : 2 + 1.7 * i; b.out = b.first = false; b.tries = 0; }); },
    mode: () => mode === 'ride' && !reel && !split.on && !match ? 'ride' : '', steady: () => calm ?? reduced.matches,
    changed() { lens(); snap = true; follower.reset(); onArrive({ on: arrivals.films(), aboard: arrivals.holds(), lift: !!course.open, heli: arrivals.heli }); } });
  // What there is to hear from here: the snow, the lift on one side, the snow guns on the other, and whoever rides past.
  let slowed=1, partyOn=true;const hearSide=new THREE.Vector3(), liftEar=makeLiftEar();
  // Dry grass within a step of s, x, from the same squares that draw it.
  const beds=new Map();let bedsOf=null;
  function plants(s,x){
    if(bedsOf!==course||beds.size>40){beds.clear();bedsOf=course;}const a=Math.floor(s/12), b=Math.floor(x/12), id=a+' '+b;
    if(!beds.has(id))beds.set(id,course.decor?.look?[]:sprouts(course,a,b));return beds.get(id).some(o=>Math.hypot(o.s-s,o.x-x)<.45);
  }
  function listen(f,span,dt,p=P,turned=false,inside=view==='eye'||view==='action'&&fromInside(action)){
    const to=f?.hear||hear;if(!to)return;
    if(f){if(!f.cut)slowed=Math.min(1,dt/span);}else slowed=rate;
    const half=course.half(p.s), pass=(s,x,reach)=>{const a=s-p.s,b=x-p.x,d=Math.hypot(a,b,p.y-course.height(p.s,p.x));return {near:Math.max(0,1-d/reach)**2,pan:-b/(Math.abs(b)+Math.abs(a)*.6+2)};};
    const loudest=list=>list.reduce((a,b)=>b.near>(a?.near||0)?b:a,null), indoor=!!course.decor.indoor;
    // The stage and the fires of the nearest village, on the side you really have them.
    const town=nearest(villageOf(course),p.s,p.x), way=p.turn+(course.open?p.base||0:0), from=(o,reach)=>{const a=o.s-p.s,b=o.x-p.x,d=Math.hypot(a,b),r=b*Math.cos(way)-a*Math.sin(way);return {near:Math.max(0,1-d/reach)**2,pan:-r/(d+3)};}, sounds=(kind,reach)=>town?.far<300?loudest(town.base.pieces.filter(o=>o.kind===kind).map(o=>from(o,reach))):null;
    const quiet=o=>o&&den?{...o,near:o.near*.3}:o;
    to(p,{cheers:p===P?cues?[...cheers||[],...cues.splice(0)]:cheers:null,rate:slowed,party:partyOn?quiet(sounds('stage',150)):null,fire:den?.S.fire?from((([s,x])=>({s,x}))(den.outof(den.S.fire.x,den.S.fire.z)),14):sounds('fire',13),cut:!!f?.cut||turned,indoor,inside,den:!!den,under:p.foot&&!(p.sled>0)?underfoot(course,p.s,p.x,p.y,{cold:!!mountain.dark||['night','dusk'].includes(now_?.time),fires:!den&&town?.far<90?town.base.pieces.filter(o=>o.kind==='fire'):[],plants}):null,town:!!(course.city||course.street),base:!indoor&&!den&&town?Math.min(1,Math.max(0,1.24-town.far/105)):0,woods:course.open&&course.woods?([[0,0],[30,0],[-30,0],[0,30],[0,-30]].reduce((n,[a,b])=>n+course.woods(p.s+a,p.x+b),0)/2.5):undefined,storm:indoor||den||!now_?0:now_.wind-1,down:p.s/course.finish,off:Math.abs(p.x)-half,soft:course.snow(p.s,p.x),
      sled:loudest([...[...friends.values()].filter(f=>f.here).map(f=>f.p),...others.map(b=>b.p),...called()].filter(p=>p.sled>0).map(p=>({...from(p,130),p}))),
      heli:arrivals.on?arrivals.loud(cam.position,hearSide.setFromMatrixColumn(cam.matrixWorld,0)):null,crowd:venue.on?venue.noise(cam.position,hearSide.setFromMatrixColumn(cam.matrixWorld,0)):null,lifts:course.open&&course.view?.lines?liftEar.step(course.view.lines,course.view.phase,cam.position.toArray(),hearSide.setFromMatrixColumn(cam.matrixWorld,0)):null,seat:arrivals.seat(),lift:indoor||course.open||course.city||p.s>course.finish+14?null:pass(6+Math.round((p.s-6)/56)*56,-half-9.5,48),
      gun:loudest(course.decor.guns.map(s=>pass(s,course.half(s)+3.2,34))),
      other:loudest([...bots,...friends.values()].filter(b=>b.r?.root.visible&&b.p.surface==='snow'&&b.p.v>1).map(b=>{const o=pass(b.p.s,b.p.x,22);o.near*=Math.min(1,b.p.v/12)*(.5+Math.abs(b.p.edge)+b.p.brake);return o;}))});
  }
  // Snow in the air falls and thins out.
  /* The rider's breath: a few soft puffs from the mouth that roll forward, rise and fade. Inside your own goggles the lens draws it instead (goggles.js). */
  const mouth = new THREE.Vector3(), facing = new THREE.Vector3();
  function breathe(dt, p = P, r = me, seen = true) {
    const b = (r.breath ||= makeBreath()).step(dt, p); if (!seen || !dt || p.down > 0 || den) return b; // it is warm inside
    r.owed = Math.min(3, (r.owed || 0) + b.blow * dt * 34); if (r.owed < 1) return b;
    r.head.updateWorldMatrix(true, false); r.head.localToWorld(mouth.set(0, -.04 * r.H, .1 * r.H)); facing.set(0, -.15, 1).transformDirection(r.head.matrixWorld);
    const way = p.turn + course.turned(p.s), go = p.v * .85, past = Math.min(1, p.v / 8) * .2, // at speed the wind takes it round either side of the head
       vary = () => (Math.random() - .5) * .5;
    for (; r.owed >= 1; r.owed--) { pi = (pi + 1) % PN; pk[pi * 3] = .4 + Math.random() * .3; pk[pi * 3 + 1] = 0; pk[pi * 3 + 2] = .3 + Math.random() * .7; const to = (Math.random() < .5 ? -past : past); pp.set([mouth.x + Math.cos(way) * to, mouth.y, mouth.z - Math.sin(way) * to], pi * 3);
      pv[pi] = [Math.sin(way) * go + facing.x * 2.3 + vary(), facing.y * 1.5 + .25 + vary(), Math.cos(way) * go + facing.z * 2.3 + vary(), .9 + Math.random() * .6, .75 * b.power * (.5 + Math.random() * .5), 1]; }
    return b;
  }
  // The wind on the hill and the snow about your legs, for the clothes. Indoors the air is still.
  const outside = { wind: new THREE.Vector3(), snow: null }; let weather = 0;
  // On a mountain you fly up to, the clouds lie part of the way down it.
  let sea_ = null;
  function overcast(dt) {
    const on = mode === 'ride' && course.cloud; if (!on) { if (sea_) { sea_.dispose(); sea_ = null; far.sea(0); } return; }
    if (!sea_) { sea_ = makeCloudSea(far.tone); scene.add(sea_.group); } far.sea(sea_.step(dt, cam.position, course.cloud, arrivals.heli?.white() || 0, night));
  }
  function drift(dt) {
    weather += dt; const open = mode === 'ride' && !mountain.hall; if (mode === 'ride' && mountain.hall) outside.wind.set(0, 0, 0); else breeze(weather, outside.wind);
    // How hard it snows, 0 to 1. In a storm the same breeze blows harder.
    { const w = arrivals.gust(feet.x, feet.y, feet.z); if (w) outside.wind.x += 9 * w, outside.wind.z += 5 * w; }
    outside.fall = open && now_ ? now_.fall : 0; if (open && now_) outside.wind.multiplyScalar(now_.wind); if (outside.fall) flakes.step(dt, outside.wind, outside.fall); outside.snow = mode === 'ride' ? snowAt : null;
    clouds.step(dt); prints.age(dt, outside.fall); shards.step(dt, outside.snow);
    for (let i = 0; i < PN; i++) { const q = pv[i]; if (q[3] > 0) { q[3] -= dt; const soft = q[5] || pk[i * 3] > .5, drag = Math.exp(-(soft ? 3.2 : .7) * dt); q[0] *= drag; q[2] *= drag; q[1] = q[1] * drag - (q[5] ? -.35 : soft ? 4 : 9.8) * dt; if (soft) pk[i * 3] += dt * 1.6; pk[i * 3 + 1] = Math.min(1, q[3] * (soft ? 1.5 : 5)) * (soft ? q[4] : .95); pp[i * 3] += q[0] * dt; pp[i * 3 + 1] += q[1] * dt; pp[i * 3 + 2] += q[2] * dt; if (q[3] <= 0) pp[i * 3 + 1] = -99; } } pgm.attributes.position.needsUpdate = pgm.attributes.grain.needsUpdate = true;
  }
  // Which way a rider is going in the world, [across, up, downhill], for looking past the trees.
  const headed = p => { const way = p.turn + (course.open ? p.base || 0 : course.turned(p.s)); return [Math.sin(way), course.pitch(p.s + 4, p.x), Math.cos(way)]; };
  // Riders sharing this screen, each in their own pane (split.js).
  const split = makeSplit({ gl, scene, canvas, P, me: () => me, course: () => course, mountain: () => mountain, lane: () => course.decor.indoor ? indoorLane : 0, start: () => course.open ? stood && (course.spots.includes(stood) || stood.course === course) && stood || course.start : { s: 4, x: 0 }, fit, snowAt, effects, breathe, mark, drift, outside: () => outside, running: () => running, gated: () => gate,
    steady: () => calm ?? reduced.matches, shake: () => shaking, company: (dt, gap) => company(dt, gap, false).filter(f => f.here), hear: (p, real, dt, turned, inside) => { if (running && real > 0) listen(null, real, dt, p, turned, inside); },
    rider: o => { const r = addRider(o); r.root.visible = true; return r; },
    surround(c, at, p, dt, eye) { hill.visible = false; mountain.group.visible = track.visible = holes.visible = clouds.points.visible = true; trenches.forEach(t => t.show(true)); prints.show(true); far.position.copy(c.position); sky(); snowing(c, dt, canvas.clientHeight / (split.count > 2 ? 2 : 1)); if (night) far.tick(dt); light.follow(at, night && mountain.lamp(p.s, p.x)); RICH.near.value = 0; seePast(c.position, at, eye ? null : headed(p), !eye); } });
  // One picture, `real` seconds after the last one. Saving a video calls this directly, as fast as the device can draw.
  /* Building your own park: the hill with nobody on it, seen from the camera in parkview.js. */
  const yard = makeParkView({ scene, cam, canvas, course: () => course, again: () => { if (!running && mode === 'build') once(); } });
  function drawPark(real) {
    if (!yard.on) return; if (flag) flag.visible = false; yard.frame(running ? real : 0); hill.visible = track.visible = holes.visible = clouds.points.visible = false; mountain.group.visible = true;
    const s = yard.at.s, reach = yard.at.far * 1.4 + 50; mountain.update(s - 10, running ? real : 0, reach + 60);
    sky(); far.position.copy(cam.position); far.rotation.y = 0; feet.set(course.centre(s) + yard.at.x, course.height(s, yard.at.x), s); light.follow(feet, false, STEPS[step].reach > 24 && cam.getWorldDirection(ahead));
    solid.follow(mountain.group, cam.position, 0); RICH.fine.value = STEPS[step].rich ? 1 : 0; RICH.clear.value = RICH.ahead.value.w = 0;
    renderLens(scene, cam, 0, [], real, true, null, null, null, STEPS[step].rich); drawLabels();
  }
  let circling = 0; // how fast the camera goes round you by itself while you are paused or looking at your gear: 0 stays put, 1 is the usual speed
  let swung_ = 0; // how far along a close-up is in its swing from side to side
  let guest = null; // someone else's picture on this canvas: the lesson on a trick's page (teach.js)
  function draw(real) {
    if (due) { const d = due; due = null; d(); }
    let stuck = false, dressedAt = -1; const span = real; let dt = real * speed * (rest ? LINGER : 1); const f = reel?.on.step(real); if (f && reel.parts) cutTo(f); if (f) dt = real = f.dt; clock += dt;
    if (!me) return; if (guest && mode === 'demo') { finds.hide(); guest(gl, real); return; } if (mode === 'build') { drawPark(real); return; } haunts.show(mode === 'ride' && !reel && !split.on && !solo && !match); plant(); if (mode !== 'ride' || reel || split.on) life.clear();
    if (mode !== 'ride' || split.on) finds.hide(); if (split.on && mode === 'ride' && !reel) { arrow.hide(); empty(); friends.forEach(f => { if (f.el) f.el.hidden = true; }); atTown(running && !still ? dt : 0, me.root.position); gate_.flush(); split.draw(real, running && !still ? dt : 0); pace(); return; }
    const tall = cam.aspect < .8, steady=calm??reduced.matches;
    // The shake slider: a clip in the editor has its own, riding has one in the menu. Left alone, it is whatever suits the camera.
    const asked=f?f.shake:shaking, set=asked===undefined?asked:strength(asked), much=set??(steady?0:1);
    if (mode === 'ride') {
      if (f) { rerun(f); friends.forEach(g => { g.r.root.visible = false; }); }
      else {
        // Slow motion, if you ask for it: time eases down once you are in the air and back up for the landing. Replays have their own speed.
        const own=solo?airSlow:me.o.slow>1&&!match&&!friends.size?me.o.slow:1, slow=Math.max(own,view==='action'?action.slow:1), to=slow>1&&P.surface==='air'&&!P.float&&!P.slip&&P.airTime>.12&&P.left>.12||solo&&airSlow>1&&P.rail&&!P.slip?1/slow:1;rate=running?rate+(to-rate)*(1-Math.exp(-real*(to<1?9:16))):1;if(rate>.98)rate=1;dt*=rate;
        const go=still||!running||gate?0:dt;
        const film=still||!running?0:dt;if(arrivals.step(film)){fit(P,me);kit();arrivals.aboard(film);me.shadow.visible=false;}
        else{if(running&&!still)beyond();player(go);if(gate&&running&&!still&&!match)snowIn(P,me,dt);if(running&&!still){atTurn(dt);nightfall(dt);}}
        if(running&&!still)each?.(dt,P);
        company(still || !running ? 0 : dt);if(!solo)haunts.step(still||!running||gate?0:dt,device.phone||step<PLAIN?2:4);
        if (running && !still && !arrivals.holds()) { if (match) contest_(dt); else if (solo||race||haunts.here||crowded==='off'&&!bots.some(b=>b.lead&&!b.gone)) empty(); else others_(dt); living(dt); if (tape) { tape.add(dt, P, bots, course); if (tape.full) endTape(); } }
      }
      seek(f?dt:still||!running||gate||arrivals.holds()?0:dt,f);
      const up=P.surface==='air'?Math.max(0,P.y-course.height(P.s,P.x)):0; lastAir+=(up-lastAir)*(1-Math.exp(-real*5));
      course.at?.(P); const x=me.root.position.x, eyes_=gaze.seen(eyeish(),P.foot), swung=turned_; let fov;turned_=false;
      if(handView()&&!still){me.cloth(dt, outside);dressedAt=clock;} // the camera is in your hand, so the arm has to be where it will be drawn
      if(rest){fov=rest.step(cam,me.root.position,me.H,P,course,mountain.ground,real,tall,steady,circling);if(den||course.city?.inside)cam.position.fromArray(keepIn(cam.position.toArray()));listen(null,1,dt,{...P,v:0,vy:0,rail:null,surface:'snow',edge:0,brake:0,slash:0,skid:0,pivotTurn:0,down:0,hop:0,fix:null},true,false);}
      else if(filmed()){const c=arrivals.camera(tall);cam.position.set(...c.eye);cam.up.set(0,1,0);cam.lookAt(...c.at);fov=c.fov;if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix();}}
      else if(view==='eye'){firstPerson(cam,me,P,course,eyes_,mem,real,steady,much);fov=(tall?96:80)+Math.min(1,P.v/24)*6;}
      else if(view==='action'){aimAction(cam,me,P,course,action,actionMem,mem,eyes_,running||f?dt:0,{cut:snap,calm:steady,ground:mountain.ground,much:set});fov=cam.fov;}
      else if(selfView()){aimSelf(cam,me.stick(dt,snowAt),me,P,course,self||{},selfMem,dt,{cut:snap,much:set});fov=cam.fov;stuck=true;}
      else if(cellView()&&cell){aimCell(cam,me.stick(dt,snowAt),me,P,course,cell,cellMem,mem,gaze,dt,{cut:snap,much});fov=cam.fov;stuck=true;}
      else if(f&&CREW.includes(view)){
        const c=reel.crew.shot(view,f.src,{look:f.look,size:f.size,tall,much,filmer:f.filmer,angle:f.angle,spot:f.spot});
        if(c.post!==reel.post)snap=true;reel.post=c.post;gaze.track=null;roll=0;
        cam.position.set(...c.eye);
        // A glove that comes at the lens pulls the picture part of the way over to it.
        if(P.lens&&view==='angle'){let near=null,d=1.5;for(const h of me.hands){const at=h.getWorldPosition(new THREE.Vector3()), q=at.distanceTo(cam.position);if(q<d){d=q;near=at;}}const k=.55*Math.min(1,(1.5-d)/.7);if(near)c.at=c.at.map((v,i)=>v+(near.getComponent(i)-v)*k);}
        cam.lookAt(...c.at);cam.rotateZ(c.roll);focal=c.far;
        fov=c.fov;if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix();}
      }
      else{if(snap)follower.reset();if(snap||swung)hand.reset();follower.step(real,P,x);
        const held=carried(much,f), c=chase(view,P,course,mountain.ground,x,lastAir,eyes_,tall,steady||held.steady,follower);
        // Carry the rig with the rider. Smooth only the relative camera motion,
        // otherwise at 20 m/s the skier can leave a side-on shot.
        if(view==='filmer'&&!snap&&gaze.track){
          const dx=x-gaze.track.x, dz=P.s-gaze.track.s;
          cam.position.x+=dx;cam.position.z+=dz;look.x+=dx;look.z+=dz;
          // The lens rises and falls with whoever carries it, and tilts to follow you.
          cam.position.y+=(c.eye[1]-gaze.track.eye)*.78;look.y+=P.y-gaze.track.y;
        }
        if(view==='filmer')gaze.track={x,s:P.s,y:P.y,eye:c.eye[1]};
        else gaze.track=null;
        hold+=((gaze.drag?1:0)-hold)*(running?1-Math.exp(-real*7):1);
        if(running&&!still)handT+=real;hand.lift(cam);
        keepIn(c.eye,c.at,Math.max(0,real));aim(...c.eye,...c.at,snap||swung?1:Math.max(hold,1-Math.exp(-real*c.k)));if(den||course.city?.inside)cam.position.fromArray(keepIn(cam.position.toArray()));fov=c.fov*(f?.tight||1); // the coach stands closer
        const bank=(P.rail?P.tip*.026:P.edge*.047)*(view==='near'?1:view==='mid'?.65:.3);
        roll+=(bank-roll)*(1-Math.exp(-Math.max(0,real)*6));
        if(!steady)cam.rotateZ(roll+P.ripple*.12*held.hand);
        hand.step(cam,real,P,f?f.src:handT,{much:held.hand,loose:steady?0:held.loose*(1-hold)});
      }
      if(browse.k||browse.on||den||hang.partner||duo)fov=shopShot(real,fov);meetEyes(real);sayAbove();
      if(Math.abs(cam.fov-fov)>.05){cam.fov+=(fov-cam.fov)*(snap?1:1-Math.exp(-real*(view==='eye'?9:3)));cam.updateProjectionMatrix();}
      if((running||f?.hear)&&span>0)listen(f,span,dt);
      cut=snap||swung;snap=false;if(left)left.visible=true;
      mountain.update(P.s,dt,f&&CREW.includes(view)||filmed()?460:undefined);atTown((running||rest)&&!still?dt:0);
    } else if (mode === 'show') {
      orbit.a += orbit.v * real; orbit.v *= .94; if (!orbit.drag) orbit.a += real * circling * (focus ? Math.cos(swung_ += real * circling * .6) * .35 : .25); const s = 20, bob = Math.sin(clock * 1.8) * .025;
      const idle = Math.sin(clock * .75), phone = !me.o.selfie?.on && me.o.cell?.on, worn = phone ? me.o.cell : me.o.selfie, dir = worn?.on && (phone ? CELL : SELFIE).way(phone ? worn.shot : worn.hold, worn.hand, me.board, me.o.goofy ? -1 : 1); me.pose({ stick: dir ? { poleHand: worn.hand, cell: phone ? worn.model : '', poleHold: phone ? worn.shot : worn.hold, poleLen: phone ? CELL.SHOTS[worn.shot].reach : Math.min(worn.len, .8), poleX: dir[0], poleY: dir[1], poleZ: dir[2] } : null, crouch: .24 + bob, arms: .2 + bob, wide: .6, hipX: idle * .02, tilt: idle * -.05, twist: Math.sin(clock * .5) * .12, nod: Math.sin(clock * 1.5) * .03, look: (me.board ? .85 * (me.o.goofy ? -1 : 1) : 0) + Math.sin(clock * .43) * .22 }); me.root.position.set(0, 0, s); me.root.rotation.set(0, 0, 0); me.spin.rotation.set(0, 0, 0); shadow(me);
      const near = focus === 'head' ? [.62, .86] : focus === 'feet' ? [1.25, .16] : focus === 'boots' ? [.66, .06] : focus === 'hands' ? [1.3, .5] : null, d = me.H * (near ? near[0] * (cam.aspect < .8 ? 1.25 : 1) : tall ? 2.5 : cam.aspect > 1.4 ? 1.95 : 2.1), y = me.H * (near ? near[1] : .5); aim(Math.sin(orbit.a) * d, y + (focus === 'head' ? .12 : focus === 'feet' ? .9 : focus === 'boots' ? .4 : .55), s + Math.cos(orbit.a) * d, 0, y, s, snap ? 1 : 1 - Math.exp(-real * 10)); layout(s);
    } else if (demo) {
      const { m, lo, hi } = demo;
      if (!demo.pause) {
        const v = ['slip','leaf'].includes(m.kind) ? 3 : speedOf(m);
        demo.d += Math.min(v, (hi-lo)/1.65) * dt;
        if (demo.d > hi) { demo.d = lo; snap = true; }
      }

      // The head's movement is worked out once per rider and trick. People who ask for less motion get a steady view.
      if (demo.eye && !still && demo.head?.r !== me) demo.head = headRun(me, hill, m);
      const o = perform(me, m, demo.d, demo.d / speedOf(m)), z = along(o, demo.d), s = z; me.root.position.x = o.x; me.root.position.z = z; shadow(me, o); if (m.kind === 'drop' && demo.d < 9.3) me.shadow.position.y = 2.63;
      demo.update?.((demo.d-lo)/(hi-lo),o.support);
      if (o.spray > .4 && !o.air && !demo.pause) demoSpray(o.x, Math.max(0, o.y), z, o.spray > 1.2 ? 3 : 1); orbit.a += orbit.v * real; orbit.v *= .94;
      const a = orbit.a, e = demo.elevation, r = (tall ? 3.5 : 3.8) * demo.zoom * me.H / 1.75;
      const x = o.x + demo.pan * Math.cos(a), cz = s - demo.pan * Math.sin(a), y = o.y + me.H * .43 + demo.lift;
      if(demo.eye){
        const mark=helmet(cam,me,hill,m,demo.d,o,demo.eye,demo.lookX,demo.lookY,still?null:demo.head);
        demo.drawEye(mark);
      }else aim(x + Math.sin(a)*r*Math.cos(e), y + Math.sin(e)*r, cz + Math.cos(a)*r*Math.cos(e), x, y, cz, 1);
      layout(s);
    }
    if(mode==='ride')pointOn(real);else arrow.hide();
    drift(dt);
    hill.visible = mode !== 'ride'; mountain.group.visible = track.visible = holes.visible = clouds.points.visible = !hill.visible; trenches.forEach(t => t.show(!hill.visible)); prints.show(!hill.visible); far.position.copy(cam.position); far.rotation.y = 0; overcast(dt);
    if (!still || f) { if (dressedAt !== clock || !handView()) me.cloth(dt, outside); if (!stuck) me.stick(dt, mode === 'ride' ? snowAt : null); stuck = false; if (mode === 'ride') [...bots, ...friends.values()].forEach(b => b.r?.root.visible && b.r.cloth(dt, outside)); }
    // Water on your goggles, and the glove that wipes them.
    lensWet=null;
    if(watery&&wear&&hasLens(me.o,P.lost)&&firstView()&&!split.on){if(f?.cut)wet.reset();lensWet=wet.step(f||running&&!gate?dt:0,P,{fall:outside.fall||0,near:me.wiper(cam),auto:selfWipe&&eased<2&&!(P.iced>.3),calm:still||(calm??reduced.matches)});me.wipeLens(cam,lensWet.hand,lensWet.k,lensWet.x);}
    if(mode==='ride'&&me&&!split.on){const b=breathe(f||running?dt:0,P,me,!firstView());if(lensWet)lensWet.breath=b;}

    sky(); snowing(cam, cut ? 0 : real); if (night && !still) far.tick(dt); me.root.getWorldPosition(feet); light.follow(feet, night && mountain.lamp(P.s, P.x), STEPS[step].reach > 24 && mode === 'ride' && cam.getWorldDirection(ahead)); shine();
    snowClose.value = mode === 'ride' && f && !firstView() ? 1 : 0; beams.follow(me, cam, night && lampOn && mode === 'ride' && !(P.lost & 16) ? 1 : 0, mode === 'ride' && f ? f.film?.lamp ?? 0 : 0, firstView());
    solid.follow(mountain.group, cam.position, mode === 'ride' && !mountain.hall ? STEPS[step].firs : 0); wild.follow(course, mountain.ground, mountain.tint, cam.position, mode === 'ride' && !mountain.hall ? STEPS[step].grass[0] : 0, STEPS[step].grass[1], clock); RICH.fine.value = STEPS[step].rich ? 1 : 0;
    seePast(cam.position, me ? me.root.position : feet, ['near', 'mid', 'far'].includes(view) && !rest ? headed(P) : null, !!me && mode === 'ride' && !firstView());
    const blur=mode==='ride'&&(f||running&&!still)&&eased<2?exposure(P,steady):0;
    if(actionView()||handView())gate_.flush(); // these draw the hill themselves
    if(actionView())actionLens.render(scene,cam,action,actionMem,blur,riding(),real,{cut:cut||!running&&!f,quality:forced?1:[1,.8,.62][eased],dust:puff,rate:f?1:rate,open:f?.open??null});
    else if(handView())actionLens.render(scene,cam,(selfView()?selfMem:cellMem).shot,actionMem,blur,riding(),real,{cut,quality:forced?1:[1,.8,.62][eased],dust:puff,open:f?.open??null});
    else (renderLens.steady=mode==='ride'&&eased<2,renderLens)(scene,cam,blur,mode==='ride'?riding():[],real,cut,wear&&firstView()&&seenThrough(me.o,offHead())?{see:seenThrough(me.o,offHead()),o:me.o,me,every:f?1:[2,4,0][eased],moving:running||!!f,wet:hasLens(me.o,P.lost)?lensWet:null}:null,f?.film&&!firstView()?{...f.film,focus:CREW.includes(view)?focal:cam.position.distanceTo(me.body.getWorldPosition(feet))}:null,f?.open??null,STEPS[step].rich,sightOpen=firstView()&&eased<2?sighted(P,mem,f||running?real:0,steady):0); drawLabels(); if (f) reel.on.drawn(); else pace();
  }
  /* How richly to draw (graphics.js). It starts from what the device looks like it can do, or where it settled last time on this screen, and then
     follows the frame rate. Another screen, or more riders on this one, is a new start. */
  const ahead = new THREE.Vector3(), solid = makeSolid(scene, SUN), wild = makeWild(scene), KEPT = 'steez-graphics';
  let choice = CHOICES[graphics] ? graphics : 'auto', step = PLAIN, tuner, place = '', eased = 0, drawnAt = 0, fps = 0;
  const spot = () => [device.gpu, screen.width, screen.height, devicePixelRatio, split.on ? split.count : 1].join('|');
  function tune() {
    place = spot(); const [floor, most] = CHOICES[choice], seats = split.on ? split.count : 1, top = Math.max(floor, choice === 'auto' ? Math.min(most, roof(device)) : most); let kept;
    // What was too much last time stays off for six hours. After that it may try again: the laptop may have been hot, or busy with something else.
    try { kept = JSON.parse(localStorage.getItem(KEPT))?.[place]; } catch {}
    const fresh = choice === 'auto' && kept && Date.now() - kept.at < 216e5 && kept.top >= 0;
    tuner = makeTuner({ start: fresh ? kept.step : choice === 'best' ? Math.max(4, guess(device)) : guess(device) - Math.max(0, seats - 1), floor, top: fresh ? Math.min(top, kept.top) : top }); goStep(tuner.level);
  }
  function keepStep() { if (choice !== 'auto') return; try { const all = JSON.parse(localStorage.getItem(KEPT)) || {}; all[place] = { step, top: tuner.ceiling, at: Date.now() }; localStorage.setItem(KEPT, JSON.stringify(Object.fromEntries(Object.entries(all).slice(-8)))); } catch {} }
  function goStep(to) {
    const o = STEPS[to], was = STEPS[step].shade > 0; step = to; eased = to >= PLAIN ? 0 : to === 2 ? 1 : 2; RICH.keen = o.rich ? 1 : to >= PLAIN ? .7 : .55;
    if (o.shade) light.shadows(o.shade, o.reach);
    if (!o.shade === was) { gl.shadowMap.enabled = light.sun.castShadow = !!o.shade; scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => m.needsUpdate = true); }); }
    gl.setPixelRatio(sharp()); gl.setSize(forced?.[0] || canvas.clientWidth, forced?.[1] || canvas.clientHeight, false);
  }
  let coming = null, due = null; // a new size wipes the picture, so it waits for the start of the next frame (draw)
  function pace() {
    if (mode !== 'ride' || !running) return; const now = performance.now(), ms = now - drawnAt; drawnAt = now; if (ms > 250) { tuner.rest(); return; } // the ride was paused
    if (spot() !== place) { due = tune; return; }
    const next = tuner.frame(ms, P.v < 1 || P.done); fps = tuner.fps; if (next === step) { coming = null; return; }
    // A step that needs other programs has them made first, while the ride goes on.
    const o = STEPS[next], shade = !!o.shade, soft = next >= 2, other = !shade !== !STEPS[step].shade || soft !== step >= 2;
    if (other && coming?.to !== next) { const had = !!STEPS[step].shade; coming = { to: next, step: gate_.ahead(scene, cam, on => { gl.shadowMap.enabled = light.sun.castShadow = on ? shade : had; }, () => soft || firstView() ? renderLens.target() || null : null) }; }
    if (other && !coming.step()) return;
    due = () => { goStep(next); if (other) { gate_.sure(scene, 't'); gate_.sure(scene, 'c'); } keepStep(); }; coming = null;
  }
  // The rivals in a contest have their names over them too, near enough to matter. contestui.js makes the labels.
  function rivalTags(w, h) {
    if (!match) return; const put = []; [...match.rivals].sort((a, b) => a.b.gap - b.b.gap).forEach(r => {
      const el = r.el, b = r.b, p = b.p; if (!el) return; const on = mode === 'ride' && !reel && !late && others.includes(b); if (!on || b.gap > 130 || b.gap < 4) { el.hidden = true; return; }
      v3.set(course.centre(p.s) + p.x, p.y + (b.cm || 175) / 100 * 1.12 + .2, p.s).project(cam); const [nx, ny] = bent(v3.x, v3.y, sightOpen, cam), x = (nx + 1) / 2 * w, y = (1 - ny) / 2 * h;
      el.hidden = v3.z > 1 || x < 10 || x > w - 10 || y < 60 || y > h - 60 || put.some(o => Math.abs(o[0] - x) < 48 && Math.abs(o[1] - y) < 24); if (el.hidden) return; put.push([x, y]); el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
    });
  }
  // A friend's name over their head, and how far off they are once they are too small to make out.
  function tag(f, w, h) {
    const el = f.el; if (!el) return; if (mode !== 'ride' || reel || (f.seat ? !f.shown || f.out || f.gap > 160 : !f.r.root.visible)) { el.hidden = true; return; }
    if (f.seat) v3.set(course.centre(f.p.s) + f.p.x, f.p.y, f.p.s); /* named even while they are only a simple figure */ else v3.copy(f.r.root.position); v3.y += (f.r?.H || 1.75) * (f.up ? .9 : 1.12) + .2; v3.project(cam); const [nx, ny] = bent(v3.x, v3.y, sightOpen, cam), x = (nx + 1) / 2 * w, y = (1 - ny) / 2 * h;
    el.hidden = v3.z > 1 || x < 10 || x > w - 10 || y < 60 || y > h - 60; if (el.hidden) return;
    const far = Math.round(f.gap / 5) * 5, text = far >= 25 && !f.up ? far + ' m' : ''; if (el.lastElementChild.textContent !== text) el.lastElementChild.textContent = text;
    el.style.transform = `translate(${x.toFixed(1)}px,${(y - (f.up && f.up % 2 === 0 ? 24 : 0)).toFixed(1)}px) translate(-50%,-100%)`; // side by side on a chair, every other name sits higher
  }
  function drawLabels() { const w = canvas.clientWidth, h = canvas.clientHeight; labels.guide?.(mode === 'ride' && !reel && !split.on, w, h); friends.forEach(f => tag(f, w, h)); rivalTags(w, h); haunts.list.forEach(g => { if (g.r) tag(g, w, h); }); bots.forEach(b => { if (b.seat) tag(b, w, h); }); [{ r: me, el: labels.me }, ...bots].forEach(b => { if (!b.el || b.seat) return; if (mode !== 'ride' || reel || view === 'action' || !b.r || b.r===me || b.gone || b.lead&&b.out) { b.el.hidden = true; return; } v3.set(b.r.root.position.x, b.r.root.position.y + b.r.H * 1.12 + .15, b.r.root.position.z); hill.localToWorld(v3); const dist = v3.distanceTo(cam.position); v3.project(cam); const [nx, ny] = bent(v3.x, v3.y, sightOpen, cam), x = (nx + 1) / 2 * w, y = (1 - ny) / 2 * h; b.el.hidden = v3.z > 1 || dist > 42 || dist < 3 || x < 20 || x > w - 20 || y < 95 || y > h - 120; b.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; }); }

  // A replay's picture is smaller than the ride's, so it can be sharper for the same work.
  const sharp = () => forced ? 1 : reel ? Math.min(devicePixelRatio || 1, 3, Math.max(1, Math.sqrt((eased ? 45e4 : 95e4) / (canvas.clientWidth * canvas.clientHeight || 1)))) : pixels(step, devicePixelRatio || 1, canvas.clientWidth, canvas.clientHeight);
  const size = () => { const w = forced?.[0] || canvas.clientWidth, h = forced?.[1] || canvas.clientHeight; if (!w || !h) return; gl.setPixelRatio(sharp()); gl.setSize(w, h, false); cam.aspect = w / h; cam.near=demo?.eye ? .025 : firstView() || actionView() || handView() ? .05 : .15; cam.fov = demo?.eye ? (cam.aspect<.8?110:95) : cam.aspect < .7 ? 58 : 48; cam.updateProjectionMatrix(); snap = true; if (!running && me) once(); };
  const once = () => { if (quiet) return; last = performance.now(); const r = running; running = false; frame(last); running = r; if (r) clearTimeout(owed); };
  tune(); new ResizeObserver(size).observe(canvas);
  /* Drag turns the camera, with a mouse or a finger. Only the finger that started a drag moves it, so both thumbs can stay on the pads. */
  /* A finger or the mouse kept still on the picture looks back until it is lifted. Sooner than that it is a tap, and moving first makes it a drag. */
  let resting_ = 0, holding = false; const letGo = () => { clearTimeout(resting_); resting_ = 0; if (holding) { holding = false; api.back(false); } };
  const keepStill = () => { letGo(); if (mode !== 'ride' || !running || rubbing || reel || rest || split.on) return; resting_ = setTimeout(() => { resting_ = 0; if (finger === null || !running) return; holding = true; tap = null; gaze.drag = orbit.drag = false; api.back(true); }, 300); };
  const eyeish = () => view === 'eye' || view === 'action' && fromInside(action); let px = null, py = 0, finger = null, rubbing = null, tap = null; canvas.addEventListener('pointerdown', e => { if (finger !== null || mode === 'build') return; finger = e.pointerId; tap = { x: e.clientX, y: e.clientY, t: e.timeStamp }; px = e.clientX; py = e.clientY; orbit.drag = true; /* a rub along the top edge wipes the goggles and leaves the camera alone */ rubbing = watery && wear && firstView() && !split.on && !reel && running && py - canvas.getBoundingClientRect().top < canvas.clientHeight * .18 ? LINK.rub(() => wet.rub()) : null; canvas.setPointerCapture(e.pointerId); if (!e.button) keepStill(); });
  canvas.addEventListener('pointermove', e => { if (e.pointerId !== finger || mode === 'build' || holding) return; if (resting_) { if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 10) return; clearTimeout(resting_); resting_ = 0; } const dx = e.clientX - px; if (rubbing) { rubbing(dx, e.timeStamp); px = e.clientX; py = e.clientY; return; } if (mode !== 'ride') { const dy = e.clientY - py;
    if(demo?.eye){
      demo.lookX=THREE.MathUtils.clamp(demo.lookX-dx*.006,-1.35,1.35);
      demo.lookY=THREE.MathUtils.clamp(demo.lookY+dy*.006,-.95,.95);
    } else if (demo?.panning) {
      demo.pan = Math.max(-1.5,Math.min(1.5,demo.pan + dx*.007));
      demo.lift = Math.max(-.7,Math.min(.7,demo.lift + dy*.007));
    } else {
      orbit.a -= dx * .011;
      if (demo) demo.elevation = Math.max(.03,Math.min(1.53,demo.elevation + dy*.009));
    }
    px = e.clientX; py = e.clientY; if (!running) once(); }
    else { gaze.drag = true; gaze.swipe(dx, e.clientY - py, eyeish(), afoot()); px = e.clientX; py = e.clientY; if (!running) once(); } });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => canvas.addEventListener(n, e => { if (e.pointerId !== finger) return; letGo(); finger = px = null; orbit.drag = gaze.drag = false; const t = tap; tap = null;
    if (n === 'pointerup' && t && e.timeStamp - t.t < 400 && Math.hypot(e.clientX - t.x, e.clientY - t.y) < 12) { const r = canvas.getBoundingClientRect(); tapOn(e.clientX - r.left, e.clientY - r.top); } }));

  // How far away everything in the picture is, and which of it is the rider: the picture is drawn with you and without you, and the two distances compared.
  function sceneMap(w, h, sheet) {
    const k = Math.min(1, 1400 / Math.max(w, h)), W = Math.round(w * k), H = Math.round(h * k), like = renderLens.target(), to = new THREE.WebGLRenderTarget(W, H, { type: like?.texture.type || THREE.UnsignedByteType, colorSpace: like?.texture.colorSpace || THREE.SRGBColorSpace, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) });
    const out = new THREE.WebGLRenderTarget(W, H), eye = new THREE.Camera(), flat = new THREE.Scene(), mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { depth: { value: to.depthTexture }, near: { value: cam.near }, far: { value: cam.far } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;uniform sampler2D depth;uniform float near,far;void main(){float d=texture2D(depth,v).r,m=near*far/(far-d*(far-near)),k=d>.99999?1.:min(.95,log(max(1.,m))/7.49);float s=floor(k*65280.);gl_FragColor=vec4(floor(s/256.)/255.,mod(s,256.)/255.,0.,1.);}' });
    flat.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat)); const read = () => { gl.setRenderTarget(to); gl.render(scene, cam); gl.setRenderTarget(out); gl.render(flat, eye); const px = new Uint8Array(W * H * 4); gl.readRenderTargetPixels(out, 0, 0, W, H, px); return px; }, shown = me.root.visible;
    try { const all = read(); me.root.visible = false; const bare = read(), at = (p, i) => p[i] * 256 + p[i + 1]; return sheet(W, H, (t, to, i) => { const a = at(all, i); t[to] = Math.min(255, a / 256); t[to + 1] = at(bare, i) - a > 12 ? 255 : 0; t[to + 2] = 0; }); }
    finally { me.root.visible = shown; gl.setRenderTarget(null); to.depthTexture.dispose(); to.dispose(); out.dispose(); mat.dispose(); flat.children[0].geometry.dispose(); }
  }

  const api = {
    view(v) { if (lent && VIEWS.includes(v)) { if (v !== lent) lent = ''; else return lent; } if (rest) { if (VIEWS.includes(v)) rest.was = v; return rest.was; } if (VIEWS.includes(v) && v !== view) { view = v; gaze.a = gaze.e = 0; snap = true; lens(); if (!running && me) once(); } return view; },
    // The whole camera choice as one plain object, to save with a clip or put back.
    shot(o) { if (o) { if (o.action) this.action(o.action); if (o.view) this.view(o.view); } return { view: rest?.was || view, action: { ...action } }; },
    action(o) { if (o) { action = ACTIONCAM.clean(o); snap = true; lens(); if (!running && me && view === 'action') once(); } return { ...action }; },
    /* A contest on the run you are on: {event, level, alone, x} (contest.js). Gives back the match, or null when this mountain doesn't have it.
       `heat` lines everyone up for the next run, `rivals` gets their bodies ready while you are still in the menu. */
    contest(o){
      if(o===undefined)return match;endMatch();if(!o){gate=false;return null;}
      this.resetRun('',0,false,undefined,true);const m=makeMatch({...o,bots,course,me:P});if(!m)return null;
      match=m;venue.set(m.way,course,mountain.ground,o.event.kind==='pipe'?9:0,!course.open&&Math.abs(course.finish-o.event.to)<4,o.event);matchUp();bibUp(o.bibs);this.ride();return m;
    },
    heat:()=>!!match&&matchUp(), people:()=>bots,
    async rivals(list){for(const i of list){const b=bots[i];if(!b||b.r||!clothed)continue;b.gap=-1;crowd.ready([b]);await new Promise(ok=>setTimeout(ok));}},
    // Start or stop recording the line. What was recorded goes to `taped`, or nothing if it was too short to keep.
    record(on) { if (on === undefined) return tape ? tape.length : null; if (!on) return endTape(); if (!tape && !reel && me) muster(); if (!tape && !reel && me) tape = makeTape({ run: where, guests: bots.slice(-SEATS).map(b => b.guest || ''), ...bots.some(b => b.made) && { crew: bots.slice(0, born.length).map((b, i) => { const { pal, gone, ...o } = b.made || born[i]; return structuredClone(o); }) }, rider: { ...structuredClone(me.o), ...bibs?.me && { mark: bibs.me } }, air: { ...airNow(), at: Date.now() / 1000 }, ...P.startLine==='Marker'&&{again:true} }, bots.length); return 0; },
    /* Play a take back. `on.step(seconds)` says what to show next: {src, dt, cut, cam, look, size, filmer, angle, shot, film}, where `shot` is the action camera's settings
       and `film` is {grade, soft}. Gives back the tricks in the take. `film(null)` puts the live ride back. */
    compare,
    // What this filmer will do on the take that is open: their choice at each trick, and their path seen from above.
    filming(filmer,src){
      if(!reel?.parts)return reel?.crew.filming(filmer)||null;
      if(src>=0&&swapRun(runAt(reel.parts,src)))snap=true;
      const by=reel.x.base, got=reel.crew.filming(inRun(filmer,by));
      return got&&{tricks:got.tricks.map(k=>({...k,off:k.off+by,land:k.land+by})),path:got.path.map(k=>({...k,t:+(k.t+by).toFixed(1)})),at:t=>got.at(t-by),from:(t,...a)=>got.from(t-by,...a)};
    },
    // The tricks in a take from the run you are on now.
    tricksIn(take){return take.run===where?makeCrew(take,course).tricks.map(({off,land,best,rail,name})=>({off,land,best,rail,name})):[];},
    comparison(){return ghost?.model.root.visible?ghost.state:null;},
    grab:grabInfo,
    film(take, on) {
      this.rest(false); compare(null); arrivals.stop();
      if (!take) {
        if (!reel) return; const { live, was, set } = reel; reel = self = reelAir = null; forced = worn = null; action = set;
        bots.forEach((b, i) => { b.p = live.bots[i]; }); if (where !== live.run) this.setRun(live.run); else { Object.assign(P, live.P); P.runners = live.P.runners; mountain.build(P.s - 60, P.s + 130); }
        left?.removeFromParent(); left = null; settle(false); view = was; lens(); gaze.a = gaze.e = 0; snap = true; wipe(); size(); return;
      }
      if (this.record() !== null) endTape();
      const live = reel?.live || { run: where, P: { ...P, runners: P.runners.map(r => ({ ...r })), holds: { ...P.holds } }, bots: bots.map(b => b.p) }, was = reel?.was || view, set = reel?.set || action;
      const parts = take.parts || null, x = parts ? parts[0] : take; reel = null; reelAir = airOf(x); mode = 'ride'; if (x.run !== where) this.setRun(x.run); else this.ride();
      this.setMe({ ...x.rider, handy: true }); clean();
      reel = { live, was, set, on, parts, seats: new Map(), t: 0 }; thread(x); settle(false); size();
      return parts ? parts.flatMap(p => p.tricks.map(k => ({ ...k, off: k.off + p.base, land: k.land + p.base, best: k.best + p.base }))) : reel.crew.tricks;
    },
    /* Hold the moment and let the camera drift round it, or stop. {x, y} is where the rider should be, off the middle. */
    rest(o) {
      if (!o) { if (!rest) return; cancelAnimationFrame(resting); resting = 0; view = rest.was; rest = null; cam.clearViewOffset(); gaze.a = gaze.e = 0; lens(); snap = true; if (!running && me && mode === 'ride') once(); return; }
      if (mode !== 'ride' || reel || split.on || !me) return;
      if (!rest) { rest = makeRest(); rest.was = view; view = 'mid'; lens(); rest.begin(cam, me.root.position, P, course); }
      rest.x = o.x || 0; rest.y = o.y || 0; rest.aim(o.look); if (alive()) linger(); else once();
    },
    orbit(dx, dy, zoom = 0) { if (!rest) return; if (zoom) rest.zoom(zoom); else rest.turn(dx, dy); if (alive()) linger(); else once(); },
    // The picture on the stage right now, as a file.
    photo() { once(); return new Promise(done => canvas.toBlob(done, 'image/jpeg', .93)); },
    shoot(seconds) { draw(seconds); return cut; },
    // What is on the stage right now as {photo, scene} for the photo editor, in the shape of the screen.
    moment(long) { const a = canvas.clientWidth, b = canvas.clientHeight, k = long / Math.max(a, b); try { this.size(Math.round(a * k), Math.round(b * k)); draw(0); return this.expose(undefined, true); } finally { this.size(0, 0); once(); } },
    /* A photo of this very moment, drawn many times with the picture moved by less than a dot each time and then averaged, the way light adds up on film:
       no stair steps on the rider's edges, no flicker in the branches. Needs size(w, h) and one shoot() first. `map` also gives how far away everything is (red, see
       develop.js), and where the rider is (green), for the photo editor. */
    expose(n = device.phone ? 8 : 16, map = false) {
      const was = step, fine = device.phone ? was : Math.max(was, 5); if (fine !== was) { goStep(fine); draw(0); } const [w, h] = forced, c = gl.getContext(), row = new Uint8Array(w * h * 4), sum = new Uint16Array(w * h * 4), halton = (i, b) => { let f = 1, r = 0; while (i) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
      const began = performance.now(); /* a slow device gets fewer, rather than a long wait */ try { for (let i = 1; i <= n; i++) { if (i > 4 && performance.now() - began > 4000) { n = i - 1; break; } cam.setViewOffset(w, h, (halton(i, 2) - .5) * 1.25, (halton(i, 3) - .5) * 1.25, w, h); draw(0); c.bindFramebuffer(c.FRAMEBUFFER, null); c.readPixels(0, 0, w, h, c.RGBA, c.UNSIGNED_BYTE, row); for (let k = 0; k < sum.length; k++) sum[k] += row[k]; } }
      finally { cam.clearViewOffset(); gl.resetState(); }
      const sheet = (w, h, px) => { const o = document.createElement('canvas'), g = o.getContext('2d', { alpha: false }); o.width = w; o.height = h; const d = g.createImageData(w, h), t = d.data; for (let y = 0; y < h; y++) for (let x = 0, to = y * w * 4, from = (h - 1 - y) * w * 4; x < w * 4; x += 4) { px(t, to + x, from + x); t[to + x + 3] = 255; } g.putImageData(d, 0, 0); return o; };
      const photo = sheet(w, h, (t, to, at) => { for (let k = 0; k < 3; k++) t[to + k] = sum[at + k] / n + .5; });
      const chart = map ? sceneMap(w, h, sheet) : null; if (step !== was) { goStep(was); gate_.sure(scene, 't'); gate_.sure(scene, 'c'); } return { photo, scene: chart };
    }, size(w, h) { forced = w ? [w, h] : null; size(); },
    look(x, y) { gaze.x = x; gaze.y = y; },
    // The camera pad on a phone: a small pad for a big picture, so a slide goes further than on the picture itself.
    turn(dx, dy, held) { if (mode !== 'ride') return; gaze.drag = !!held || finger !== null && gaze.drag; if (dx || dy) gaze.swipe(dx, dy, eyeish(), afoot(), 2.2); },
    centre() { gaze.home = true; },
    // Look back for as long as this is on. It waits while you can't, in a talk or a replay.
    back(on) { wantBack = on === 'flip' ? !wantBack : !!on; lookBack(); }, // 'flip' is for a switch that stays where you put it
    boots() { if (mode === 'ride') buckle(P); }, hang, pals, social, life, doable, dig, sleds, set onDig(f) { tellDig = f; }, weatherNow: () => ({ fall: now_?.fall || 0, night: !!mountain.dark }), bindings() { if (mode !== 'ride' || hang.busy) return; if (P.sled > 0) sleds.off(); else bindings(P); }, haul() { if (mode === 'ride' && !hang.busy) haul(P, course); }, regrip() { if (mode === 'ride' && !hang.busy) regrip(P); }, sit() { if (mode === 'ride' && !hang.busy) sit(P); }, crawl() { if (mode === 'ride' && !hang.busy) crawl(P); }, hop() { if (mode === 'ride' && !hang.busy) hop(P); }, reach: NEARBY,
    capture(value){capture=value;},
    motion(value){calm=value;}, circle(pace) { circling = +pace || 0; if (rest && alive()) linger(); },
    shake(...v){if(v.length)shaking=v[0];return shaking??((calm??reduced.matches)?0:1);},
    // The 360 camera pole: other hand, other hold or another length, without building the rider again.
    selfie(o){const k=o?.model?'cell':'selfie';if(me?.o[k]?.on&&o?.on)me.o[k]={...me.o[k],...o};},
    // Look through your own goggles in first person, or without them.
    /* Drops and fog on the goggles: `on`, and `auto` to have them wiped without asking. */
    water(on,auto){watery=on;selfWipe=auto;if(!on)wet.reset();if(!running&&me&&firstView())once();},
    // Rubbing does something only where there is a lens to wipe.
    get rubs(){return watery&&wear&&!!me&&hasLens(me.o,P.lost)&&firstView()&&!split.on&&!reel;}, rub(){if(this.rubs)wet.rub();},
    goggles(on){wear=!!on;if(!running&&me&&firstView())once();},
    setMe(o) { calm=o.calm;shaking=o.shake;const old = me; me = addRider(o); old && (tidy(old), old.shadow.removeFromParent(), old.dispose()); if (bibs) me.bib(bibs.me); // the new one first, so shared shaders stay built
      if (mode === 'demo') me.show(lit); lens(); if (!running) once(); },
    setBots(list) { born = list.filter(b => b.crew).map(({ el, crew, ...b }) => b); bots = [...list, ...Array.from({ length: SEATS }, (_, i) => ({ seat: true, vacant: true, el: list.seats?.[i] }))].map((b, i) => ({ ...b, ...i < born.length && { key: crewKey(born[i]) }, r: null, p: spawn(course, 0, 0), out: true, first: true, wait: 0, shown: false, gap: 1e9 })); bots.forEach((b, i) => { if (b.with) b.mate = bots[i - 1]; }); if (team) teamUp(team); },
    // Your story crew, all four in order: what each looks like and rides, and whether they ride with you (squad.js).
    squad(list) { team = list; if (!reel && !match) teamUp(list); },
    // Learn how you ride, on from what was learned before. Gives back the study (style.js).
    study(saved) { return study = makeStudy(saved); },
    /* The friends whose riders may turn up: {id, name, sport, goofy, poles, style} and their look. Someone taken off the list leaves at once. */
    guests(list) {
      roster = list.map(c => { const { id, style, ...look } = c, g = guestOf(id, c); return g && { ...look, ...g }; }).filter(Boolean); if (!bots.length) return;
      if (reel) return; const now = bots.slice(-SEATS).map(b => roster.some(g => g.guest === b.guest) ? b.guest : ''); for (let j = 0; j < SEATS; j++) if (bots.at(j - SEATS).guest && !now[j]) seat(bots.length - SEATS + j, null); met = null;
    },
    // Bring one of them along now, whatever mountain this is. Says why not if they can't come.
    meet(id) {
      if (!roster.some(g => g.guest === id)) return 'That rider isn’t here.'; if (crowded === 'off') return 'Other riders are set to Nobody. Change that under Mountain, On the hill.'; if (match) return 'Finish the contest first.'; if (haunts.here) return 'They stay away while a ghost is showing.'; if (course.city || course.street) return 'Friends’ riders don’t ride the city. Pick a mountain first.';
      if (tape) endTape(); met = null; muster(); seatAs([id, ...bots.slice(-SEATS).map(b => b.guest).filter(g => g && g !== id)].slice(0, device.phone ? 2 : SEATS)); this.resetRun(); beside(bots.at(-SEATS)); return '';
    },
    // How somebody rides, in words, or nothing if the card can't be read.
    styleWords(c) { const y = cleanStyle(c?.style); return y && inWords(y, i => { const board = c.sport === 'board', [a, b] = dial(board).ring[i % 8]; return (i > 7 && a === b ? 'tweaked ' : '') + (grabInfo(board, i > 7 ? b : a)?.name || '').toLowerCase(); }); },
    get met() { return bots.slice(-SEATS).filter(b => b.guest).map(b => ({ id: b.guest, name: b.name, out: !b.out, gap: Math.round(b.gap) })); },
    // Bodies wait until every piece of clothing has arrived, or they would be made in the plain older clothes.
    dressBots() { clothed = true; setTimeout(warm, 600); },
    // How many others are on the hill: 'busy', 'few' or 'off'.
    crowd(v) { if (v) { crowded = v; if (bots.length) warm(); } return { set: crowded, out: others.length, bodies: bots.filter(b => b.r?.root.visible).length, figures: crowd.figures(), base: town.out }; },
    // Everyone out now, and whose phone moves them (0 is this one).
    get crowdList() { return others.map(b => ({ name: b.name, s: Math.round(b.p.s), x: Math.round(b.p.x), by: b.by || 0 })); },
    // Everything is set up: from here on there are pictures. Drawing the hill in between, half dressed, only held up the start.
    begin(){quiet=false;}, get near(){return gate_.near;},
    ride() {
      mode='ride';me?.show(lit='');clearDemo();speed=1;snap=true;held=performance.now()+HOLD;
      bots.forEach(b=>{if(b.r)scene.add(b.r.root);});if(me)scene.add(me.root);lens();
      if (!running) once();
    },
    /* Your own park. `build(ui, park, name)` opens it with nobody on the hill, `rebuild` sets the hill out again after a change, and `built` closes it. */
    build(ui, park, name) {
      this.rest(false); mode = 'build'; building = true; if (name !== where) endTape(); if (name !== where || darkness(sked(), course) !== mountain.dark) goMountain(name); clearDemo(); empty(); wipe(); if (!match) { venue.clear(); ear = null; } friends.forEach(f => { f.r.root.visible = false; }); haunts.show(false); trenches.forEach(t => t.show(false)); prints.show(false); town.fill(course, null, 0, mountain.ground); townOf = null;
      if (me) me.root.visible = me.shadow.visible = false; if (left) left.visible = false; bots.forEach(b => { if (b.r) b.r.root.visible = false; }); cam.near = .15; cam.fov = cam.aspect < .7 ? 58 : 48; cam.updateProjectionMatrix();
      yard.open(ui, park); mountain.build(yard.at.s - 90, yard.at.s + 90); if (!running) once();
    },
    rebuild(name, park, picked) { if (mode !== 'build') return; if (name !== where) { marker.clear(); goMountain(name); mountain.build(yard.at.s - 60, yard.at.s + 90); } yard.set(park, picked); },
    built() { if (mode !== 'build') return; yard.close(); mode = 'ride'; building = false; settle(false); if (me) me.root.visible = true; this.resetRun('', 0, false, undefined, true); size(); }, yard,
    // Drop in a little above one piece of your park.
    tryAt(s, x) { const c = course.features.filter(o => o.s + o.end < s && Math.abs(o.x - x) < (o.width || o.w) / 2 + 2).map(o => o.s + o.end + 1), from = Math.max(4, ...c, s - 42); this.dropAt({ s: from, x, v: yard.pace(course, from) }); P.taught = undefined; P.startLine = 'Your park'; },
    // Real ground is fetched when it is first wanted: wait for fetchRun() before setRun().
    fetchRun: loadRun,
    // Move everyone to another mountain. The old one is taken down first, so only one is ever in memory.
    setRun(name,made) {
      if (!wayOf(name) || name === where || !hasRun(name)) return where;
      endTape();if(marker.at&&rootOf(marker.at.run)!==rootOf(name))marker.clear();goMountain(name,made);course.at?.(P);
      this.resetRun('',0,false,undefined,true); return where;
    },
    // The run you picked. Turning off on the way down doesn't change it, and you start on it again.
    currentRun(){return rootOf(where);}, lanes(){return wayOf(where).lanes||[];},
    // The turn-off coming up: which trail, which side, and whether you are taking it. `takeTurn` takes it, or not after all.
    turnOff(){const t=turn;if(t?.lift)return {title:t.title,lift:true,level:t.level,side:1,on:boarding>0,going:boarding>0,left:0};return t&&t.made&&t.near?{title:t.title,level:t.level,side:t.side,on:!!t.on,going:!!t.going,left:Math.max(0,Math.round(t.at-P.s))}:null;},
    takeTurn(){if(turn?.lift){boarding=.45;return;}if(turn)turn.wanted=turn.wanted?0:1;},
    openRun: k => !!RUNS[k]?.open, runs() { return Object.fromEntries([...Object.entries(RUNS).map(([k, r]) => [k, r.name]), ...named(), ...realms(), .../^own[12]/.test(where) ? [[where, wayOf(where).name]] : []]); }, credit() { return wayOf(where).credit || ''; },
    // Back to the top, or straight to one spot on the mountain to practise it.
    resetRun(name='',side=0,sw=false,lane=indoorLane,keep=false) {
      arrivals.stop();endMatch();settle(false); // the top of a run is a good moment for night to have fallen
      if(!keep&&!name&&where!==rootOf(where))return this.setRun(rootOf(where)); // from the top, every turn is open again
      turn=null;turns=turnsOf(where);marker.fresh();
      if(course.open){gate=false;endTape();put(name&&course.spots.find(o=>o.id===name||o.name===name)||stood&&(course.spots.includes(stood)||stood.course===course)&&stood||course.start);if(sw)P.heading=P.yaw=Math.PI;split.line();this.ride();return;}
      if(course.decor.indoor&&!name)indoorLane=lane;
      const f=name&&course.features.find(f=>f.name===name), clear=f?Math.max(6,...course.features.filter(o=>o.kind!=='roller'&&o.s<f.s&&Math.abs(o.x-f.x)<(o.width||o.w)/2+2).map(o=>o.s+o.end+1)):0, // never on top of the feature before it
        o=!f&&course.spots?.find(o=>o.name===name), s=f?Math.max(clear,f.s-(f.kind==='rail'?26:f.kind==='banks'?7:42)):o?o.s:4;
      gate=false;endTape();Object.assign(P,spawn(course,s,f?f.x-side*1.1:o?o.x:course.decor.indoor?lane:0));
      P.startLine=f?f.name:o?o.name:course.decor.indoor?laneName(lane):'Course';
      if(f){P.v=f.kind==='rail'?9:f.kind==='pipe'?11:f.kind==='banks'?6:14;P.going=true;}
      if(o){P.v=o.v;P.going=true;}
      P.grade=course.pitch(P.s,P.x);P.vy=P.v*P.grade/Math.hypot(1,P.grade);P.heading=P.yaw=sw?Math.PI:0;wipe();lastAir=0;roll=0;Object.assign(mem,eyes());gaze.a=gaze.e=0;left?.removeFromParent();left=null;
      scatter();
      mountain.build(P.s-60,P.s+130);
      split.line();
      this.ride();
    },
    // Your marker. `spotHere` is where it would go now, `setSpot` puts it there and `toSpot` takes you back to it.
    get marked(){return !!marker.at||!!spotAt(!course.open&&course.spots,P.s);}, get flagged(){return !!marker.at;}, spotHere:()=>gate?null:marker.here(), setSpot(spot){return !gate&&marker.set(spot);},
    toSpot(){
      const at=marker.at;if(gate)return false;if(!at){const o=spotAt(!course.open&&course.spots,P.s);if(!o)return false;endMatch();this.resetRun(o.name,0,false,undefined,true);return true;} // in the city every spot is a marker already
      arrivals.stop();
      endMatch();endTape();if(at.run!==where)goMountain(at.run,at.course);turn=null;turns=turnsOf(where);
      Object.assign(P,spawn(course,at.s,at.x));rewind(P,at,course);
      wipe();lastAir=0;roll=0;Object.assign(mem,eyes());gaze.a=gaze.e=0;left?.removeFromParent();left=null;
      if(course.open)mountain.build();else mountain.build(P.s-60,P.s+130);
      scatter();snap=true;split.line();this.ride();return true;
    },
    /* Start at any spot on this run: `s` metres down it, or in free roam the spot `map` of the trail map. You stand on clear snow, facing down the hill.
       In free roam it is also where Restart takes you back to. */
    startAt({s=4,x=0,map,name=''}={}){
      if(where!==rootOf(where))this.setRun(rootOf(where));
      if(course.open){
        [s,x]=map?course.fromMap(...map):[s,x];const [a,b]=course.span;s=Math.max(a+20,Math.min(b-20,s));x=course.room(s,x);
        // Not in a tree, on a roof or on top of a rail: the nearest spot with room round it.
        const free=(s,x)=>s>a&&s<b&&course.room(s,x)===x&&!course.around(s,x,5).length&&!course.block(s,x)&&Math.abs(course.height(s,x)-course.ground(s,x))<.05;
        find:for(let r=0;r<60;r+=3)for(let k=0;k<(r?12:1);k++){const p=s+r*Math.cos(k*Math.PI/6), q=x+r*Math.sin(k*Math.PI/6);if(free(p,q)){s=p;x=q;break find;}}
        const on=course.onTrail(s,x), base=on?course.down(s,x,on.dir[Math.max(0,course.near(s,x).i)]):course.fall(s,x)??course.down(s,x,0);
        gate=false;endTape();turn=null;marker.fresh();put({name:name||on?.title||'Your spot',s,x,base,course});split.line();this.ride();return;
      }
      s=Math.max(4,Math.min(course.finish-40,s));x=Math.max(1-course.half(s),Math.min(course.half(s)-1,x));
      for(let i=0;i<40;i++){const f=course.features.find(f=>f.kind!=='roller'&&s>f.s-2&&s<f.s+f.end+1&&Math.abs(f.x-x)<(f.width||f.w)/2+1);if(!f)break;s=Math.max(4,f.s-4);if(s===4)break;}
      this.resetRun();Object.assign(P,spawn(course,s,x));P.startLine=name||'Your spot';P.grade=course.pitch(s,P.x);P.vy=0;tp.fill(0);lastMark=null;Object.assign(mem,eyes());gaze.a=gaze.e=0;
      turns=turnsOf(where).filter(t=>t.s>s+100);scatter();mountain.build(s-60,s+130);snap=true;split.line();this.ride();
    },
    /* Arrive where you are standing now, if this place has a way of arriving. `drop` goes straight to the jump. */
    async arrive(o){return mode==='ride'&&!reel&&!split.on&&!solo&&!match&&arrivals.begin(where,o);}, drop:()=>arrivals.go(), get aboard(){return arrivals.holds();}, get heli(){return arrivals.heli;}, get pad(){return course.heli?{at:stood?.id}:null;}, get mates(){return solo||friends.size?[]:bots.filter(b=>b.lead&&!b.gone&&b.r).map(b=>({id:CREW_ID[bots.indexOf(b)],p:b.p}));}, get above(){return course.cloud?P.y-course.cloud:null;}, get line(){return course.near?.(P.s,P.x)?.t?.id||'';}, cue:(name,k,x)=>{(cues||=[]).push([name,k,x]);}, lifts:name=>!!RUNS[name]?.open, arrives:name=>!!ARRIVALS[name]||!!RUNS[name]?.open,
    // What stands on a run, for its picture in the menu: {finish, half, features, spots}. Its ground must be there already.
    lookAt(name){const c=name===where?course:makeCourse(wayOf(name));return {finish:c.finish,half:s=>c.half(s),features:c.features.filter(f=>f.kind!=='roller'),spots:c.open?[]:c.spots||[]};},
    // For lessons: stand or roll at one exact spot, with nobody else on the hill.
    dropAt({s=4,x=0,v=0,sw=false,level,turn=0,lab=false}={}){
      arrivals.stop();endMatch();gate=false;endTape();Object.assign(P,spawn(course,s,x));P.startLine='Lesson';P.lab=lab;P.taught=level; // in the lab a spin stops when you let go, so the listed controls give the listed trick
      if(level)P.level=level;P.v=v;P.going=v>0;
      P.grade=course.pitch(P.s,P.x);P.vy=P.v*P.grade/Math.hypot(1,P.grade);P.heading=P.yaw=sw?Math.PI:0;P.turn=turn;P.yaw+=turn;wipe();lastAir=0;roll=0;Object.assign(mem,eyes());gaze.a=gaze.e=0;left?.removeFromParent();left=null;
      mountain.build(P.s-60,P.s+130);split.line();this.ride();
    },
    // On a mountain with no edges: drop in at any spot, rolling the way you like. {s,x,base,v,name}
    dropNear(o){if(!course.open)return;gate=false;endTape();turn=null;put(o,o.v||0);split.line();this.ride();},
    hall:()=>!!mountain.hall,
    slowAir(n){airSlow=Math.max(1,n||1);},
    alone(on){if(!on){P.taught=undefined;P.lab=false;airSlow=1;}if(solo!==!!on){solo=!!on;settle();}},
    // {time, sky} from weather.js. Gives back what is picked and what it is like right now.
    // The lamp on your helmet, which comes on at night.
    lamp(on){lampOn=!!on;if(!running&&me)once();},
    relight(){settle(true);}, // the clock has jumped ahead
    weather(o){if(o){air=cleanAir({...air,...o});settle();}return {...air,now:now_};},
    split, splitSpots:()=>course.open?course.spots:[], tellSeat(i,away){return pack(split.stats(i),course,wall(),away);},
    /* Ghosts. `ghosts.js` calls these. `ghosts(list)` says which lines to show, `ghostLine` makes a take into a file to share,
       and `rideGhost` puts you where that ghost dropped in. */
    ghosts(list){haunts.set(list);if(!running&&me)once();}, openGhost:openLine, ghost:id=>haunts.state(id),
    async ghostLine(take,card){await loadRun(take.run);return makeLine(take,take.run===where?course:makeCourse(wayOf(take.run)),card);},
    rideGhost(id){const at=haunts.start(id);if(at&&course.open){put({name:'Ghost',base:at.base,s:at.s-1.6*Math.sin(at.base),x:at.x+1.6*Math.cos(at.base)});this.ride();}else{this.resetRun();if(at&&!course.decor.indoor)this.sideStep(at.x+(at.x>0?-1.6:1.6));}}, // beside them, not inside them
    // Riding together. `online.js` calls these.
    friend(id,o){const old=friends.get(id),f=meet(id,o);if(old){f.up=old.up;f.inbox=old.run===f.run?old.inbox:f.inbox;tidy(old.r);old.r.root.removeFromParent();old.r.dispose();}friends.set(id,f);if(!running&&me)once();},
    unfriend(id){const f=friends.get(id);if(f){tidy(f.r);f.r.root.removeFromParent();f.r.dispose();friends.delete(id);herd.forget(id);}},
    hear(id,data,mine,strange){if(strange)plain(data);const f=friends.get(id);if(isHerd(data)){herd.me=mine;if(f&&f.run===where&&mode==='ride'&&running&&!reel&&!split.on&&!solo&&!match&&!haunts.here&&crowded!=='off')herd.hear(id,data,wall(),course);return;}
      const a=f&&f.run===where&&unpack(data,course);if(a)f.inbox.add(a,wall());},
    tell(away){return pack(P,course,wall(),away||where!==rootOf(where));},
    // The computer riders this phone looks after, for the others in the group, or null when there is nothing to say yet.
    herd(mine){
      herd.me=mine;const pals=[...friends.values()].filter(f=>f.here).map(f=>f.p);if(!pals.length||mode!=='ride'||!running||reel||split.on||solo||match||haunts.here||arrivals.holds()||crowded==='off')return null;
      return herd.tell(wall(),course,p=>pals.reduce((d,q)=>Math.min(d,Math.hypot(q.s-p.s,q.x-p.x)),1e9));
    },
    whereIs(id){const f=friends.get(id);return f&&f.run===where&&wall()-f.inbox.heard<4?f.inbox.now():null;},
    // Someone who has just arrived at the top stands beside the others, not inside them.
    sideStep(x){if(P.s<6&&P.v<.2&&!gate){P.x=x;P.y=course.height(P.s,x);snap=true;}},
    // Wait at the top, `x` metres across from the middle, until the gate opens.
    lineUp(x,mates,spot){ // `spot` is the id of the trail to start on, on a mountain without edges
      if(course.open){put(spot&&course.spots.find(o=>o.id===spot)||course.start);P.s-=x*Math.sin(P.base);P.x+=x*Math.cos(P.base);course.at(P);P.y=course.height(P.s,P.x);split.line(P.s,[x,...mates||[]]);this.ride();gate=true;return;} // side by side at the same place
      this.resetRun();P.x=x;P.y=course.height(P.s,x);split.line(P.s,[x,...mates||[]]);gate=true;snap=true;}, gate(shut){gate=shut;}, get gated(){return gate;},
    // The gates of a race (race.js), or none. They come down by themselves when you go to another mountain.
    gates(list){race?.dispose();race=null;if(list){race=makeGates(list,course);race.marks=list.map(g=>({d:g.s,up:g.kind==='gate'?5.4:10,at:[g],finish:g.kind==='finish'}));scene.add(race.root);}},
    // Drop in just above a friend, on clear snow.
    dropBy(id){
      const f=friends.get(id), at=this.whereIs(id);if(!at||at.away)return false;
      this.resetRun();let s=Math.max(4,at.s-7);const x=Math.max(-course.half(s)+1,Math.min(course.half(s)-1,at.x+1.4));
      for(let i=0;i<20;i++){const o=course.features.find(o=>o.kind!=='roller'&&s>o.s-3&&s<o.s+o.end+1&&Math.abs(o.x-x)<(o.width||o.w)/2+1);if(!o)break;s=Math.max(4,o.s-4);if(s===4)break;}
      if(course.open){const b=f.p.base||0, c=Math.cos(b), k=Math.sin(b);put({name:'Friend',s:at.s-3*c-2*k,x:at.x-3*k+2*c,base:b},Math.min(12,f.p.v));return true;}
      Object.assign(P,{s,x,v:Math.min(12,f.p.v),going:true});P.y=course.height(s,x);P.grade=course.pitch(s,P.x);P.vy=P.v*P.grade/Math.hypot(1,P.grade);mountain.build(s-60,s+130);snap=true;return true;
    },
    wait(o){waitFor(o);}, patrol:patrolling, stats(){return P;},trip(){return catchEdge(P,course);},hunt, // The ride as the small map wants it, and where a spot on the hill is in the picture.
    atlas(){return {course,p:P,run:where,sled:course.open&&parkedBy(P),turns:match||solo||split.on||friends.size||P.foot?[]:turns,mates:split.on?[]:[...[...friends.values()].filter(f=>f.here).map(f=>mate(f,'friend',f.el?.style.getPropertyValue('--c'))),...others.filter(b=>match||b.lead||b.guest).map(b=>mate(b,match?'rival':b.lead?'crew':'guest'))]};},
    // Climbing skins: there wherever the land is open and you are off the trails, and as long as they are on.
    get skinny(){return !!course.land&&!P.board&&!P.foot&&(!!P.skins||!(P.on>=0));}, skins(){if(mode==='ride')return skin(P);},
    spot(s,x,up=0){
      v3.set(course.centre(s)+x,course.height(s,x)+up,s).applyMatrix4(cam.matrixWorldInverse);const front=v3.z<-1, right=v3.x>0;v3.applyMatrix4(cam.projectionMatrix);
      return {front,right,x:(v3.x+1)/2*canvas.clientWidth,y:(1-v3.y)/2*canvas.clientHeight};
    },
    /* For the coach in the replay: where the rider's joints and one place on the hill are in the picture on screen, as shares of its width and height.
       `at` is that place, {s, x, y}. `ahead` is false for whatever is behind the camera. */
    joints(at){
      if(!me)return null;me.root.updateWorldMatrix(true,true);
      const p=STILL.points(me), flat=v=>{const q=v.clone().applyMatrix4(cam.matrixWorldInverse), ahead=q.z<-.05;q.applyMatrix4(cam.projectionMatrix);return {x:(q.x+1)/2,y:(1-q.y)/2,ahead};}, all=k=>p[k].map(flat);
      return {eyes:flat(p.eyes),sight:flat(p.eyes.clone().addScaledVector(p.gaze,1.1)),shoulders:all('shoulders'),hips:all('hips'),knees:all('knees'),feet:all('feet'),inside:view==='eye',at:at?flat(v3.set(course.centre(at.s)+at.x,at.y,at.s)):null};
    },
    // `way` is measured on the trail map, against the clock from straight up.
    roam(){const w=P.base+P.turn, a=course.open&&course.onMap(P.s,P.x), b=a&&course.onMap(P.s+Math.cos(w),P.x+Math.sin(w));return a?{at:a,way:Math.atan2(a[0]-b[0],a[1]-b[1]),spots:course.spots,down:course.trails.length}:null;}, place(){course.at?.(P);P.y=course.height(P.s,P.x);P.grade=course.pitch(P.s,P.x);P.lie=-Math.atan(P.grade);mountain.build(P.s-60,P.s+240);snap=true;}, features(){return course.features;},
    party(v){partyOn=v;}, // the music at the stage
    drive(x,y){P.move=x; P.gas=y;},
    ring:board=>dial(board),
    dial(board){return dial(board).ring.map(([a])=>grabInfo(board,freed(board,a)).name.replace('Screamin’ s','S').replace('Stalefish','Stale'));},
    grabTable(board){const {rest,ring}=dial(board),n=id=>grabInfo(board,freed(board,id)).name,row=(arrow,[a,b])=>[arrow,n(a),n(a)===n(b)?'':n(b)];return [...ring.map((r,i)=>row('↑↗→↘↓↙←↖'[i],r)),row('Hold',rest)];},
    load(x,y,tweak){if(running)loadPad(P,x,y,course,tweak);},
    thumb(x,y){if(running)thumbPad(P,x,y,course);}, // the same from a thumb on glass
    release(){if(mode==='ride' && running) release(P,course);},
    cancelHand(){cancelTrick(P);},
    cancel(){neutral(P);gaze.x=gaze.y=0;wantBack=false;lookBack();},
    openUp, focus(part) { if (part && part !== focus) { orbit.a = part === 'boots' ? me?.board ? .35 : 1.05 : me?.board ? -.9 : .3; orbit.v = 0; } focus = part; if (!running) once(); }, // the wardrobe looks closer at the head or the feet
    show() { mode = 'show'; focus = ''; dressed(); me?.show(lit = ''); if (me) hill.add(me.root, me.shadow); clearDemo(); speed = 1; hideBots(); orbit.a = me?.board ? -.9 : .45; snap = true; if (!running) once(); },
    demo(m, update) { speed = 1; clearDemo(); mode = 'demo'; dressed(); if (me) hill.add(me.root, me.shadow); hideBots(); const k = m.box || m.kind === 'rail' ? 'rail' : m.kind; demo = { m: {...m, guide:true}, update, lo:0, hi:RUN[m.kind] || 30, pan:0, lift:0, elevation:.22, zoom:1, d: 0, g: ['jump', 'rail', 'drop', 'bumps', 'gates', 'pipe'].includes(k) ? feature(k, m) : m.bumps ? feature('bumps') : m.trees ? feature('trees') : null }; orbit.a = ['carve', 'gates', 'leaf', 'powder', 'short', 'bumps', 'wedge', 'slip', 'switch'].includes(m.kind) ? .55 : m.kind === 'pipe' ? -.75 * m.side : 1.25; snap = true; if (still) { demo.d = m.kind === 'jump' ? 13.5 : m.kind === 'rail' ? 13 : 12; demo.pause = true; } if (!running) once(); },
    eye(mode,drawEye) {
      if(!demo)return;
      Object.assign(demo,{eye:mode,drawEye,lookX:0,lookY:0});
      me.inside(!!mode);
      cam.up.set(0,1,0);orbit.v=0;snap=true;size();
      if(running&&demo.pause)once();
    },
    camera(action) {
      if (!demo) return;
      if (action==='pan') demo.panning=!demo.panning;
      if (action==='zoom') demo.zoom=demo.zoom===1 ? .67 : 1;
      if (action==='reset') { orbit.a=demo.m.kind==='pipe' ? -.75*demo.m.side : 1.25; Object.assign(demo,{pan:0,lift:0,elevation:.22,zoom:1,panning:false}); }
      if (!running) once();
      return demo.panning;
    },
    guide(on){if(demo){demo.bones=on;me.diagram(on);if(!running||demo.pause)once();}},
    loop(lo,hi) {
      if (!demo) return;
      Object.assign(demo,{lo,hi,d:lo}); snap=true;
      if (!running || demo.pause) once();
    },
    scrub(value,relative=false) {
      if (!demo) return;
      const {lo,hi,d}=demo;
      demo.d=Math.max(lo,Math.min(hi,(relative?d:lo)+value*(hi-lo)));
      demo.pause=true; snap=true; if (!running) once();
    },
    light(part) { lit = part; me?.show(part); if (!running) once(); }, body() { return me?.touch.body; }, snapshot, at() { return demo ? demo.d : 0; },
    guest(f) { guest = f; if (!running && me) once(); },
    pauseDemo(v) { if (demo) demo.pause = v; }, paused: () => !!demo?.pause, slow(v) { speed = v ? .35 : 1; }, seek(d) { if (demo) { snap = true; demo.d = d; demo.pause = true; if (!running) once(); } },
    run(v) { if (v === running) return; running = v; last = performance.now(); if (v) raf = requestAnimationFrame(frame); else cancelAnimationFrame(raf); }, still(v) { still = v; }, isStill: () => still, get drawn() { return drawn; }, fps: () => fps,
    // How richly to draw: 'auto', 'best' or 'light'. Gives back the choice and the name of the step it is on now.
    graphics(to) { if (CHOICES[to] && to !== choice) { choice = to; tune(); if (!running && me) once(); } return { choice, now: STEPS[step].name, step, phone: device.phone }; }
  };
  return api;
  /* A photo of the rider at distance d of the trick, framed on one body part and marked up, copied into `to`. It is taken on the stage's
     own canvas and the stage is drawn again before the browser shows anything, so nobody sees it happen. */
  function snapshot(to, part, phase, d) {
    if (!demo || !me) return false;
    const full = gl.getDrawingBufferSize(new THREE.Vector2()), w = Math.floor(Math.min(720, full.x, full.y * 1.6)), h = Math.floor(w / 1.6), pr = gl.getPixelRatio(), { m } = demo; if (w < 40) return false;
    const eye = !!demo.eye, bones = demo.bones;
    if (eye) me.inside(false); if (bones) me.diagram(false); me.show(part);
    const turned = perform(me, m, d - .1, (d - .1) / speedOf(m)).yaw, o = perform(me, m, d, d / speedOf(m)), z = along(o, d); me.root.position.x = o.x; me.root.position.z = z; shadow(me, o); layout(z); hill.updateMatrixWorld(true);
    const seen = lookingAt(me, hill, m, d, o), target = seen.target.clone(); Object.assign(target, { point: seen.target, label: seen.label });
    const floor = v => { const p = hill.worldToLocal(v.clone()), g = m.kind === 'jump' ? jumpGround(p.z) : m.kind === 'drop' && p.z < 9.2 ? 2.6 : m.kind === 'bumps' ? .4 : 0; p.y = g * (m.k || 1); return hill.localToWorld(p).y; };
    photo.aspect = w / h; const p = STILL.frame(photo, me, part, phase, target, floor, (a, b) => { ray.set(a, b.clone().sub(a).normalize()); ray.far = a.distanceTo(b); return !!demo.g && ray.intersectObject(demo.g, true).length > 0; });
    p.soles = me.soles(); p.snow = new THREE.Vector3(0, 1, 0).transformDirection(hill.matrixWorld);
    const gap = p.hands.map(v => p.feet.map(f => v.distanceTo(f))), best = Math.min(...gap.flat()); p.held = phase === 'grab' ? gap.findIndex(g => g.includes(best)) : -1; p.heldFoot = p.held < 0 ? 0 : gap[p.held].indexOf(best);
    me.root.getWorldPosition(feet); sky(); light.follow(feet); far.position.copy(photo.position); flakes.mesh.visible = false; puff.visible = false;
    gate_.flush(); gl.setViewport(0, 0, w / pr, h / pr); gl.render(scene, photo);
    to.width = w; to.height = h; const g = to.getContext('2d'); g.drawImage(canvas, 0, full.y - h, w, h, 0, 0, w, h);
    STILL.draw(g, w, h, photo, me, p, part, phase, target, Math.sign(o.yaw - turned) || 1);
    gl.setViewport(0, 0, full.x / pr, full.y / pr); puff.visible = true;
    me.show(lit); if (eye) me.inside(true); if (bones) me.diagram(true); snap = true; once();
    return true;
  }
  // In the wardrobe the bindings and buckles can be opened to see how they work.
  function undone(k) { ajarNow = k; const n = 1 - k; me?.clamps({ bind: [n, n], boot: [n, n] }); }
  function openUp(on) { const from = ajarNow, to = +!!on, t0 = performance.now(); ajarTo = to; if (from === to) return; const go = () => { if (ajarTo !== to || mode === 'ride') return; const u = Math.min(1, (performance.now() - t0) / 650); undone(from + (to - from) * u); once(); if (u < 1) requestAnimationFrame(go); }; go(); }
  // Everywhere but the mountain you are shown with your gear on.
  function dressed() { if (me) { me.caked.clear(); me.equip(true); undone(ajarNow); me.bare = undefined; } lens(); if (left) left.visible = false; }
  function hideBots() { crowd.hide(bots); town.hide(); venue.hide(); arrow.hide(); indoors.hide(); lodge.drop(); if(asker)askers.hide([asker]);patrolling.hide(); friends.forEach(f => { f.r.root.visible = false; }); }
  function clearDemo() { const eye=demo?.eye; me?.inside(false);me?.diagram(false); if (demo?.g) { demo.g.traverse(o => o.geometry?.dispose()); demo.g.removeFromParent(); } demo = null; if(eye){cam.up.set(0,1,0);cam.near=.15;cam.fov=cam.aspect<.7?58:48;cam.updateProjectionMatrix();} }
}

