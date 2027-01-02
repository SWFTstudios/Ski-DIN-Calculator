/* A recorded run and its edit as one file, to keep in an account or move to another device.
   "STZ1", the length of the text part, the text part (JSON), then the numbers of every list the text part points at. */
const PROJECT = (() => {
  const VERSION = 1, HEAD = 8, LISTS = { f32: Float32Array, f64: Float64Array, i32: Int32Array, u32: Uint32Array, i16: Int16Array, u16: Uint16Array, u8: Uint8Array };
  const bad = m => { throw Object.assign(new Error(m), { known: true }); }, up = n => (n + 7) & ~7;
  function pack(take) {
    const lists = []; let at = 0;
    const text = JSON.stringify({ v: VERSION, take }, (k, v) => {
      if (!ArrayBuffer.isView(v)) return v;
      const type = Object.keys(LISTS).find(t => v instanceof LISTS[t]) || bad('This run can’t be saved to your account.');
      const spot = { $list: type, at, n: v.length }; lists.push([at, v]); at = up(at + v.byteLength); return spot;
    });
    const words = new TextEncoder().encode(text), start = up(HEAD + words.length), out = new Uint8Array(start + at);
    out.set([83, 84, 90, 49]); new DataView(out.buffer).setUint32(4, words.length); out.set(words, HEAD);
    for (const [p, v] of lists) out.set(new Uint8Array(v.buffer, v.byteOffset, v.byteLength), start + p);
    return out.buffer;
  }
  function unpack(buf) {
    const no = 'This project can’t be opened.', b = new Uint8Array(buf); if (b.length < HEAD || String.fromCharCode(...b.subarray(0, 4)) !== 'STZ1') bad(no);
    const n = new DataView(buf).getUint32(4), start = up(HEAD + n); if (start > b.length) bad(no);
    let o; try { o = JSON.parse(new TextDecoder().decode(b.subarray(HEAD, HEAD + n)), (k, v) => {
      if (!v || typeof v !== 'object' || !v.$list) return v;
      const T = LISTS[v.$list], p = start + v.at; if (!T || !Number.isInteger(v.at) || !Number.isInteger(v.n) || v.at < 0 || v.n < 0 || p + v.n * T.BYTES_PER_ELEMENT > b.length) bad(no);
      return new T(buf.slice(p, p + v.n * T.BYTES_PER_ELEMENT));
    }); } catch { bad(no); }
    if (o?.v > VERSION) bad('This project was made in a newer SWFT SNOW. Reload the page and try again.');
    if (!o?.take || typeof o.take !== 'object') bad(no); return o.take;
  }
  return { pack, unpack, TYPE: 'application/x-steez' };
})();
if (typeof module !== 'undefined') module.exports = PROJECT;
