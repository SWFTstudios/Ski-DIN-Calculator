import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { SURFACES, KINDS, ROOMS } from '../public/scans.js';
const S = JSON.parse(fs.readFileSync(new URL('../tools/scans/scans.json', import.meta.url)));
const size = f => { const b = fs.readFileSync(new URL('../public/' + f, import.meta.url)); assert.equal(b.toString('latin1', 8, 12), 'WEBP');
  const kind = b.toString('latin1', 12, 16); return kind === 'VP8X' ? [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)] : kind === 'VP8 ' ? [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383] : [1 + (b.readUInt32LE(21) & 16383), 1 + (b.readUInt32LE(21) >> 14 & 16383)]; };
test('the game and the tool agree on the surfaces, their order and their scale', () => {
  assert.deepEqual(S.surfaces.map(s => s.kind), KINDS); for (const s of S.surfaces) { assert.equal(s.metres, SURFACES[s.kind]); assert.match(s.scan, /^[a-z0-9_]+$/); } assert.equal(S.rooms.length, ROOMS);
});
test('the picture files are the sizes the game cuts them by', () => {
  assert.deepEqual(size('scans.webp'), [512, 512 * KINDS.length]); assert.deepEqual(size('relief.webp'), [1536, 512 * KINDS.length]); assert.deepEqual(size('rooms.webp'), [1024, 256 * ROOMS]);
  assert.deepEqual(size('firs.webp'), [1920, 640]); assert.deepEqual(size('bough.webp'), [320, 320]);
});
test('all of it together stays a small download', () => { const all = ['scans', 'relief', 'rooms', 'firs', 'bough'].reduce((n, f) => n + fs.statSync(new URL(`../public/${f}.webp`, import.meta.url)).size, 0); assert.ok(all < 1.1e6, all + ' bytes'); });
