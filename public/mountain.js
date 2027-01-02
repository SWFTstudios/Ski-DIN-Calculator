/* What the mountain looks like: snow, firs, peaks, lift, park features, lodge. Every shape is made here in code, so there
   are only small detail maps to load. The snow surface comes from course.js, the same one the rider rides on. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { feathers } from './artwork.js';
import { cover } from './powder.js';
import { onSquare } from './prints.js';
import { makeCity } from './cityview.js';
import { dressing } from './urban.js';
import { drawStairs } from './stairset.js';
import { drawDressing, drawStand, drawTower, drawWall, fuse } from './urbanview.js';
import { WAY } from './city.js';
import { makeNewYork } from './newyorkview.js';
import { makeTown } from './townview.js';
import { drawRail, drawBank, drawLegs, drawFlags, gate } from './jibs.js';
import { levelOf } from './course.js';
import { RICH, yielding, LEAFY } from './rich.js';
import { BEAM, lendBeams } from './beams.js';
import { makeAspens, leafless } from './wild.js';
import { fetchFirs, fetchView, slot } from './scans.js';
import { villageOf } from './village.js';
import { makeVillages } from './villageview.js';
import { drawWalls } from './rocks.js';
import { makeHall, quadParts, CABLE } from './hall.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const random = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
/* Trail edge poles. Each `list` entry is {p, way, level}. `most` leaves room to stand them somewhere else later with `put`. */
export const EDGE = { green: '#1c9a55', blue: '#1f63e0', black: '#14181f', double: '#14181f', red: '#dd2c1c', free: '#c98a00', park: '#8a3fd0' };
export function trailPoles(list, most = list.length) {
  const g = new THREE.Group(), d = new THREE.Object3D(), c = new THREE.Color(), part = (geo, m) => { const x = new THREE.InstancedMesh(geo, m, Math.max(1, most)); x.frustumCulled = false; g.add(x); return x; };
  const flat = o => new THREE.MeshPhongMaterial({ shininess: 20, specular: '#222831', ...o }), parts = [part(new THREE.CylinderGeometry(.035, .035, 1.75, 6).translate(0, .85, 0), flat({ color: '#e8842a' })),
    part(new THREE.CylinderGeometry(.25, .25, .03, 18).rotateX(Math.PI / 2).translate(0, 1.78, 0), flat({ color: '#ffffff' })), part(new THREE.CylinderGeometry(.2, .2, .045, 18).rotateX(Math.PI / 2).translate(0, 1.78, 0), flat({}))];
  g.put = now => { const n = Math.min(most, now.length); for (let i = 0; i < n; i++) { const o = now[i]; d.position.copy(o.p); d.rotation.set(0, o.way, 0); d.updateMatrix(); for (const m of parts) m.setMatrixAt(i, d.matrix); parts[2].setColorAt(i, c.set(EDGE[o.level] || '#f28a1c')); }
    for (const m of parts) { m.count = n; m.instanceMatrix.needsUpdate = true; } if (parts[2].instanceColor) parts[2].instanceColor.needsUpdate = true; };
  g.put(list); return g;
}
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
const fbm = (x, y, n = 4) => { let a = .5, s = 0; for (; n--; a /= 2, x = x * 2.03 + 11, y = y * 2.03 + 7) s += a * noise(x, y); return s; };
export const SUN = V(-.72, .52, .3).normalize(), HAZE = '#c4d8f3', COLD = '#c9ced0', OVERHEAD = V(-.6, .68, -.3).normalize();
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

/* ---------- light ---------- */
export function makeLight(scene) {
  scene.background = new THREE.Color(HAZE); scene.fog = new THREE.Fog(HAZE, 90, 620);
  const sky = new THREE.HemisphereLight('#c3dbff', '#aebfe0', 2.15), sun = new THREE.DirectionalLight('#fff0d6', 2.35);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .035;
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 10, far: 130 });
  scene.add(sky, sun, sun.target);
  /* One light does for the sun and for the floodlights: at night it is the row of lamps beside the trail. `lamp` is the way to the lamps
     near you, so your shadow swings round as you pass each pole. How brightly each patch of snow is lit is painted into the snow
     (see `lit` below), so a hundred lamps cost a phone nothing. */
  let night = false; const way = V();
  let hall = false; // indoors, white lamps shine straight down and the white roof and walls fill in the shade
  let wide = 24, dot = 48 / 1024, power = 2.35;
  const clear_ = new THREE.Color(HAZE); let room = 1;
  return { sun,
    // Haze is as dark as the room it hangs in.
    dim(v) { if (Math.abs(v - room) < .004) return; if (room === 1) clear_.copy(scene.fog.color); room = v; scene.fog.color.copy(clear_).multiplyScalar(v); scene.background.copy(scene.fog.color); },
    // `size` is how fine the shadows are and `reach` how far out they fall, in metres to each side.
    shadows(size, reach) { if (sun.shadow.mapSize.x === size && wide === reach) return; wide = reach; dot = reach * 2 / size; sun.shadow.mapSize.set(size, size); sun.shadow.map?.dispose(); sun.shadow.map = null;
      Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, far: 130 + (reach - 24) * 3 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias = -.0006 * 120 / (sun.shadow.camera.far - 10); },
    // `a` is the weather and the time of day, from weather.js. A hall has its own light.
    air(a, inside = false, see = 620) {
      night = a.night; hall = inside; room = 1; if (inside) { for (const c of [scene.background, scene.fog.color]) c.set(COLD); sky.color.set('#f1f5f8'); sky.groundColor.set('#c2c6c9'); sky.intensity = 1.2; sun.color.set('#f6faff'); sun.intensity = 2; scene.fog.near = 90; scene.fog.far = see; return; }
      const put = (c, v) => c.setRGB(...v, THREE.SRGBColorSpace); put(scene.background, a.haze); put(scene.fog.color, a.haze); scene.fog.near = Math.min(a.clear, a.see * .5); scene.fog.far = a.see;
      put(sky.color, a.above); put(sky.groundColor, a.below); sky.intensity = a.fill; put(sun.color, a.key); sun.intensity = power = a.power; RICH.air.value.set(...a.trees); },
    follow(p, lamp, ahead) { const q = dot, on = ahead ? wide * .62 : 0; way.copy(night && lamp || (hall ? OVERHEAD : SUN)); if (night) sun.intensity = power * .894 / Math.max(.4, way.y * .97 + way.z * .22); // the hill as a whole stays as bright while the light swings
      sun.target.position.set(Math.round((p.x + (on && ahead.x * on)) / q) * q, p.y + (on && ahead.y * on), Math.round((p.z + (on && ahead.z * on)) / q) * q); sun.position.copy(sun.target.position).addScaledVector(way, 70 + (wide - 24) * 1.5); } };
}

/* ---------- sky and far peaks ----------
   A whole mountain range, worked out by the graphics chip once at the start and kept as a picture wrapped round the camera. */
const LOW = -20, HIGH = 34;
export function makeFar(gl) {
  const NOISE = `float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}`;
  const pano = new THREE.WebGLRenderTarget(4096, 640, { depthBuffer: false, generateMipmaps: false }), flat = new THREE.Scene(), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  pano.texture.wrapS = THREE.RepeatWrapping;
  const paint = new THREE.ShaderMaterial({ uniforms: { sun: { value: null }, view: { value: null }, real: { value: 0 }, way: { value: new THREE.Vector2(0, 1) } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `precision highp float;varying vec2 u;uniform vec3 sun;uniform sampler2D view;uniform float real;uniform vec2 way;${NOISE}
    /* Real mountains: tools/ranges/make.py worked out their shape from survey heights, as seen from the resort. The light is laid on here.
       way: the cosine and sine of the bearing the trail runs. */
    vec4 surveyed(){float a=u.x*6.2831853;vec2 g=vec2(sin(a),cos(a)),east=vec2(-way.x,way.y),north=way.yx; // of x (left) and z (down the trail)
      float e=dot(g,east),n_=dot(g,north),k=fract(atan(e,-n_)/6.2831853),v=(1.-u.y)*.999;
      #define PLANE(i) textureLod(view,vec2(k,(clamp(v,.002,.998)+i)/3.),0.).rgb
      vec3 what=PLANE(2.);float seen=smoothstep(.10,.20,what.r)*(1.-smoothstep(.975,.985,u.y));if(seen<=0.)return vec4(0.); // the top rows hold a smear of the plane above, and the sky would stretch it into stripes overhead
      float le=(PLANE(0.).r*255.-128.)/127.,ls=(PLANE(1.).r*255.-128.)/127.,near=clamp((what.r*255.-60.)/195.,0.,1.),bare=what.g,wood=what.b;
      vec3 m=normalize(vec3(dot(vec2(le,-ls),east),sqrt(max(.02,1.-le*le-ls*ls)),dot(vec2(le,-ls),north)));
      vec2 p=u*vec2(4096.,640.);float lit=clamp(dot(m,sun)*1.55+.10,0.,1.),grain=n(p*.9)*.6+n(p*.37)*.4;
      vec3 c=mix(mix(vec3(.46,.58,.80),vec3(1.,.985,.95),smoothstep(0.,.9,lit)),mix(vec3(.22,.25,.33),vec3(.54,.49,.45),lit)*(.72+.56*grain),bare*.92);
      // Forest: single crowns up close, a dark felt far away, with snow showing between the trees.
      float crowns=mix(.5,n(p*vec2(1.1,.8)+7.),smoothstep(.15,.6,near));c=mix(c,mix(vec3(.06,.10,.14),vec3(.19,.25,.24),lit)*(.55+.9*crowns),smoothstep(.12,.55,wood-.25*(crowns-.5)));
      float air_=1.-near;c=mix(c,vec3(.70,.81,.95),.72*air_*air_+.08*air_);
      // Thin mist in the valleys. It also hides where the snow you ride on fades out.
      float e_=mix(${LOW}.,${HIGH}.,u.y);c=mix(c,vec3(.77,.85,.95),.5*smoothstep(-1.,-9.,e_+2.*n(vec2(u.x*40.,3.))));return vec4(c,1.)*seen;}
    float land(vec2 p,int oct){float r=length(p),k=clamp((r-2.2)/7.,0.,1.),a=.5,s=0.,w=1.;vec2 q=p*.42+vec2(3.1,8.4);q+=.55*vec2(n(p*.5),n(p*.5+7.));
      for(int i=0;i<9;i++){if(i>=oct)break;float v=1.-abs(2.*n(q)-1.);v*=v*w;w=clamp(v*1.9,0.,1.);s+=a*v;a*=.5;q=mat2(1.6,1.2,-1.2,1.6)*q+vec2(5.,3.);}
      return -.62+.42*smoothstep(0.,.45,k)+1.95*pow(k,.95)*s*mix(.7,1.2,n(p*.23+4.));}
    void main(){if(real>.5){gl_FragColor=surveyed();return;}float a=u.x*6.2831853,e=radians(mix(${LOW}.,${HIGH}.,u.y));vec2 d=vec2(sin(a),cos(a));float slope=tan(e),t=1.7,last=t,y=0.;bool hit=false;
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
  flat.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), paint)); pano.scissorTest = true; let painted = '', shown = '', wanted = '';
  /* Stands the real mountains round a run: {id, way} from vista.js, or null for the made-up range. Until the picture is here the old one stays. */
  const places = paint.uniforms, views = {}, show = (t, v) => { places.view.value = t; places.real.value = +!!t; if (v) { const b = v.way * Math.PI / 180; places.way.value.set(Math.cos(b), Math.sin(b)); } shown = t ? v.id + v.way : ''; };
  const look = v => { const key = v ? v.id + v.way : ''; if (key === wanted) return; wanted = key; if (!v) return show(null);
    if (shown && !views[v.id]) show(null); (views[v.id] ||= fetchView('/ranges/' + v.id + '.webp')).then(t => { if (wanted === key) { show(t, v); far.fresh?.(); } }).catch(e => { delete views[v.id]; if (wanted === key) wanted = ''; console.warn(e); }); };
  // Drawn in strips, so no single piece of work is long enough for an older phone to give up on it.
  // The light on the peaks is in the picture, so it is painted again when the sun has moved.
  // While time goes by the sun creeps along. Then one strip a frame is painted, and only once it has moved far enough to see.
  const lit = SUN.clone(); paint.uniforms.sun.value = lit; let next = 16;
  const strips = n => { const clears = gl.autoClear, to = gl.getRenderTarget(); gl.autoClear = false;
    while (n-- > 0 && next < 16) { pano.scissor.set(next++ * 256, 0, 256, 640); gl.setRenderTarget(pano); gl.render(flat, eye); gl.getContext().flush(); }
    gl.setRenderTarget(to); gl.autoClear = clears; };
  const repaint = () => { const same = painted === 'on ' + shown, off = lit.distanceTo(SUN); if (same && off < (next < 16 ? .2 : .05)) return; painted = 'on ' + shown; lit.copy(SUN); next = 0; if ((!same || off > .2) && !far.easy?.()) strips(16); }; // all of it at once stops a phone for seconds, so on a ride it takes a few pictures (creep)
  const tone = Object.fromEntries(['low', 'mid', 'high', 'glow', 'lit', 'shade', 'grey', 'haze', 'soil'].map(k => [k, { value: new THREE.Vector3() }])); for (const k of ['cover', 'gone', 'veil', 'odd']) tone[k] = { value: 0 };
  const far = new THREE.Group(), dome = new THREE.Mesh(new THREE.SphereGeometry(860, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sun: { value: SUN.clone() }, pano: { value: pano.texture }, dawnMap: { value: null }, dawn: { value: 0 }, night: { value: 0 }, time: { value: 0 }, fells: { value: 1 }, room: { value: 1 }, sea: { value: 0 }, wide: { value: 0 }, ...tone },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}',
    fragmentShader: `precision highp float;varying vec3 d;uniform vec3 sun;uniform sampler2D pano,dawnMap;uniform float dawn,night,time,fells,cover,gone,veil,odd,room,sea,wide;uniform vec3 low,mid,high,glow,lit,shade,grey,haze,soil;${NOISE}
      // Cloud: soft grey folds, darker underneath, that thicken into plain haze as the weather closes in.
      vec3 closed(vec3 c,vec3 q){float y=max(q.y,0.);vec2 p=q.xz/(y+.22);float w=n(p*.9+time*.02)*.5+n(p*2.1-time*.015)*.3+n(p*4.7)*.2;
        float b=max(0.,1.-abs(cover-.5)*3.);c=mix(c,mix(grey*mix(.86,1.1,w),mix(vec3(1.02,1.01,1.),grey*.74,smoothstep(.5,.8,w)),b),mix(clamp(cover*1.25-.25*w,0.,1.),smoothstep(.34,.72,w+b*(.16*n(p*10.)+.1*n(p*23.)-.13))*.94,b)*mix(1.,.96,y));return mix(c,haze,max(veil,gone*exp(-y*9.)));}
      // A clear winter night in the north: stars, a slow green aurora down the hill, low dark fells and the lights of a few villages.
      vec3 dark(vec3 q){float y=max(q.y,0.);
        vec3 c=mix(vec3(.13,.18,.31),vec3(.025,.045,.12),smoothstep(0.,.45,y));c+=vec3(.20,.12,.06)*exp(-y*11.)*smoothstep(-.3,1.,q.z);
        vec2 g=q.xz/(1.+y)*80.,id=floor(g);float r=h(id);c+=vec3(.9,.95,1.)*smoothstep(.13,.02,length(fract(g)-.5-.5*(vec2(h(id+3.1),h(id+7.7))-.5)))*smoothstep(.90,1.,r)*smoothstep(.05,.3,y);
        vec2 a=q.xz/(y+.2);float shine=0.,top=0.;
        for(int i=0;i<2;i++){float k=float(i),b=a.y-2.35-1.0*k-1.5*(n(vec2(a.x*.5+time*.012+k*9.,time*.008))-.5)-.5*(n(vec2(a.x*1.7-time*.02,k*5.))-.5);
          float ray=.55+.45*n(vec2(a.x*9.+time*.05,k+time*.03)),edge=smoothstep(.10,-.04,b)*exp(min(b,0.)*1.5);shine+=edge*ray*(1.-.45*k);top+=edge*smoothstep(-.35,-1.3,b);}
        float seen=smoothstep(.03,.12,y)*(.35+.65*n(vec2(a.x*.6+4.,time*.015)));c+=(vec3(.10,.62,.36)*shine+vec3(.22,.08,.36)*top)*seen*.95*step(1.5,night); // 2 is a night in the far north, 1 is anywhere else
        c=closed(c,q);
        // The same far hills as by day. In the far north they are a fraction as tall, which is about what there is around Kuusamo.
        float e=degrees(asin(q.y));vec4 m=texture2D(pano,vec2(atan(q.x,q.z)/6.2831853,clamp(((e>0.?e*fells:e)-(${LOW}.))/${HIGH - LOW}.,.002,.998)))*(1.-wide);
        c=mix(c,m.rgb/max(m.a,.001)*vec3(.15,.20,.34)+vec3(.012,.02,.045),m.a);c=mix(c,haze,max(veil,m.a*gone));
        vec2 t=vec2(atan(q.x,q.z)*170.,e*6.),at=floor(t),off=.5+.5*(vec2(h(at+2.),h(at+8.))-.5);float town=smoothstep(.76,.9,n(at*vec2(.07,.13)+3.));
        c+=vec3(1.,.74,.42)*smoothstep(.26,.04,length(fract(t)-off))*(.4+.6*h(at+5.))*step(.6,h(at+.5))*town*smoothstep(-7.,-2.,e)*smoothstep(.1,-.7,e)*(1.-gone);
        return c+(h(gl_FragCoord.xy)-.5)/170.; // a little grain, or a dark sky shows its steps
      }
      // The inside of a store: shelves full of boxes all round, and a ceiling painted like a summer sky with lamps on it.
      vec3 store(vec3 q){float t=min(1./max(abs(q.x),1e-4),2.4/max(abs(q.z),1e-4));vec3 p=q*t;float a=abs(q.x)*t>.999?p.z:p.x+7.;
        if(p.y<-1.02)return haze;
        if(p.y<.46){vec2 g=vec2(a/.072,(p.y+1.02)/.074),id=floor(g),f=fract(g);float r=h(id+3.),tall=.45+.45*h(id+9.);vec3 item=.60+.40*cos(6.2832*(vec3(0.,.33,.67)+r));vec3 c=mix(vec3(.52,.32,.22),vec3(.70,.46,.32),f.y);
          float round_=step(length(f-vec2(.5,.36)),.34),box_=step(abs(f.x-.5),.30+.14*h(id+5.))*step(f.y,tall);c=mix(c,item*(step(.42,f.y/tall)*step(f.y/tall,.6)>.5?1.18:1.),(r>.7?round_:box_)*step(.1,r));c=mix(c,vec3(.93,.72,.50),max(step(.92,f.y),step(.965,f.x)));// A strip of light under every shelf, brightest just below it, and big pools of lamplight down the wall.
          float strip=.62+.80*pow(f.y,3.),pool_=.62+.5*pow(.5+.5*cos(a*4.2),2.)*smoothstep(-1.02,-.2,p.y);c*=strip*pool_*vec3(1.08,.96,.80);
          return mix(c,haze,.30+.22*smoothstep(1.2,2.4,t)+.48*smoothstep(-.3,-.95,p.y));}
        vec2 u=q.xz*.46/q.y;vec3 c=mix(mid,high,smoothstep(1.4,.1,length(u)));float w=n(u*2.1)*.6+n(u*4.7+4.)*.4;c=mix(c,vec3(1.),smoothstep(.55,.60,w));
        vec2 k=abs(fract(u*1.6)-.5);c=mix(c,vec3(1.,.95,.84),step(.468,max(k.x,k.y)));c=mix(c,vec3(1.,.97,.80),smoothstep(.10,.075,length(k)));return mix(c,haze,smoothstep(.8,2.4,length(u))*.6);}
      // The inside of the mall: floors of lit shop windows all round behind white balconies, and a glass roof with the evening behind it.
      vec3 mall(vec3 q){float t=min(1./max(abs(q.x),1e-4),2.4/max(abs(q.z),1e-4));vec3 p=q*t;float a=abs(q.x)*t>.999?p.z:p.x+7.;
        if(p.y<-1.02)return haze;
        if(p.y<.46){vec2 g=vec2(a/.185,(p.y+1.02)/.1233),id=floor(g),f=fract(g);float r=h(id+3.),r2=h(id+7.);vec3 paint_=.55+.45*cos(6.2832*(vec3(0.,.33,.67)+r2));vec3 c=mix(vec3(.80,.72,.80),vec3(.97,.92,.94),f.y);
          float win=step(.07,f.x)*step(f.x,.93)*step(.16,f.y)*step(f.y,.66);vec3 lit=mix(vec3(1.,.86,.60),vec3(.72,.88,1.),step(.55,r))*(.80+.35*smoothstep(.16,.66,f.y));lit*=1.-.75*step(r,.16);
          vec2 m=vec2(fract(f.x*5.)-.5,f.y-.16);float k=h(vec2(floor(f.x*5.),id.x)+id.y*7.);lit=mix(lit,.5+.5*cos(6.2832*(vec3(0.,.33,.67)+k)),step(abs(m.x),.12+.16*k)*step(m.y,.10+.22*h(vec2(k,3.)))*step(.16,r));c=mix(c,lit,win);
          c=mix(c,vec3(.30,.27,.38),win*step(.94,fract(f.x*2.5+.03)));c=mix(c,mix(paint_,vec3(1.),step(.5,fract(f.x*9.))),step(.05,f.x)*step(f.x,.95)*step(.63,f.y)*step(f.y,.71)*step(.4,r2));c=mix(c,paint_*.92,step(.05,f.x)*step(f.x,.95)*step(.74,f.y)*step(f.y,.91));c=mix(c,vec3(1.),step(.2,f.x)*step(f.x,.8)*step(.79,f.y)*step(f.y,.86)*step(.25,h(vec2(floor(f.x*22.),id.x+id.y*3.))));
          c=mix(c,vec3(.62,.58,.72),step(f.y,.05)+step(.97,f.y)+step(.075,f.y)*step(f.y,.13)*step(.72,fract(f.x*16.)));
          // The shop windows light the gallery: they shine, and the wall round them is lit from below by them.
          float sign_=step(.74,f.y)*step(f.y,.91);c*=mix(mix(vec3(.46,.40,.54),vec3(.86,.74,.76),smoothstep(.45,.0,f.y)),vec3(1.06,1.,.94),max(win,sign_*.7));return mix(c,haze,.16+.22*smoothstep(1.2,2.4,t)+.5*smoothstep(-.35,-.95,p.y));}
        vec2 u=q.xz*.46/q.y;vec3 c=mix(mid,high,smoothstep(1.4,.1,length(u)));float w=n(u*2.1)*.6+n(u*4.7+4.)*.4;c=mix(c,vec3(1.,.93,.96),smoothstep(.5,.66,w)*.7);
        vec2 k=abs(fract(u*2.2)-.5);c=mix(c,vec3(.97,.97,1.),step(.462,max(k.x,k.y)));c=mix(c,vec3(.90,.91,.97),step(.985,abs(fract(u.x*2.2+u.y*2.2)-.5)*2.));vec2 j=abs(fract(u*.55)-.5);c=mix(c,vec3(1.),step(.475,max(j.x,j.y)));return mix(c,haze,smoothstep(.8,2.4,length(u))*.6);}
      // Above the clouds: a white floor below the horizon, all the way out, with the far summits standing in it.
      vec3 floor_(vec3 c,vec3 q){if(sea<.004)return c;float y=max(-q.y,0.);vec2 p=q.xz/(y+.045);float w=n(p*.55+time*.003)*.5+n(p*1.3)*.3+n(p*3.1)*.2;vec3 k=mix(mix(shade,haze,.62),mix(vec3(1.),glow,.16),smoothstep(.25,.72,w));k=mix(haze,k,smoothstep(.0,.14,y));
        return mix(c,k,sea*smoothstep(.030,-.012,q.y+.02*(n(vec2(atan(q.x,q.z)*22.,2.))-.5)));}
      void main(){vec3 q=normalize(d);float y=max(q.y,0.);
        if(odd>3.5&&night<.5){gl_FragColor=sRGBTransferEOTF(vec4(mix(odd>4.5?mall(q):store(q),haze,veil)*room,1.));
          #include <colorspace_fragment>
          return;}
        if(night>.5){gl_FragColor=sRGBTransferEOTF(vec4(mix(dark(q),floor_(dark(q),q)*vec3(.17,.21,.33),sea*smoothstep(.030,-.012,q.y)),1.));
          #include <colorspace_fragment>
          return;}
        vec3 c=mix(low,mid,smoothstep(0.,.3,y));c=mix(c,high,smoothstep(.2,.95,y));
        float s=max(dot(q,sun),0.);c+=glow*(pow(s,6.)*.14+pow(s,60.)*.25+smoothstep(.9992,.9996,s));
        vec2 p=q.xz/(y+.16)*vec2(1.1,2.6);float w=n(p*1.3)*.5+n(p*2.9+4.)*.3+n(p*6.1)*.2;
        c=mix(c,mix(vec3(1.),glow,.35),smoothstep(.52,.86,w)*.42*smoothstep(.05,.3,y)*(1.-cover)*step(odd,1.5));c=closed(c,q);
        vec4 m=texture2D(pano,vec2(atan(q.x,q.z)/6.2831853,clamp(((q.y>0.?fells:1.)*degrees(asin(q.y))-(${LOW}.))/${HIGH - LOW}.,.002,.998)))*(1.-wide); // where the real land is drawn all the way out, the picture of it stays away
        vec3 rock=m.rgb/max(m.a,.001);float wood=odd*smoothstep(.46,.28,dot(rock,vec3(.33)));rock*=mix(shade,lit,smoothstep(.55,.95,dot(rock,vec3(.33))));
        // Made-up worlds have no forests in the valley: bare ground in a colour of its own, with cracks of lava in it where odd is 3.
        if(odd>.5){wood=max(min(wood,1.),.9*smoothstep(.03,-.05,q.y));rock=mix(rock,soil*(.85+.6*dot(m.rgb,vec3(.33))+.22*n(vec2(atan(q.x,q.z)*14.,q.y*46.))),wood);vec2 v=vec2(atan(q.x,q.z)*9.,q.y*34.);rock+=glow*pow(1.-abs(2.*n(v+2.*n(v*.7))-1.),16.)*smoothstep(.02,-.10,q.y)*step(2.5,odd)*.9;}
        c=mix(c,mix(rock,haze,gone),m.a);
        // Fade the photographed sector into the procedural sky on all four sides.
        if(dawn>0. && q.z>0. && abs(q.y)<.43){
          vec2 uvD=vec2(.5-atan(q.x,q.z)/2.25,.5+asin(q.y)/.75);
          vec2 edgeD=smoothstep(vec2(0.),vec2(.15,.22),.5-abs(uvD-.5));
          c=mix(c,texture2D(dawnMap,uvD).rgb,dawn*edgeD.x*edgeD.y*(1.-gone));
        }
        c=mix(c,haze,veil);c=floor_(c,q);
        // These colours are picked as they should look on screen. Hand them on as light, so the sky matches with motion blur on or off.
        gl_FragColor=sRGBTransferEOTF(vec4(c,1.));
        #include <colorspace_fragment>
      }` }));
  dome.renderOrder = 9; /* last, right at the back: only the sky you can see is worked out */ dome.frustumCulled = false; far.add(dome); const u = dome.material.uniforms;
  // `night` is 2 in the far north, `north` says the far hills are low ones.
  far.dim = v => { u.room.value = v; }; // how light the room is that you are in, in the made-up worlds that are indoors
  RICH.tones = { ...tone, sun: { value: SUN }, night: u.night, room: u.room }; far.wide = v => { u.wide.value = +!!v; };
  // Coming onto a neighbour's map can turn north round. The sky is turned with it, so its clouds stay where they were.
  far.face = a => { dome.rotation.y = a; }; dome.onBeforeRender = () => { u.sun.value.copy(SUN).applyAxisAngle(dome.up, -dome.rotation.y); };
  far.tone = tone; far.sea = v => { u.sea.value = v; }; // how much of what lies below the horizon is cloud (cloudsea.js)
  // Only the unsurveyed downhill skyline gets the dawn painting. Leave weather and real terrain intact.
  let dawnTexture, dawnStrength = 0;
  function lightAt(a, blocked) {
    dawnStrength = blocked || wanted || shown || a.odd || a.night ? 0 :
      ease((a.sun[0] - .48) * 3) * ease((a.sun[1] - .12) * 15) * (1 - a.cover);
    if (dawnStrength > 0 && !dawnTexture) {
      dawnTexture = new THREE.TextureLoader().load('/art/dawn.webp', t => {
        u.dawnMap.value = t;
        u.dawn.value = dawnStrength;
      }, undefined, () => { dawnTexture = null; });
    }
    u.dawn.value = u.dawnMap.value ? dawnStrength : 0;
  }
  Object.defineProperty(far, 'busy', { get: () => next < 16 }); far.look = look; far.air = (a, night, north, sharp, flat, indoors = false) => { lightAt(a, night || north || flat || indoors); u.night.value = +night; u.fells.value = flat ? 40 : north && !shown ? 4.5 : 1; /* a big city hides every hill behind it */ RICH.pano.value = pano.texture; RICH.fells.value = u.fells.value; RICH.lamps.value = a.lamps; for (const k in RICH.sky) if (k in a) Array.isArray(a[k]) ? RICH.sky[k].value.set(...a[k]) : RICH.sky[k].value = a[k]; for (const k in tone) k in a && (Array.isArray(a[k]) ? u[k].value.set(...a[k]) : u[k].value = a[k]); if (sharp || !painted || shown) repaint(); }; far.creep = () => { if (next < 16) strips(far.easy?.() ? 2 : 1); }; far.tick = dt => { dome.material.uniforms.time.value += dt; }; return far;
}

/* ---------- firs: painted once, then stood up as three crossed cards ---------- */
function paintFir(seed, laden = 0) { // `laden`: the narrow spruces of the north, under a whole winter of snow
  const [cv, x] = canvas(256, 512), R = random(seed), W = 128, top = 14, foot = 486, wide = (84 + R() * 26) * (laden ? .5 : 1), full = .8 + R() * .5;
  x.lineCap = 'round'; x.strokeStyle = '#2b2430'; x.lineWidth = 9; x.beginPath(); x.moveTo(W, 90); x.lineTo(W, 508); x.stroke();
  for (let y = foot; y > top; y -= 5.2) {
    const t = (y - top) / (foot - top), reach = wide * t ** .82 * (.72 + .28 * Math.sin(y * .21 + seed)) + 4;
    for (let k = 0; k < 9 + 8 * t; k++) {
      const side = R() * 2 - 1, out = side * reach * (.55 + .45 * R()), droop = Math.abs(out) * (.3 + .2 * R()) * full, y0 = y - 12 * R(), lit = clamp(.5 - out / reach * .5), d = .25 + .75 * Math.abs(side);
      x.strokeStyle = `rgb(${18 + 26 * lit * d | 0},${38 + 34 * lit * d | 0},${46 + 22 * lit * d | 0})`; x.lineWidth = 3 + 5 * t * R();
      x.beginPath(); x.moveTo(W + out * .1, y0 - 5); x.quadraticCurveTo(W + out * .6, y0 + droop * .2, W + out, y0 + droop); x.stroke();
      if (R() < (laden ? .93 : .5)) { // snow lies on the top of the branch, bright on the sunny side
        const s = lit > .5 ? [240, 244, 250] : [150, 178, 220]; x.strokeStyle = `rgba(${s},${.55 + .4 * R()})`; x.lineWidth = (1.6 + 3.4 * t * R()) * (laden ? 2.1 : 1);
        x.beginPath(); x.moveTo(W + out * .35, y0 + droop * .06 - 5); x.quadraticCurveTo(W + out * .66, y0 + droop * .2 - 5, W + out * .95, y0 + droop * .86 - 4); x.stroke();
      }
    }
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
let bare = null, white = null;
export function makeFirs(all, parent, cast = true, laden = false, share = 0) { RICH.grown++; const list = share ? all.filter(t => !leafless(t.x, t.z, share)) : all; if (share) makeAspens(all.filter(t => leafless(t.x, t.z, share)), parent, cast); // list of {x,y,z,k,a}, and `c`, the light that falls on it, at night
  const kind = () => [3, 11, 29].map(s => yielding(new THREE.MeshBasicMaterial({ map: paintFir(s, laden), alphaTest: .42, side: THREE.DoubleSide, ...LEAFY }))), own_ = () => { const l = kind(); fetchFirs(laden, ts => l.forEach((m, i) => { m.map.dispose(); m.map = ts[i]; })); return l; }, firs = laden ? white ||= own_() : bare ||= own_(); // painted until the scanned ones arrive
  const g = new THREE.BufferGeometry(), p = [], u = [], q = []; [0, 1, 2].forEach(i => { const a = i * Math.PI / 3, x = Math.cos(a) * 2.1, z = Math.sin(a) * 2.1, b = i * 4; p.push(-x, 0, -z, x, 0, z, x, 8.4, z, -x, 8.4, -z); u.push(0, 0, 1, 0, 1, 1, 0, 1); q.push(b, b + 1, b + 2, b, b + 2, b + 3); });
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(q);
  const d = new THREE.Object3D(), tint = new THREE.Color();
  return firs.map((m, v) => { const own = list.filter((t, i) => i % 3 === v); if (!own.length) return null; const mesh = new THREE.InstancedMesh(g, m, own.length); mesh.castShadow = cast; mesh.trees = own; mesh.kind = v; mesh.laden = !!laden; // rich.js stands solid trees in for the near ones
    mesh.place = () => { own.forEach((t, i) => { d.position.set(t.x, t.y, t.z); d.rotation.y = t.a; d.scale.set(t.k * (t.w || 1), t.k, t.k * (t.w || 1)); d.updateMatrix(); mesh.setMatrixAt(i, d.matrix); }); mesh.instanceMatrix.needsUpdate = true; };
    own.forEach((t, i) => { const k = .8 + .3 * hash(t.x, t.k); mesh.setColorAt(i, t.c ? tint.setRGB(...t.c).multiplyScalar(k) : tint.setScalar(k)); }); mesh.place(); mesh.computeBoundingSphere(); parent.add(mesh); return mesh; }).filter(Boolean);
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
    m.onBeforeCompile = s => { lendBeams(s); s.uniforms.lines = { value: lines }; s.uniforms.wild = { value: wild }; s.uniforms.fine = RICH.fine; s.uniforms.town = RICH.town; s.uniforms.trod = slot('trod').relief; s.uniforms.here = slot('trod').here;
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute float soft;varying float vSoft;varying vec3 vSnow;varying vec2 vPatch;${HASH}`).replace('#include <project_vertex>', '#include <project_vertex>\nvSoft=soft;vSnow=(modelMatrix*vec4(transformed,1.)).xyz;vPatch=vec2(sn(vSnow.xz*vec2(.16,.05)),sn(vSnow.xz*vec2(.4,.16)+7.)); // slow changes, so once a corner is enough');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + BEAM + SNOW)
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 rode=ridden(vSnow.xz);deep_=smoothstep(.42,.85,vSoft);rode*=1.-.93*deep_;rode*=1.-.65*smoothstep(.04,.16,1.-abs(normalize(cross(dFdx(vSnow),dFdy(vSnow))).y)); // nobody has ridden the deep snow yet
          diffuseColor.rgb*=1.-rode.z;
          // Wind scours shallow, broken ribbons in exposed snow. Use world metres
          // so adjacent terrain tiles and the replay camera see the same shapes.
          float range_=length(vViewPosition);
          float face_=abs(normalize(cross(dFdx(vSnow),dFdy(vSnow))).y);
          float wind_=mix(.24,1.,max(wild,deep_))*(1.-smoothstep(52.,175.,range_));
          if(wind_>0.){
            vec2 drift_=vec2(vSnow.x+.36*vSnow.z,vSnow.z-.36*vSnow.x);
            drift_.y+=3.4*vPatch.x+1.2*vPatch.y;
            float crest_=sn(drift_*vec2(.14,1.35));
            float cut_=smoothstep(.46,.86,crest_)*(.35+.65*vPatch.y);
            diffuseColor.rgb*=1.-wind_*cut_*vec3(.17,.113,.06);
          }
          // Exposed faces get broken strata aligned to elevation across seams.
          float rock_=(1.-smoothstep(.62,.89,face_))*(1.-smoothstep(120.,460.,range_));
          if(rock_>0.){
            vec2 layer_=vec2(dot(vSnow.xz,vec2(.17,.13)),vSnow.y*.74+vPatch.y*1.8);
            diffuseColor.rgb*=1.-rock_*(.25*sn(layer_)+.13*sn(layer_*3.8));
          }
          // Ice: scraped bare, blue grey and glassy, with a ragged edge.
          float ice_=smoothstep(.12,.55,-vSoft+(sn(vSnow.xz*vec2(1.7,.7))-.5)*.35*step(.02,-vSoft));diffuseColor.rgb*=mix(vec3(1.),vec3(.70,.80,.90)*(.93+.14*sn(vSnow.xz*vec2(5.,1.3))),ice_);
          // Round the lodges people have walked it all to lumps: the scan of a trodden path, at two sizes, and a little grey.
          float busy_=town.z>0.?smoothstep(town.z,town.z*.6,length(vSnow.xz-town.xy)+(vPatch.x-.5)*30.)*here*(1.-deep_):0.;vec3 step_=vec3(0.);
          if(busy_>0.){ busy_*=.55+.45*vPatch.y;vec2 a=vSnow.xz/2.6,b=mat2(.8,.6,-.6,.8)*vSnow.xz/4.3+.37;step_=texture2D(trod,a).xyz*2.-1.004;step_.xy+=(texture2D(trod,b).xy*2.-1.004)*mat2(.8,.6,-.6,.8)*.7;
            diffuseColor.rgb*=1.-busy_*(.035+.10*clamp(length(step_.xy),0.,1.))*vec3(1.08,1.,.9); }`)
        .replace('#include <normal_fragment_maps>', `vec3 plain_=normal,powderTint=vec3(1.);
          #include <normal_fragment_maps>
          normal=normalize(mix(normal,plain_,max(max((1.-wild)*max(worn_*.8,smoothstep(.08,.34,vSoft)),max(.83*deep_,.72*ice_)),.7*smoothstep(.04,.16,1.-dot(plain_,(viewMatrix*vec4(0.,1.,0.,0.)).xyz))))); if(busy_>0.)normal=normalize(mix(normal,plain_,.75*busy_)); // riders flatten the groomer's ridges
          { vec3 ax=(viewMatrix*vec4(1.,0.,0.,0.)).xyz,az=(viewMatrix*vec4(0.,0.,1.,0.)).xyz;normal=normalize(normal-ax*rode.x-az*rode.y+(ax*step_.x+az*step_.y)*busy_*.45);
            // Cross-wind folds in the powder. Keep them anchored to the mountain
            // and filter the small ridges away as their screen footprint shrinks.
            if(deep_>0.){
              vec2 p=mat2(.8,-.6,.6,.8)*vSnow.xz;
              vec2 drift=texture2D(normalMap,p*vec2(.064,.038),2.).xy*2.-1.004;
              vec2 relief=drift*vec2(.64,.4);
              float detail=1.-smoothstep(.025,.16,length(fwidth(p)));
              if(detail>0.){
                vec2 ripple=texture2D(normalMap,p*vec2(.68,.22)+drift*.055,1.).xy*2.-1.004;
                relief+=ripple*vec2(.24,.14)*detail;
              }
              vec2 slope=mat2(.8,.6,-.6,.8)*relief;
              vec3 bend=ax*slope.x+az*slope.y;
              normal=normalize(normal-(bend-plain_*dot(plain_,bend))*deep_);
              // Cold light fills the hollows. Keep the tops warm in direct sun.
              float hollow=clamp(.48-vPatch.x*.28-vPatch.y*.18+length(relief)*.75,0.,1.);
              powderTint=1.-deep_*hollow*vec3(.16,.085,.025);
            }
            // Up close, strong computers also show the crust: clumps and single grains.
            if(fine>0.){ float px=length(fwidth(vSnow.xz)),near=smoothstep(.035,.004,px);if(near>0.){ vec2 k=(texture2D(lines,vSnow.zx*1.7).xy*2.-1.004)*.42+(texture2D(lines,vSnow.xz*vec2(-5.3,5.3)).xy*2.-1.004)*.30*smoothstep(.012,.002,px);
              normal=normalize(normal-(ax*k.x+az*k.y)*near*fine*(1.-.56*deep_)); } } }`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          // Sun on snow is a warm white. Shade is a soft grey blue, never as blue as the sky that lights it.
          reflectedLight.directDiffuse*=vec3(1.16,1.13,1.08)*powderTint;
          #if NUM_DIR_LIGHTS>0
          reflectedLight.directSpecular+=ice_*vec3(.55,.62,.7)*pow(clamp(dot(reflect(-normalize(vViewPosition),normal),directionalLights[0].direction),0.,1.),22.);
          #endif
          reflectedLight.indirectDiffuse*=vec3(.90,.86,.80)*powderTint;
          reflectedLight.directSpecular+=glitter(vSnow,normalize(vViewPosition))*(1.-.18*deep_)*smoothstep(.55,.85,dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz))*reflectedLight.directDiffuse;`)
        .replace('#include <opaque_fragment>', `outgoingLight+=vec3(.90,.93,.97)*(1.-rode.z)*beams_(vSnow,inverseTransformDirection(normal,viewMatrix)); // a lamp on a helmet or a camera
          // Slopes that face the sun ease towards white, so their texture still shows.
          outgoingLight*=1.-.08*fine; // the richer picture keeps more room for texture on the brightest slopes
          outgoingLight=mix(outgoingLight,.68+.32*(1.-exp((.68-outgoingLight)/.32)),step(.68,outgoingLight));
          // Crystals brighter than white, each with its own tint. The lens turns these into glints.
          if(fine>0.)outgoingLight+=sparks(vSnow,normalize(vViewPosition))*min(1.,dot(reflectedLight.directDiffuse,vec3(.45)))*fine*(1.-.6*deep_);
          #include <opaque_fragment>`); };
    m.customProgramCacheKey = () => 'snow'; return m; };
  snowMats = [mat(cord, .42, 0), mat(powder, .8, 1), mat(soleMap(), 1, 1)];
  // Paint over the existing normal maps once, without extra texture samples or blocking the first frame.
  const grain = new Image();
  grain.decoding = 'async';
  grain.fetchPriority = 'low';
  grain.onload = () => {
    [cord, powder].forEach((map, i) => {
      const g = map.image.getContext('2d');
      g.drawImage(grain, i * 256, 0, 256, 256, 0, 0, 256, 256);
      map.repeat.setScalar(i ? 2.4 / 1.8 : 2.4 / .96);
      map.needsUpdate = true;
    });
  };
  grain.src = '/art/snowgrain.webp';
  return snowMats; // the third is for the inside of prints (prints.js)
}
/* What the soles look like from below: a ski boot in the first two fifths of the picture, a snowboard boot in the next two, and nothing in the rest.
   The blocks press into the snow, so they are low here. */
function soleMap() {
  const box = (x, a, b, e = .02) => ease((x - a) / e) * ease((b - x) / e);
  return bump((u, v) => { const grain = .25 * tile(u, v, 60, 4), k = u < .4 ? 0 : u < .8 ? 1 : 2, x = Math.abs((u - k * .4) / .4 - .5) * 2, y = v; if (k > 1) return grain;
    if (!k) { const toe = box(y, .62, .95), heel = box(y, .06, .33), bars = .55 + .45 * Math.sign(Math.sin(y * 74)); return grain - 3 * box(x, .12, .9, .06) * Math.max(toe, heel) * bars - .9 * box(x, 0, .55, .1) * box(y, .33, .62); }
    const zig = Math.sin((y + .1 * x) * 88); return grain - 2.6 * box(y, .04, .96) * box(x, -.1, .92, .05) * ease(.5 + zig * 1.6) * (1 - .8 * box(y, .4, .52, .04)) - 1.4 * box(x, .72, .95, .04) * ease(.5 + Math.sin(y * 60) * 2); }, 256, 1, .9);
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
  const t = new THREE.DataTexture(new Uint8Array(o.buffer.slice(0)), N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
const HASH = `float sh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float sn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sh(i),sh(i+vec2(1,0)),f.x),mix(sh(i+vec2(0,1)),sh(i+1.),f.x),f.y);}`;
const SNOW = `uniform sampler2D lines,trod;uniform vec3 town;uniform float wild,fine,here;varying float vSoft;varying vec3 vSnow;varying vec2 vPatch;float worn_,deep_;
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
}
vec3 sparks(vec3 p,vec3 eye){
  float px=max(length(dFdx(p.xz)),length(dFdy(p.xz)));if(px>.09)return vec3(0.);float cell=.012*exp2(ceil(log2(max(1.,px/.006))));vec2 c=mod(floor(p.xz/cell),1024.),o=(fract(p.xz/cell)-.5)*cell/max(fwidth(p.xz),vec2(1e-5));
  float r=sh(c+17.),turn=dot(eye,vec3(53.,31.,67.))+r*40.;return step(.975,sh(c+131.))*pow(max(0.,sin(turn)),30.)*smoothstep(1.3,.5,length(o))*6.*(1.-smoothstep(.02,.09,px))*mix(vec3(1.),.6+.4*cos(6.2832*(r*3.+vec3(0.,.33,.67))),.45);
}`;

/* Floodlights: a pole, a bank of lamps tipped at the trail, and a soft halo that shows through the dark from far off. Each `list` entry is {p, way}.
   Haze swallows a lamp later than it does the trees beside it. `most` leaves room to stand the poles somewhere else later with `put`; the halos all stay. */
const HIGH_UP = 11;
export function floodlights(list, most = list.length, mist = false) {
  const g = new THREE.Group(), o = new THREE.Object3D(), metal = new THREE.MeshPhongMaterial({ color: '#2b3340', specular: '#222831', shininess: 30 });
  const parts = [[new THREE.CylinderGeometry(.09, .16, HIGH_UP + 1, 8).translate(0, HIGH_UP / 2 - .5, 0), metal], [new THREE.BoxGeometry(.24, .46, 1.7).rotateZ(.6).translate(-.12, HIGH_UP, 0), metal],
    [new THREE.BoxGeometry(.22, .5, 1.9).rotateZ(.6).translate(-.34, HIGH_UP - .1, 0), new THREE.MeshBasicMaterial({ color: mist ? '#ffffff' : '#fff6e2' })]].map(([a, m]) => { const x = new THREE.InstancedMesh(a, m, Math.max(1, most)); g.add(x); return x; });
  g.put = now => { const n = Math.min(most, now.length); for (let i = 0; i < n; i++) { o.position.copy(now[i].p); o.rotation.y = now[i].way; o.updateMatrix(); for (const x of parts) x.setMatrixAt(i, o.matrix); } for (const x of parts) { x.count = n; x.instanceMatrix.needsUpdate = true; x.computeBoundingSphere(); } };
  g.put(list);
  /* The halo is a square that always faces you, one for each lamp: a small white heart and light that thins out into the haze. In mist it is far
     bigger. It counts as standing halfway to the lamp, so you ride in front of it as a black shape while the trees behind you drown in it. */
  const at = new THREE.InstancedBufferGeometry(); at.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); at.setIndex([0, 1, 2, 0, 2, 3]); at.instanceCount = list.length;
  at.setAttribute('lamp', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(({ p, way }) => [p.x - .5 * Math.cos(way), p.y + HIGH_UP - .1, p.z + .5 * Math.sin(way), way])), 4)); at.setAttribute('low', new THREE.InstancedBufferAttribute(new Float32Array(list.map(l => l.low ? 1 : 0)), 1)); // a low one stands close: smaller, and only in front of what is right beside it
  const glow = new THREE.Mesh(at, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { wide: { value: mist ? 34 : 7 }, thick: { value: mist ? 1 : 0 } },
    vertexShader: `attribute vec4 lamp;attribute float low;uniform float wide,thick;varying vec2 u;varying float k;varying float n;void main(){u=position.xy;n=1.+low*1.1;vec4 p=viewMatrix*modelMatrix*vec4(lamp.xyz,1.);float d=length(p.xyz);
      vec3 toEye=normalize(cameraPosition-lamp.xyz);float faces=dot(toEye,vec3(-cos(lamp.w),0.,sin(lamp.w)));k=mix(.62,1.,smoothstep(-.4,.5,faces))*mix(smoothstep(900.,200.,d),exp(-d/150.),thick)*smoothstep(1.,9.,d);
      p.xy+=position.xy*wide/n;gl_Position=projectionMatrix*p;vec4 q=projectionMatrix*vec4(p.xyz*mix(mix(.94,.5,thick),.93,low),1.);if(p.z<-.2)gl_Position.z=q.z/q.w*gl_Position.w;}`,
    fragmentShader: `uniform float thick,wide;varying vec2 u;varying float k;varying float n;void main(){float r=length(u);if(r>1.)discard;float m=r*wide,edge=(1.-r)*(1.-r);
      float heart=mix(exp(-m*m*1.6)*1.5+.34*exp(-m*.95),exp(-m*m*.55)*2.2+.75*exp(-m*.62),thick),air=.27*exp(-m*.19)+.10*edge;vec3 c=mix(vec3(1.,.90,.74),vec3(.96,.98,1.),thick);gl_FragColor=vec4(c*(heart+mix(.10*edge,air,thick)*(1.-r*r))*k,1.);
      #include <colorspace_fragment>
    }` })); glow.frustumCulled = false; glow.renderOrder = 5; g.add(glow); return g;
}

/* `gloom` is night or day whatever the trail was made for. Left out, it is as the trail is. */
export function makeMountain(course, gloom) {
  const decor = { ...course.decor, night: course.decor.indoor ? false : gloom ?? course.decor.night }, see = decor.see || 620; // metres you can see through the haze
  const all = new THREE.Group(), R = random(4242), M = (c, o) => new THREE.MeshPhongMaterial({ color: c, specular: '#222831', shininess: 30, ...o }), steel = M('#39424f'), wood = M('#6d4a33'), dark = M('#1c2433'), snowCap = M('#f4f8ff');
  // The height of the snow as it is drawn at a spot, triangle by triangle (prints.js).
  function drawn(s, x) {
    const c = chunks[Math.floor((s + 40) / LONG)], g = c?.fine?.geometry; if (!g) return top(s, x);
    const { rows, W } = g.grid, pos = g.attributes.position.array, at = course.centre(s) + x; let a = 0, b = rows.length - 1; while (b - a > 1) { const m = a + b >> 1; if (rows[m] > s) b = m; else a = m; }
    let l = 0, h = W - 1; while (h - l > 1) { const m = l + h >> 1; if (pos[(a * W + m) * 3] > at) h = m; else l = m; }
    return onSquare(pos, a * W + l, (a + 1) * W + l, a * W + h, (a + 1) * W + h, at, s);
  }
  const top = (s, x) => ground(s, x) + cover(course.snow(s, x), s, x);
  const world = (s, x, y) => V(course.centre(s) + x, y, s), END = course.length + 170;
  // Seen from high above, the base must not end in a straight edge: past the lodge and out to the sides it rolls off into the woods.
  const edge = (s, e) => { const wild = 22 * fbm(s / 30, e / 30 + 9), k = Math.max((s - course.finish - 112 - wild) / 60, ease((s - course.finish + 60) / 60) * (e - 62 - wild) / 70); return k > 0 ? 34 * k * k : 0; };
  // Away from the trail the ground is only scenery: forest rising on the left, falling away to the valley on the right.
  const city = course.city, urban = city || course.street, sunk = city?.sunk || course.sunk || (() => 0), ground = (s, x) => { if (urban) return course.height(s, x) - sunk(s, x); const e = Math.abs(x) - course.half(s) - 6; if (decor.see && s > course.finish - 60) return course.height(s, x) - edge(s, e);
    if (e <= 0 || course.real) return course.height(s, x) - sunk(s, x);
    const rim = course.height(s, Math.sign(x) * (course.half(s) + 6)), k = ease(e / 14); return rim + k * (x > 0 ? .17 : -.12) * e + (fbm(s / 26, x / 26 + 40) - .47) * 5 * k; };
  /* Floodlights: one row of poles down the side away from the lift. `lit` is how much of their light reaches a spot, 0 to 1, and `glow`
     the colour it gives: warm white under a lamp, deep blue where only the sky lights the snow. */
  const mist = gloom === 'mist', GAP = 38, lamps = []; if (decor.night) for (let s = -8; s < course.finish + 100; s += GAP) lamps.push({ s, x: course.half(s) + 4.4 });
  // Beside a big mound the crew stands one more lamp, low, so whoever rides over it is black against the light.
  const lows = lamps.length && !urban ? course.features.filter(f => f.lamp).map(f => Array.isArray(f.lamp) ? { s: f.s + f.lamp[0], x: f.x + f.lamp[1], up: f.lamp[2] } : { s: f.s + f.r - 1, x: f.x + f.r + 2.5, up: 1.6 + f.h }) : [];
  const lit = (s, x) => { let sum = 0; const w = course.half(s) + 7, i = Math.floor((s + 8) / GAP); for (let k = Math.max(0, i - 2); k < Math.min(lamps.length, i + 4); k++) { const a = (s - lamps[k].s) / (mist ? 10 : 14), b = (x - w * .2) / w; sum += 1 / (1 + a * a + 1.1 * b * b) ** 2; } for (const l of lows) sum += .8 / (1 + ((s - l.s) ** 2 + (x - l.x) ** 2) / 45) ** 2; return 1 - Math.exp(-(mist ? 1.7 : 2.2) * sum); };
  const glow = (s, x) => { const l = lit(s, x); return mist ? [.016 + .60 * l ** 1.7, .024 + .635 * l ** 1.64, .038 + .67 * l ** 1.56] : [.05 + .93 * l, .085 + .895 * l, .18 + .79 * l]; };
  const out = [.7, 1.4, 2.1, 2.8, 3.5, 4.2, 4.9, 6, 8, 11, 15, 22, 31, 44, 64, 95, 150];
  const lips = course.features.filter(f => f.lip).map(f => f.s + f.lip), edges = course.features.filter(f => f.lip && f.kind === 'jump').map(f => ({ a: f.s + 1, b: f.s + f.lip + .5, xs: [f.width / 2, f.width / 2 + .25 + f.h * .55].flatMap(w => [f.x - w, f.x + w]) }));
  const chunk = (...o) => { const work = bits(...o); for (;;) { const r = work.next(); if (r.done) return r.value; } };
  // The same, some rows at a time, so that a stretch of hill far ahead is made while you ride without a frame ever waiting for all of it.
  function* bits(a, b, step, dx) {
    const rows = []; for (let s = a; s < b - .01; s += step) rows.push(s); rows.push(b);
    if (step < 1) for (const l of lips) if (l > a && l < b) rows.push(l, l + .03); rows.sort((p, q) => p - q);
    // A halfpipe gets its own columns, spread evenly along the snow, because its walls are nearly upright.
    const pipe = course.pipes.find(f => f.s < b && f.s + f.end > a), n = pipe ? step < 1 ? 120 : 64 : Math.ceil((city?.seams ? Math.max(38, course.half(a)) : 38) / dx) * 2, W = n + 1 + out.length * 2, pos = [], uv = [], col = [], soft = [], trail = [], off = [];
    for (let j = 0; j < rows.length; j++) { const s = rows[j]; if (j % 6 === 5) yield; const h = course.half(s) + 1.2, cx = course.centre(s), xs = pipe ? pipe.columns(n, h).map(x => x + pipe.x) : Array.from({ length: n + 1 }, (_, k) => -h + 2 * h * k / n);
      // The mesh follows the cut edges of a takeoff, so they are drawn as clean lines and not as steps.
      if (step < 1 && !pipe) for (const e of edges) if (s > e.a && s < e.b) for (const x of e.xs) { const k = Math.round((x + h) / 2 / h * n); if (k > 0 && k < n) xs[k] = x; }
      // Beside a city wall the snow ends on one side and starts again lower down on the other.
      if (city) for (const at of city.seams ? city.seams(s) : [WAY]) { const k = Math.floor((at + h) / 2 / h * n); xs[k] = at - .01; xs[k + 1] = at + .01; }
      let along = 0, was = 0, under = 0; for (let i = 0; i < W; i++) {
      const k = i - out.length, x = k < 0 ? -h - out[-k - 1] : k > n ? h + out[k - n - 1] : xs[k], deep = course.snow(s, x), y = ground(s, x) + cover(deep, s, x) + (Math.abs(x) > h + 7 ? (noise(s * .8, x * .8) - .5) * .22 : 0);
      soft.push(pipe && k >= 0 && k <= n ? 0 : deep || -(course.ice?.(s, x) || 0)); // below nothing: ice
      pos.push(cx + x, y, s); const wide = pipe && i ? x - pos[pos.length - 6] + cx : 0; if (pipe) { along += i ? Math.hypot(wide, y - was) : x; was = y; } uv.push((pipe ? along : x) / 2.4, s / 2.4);
      // Groomer passes leave a faint seam every five metres, and riders scrape the takeoffs a little bluer.
      const seam = Math.abs(((x + 2.5) / 5 % 1 + 1) % 1 - .5) > .485 ? .95 : 1, worn = 1 - .05 * noise(s * .33, x * .5), rise = wide > 0 && x * x < 400 ? Math.abs(y - under) / wide : 0, cut = rise > .06 ? 1 - .2 * Math.min(1, rise / 1.6) - .13 * noise(along * 1.9, s * .015 + 5) * Math.min(1, rise * 2) : 1, v = cut * (k < 0 || k > n ? .985 : seam * worn); under = y; if (decor.night) { const c = glow(s, x); col.push(v * c[0], v * c[1], v * c[2]); } else if (hall) { const k = v * hall.pool(s, x); col.push(k * .975 * (.6 + .4 * cut), k * .985, k); } else { const k = city?.shade ? v * city.shade(s, x) : v; col.push(k * .975 * (.6 + .4 * cut), k * .988 * (.8 + .2 * cut), k); }
      if (j && i) { const q = j * W + i; (k > 0 && k <= n && course.snow(s - step / 2, pipe && i ? x - wide / 2 : x - dx / 2) < .32 ? trail : off).push(q - W - 1, q - 1, q - W, q - W, q - 1, q); }
    } } yield;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('soft', new THREE.Float32BufferAttribute(soft, 1)); g.setIndex([...trail, ...off]); g.addGroup(0, trail.length, 0); g.addGroup(trail.length, off.length, 1); g.computeVertexNormals(); g.grid = { rows, W };
    const m = new THREE.Mesh(g, snowMaterials()); m.receiveShadow = true; m.renderOrder = 2; return m; // after everything else: see powder.js
  }
  const LONG = 40, chunks = []; for (let a = -40; a < END; a += LONG) chunks.push({ a, fine: null, coarse: null });

  /* forest */
  const stands = []; if(!decor.indoor && !urban)for (let a = -40; a < END; a += 80) { const list = []; for (let i = 0; i < (decor.laden ? 260 : 190); i++) { const s = a + R() * 80, side = R() < .5 ? -1 : 1, e = 3.6 + 64 * R() ** 1.7, x = side * (course.half(s) + e);
      if ((x < 0 && Math.abs(e - 9.5) < 4.5) || s < 14 && s > -14 && e < 16 || s > course.finish - 26 && e < 44 || noise(s / 19, x / 19) < .27) continue; list.push({ x: course.centre(s) + x, y: ground(s, x) - .25, z: s, k: (.8 + 1.15 * R() ** 1.3 * (.55 + .45 * ease(e / 14))) * (decor.laden ? 1.18 : 1), w: decor.laden ? .8 + .2 * hash(s, x) : 1, a: R() * 3, c: decor.night && glow(s, x) }); } makeFirs(list, all, true, decor.laden, RICH.leafless); stands.push(list); }
  if (decor.see) { const list = []; for (let i = 0; i < 900; i++) { const s = course.finish - 40 + R() * (END - course.finish + 36), x = (R() * 2 - 1) * (course.half(s) + 150), e = Math.abs(x) - course.half(s);
      if (s < course.finish + 116 && e < 48) continue; list.push({ x: course.centre(s) + x, y: ground(s, x) - .25, z: s, k: .9 + 1.1 * R(), a: R() * 3, c: decor.night && glow(s, x) }); } makeFirs(list, all, true, decor.laden, RICH.leafless); }

  const box = (w, h, d, m, x, y, z, parent = all) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; parent.add(b); return b; };
  const rod = (r, h, m, x, y, z, parent = all) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 10), m); b.position.set(x, y, z); b.castShadow = true; parent.add(b); return b; };
  const place = (s, x, y = ground(s, x)) => { const g = new THREE.Group(); g.position.copy(world(s, x, y)); g.rotation.y = Math.atan(course.bend(s)); all.add(g); return g; };
  const board = (text, w, h, back, ink, sub) => { const [cv, x] = canvas(512, Math.round(512 * h / w)), H = cv.height; x.fillStyle = back; x.fillRect(0, 0, 512, H); x.fillStyle = ink; x.textAlign = 'center'; x.textBaseline = 'middle'; let z = H * (sub ? .46 : .62); do x.font = `700 ${z}px Saira, system-ui, sans-serif`; while (x.measureText(text).width > 470 && (z -= 4)); x.fillText(text, 256, H * (sub ? .38 : .53)); if (sub) { x.font = `600 ${H * .2}px system-ui, sans-serif`; x.fillText(sub, 256, H * .76); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide, ...(decor.night ? { emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .3 } : {}) })); };

  const hall = decor.indoor ? makeHall({ course, all, ground, board, M, R }) : null, town_ = decor.hollow ? makeTown({ course, all, M, R, board, dark: decor.night }) : decor.newyork ? makeNewYork({ course, all, M, R, board, dark: decor.night }) : urban ? makeCity({ course, all, M, R, board, dark: decor.night, ...(city ? {} : { plan: { finish: course.finish, crossings: [], stairs: [], ways: [], blocks: [], spots: [], lips: [], packed: true } }) }) : null;
  if (course.street) { const g = new THREE.Group(); drawDressing(decor.dress || dressing({ length: course.length, width: course.half(100) * 2, finish: course.finish }), world, (s, x) => ground(s, x), g, { glow: decor.night ? 1 : .35, title: 'STREET JAM' }); all.add(fuse(g)); }

  /* lift: towers and chairs up the left side */
  const liftX = s => hall ? decor.hall.lift : -(course.half(s) + 9.5), cable = [], towers = []; if (urban) towers.push(V(0, -90, 0), V(0, -90, 1)); /* no lift in town */ else if (hall) for (let s = decor.hall.quad.from; s <= decor.hall.quad.to; s += 11) towers.push(V(liftX(s), course.base(s) + CABLE, s)); else for (let s = 6; s <= course.finish + 14; s += 56) { const g = place(s, liftX(s)); rod(.2, 9.4, steel, 0, 4.5, 0, g); const pad = rod(.34, 1.9, M('#f06a1f'), 0, .95, 0, g); pad.receiveShadow = true; box(4.6, .24, .34, steel, 0, 9.2, 0, g); towers.push(world(s, liftX(s), ground(s, liftX(s)) + 9.3)); }
  // The cable comes down to the wheel in the village.
  const foot = !hall && villageOf(course)?.bases[0].pieces.find(p => p.kind === 'lift'); if (foot) towers.push(world(foot.s - 1.5, foot.x, ground(foot.s, foot.x) + 3.75));
  const path = new THREE.CatmullRomCurve3(towers), wire = (o) => { const p = path.getPoints(towers.length * 6).map(v => V(v.x + o, v.y, v.z)); return new THREE.Line(new THREE.BufferGeometry().setFromPoints(p), new THREE.LineBasicMaterial({ color: '#26303f' })); }; all.add(wire(2.1), wire(-2.1));
  const seats = Math.round(path.getLength() / 15), chairParts = (hall ? quadParts(M) : [[new THREE.BoxGeometry(.07, 2, .07).translate(0, -1, 0), steel], [new THREE.BoxGeometry(1.7, .1, .5).translate(0, -2.05, 0), dark], [new THREE.BoxGeometry(1.7, .55, .08).translate(0, -1.75, .26), M('#c8372a')]]).map(([g, m, busy]) => { const x = new THREE.InstancedMesh(g, m, busy ? seats : seats * 2), c = new THREE.Color(); x.frustumCulled = false; x.busy = busy; if (busy) for (let i = 0; i < seats; i++) x.setColorAt(i, m.color.r > .9 ? c.set(['#d6452f', '#1d5fb8', '#efb52b', '#2f9a72', '#e8ebee'][i * 3 % 5]) : c.set('#ffffff')); all.add(x); return x; }), dummy = new THREE.Object3D(), spot = V();
  const lut = path.getSpacedPoints(400), along = u => { const f = clamp(u, 0, .9999) * 400, i = f | 0; return spot.copy(lut[i]).lerp(lut[i + 1], f - i); };

  /* floodlights: a pole, a bank of lamps tipped at the trail, and a soft halo that shows through the dark from far off */
  if (lamps.length && !urban) all.add(floodlights([...lamps, ...lows].map(l => ({ p: world(l.s, l.x, ground(l.s, l.x) - (l.up ? HIGH_UP - l.up : 0)), way: Math.atan(course.bend(l.s)), low: l.up })), undefined, mist));
  // The way to the lamps from where you are, the nearest counting most. It never drops so low that shadows run off the trail.
  const near = V(), lamp = (s, x) => { if (!lamps.length) return null; let along = 0, all = 0; const i = Math.floor((s + 8) / GAP); for (let k = Math.max(0, i - 1); k < Math.min(lamps.length, i + 3); k++) { const d = lamps[k].s - s, w = 1 / (60 + d * d) ** 2; along += d * w; all += w; }
    return near.set(.62, mist ? .56 : .74, clamp(all ? along / all / 34 : 0, -.4, .4)).normalize(); };

  /* park features */
  const ribbon = (pts, w, m) => { const p = [], q = []; pts.forEach(([a, b], i) => { p.push(a.x, a.y + .018, a.z, b.x, b.y + .018, b.z); if (i) { const k = i * 2; q.push(k - 2, k, k - 1, k - 1, k, k + 1); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(q); g.computeVertexNormals(); const x = new THREE.Mesh(g, m); x.receiveShadow = true; all.add(x); };
  const props = new THREE.Group(), fence = [], flags = [], legs = [], leg = (a, b, w, d) => legs.push([a, b, w, d]);
  const dye = M('#3f7fe0', { side: THREE.DoubleSide, transparent: true, opacity: .62 });
  for (const f of course.features) {
    const on = (s, x) => world(s, f.x + x, course.height(s, f.x + x));
    if (f.wild) continue;
    if (f.kind === 'jump') { // blue dye marks the lip and the landing, the way park crews do it
      const w = f.width / 2 - .1, L = f.s + f.lip - .02; ribbon([0, 1, 2, 3, 4, 5, 6].map(i => [on(L - .16, -w + w * i / 3), on(L, -w + w * i / 3)]), 0, dye);
      for (const side of [-w, w]) ribbon(Array.from({ length: 12 }, (_, i) => { const s = f.s + f.lip * (.3 + .69 * i / 11); return [on(s, side - .06), on(s, side + .06)]; }), 0, dye);
      const K = f.s + f.knuckle; ribbon([0, 1, 2, 3, 4, 5, 6].map(i => [on(K - .12, -w + w * i / 3), on(K + .12, -w + w * i / 3)]), 0, dye);
      const sign = place(f.s - 3, f.x + (f.x > 6 ? -1 : 1) * (w + 2.1)); rod(.035, 1.5, steel, 0, .75, 0, sign); const b = board(f.size, .8, .8, '#f28a1c', '#111a2c'); b.position.set(0, 1.55, 0); b.rotation.y = Math.PI; sign.add(b);
    }
    if (f.kind === 'jump') for (let d = 5; d < f.land * .55; d += 5) { const s = f.s + f.knuckle + d, w = f.width / 2 + .4; ribbon([0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => [on(s - .07, -w + w * i / 4), on(s + .07, -w + w * i / 4)]), 0, dye); } // every five metres down the landing, to judge your height by
    if (f.kind === 'knuckle') { // a broken line where it starts to round over, and one low down where the landing runs out
      const w = f.width / 2 - .5; for (const [d, n] of [[f.lip, 9], [f.end - 9, 5]]) for (let i = 0; i < n; i++) { const a = -w + 2 * w * i / n + .15, b = -w + 2 * w * (i + 1) / n - .35; ribbon([0, 1, 2].map(k => { const x = a + (b - a) * k / 2; return [on(f.s + d - .1, x), on(f.s + d + .1, x)]; }), 0, dye); }
    }
    if (f.kind === 'pipe') for (const side of [-1, 1]) { // the blue line that shows a rider where the lip is, and a fence back on the deck
      const lip = Array.from({ length: Math.round(f.end / 2) - 7 }, (_, i) => f.s + 9 + i * 2);
      ribbon(lip.map(s => [on(s, side * (f.half + .04)), on(s, side * (f.half + .26))]), 0, dye);
      ribbon(lip.map(s => { const y = course.height(s, f.x + side * (f.half + .04)); return [world(s, f.x + side * (f.half - .02), y), world(s, f.x + side * (f.half - .06), y - .17)]; }), 0, dye);
      for (let s = f.s + 16; s < f.s + f.end - 12; s += 4) fence.push([s, f.x + side * (f.half + 3)]);
    }
    if (f.kind === 'mound' || f.kind === 'spine') { const w = f.width * .34, n = 12; for (const d of f.kind === 'mound' ? [.3, .5] : [.06, .3, .55, .8]) ribbon(Array.from({ length: n + 1 }, (_, i) => { const x = -w + 2 * w * i / n, s = f.s + f.end * d + (f.kind === 'mound' ? x * x / f.end * .9 : 0); return [on(s - .09, x), on(s + .09, x)]; }), 0, dye); } // lines of dye over it, so a white bump shows on white snow
    if (!decor.indoor && !urban && f.kind !== 'pipe' && f.kind !== 'roller' && f.kind !== 'banks' && f.kind !== 'stand' && f.kind !== 'tower' && !f.gap) flags.push(...gate(f).map(([d, x]) => on(f.s + d, x)));
    const draw = { wall: drawWall, stand: drawStand, tower: drawTower }[f.kind]; if (draw) draw(f, world, (s, x) => course.height(s, x), props, course.features.indexOf(f));
    if (f.kind === 'rail') drawRail(f, (d, x, y) => world(f.s + d, f.x + x, y), d => course.railY(f, f.s + d), (d, x) => course.height(f.s + d, f.x + x), leg, props, decor.firstLight);
    if (f.kind === 'rail' && f.bank) drawBank(f, (d, x, y) => world(f.s + d, f.x + x, y), d => course.railY(f, f.s + d), (d, x) => course.height(f.s + d, f.x + x), (d, x) => decor.night ? glow(f.s + d, f.x + x) : [.975, .988, 1], snowMaterials()[1], all);
  }
  drawLegs(legs, all); drawFlags(flags, all); all.add(fuse(props));
  if (!decor.indoor && !urban) { // tall printed flags: by the start, by the finish, and across from the sign of every other jump
    const spots = [], put = (s, x) => { const p = world(s, x, ground(s, x)); spots.push({ x: p.x, y: p.y, z: p.z, way: Math.atan(course.bend(s)) + .12 * (spots.length % 3 - 1), art: [0, 2, 1, 4, 0, 5, 1, 3][spots.length % 8] }); };
    for (const k of [-1, 1]) { put(5, k * (course.half(5) - 1.2)); put(course.finish - 1.5, k * 11.4); put(course.finish - 1.5, k * 13.2); }
    course.features.filter(f => f.kind === 'jump' && !f.wild).forEach((f, i) => { if (i % 2) return; const s = f.s - 2, x = f.x + (f.x > 6 ? 1 : -1) * (f.width / 2 + 2); if (Math.abs(x) < course.half(s) + 3 && !course.features.some(o => o !== f && s > o.s - 14 && s < o.s + (o.end || 0) + 6 && Math.abs(x - o.x) < (o.width || o.w) / 2 + 2)) put(s, x); });
    feathers(spots, all, decor.firstLight);
  }
  drawStairs(course, all, M);
  if (course.walls) drawWalls(course, all, decor.night && glow);
  if (course.trees) makeFirs(course.trees.map(t => ({ x: course.centre(t.s) + t.x, y: course.height(t.s, t.x) - .25, z: t.s, k: t.k, a: t.a, c: decor.night && glow(t.s, t.x) })), all, true, decor.laden, RICH.leafless);

  /* resort: start hut, signs, snow guns, fences, finish arch, lodge */
  const house = (g, w, h, d, wall, roof = '#39424f') => { box(w, h, d, wall, 0, h / 2, 0, g); const sh = new THREE.Shape([new THREE.Vector2(-w / 2 - .7, 0), new THREE.Vector2(0, w * .3), new THREE.Vector2(w / 2 + .7, 0)]), r = (t, m, y) => { const e = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: d + 1.4, bevelEnabled: false }), m); e.scale.y = t; e.position.set(0, h + y, -d / 2 - .7); e.castShadow = true; g.add(e); }; r(1, M(roof), 0); r(1.02, snowCap, .22); };
  if(!decor.indoor && !urban){ const g = place(-9, 9); house(g, 6, 3, 5, wood); for (const x of [-1.6, 1.6]) box(1.1, 1.1, .1, M('#ffd98a', { emissive: '#ffb84d', emissiveIntensity: decor.night ? 1.5 : .45 }), x, 1.7, 2.55, g); const b = board(decor.title, 5, .8, '#173a8f', '#ffffff'); b.position.set(0, 3.1, 2.6); g.add(b); }
  const sign = (s, x, text, sub, back) => { const g = place(s, x); for (const k of [-.9, .9]) rod(.05, 2.2, wood, k, 1.1, 0, g); const b = board(text, 2.2, 1, back, '#ffffff', sub); b.position.set(0, 1.9, -.07); b.rotation.y = Math.PI; g.add(b); box(2.3, 1.1, .08, wood, 0, 1.9, 0, g); };
for (const o of decor.signs) sign(...o);
  for (const s of decor.guns) { const g = place(s, course.half(s) + 3.2); rod(.07, 2.6, M('#e9b91c'), 0, 1.3, 0, g); const b = rod(.42, .95, M('#e4e8ee'), 0, 2.8, 0, g); b.rotation.set(1.2, 0, .5); }
  for (const f of course.features) if (f.solid && !f.look) for (const side of [-1, 1]) { const p = [], q = [], n = Math.ceil(f.off - f.on); for (let i = 0; i <= n; i++) { const s = f.s + mix(f.on, f.off, i / n), x = f.x + (f.side?.(s - f.s) || 0) + side * (f.w / 2 + .01), top = course.railY(f, s) - .05; p.push(...world(s, x, top).toArray(), ...world(s, x, Math.min(top, course.height(s, x)) - .25).toArray()); if (i) { const k = i * 2; q.push(k - 2, k, k - 1, k - 1, k, k + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(q); g.computeVertexNormals(); const m = new THREE.Mesh(g, M(f.colour, { side: THREE.DoubleSide, shininess: 60 })); m.castShadow = m.receiveShadow = true; all.add(m); }
  // Poles down both edges with a disc in the color of the trail, so you can see where it runs. Trails without a map get orange ones.
  if (!decor.indoor && !urban) {
    const legs = course.legs?.length ? course.legs : [{ id: course.id || '', s: 0 }], list = [];
    for (let s = 30; s < course.finish - 12; s += 36) for (const k of [-1, 1]) { const x = k * (course.half(s) + .9); if (decor.nets.some(([a, b, side]) => side === k && s > a - 6 && s < b + 6)) continue; list.push({ p: world(s, x, course.height(s, x)), way: course.turned?.(s) || 0, level: levelOf(legs.findLast(l => l.s <= s)?.id) }); }
    all.add(trailPoles(list));
  }
  const poles = [], netA = []; if (hall) for (const [a, b, x] of decor.hall.nets) for (let s = a; s <= b; s += 4) { poles.push(world(s, x, ground(s, x) + .6)); if (s + 4 <= b) netA.push([world(s, x, ground(s, x) + .2), world(s + 4, x, ground(s + 4, x) + .2)]); } for (const [a, b, side] of decor.nets) for (let s = a; s < b; s += 4) { const x = side * (course.half(s) + 1.6); poles.push(world(s, x, ground(s, x) + .6)); if (s + 4 < b) { const x2 = side * (course.half(s + 4) + 1.6); netA.push([world(s, x, ground(s, x) + .25), world(s + 4, x2, ground(s + 4, x2) + .25)]); } }
  fence.forEach(([s, x], i) => { const y = course.height(s, x), next = fence[i + 1]; poles.push(world(s, x, y + .6)); if (next && next[1] === x) netA.push([world(s, x, y + .25), world(next[0], x, course.height(next[0], x) + .25)]); });
  { const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(.03, .03, 1.5, 6), M(hall ? '#1d2126' : '#d6371f'), poles.length); poles.forEach((p, i) => { dummy.position.copy(p); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); }); m.computeBoundingSphere(); all.add(m);
    const [cv, x] = canvas(64, 64); x.strokeStyle = hall ? '#15181c' : '#f0641e'; x.lineWidth = hall ? 6 : 5; for (let i = -64; i < 128; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 64, 64); x.moveTo(i + 64, 0); x.lineTo(i, 64); x.stroke(); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; const p = [], u = [], q = []; netA.forEach(([a, b], i) => { p.push(a.x, a.y, a.z, b.x, b.y, b.z, b.x, b.y + .95, b.z, a.x, a.y + .95, a.z); u.push(0, 0, 5, 0, 5, 1, 0, 1); q.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(q); all.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .2, side: THREE.DoubleSide }))); }
  if (!hall) { const s = course.finish, g = place(s, 0); for (const x of [-9, 9]) box(1, 6.4, 1, M('#d6371f'), x, 3, 0, g); const b = board('FINISH', 19, 1.9, '#d6371f', '#ffffff'); b.position.set(0, 6.1, -.55); b.rotation.y = Math.PI; g.add(b); box(19, 1.9, .9, M('#d6371f'), 0, 6.1, 0, g); }
  const town = makeVillages(villageOf(course), { ground: (s, x) => ground(s, x) + cover(course.snow(s, x), s, x), centre: course.centre, dark: !!decor.night }); all.add(town.group);

  let clock = 0;
  // `now` when it is about to be seen: then it can't wait. Otherwise a few milliseconds of work a frame, on one stretch at a time.
  const make = (c, kind, now, until) => {
    const size = kind === 'fine' ? [.5, .7] : [2.5, 3.2];
    if (now) { c[kind] = add(c.work?.kind === kind ? finish(c.work.it) : chunk(c.a, c.a + LONG, ...size)); c.work = null; return; }
    if (c.work?.kind !== kind) c.work = { kind, it: bits(c.a, c.a + LONG, ...size) };
    while (performance.now() < until) { const r = c.work.it.next(); if (r.done) { c[kind] = add(r.value); c.work = null; return; } }
  }, finish = it => { for (;;) { const r = it.next(); if (r.done) return r.value; } };
  return { group: all, ground: top, drawn, tint: decor.night ? glow : null, see, mist, night: decor.night ? decor.laden ? 2 : 1 : 0, north: !!decor.laden, hall: !!hall, lamp, dispose() { all.removeFromParent();
    hall?.dispose(); town_?.dispose(); town.dispose(); all.traverse(o => { o.geometry?.dispose(); o.isInstancedMesh && o.dispose(); }); }, build(from, to, rough) { if (!rough) town.update(from + 60, 0); for (const c of chunks) if (c.a < to && c.a + LONG > from) { if (!rough) c.fine ||= add(chunk(c.a, c.a + LONG, .5, .7)); c.coarse ||= add(chunk(c.a, c.a + LONG, 2.5, 3.2)); } },
    // `back` is how far up the hill behind you the snow has to be there. Only a camera looking back up needs more than a little.
    update(s, dt, back = LONG + 60) {
      clock += dt; town.update(s, 0, dt, 2); let budget = 2, busy = false; const until = performance.now() + 3; // make new snow a little at a time so nothing stutters
      for (const c of chunks) { const d = c.a - s, near = d > -LONG - 40 && d < 90, seen = d > -back && d < Math.min(900, see + 140);
        
        const soon = d < 260, want = seen && !c.coarse ? 'coarse' : (near || d > 0 && d < 170) && !c.fine ? 'fine' : null;
        // What is close and missing is made at once. The first pictures of a run have all of it to do, and then nothing moves yet.
        if (want === 'coarse' && soon && budget-- > 0) { make(c, 'coarse', true); if (near && !c.fine && budget-- > 0) make(c, 'fine', true); }
        else if (want === 'fine' && near && budget-- > 0) make(c, 'fine', true);
        else if (want && !near && !(want === 'coarse' && soon) && !busy) { busy = true; make(c, want, false, until); }
        if (c.fine) c.fine.visible = near; if (c.coarse) c.coarse.visible = seen && !(near && c.fine); }
      for (let i = 0; i < seats * 2; i++) { const up = i < seats, u = ((i % seats) / seats + (up ? -1 : 1) * clock * .0021 + 9) % 1, p = along(u); dummy.position.set(p.x + (up ? 2.1 : -2.1), p.y, p.z); dummy.rotation.set(0, up ? 0 : Math.PI, 0); dummy.scale.setScalar(1); chairParts.forEach(m => { if (m.busy && !up) return; if (m.busy && i % 3 === 1) dummy.scale.setScalar(0); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); }); }
      chairParts.forEach(m => m.instanceMatrix.needsUpdate = true);
    } };
  function add(m) { all.add(m); return m; }
}
