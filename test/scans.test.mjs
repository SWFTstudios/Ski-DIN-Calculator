import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { SURFACES, KINDS, ROOMS, readSpruces } from '../public/scans.js';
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
test('the solid spruces are three whole trees, narrow and as tall as their pictures', () => {
  const b = fs.readFileSync(new URL('../public/spruces.bin', import.meta.url)), l = readSpruces(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); assert.equal(l.length, 3); assert.ok(b.length < 4.2e5, b.length + ' bytes');
  for (const t of l) { const n = t.deep.length, along = k => t.position.filter((_, i) => i % 3 === k); assert.ok(t.index.length % 3 === 0 && Math.max(...t.index) < n); assert.ok(Math.max(...along(1)) > 7.9 && Math.max(...along(1)) < 8.7); for (const k of [0, 2]) assert.ok(Math.max(...along(k).map(Math.abs)) < 2.4); assert.ok([...t.uv].every(v => v >= 0 && v <= 1)); }
});
