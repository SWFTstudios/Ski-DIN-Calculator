/* Writes the body as one small file, in the layout public/tailor.js reads. `levels`: the full one, then the light one for riders seen from further off. */
const SC = 32767 / .72;
export function pack(levels) {
  const parts = {}, bufs = []; let at = 0; const add = (k, arr, width) => { const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength), type = { Int16Array: 'int16', Uint16Array: 'uint16', Int8Array: 'int8', Uint8Array: 'uint8' }[arr.constructor.name]; parts[k] = [at, arr.length, type, width]; const pad = (4 - b.length % 4) % 4; bufs.push(b, Buffer.alloc(pad)); at += b.length + pad; };
  levels.forEach(({ P, tri, d }, n) => { const s = n ? 'lite_' : ''; add(s + 'position', Int16Array.from(P.flatMap(p => p.q.map(v => Math.round(v * SC)))), 3); add(s + 'normal', Int8Array.from(P.flatMap(p => [...p.n.map(v => Math.round(v * 127)), 0])), 4);
    add(s + 'bone', Uint8Array.from(d.flatMap(v => v.bones)), 4); add(s + 'share', Uint8Array.from(d.flatMap(v => { const w = v.share.map(x => Math.round(x * 255)); w[0] += 255 - w.reduce((a, b) => a + b); return w; })), 4); add(s + 'wear', Int16Array.from(d.flatMap(v => [Math.round(v.wear[0] * 6000), Math.round(v.wear[1] * 60000)])), 2); add(s + 'index', Uint16Array.from(tri), 1); });
  let head = Buffer.from(JSON.stringify({ kind: 'body', scale: 1 / SC, parts })); head = Buffer.concat([head, Buffer.alloc((4 - (head.length + 4) % 4) % 4, 32)]); const size = Buffer.alloc(4); size.writeUInt32LE(head.length); return Buffer.concat([size, head, ...bufs]);
}
