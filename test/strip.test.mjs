import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const strip = createRequire(import.meta.url)('../public/strip.js'), file = () => { const b = fs.readFileSync(new URL('./fixtures/gps.mp4', import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
test('location, title and the hidden text track are gone, size unchanged', () => {
  const raw = Buffer.from(file()).toString('latin1'); for (const s of ['+40.8128', 'HomeStreet', 'GPS 40.8128']) assert.ok(raw.includes(s), 'fixture has ' + s);
  const out = Buffer.from(strip(file())); assert.equal(out.length, raw.length); for (const s of ['40.81', '074.07', 'HomeStreet', 'GPS']) assert.ok(!out.toString('latin1').includes(s), s); fs.writeFileSync(process.env.STRIP_OUT || '/dev/null', out);
});
test('anything unreadable is refused', () => { for (const b of [new ArrayBuffer(0), new ArrayBuffer(64), new TextEncoder().encode('<html>not a video, really</html>').buffer, file().slice(0, 900), file().slice(0, -400)]) assert.throws(() => strip(b)); });
