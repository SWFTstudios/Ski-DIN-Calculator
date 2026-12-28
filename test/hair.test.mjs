// Every haircut, bare-headed, in a soft hat and in a helmet: it can be drawn, stays out of the eyes and is light enough for a phone.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { createRequire } from 'node:module';
import { unpackFace, skullOf } from '../public/face.js'; import { CUTS, FUR, LOCKS, hairdo } from '../public/hair.js'; import { makeRider } from '../public/rider.js'; import { makeHead, LOOK } from '../public/kit.js';
const W = createRequire(import.meta.url)('../public/wardrobe.js'), b = fs.readFileSync(new URL('../public/cloth/face.cloth', import.meta.url)); unpackFace(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
const H = 1.8, styles = Object.keys(W.SLOTS.style.items), pieces = d => [...(d.still ? [d.still] : []), ...d.loose.flatMap(p => p.parts.map(([g]) => g))], each = (g, f) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) f(p.getX(i) / H, p.getY(i) / H, p.getZ(i) / H); };
const src = f => fs.readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');

test('every cut in the wardrobe can be made, is in the Hair section and has a name in each language', () => {
  assert.deepEqual([...styles].sort(), Object.keys(CUTS).sort()); const hub = src('hub.js'), groups = hub.slice(hub.indexOf('const CUTS = '), hub.indexOf('const pair = '));
  for (const s of styles) { const [fur, locks] = CUTS[s]; assert.ok(FUR[fur], s); if (locks) assert.ok(LOCKS[locks], s); assert.equal(groups.split(`'${s}'`).length, 2, s); for (const l of ['de', 'fr', 'es', 'ja']) assert.ok(src(`lang-${l}.js`).includes(`'${W.SLOTS.style.items[s]}':`), l + ' ' + s); }
});
test('no cut hangs in the eyes, has a broken corner or is too heavy', () => {
  for (const style of styles) for (const head of ['one', 'five']) for (const hatted of [0, 1, 2]) for (const cut of ['hoodie', 'flannel']) { const d = hairdo(H, { style, head, cut, hat: ['none', 'beanie', 'helmet'][hatted], wisps: true }, { hatted }); let n = 0, bad = 0;
    for (const g of pieces(d)) { n += g.index.count / 3; each(g, (x, y, z) => { if (!Number.isFinite(x + y + z)) assert.fail(`${style} has a broken corner`); if (Math.abs(x) < .04 && y > -.02 && y < .022 && z > .055) bad++; }); }
    assert.equal(bad, 0, `${style} ${head} ${hatted}`); assert.ok(n < 42000, `${style} ${n}`); }
});
test('under a helmet nothing comes out through the shell, and tucked in nothing shows', () => {
  for (const style of styles) { const d = hairdo(H, { style, head: 'one', cut: 'hoodie', hat: 'helmet' }, { hatted: 2 }); for (const g of pieces(d)) each(g, (x, y, z) => assert.ok(y < .03, `${style} ${[x, y, z]}`));
    assert.equal(pieces(hairdo(H, { style, head: 'one', hat: 'helmet', tuck: true }, { hatted: 2 })).length, 0, style); }
  assert.equal(hairdo(H, { style: 'crop', head: 'one', hat: 'helmet', tuck: true, wisps: true }, { hatted: 2 }).loose.length, 2, 'the two strands can still hang out');
});
test('a fade gets shorter and thinner toward the neck', () => { for (const s of ['fade', 'skinfade']) for (const a of [1.5, 2.4, 3.1]) { let was = [0, 0]; for (let y = -.06; y <= .07; y += .01) { const now = FUR[s].at(a, y); assert.ok(now[0] >= was[0] - 1e-9 && now[1] >= was[1] - 1e-9, `${s} ${a} ${y}`); was = now; } assert.ok(was[0] > .95); } assert.ok(FUR.skinfade.at(1.6, .0)[0] < FUR.fade.at(1.6, .0)[0]); });
test('locks lie on the head and not inside it', () => { const skull = skullOf('one'); for (const style of ['long', 'braids', 'pony', 'cornrows', 'spacebuns', 'slick']) { let deep = 0, all = 0; for (const g of pieces(hairdo(H, { style, head: 'one', cut: 'hoodie', hat: 'none' }, { hatted: 0 }))) each(g, (x, y, z) => { if (y < .03) return; const v = [x, y - .012, z + .008], r = Math.hypot(...v); all++; if (r < skull(v.map(k => k / r)) - .012) deep++; }); assert.ok(deep / all < .01, `${style} ${deep}/${all}`); } });
test('losing a soft hat shows the whole cut, and losing a helmet never happens', () => { const r = makeRider({ hat: 'beanie', style: 'mohawk', hair: '#4fb84a' }), top = () => { let m = 0; r.head.children.forEach(c => { if (c.isMesh && c.visible && c.layers.mask && !c.geometry.attributes.wear && c.geometry.attributes.position) each(c.geometry, (x, y) => { m = Math.max(m, y * H / (r.H || H)); }); }); return m; }; const before = top(); r.strip(128); assert.ok(top() > before, `${before} ${top()}`); });
test('no hat: no lid, and the head is whole', () => { const r = makeRider({ hat: 'none', style: 'fade' }); assert.ok(r.head); const h = makeHead(H, { ...LOOK, hat: 'none', style: 'fade' }, true); assert.ok(h.who.hair && h.who.skin); });
test('saved hair is checked like the rest', () => { assert.deepEqual(W.clean({ style: 'fade', hair: '#e8447a', wisps: true, tuck: 1 }), { style: 'fade', hair: '#e8447a', wisps: true }); assert.deepEqual(W.clean({ style: 'nope', hair: 'red' }), {}); });
test('long hair waits under a paper bag and comes out when the bag is knocked off', () => { const r = makeRider({ hat: 'bag', style: 'long' }), loose = () => { let n = 0; r.root.traverse(m => { if (m.isSkinnedMesh && m.layers.mask === 0) n++; }); return n; }; const hidden = loose(); assert.ok(hidden > 0); r.strip(128); assert.equal(loose(), hidden - 1); r.strip(0); assert.equal(loose(), hidden); });
