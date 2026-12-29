import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { publicLook } from '../src/api.js';
import { figure, garmentFit } from '../public/shape.js';
import { unpack, cutCloth } from '../public/tailor.js';
import { cutOpen, insulate } from '../public/openfront.js';
const W = createRequire(import.meta.url)('../public/wardrobe.js');

test('separate fit settings survive dressing and sharing, within bounds', () => {
  const valid = { topEase: -6, legEase: 10 };
  assert.deepEqual(W.clean(valid), valid);
  assert.equal(W.dress({ ...W.kit('vest'), ...valid }).topEase, -6);
  assert.deepEqual(publicLook({wear: valid}).wear, valid);
  const invalid = { topEase: 11, legEase: -4.3 };
  assert.deepEqual(W.clean(invalid), {});
  assert.deepEqual(publicLook({wear: invalid}).wear ?? {}, {});
});

test('each step increases sleeve and trouser room without changing the body', () => {
  const fig = figure(178, 74, {}), before = structuredClone(fig);
  let arm = 0, leg = 0;
  for (let i = -10; i <= 10; i++) {
    const a = garmentFit(fig, true, false, i, true).s;
    const b = garmentFit(fig, false, false, i).s;
    assert.ok(a.arms > arm && b.legs > leg);
    arm = a.arms; leg = b.legs;
  }
  assert.deepEqual(fig, before);
});

test('open insulated coats have a thicker outer shell and a joined lining on the same net', () => {
  function depth(name, lite = false) {
    const b = readFileSync(new URL('../public/cloth/' + name + '.cloth', import.meta.url));
    unpack(name, b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
    const c = cutCloth(name, 1.78, 1), g = cutOpen(c.geo, c.hem);
    const p = g.attributes.position.array.slice(), n = p.length / 3;
    insulate(g, name, 1.78, c.hem, lite);
    const a = g.attributes, m = a.position.count;
    assert.ok(lite ? m === n : m > n);
    assert.equal(a.net.count, m);
    assert.ok(g.index.array.every(i => i < m));
    assert.ok(a.position.array.every(Number.isFinite));
    let max = 0, joined = false;
    for (let i = 0; i < p.length; i++) max = Math.max(max, Math.abs(a.position.array[i] - p[i]));
    for (let i = 0; i < g.index.count; i += 3) {
      const t = g.index.array.subarray(i, i+3);
      if (t.some(j => j >= n) && t.some(j => j < n)) joined = true;
    }
    assert.equal(joined, !lite);
    return max;
  }
  const shell = depth('shell');
  assert.ok(depth('puffer') > 3 * shell && depth('vest') > 2 * shell);
  depth('puffer', true);
});
