/* Removes hidden details from an MP4 or MOV before it leaves the phone: location, device, names, and any track that
   isn't picture or sound (action cameras keep GPS there). Works in place and never changes sizes, so playback is unaffected.
   Throws on anything it can't fully read, so an unchecked file is never uploaded. */
const STRIP = (() => {
  const HIDE = ['udta', 'meta', 'uuid', 'tref'];
  return function strip(buf) {
    const v = new DataView(buf), u = new Uint8Array(buf), bad = () => { throw new Error('type'); };
    const kids = (a, b) => { const out = []; for (let p = a; p + 8 <= b;) { let n = v.getUint32(p), h = 8; if (n === 1) { if (p + 16 > b) bad(); n = Number(v.getBigUint64(p + 8)); h = 16; } else if (n === 0) n = b - p; if (n < h || p + n > b) bad(); out.push({ t: String.fromCharCode(...u.subarray(p + 4, p + 8)), p, d: p + h, e: p + n }); p += n; } return out; };
    const inside = b => kids(b.d, b.e), find = (b, ...path) => path.reduce((x, t) => x && inside(x).find(k => k.t === t), b);
    const blank = b => { u.set([102, 114, 101, 101], b.p + 4); u.fill(0, b.d, b.e); }; // becomes an empty "free" box
    const top = kids(0, buf.byteLength), moov = top.find(b => b.t === 'moov'); if (top[0]?.t !== 'ftyp' || !moov) bad();
    const split = top.some(b => b.t === 'moof'); let seen = 0;
    const wipe = trak => { // zero this track's samples inside the file
      const s = find(trak, 'mdia', 'minf', 'stbl'), sz = s && find(s, 'stsz'), sc = s && find(s, 'stsc'), co = s && (find(s, 'stco') || find(s, 'co64')); if (split || !sz || !sc || !co) bad();
      const same = v.getUint32(sz.d + 4), count = v.getUint32(sz.d + 8), runs = v.getUint32(sc.d + 4), chunks = v.getUint32(co.d + 4), wide = co.t === 'co64'; let i = 0, r = 0;
      for (let c = 0; c < chunks && i < count; c++) { while (r + 1 < runs && v.getUint32(sc.d + 8 + (r + 1) * 12) <= c + 1) r++; let at = wide ? Number(v.getBigUint64(co.d + 8 + c * 8)) : v.getUint32(co.d + 8 + c * 4);
        for (let k = v.getUint32(sc.d + 12 + r * 12); k > 0 && i < count; k--, i++) { const n = same || v.getUint32(sz.d + 12 + i * 4); if (at + n > buf.byteLength) bad(); u.fill(0, at, at + n); at += n; } }
      if (i < count) bad(); };
    for (const t of inside(moov).filter(b => b.t === 'trak')) { const h = find(t, 'mdia', 'hdlr'), kind = h && String.fromCharCode(...u.subarray(h.d + 8, h.d + 12)); if (kind === 'vide' || kind === 'soun') { if (kind === 'vide') seen++; inside(t).filter(b => HIDE.includes(b.t)).forEach(blank); } else { wipe(t); blank(t); } }
    if (!seen) bad(); [...top, ...inside(moov)].filter(b => HIDE.includes(b.t)).forEach(blank); return buf;
  };
})();
if (typeof module !== 'undefined') module.exports = STRIP;
