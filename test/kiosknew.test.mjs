import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
test('a new piece or print is noticed, a new story is not', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiosk-')), shop = path.join(dir, 'shop'); fs.mkdirSync(path.join(shop, 'js'), { recursive: true }); fs.mkdirSync(path.join(dir, 'tools'));
  fs.copyFileSync(new URL('../tools/kiosk-new.mjs', import.meta.url), path.join(dir, 'tools/kiosk-new.mjs'));
  const put = (products, art = 'a', stories = 1) => { fs.writeFileSync(path.join(shop, 'js/kiosk-content.js'), `window.KIOSK_CONTENT = ${JSON.stringify({ stories, products })};`); fs.writeFileSync(path.join(shop, 'js/kiosk-mockups.js'), art); };
  const ask = (...a) => execFileSync(process.execPath, [path.join(dir, 'tools/kiosk-new.mjs'), shop, ...a], { encoding: 'utf8' }).trim(), tee = { id: 'tee', title: 'Tee', mockup: { type: 'tee' }, colorways: [{ name: 'Black', garment: '#111' }] };
  put([tee]); assert.equal(ask(), 'yes'); assert.equal(ask('--save'), 'no'); put([tee], 'a', 2); assert.equal(ask(), 'no');
  put([tee], 'b'); assert.equal(ask(), 'yes'); put([{ ...tee, mockup: { type: 'tee', print: 'x' } }]); assert.equal(ask(), 'yes'); put([tee, { ...tee, id: 'cap' }]); assert.equal(ask(), 'yes'); put([{ ...tee, colorways: [{ ...tee.colorways[0], status: 'soon' }] }]); ask('--save'); put([tee]); assert.equal(ask(), 'yes'); fs.rmSync(dir, { recursive: true });
});
