import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { STUFF, SCANNED, patches, useScans } from '../public/stuff.js';
const N = 256, F = JSON.parse(fs.readFileSync(new URL('../tools/fabric/fabrics.json', import.meta.url))).fabrics;
test('every scanned layer has a fabric, its own place in the stack and a source', () => {
  const depth = patches().image.depth, used = SCANNED.map(k => STUFF[k][0]); assert.equal(new Set(used).size, SCANNED.length); assert.ok(Math.max(...Object.values(STUFF).map(s => s[0])) < depth);
  assert.deepEqual(F.filter(f => f.game).map(f => f.game[0]).sort(), [...SCANNED].sort()); for (const f of F) assert.match(f.scan, /^[a-z0-9_]+$/);
});
test('the picture file is the size the game expects', () => { const b = fs.readFileSync(new URL('../public/fabrics.webp', import.meta.url)); assert.equal(b.toString('latin1', 8, 12), 'WEBP'); assert.equal(b.readUInt16LE(26) & 16383, N * SCANNED.length); assert.equal(b.readUInt16LE(28) & 16383, N * 2); assert.ok(b.length < 300000); });
test('scans replace only the cloth layers', () => {
  const px = patches().image.data, S = N * N * 4, layer = k => px.slice(STUFF[k][0] * S, (STUFF[k][0] + 1) * S), metal = layer('metal'), before = layer('denim'); useScans(new Uint8Array(N * SCANNED.length * N * 2 * 4).fill(100));
  assert.deepEqual(layer('metal'), metal); assert.notDeepEqual(layer('denim'), before); assert.equal(layer('denim')[0], 128); assert.equal(layer('denim')[3], 100); assert.throws(() => useScans(new Uint8Array(4)));
});
