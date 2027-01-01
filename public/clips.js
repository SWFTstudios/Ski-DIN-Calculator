/* Photos and videos on this device (IndexedDB). Details and thumbnails are kept apart from the files, so a grid never loads whole videos. */
const CLIPS = (() => {
  let db; const open = () => db ||= new Promise((ok, no) => { const r = indexedDB.open('laps-clips', 2);
    r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('meta', { keyPath: 'id' }); d.createObjectStore('bytes', { keyPath: 'id' }); if (!d.objectStoreNames.contains('clips')) return;
      const t = r.transaction, q = t.objectStore('clips').openCursor(); q.onsuccess = () => { const c = q.result; if (!c) return d.deleteObjectStore('clips'); const { data, ...m } = c.value; t.objectStore('meta').put({ ...m, size: data.byteLength }); t.objectStore('bytes').put({ id: m.id, data }); c.continue(); }; };
    r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); db = null; }; ok(r.result); }; r.onerror = () => { db = null; no(r.error); }; });
  const run = async (mode, f) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction(['meta', 'bytes'], mode), q = f(t.objectStore('meta'), t.objectStore('bytes')); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error || new Error('storage')); }); };
  const all = async () => (await run('readonly', m => m.getAll())).sort((a, b) => b.at - a.at), bytes = async id => (await run('readonly', (m, b) => b.get(id)))?.data;
  const jpeg = (src, w, h, max, q) => { const k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q); };
  // Redraws a photo, which also drops its location and camera details.
  const photo = async (data, type, max, q) => { const url = URL.createObjectURL(new Blob([data], { type })), i = new Image(); try { i.src = url; await i.decode(); return jpeg(i, i.naturalWidth, i.naturalHeight, max, q); } finally { URL.revokeObjectURL(url); } };
  const frame = (data, type) => new Promise((ok, no) => { const url = URL.createObjectURL(new Blob([data], { type })), v = document.createElement('video'), end = (f, x) => { clearTimeout(t); URL.revokeObjectURL(url); v.removeAttribute('src'); f(x); }, t = setTimeout(() => end(no, new Error('slow')), 7000);
    v.muted = v.playsInline = true; v.preload = 'auto'; v.onloadeddata = () => v.currentTime = Math.min(.5, (v.duration || 1) / 2); v.onseeked = () => { try { end(ok, jpeg(v, v.videoWidth, v.videoHeight, 420, .7)); } catch (e) { end(no, e); } }; v.onerror = () => end(no, new Error('type')); v.src = url; v.load(); });
  const thumb = (data, type) => (type.startsWith('image') ? photo(data, type, 420, .7) : frame(data, type)).catch(() => '');
  const patch = async (id, f) => { const m = await run('readonly', s => s.get(id)); if (m) await run('readwrite', s => s.put({ ...m, ...f })); };
  return { all, bytes, patch, thumb, photo,
    // stored as bytes, because some iPhones lose file blobs after a restart
    add: async (file, trick, kind, owner = '') => { const data = await file.arrayBuffer(), c = { id: crypto.randomUUID(), trick, kind, owner, at: Date.now(), type: file.type || 'video/mp4', size: data.byteLength, thumb: await thumb(data, file.type || 'video/mp4') }; await run('readwrite', (m, b) => { m.put(c); b.put({ id: c.id, data }); }); navigator.storage?.persist?.().catch(() => {}); return c; },
    // hand clips on this device from one owner to another; '' means nobody signed in
    claim: async (from, to) => { const cs = (await all()).filter(c => (c.owner || '') === from); if (cs.length) await run('readwrite', m => { cs.forEach(c => m.put({ ...c, owner: to, cloud: false, show: false, pals: false })); }); },
    remove: id => run('readwrite', (m, b) => { m.delete(id); b.delete(id); })
  };
})();
