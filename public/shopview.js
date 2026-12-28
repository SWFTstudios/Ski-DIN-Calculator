/* What is for sale in Second Chair, as the real things: jackets on dummies, goggles and hats on heads, skis or boards on the wall. They are the same
   shapes your rider wears, so what you see is what you get. insideview.js draws the shelves round them, inside.js says where each one is, and
   shopping.js which one you are looking at. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { LOOK, graphic, makeHead, mirror, plank } from './kit.js';
import { build } from './shapes.js';
import { hat, soft } from './wear.js';
import { gear } from './stuff.js';
import { skinOf } from './face.js';
import { animateRide, spawn } from './freeride.js';
import { LOUNGE } from './lounge.js';
const pi = Math.PI, GOODS = () => typeof LODGE === 'undefined' ? null : LODGE, DUMMY = '#d9d3c7';
// The phones in the case and the clothes on the KIOSK rail that are only there to fill them up.
export const FREE = { phones: ['#3b4a6b', '#23262b', '#e9e4d8'], rail: ['#121214', '#e4e1da', '#3b6b92', '#121214', '#a8aba8', '#6e5034', '#f1efe9', '#6e1114', '#121214', '#c4b5a0', '#364679', '#e4e1da', '#313235', '#9a782e'] };

/* ---------- printed things ---------- */
// shopart.webp: the two signs, one above the other, and three posters under them.
const CELL = [[0, .75, 1, .25], [0, .5, 1, .25], [0, 0, 1 / 3, .5], [1 / 3, 0, 1 / 3, .5], [2 / 3, 0, 1 / 3, .5]]; let art = null;
export function ART(w, h, k) {
  if (!art) { art = new THREE.TextureLoader().load('/shopart.webp'); art.colorSpace = THREE.SRGBColorSpace; art.anisotropy = 4; }
  const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv, [a, b, c, d] = CELL[k]; for (let i = 0; i < 4; i++) uv.setXY(i, a + c * uv.getX(i), b + d * uv.getY(i));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: art })); m.sign = { dispose() {} }; return m; // the picture is shared, so it stays
}
// A price card. Its words come from lodge.js.
export function rackCard([slot, id]) {
  const o = GOODS()?.items[id], c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 256; c.height = 128; x.fillStyle = '#f7f2e4'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#e8743b'; x.fillRect(0, 0, 256, 14); x.fillStyle = '#231a14'; x.textAlign = 'center'; x.textBaseline = 'middle';
  let size = 30; do x.font = `600 ${size}px Archivo, system-ui, sans-serif`; while (x.measureText(o?.name || '').width > 236 && --size > 12); x.fillText(o?.name || '', 128, 42); x.font = '800 52px Archivo, system-ui, sans-serif'; x.fillText(o ? '$' + o.price : '', 128, 90);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(.2, .1), new THREE.MeshBasicMaterial({ map: t })); m.sign = t; return m;
}

/* ---------- the things themselves ---------- */
const wearOf = id => GOODS()?.items[id]?.wear || {}, PLAIN = { ...LOOK, skin: DUMMY, face: 'tube', mask: DUMMY, hat: 'helmet', helmet: '#3a4048', eyes: 'goggles', lens: '#39424f', frame: '#1c2026', strap: '#2b3038' };
function headWith(id, H = 1.75) {
  const C = { ...PLAIN, ...wearOf(id) }, made = makeHead(H, C, soft(C), true), over = hat(H, C), g = new THREE.Group(), paint = gear(), add = (geo, m) => { if (geo?.attributes?.position) { const x = new THREE.Mesh(geo, m); x.receiveShadow = true; g.add(x); } };
  if (over) { made.lid.dispose(); made.lid = over; for (const o of over.userData.loose || []) for (const [part, col] of o.parts) add(part, new THREE.MeshStandardMaterial({ color: col, roughness: .95 })); }
  add(made.face, paint); add(made.lid, paint); if (!soft(C)) add(made.pads, paint); add(made.frame, paint); add(made.tube, paint); if (made.lens.attributes.position) add(made.lens, mirror(C.lens)); if (made.who.skin) add(made.who.skin, skinOf(C)); return g;
}
function deckWith(id, board) {
  const C = { ...LOOK, ...wearOf(id) }, g = new THREE.Group(), len = board ? 1.55 : 1.72; for (const k of board ? [0] : [-1, 1]) { const m = new THREE.Mesh(board ? plank(build(null, true, len)) : plank(build({ nose: 118, waist: 90, tail: 112 }, false, len)), graphic(C, len, k > 0 ? 1 : 0, board)); m.rotation.x = -pi / 2; m.position.x = k * .075; m.receiveShadow = true; g.add(m); }
  const out = new THREE.Group(); g.rotation.y = pi; out.add(g); return out;
}
/* `make(look)` builds a rider and puts it in the picture, as for closeup.js. */
export function makeShopView({ make, cam }) {
  let now = null, todo = [], wait = 0, turn = 0; const to = new THREE.Vector3(), ahead = new THREE.Vector3();
  function dummy(r, course, piece, wear, high) {
    const own = make({ sport: 'ski', cm: 178, kg: 74, ...(typeof WARDROBE === 'undefined' ? {} : WARDROBE.dress({ ...WARDROBE.BASE, legs: 'plain', pants: '#4a4f57', hands: 'gloves', mitts: '#2a2d32', boots: '#2b2e33', skin: DUMMY, mask: DUMMY, hat: 'beanie', helmet: '#2b3038', eyes: 'none', ...wear })), poles: false, lite: 'face' });
    const [s, x] = r.outof(piece.x, piece.z), q = spawn(course, s, x), way = r.p.way + piece.turn - r.turned(s), y = r.y + r.S.floor + high, on = { __proto__: course, whole: course, height: () => y };
    Object.assign(q, LOUNGE, { foot: true, surface: 'snow', s, x, y, base: 0, turn: way, yaw: way, v: 0, haul: 0, board: own.board, sway: 0 }); own.equip(false); own.buckles?.(true); animateRide(q, own, on); own.rest(); own.head.visible = false; return { rider: own, node: own.root, way: own.root.rotation.y };
  }
  const drop = () => { if (!now) return; for (const o of now.things.values()) if (o.rider) { o.rider.root.removeFromParent(); o.rider.dispose?.(); } now = null; todo = []; };
  return {
    /* `r` is the room that is drawn (null for none), `held` the thing you look at, `board` whether you ride one. */
    update(r, course, dt, { held = null, board = false, phone = false } = {}) {
      if (!r?.store || !r.view?.group) { drop(); return; }
      if (now?.r !== r || now.group !== r.view.group) {
        drop(); now = { r, group: r.view.group, things: new Map() }; const place = (w, node, out = 0) => { node.position.set(...w.at); node.rotation.y = w.way; now.group.add(node); now.things.set(w, { node, way: w.way, at: w.at, out }); };
        for (const w of r.wares) { const piece = r.pieces[w.piece];
          if (w.slot === 'geyes' || w.slot === 'ghat') todo.push(() => place(w, headWith(w.id), .1)); else if (w.slot === 'gdeck') todo.push(() => place(w, deckWith(w.id, board), .45));
          else if (w.slot === 'gtop') todo.push(() => now.things.set(w, dummy(r, course, piece, wearOf(w.id), .12))); else if (w.slot === 'ktop') todo.push(() => now.things.set(w, dummy(r, course, { x: w.at[0], z: w.at[2], turn: w.way }, { ktop: 'hoodie-q-nets.1' }, 0))); }
      }
      if ((wait -= dt) <= 0 && todo.length) { todo.shift()(); wait = phone ? .25 : .12; }
      turn = held ? turn + dt * .55 : 0; cam.getWorldDirection(ahead);
      for (const [w, o] of now.things) {
        const on = w === held; o.k = (o.k || 0) + ((on ? 1 : 0) - (o.k || 0)) * Math.min(1, dt * 5); if (on) o.spin = turn; const k = o.k, spin = Math.sin((o.spin || 0) * 1.2) * (w.slot === 'gdeck' ? .9 : 1.25) * k; o.node.rotation.y = o.way + spin;
        if (o.at) o.node.position.set(o.at[0] + Math.sin(o.way) * o.out * k, o.at[1] + .05 * k, o.at[2] + Math.cos(o.way) * o.out * k);
        else { to.copy(o.node.position).sub(cam.position); const far = Math.hypot(to.x, to.z); o.node.visible = far < 16 && (far < 1.6 || (to.x * ahead.x + to.z * ahead.z) / (far * (Math.hypot(ahead.x, ahead.z) || 1)) > .1); } // behind you there is nothing to draw
      }
    },
    get room() { return now?.r || null; }, get left() { return todo.length; }, clear: drop
  };
}
