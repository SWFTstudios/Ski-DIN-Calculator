/* Photos and videos, kept in this browser's own storage (IndexedDB). Nothing is uploaded. */
const CLIPS = (() => {
  let db; const open = () => db ||= new Promise((ok, no) => { const r = indexedDB.open('laps-clips', 1); r.onupgradeneeded = () => r.result.createObjectStore('clips', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => { db = null; no(r.error); }; });
  const run = async (mode, f) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction('clips', mode), q = f(t.objectStore('clips')); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error || new Error('storage')); }); };
  return {
    all: async () => (await run('readonly', s => s.getAll())).sort((a, b) => b.at - a.at),
    // stored as bytes, because some iPhones lose file blobs after a restart
    add: async (file, trick, kind) => { const c = { id: crypto.randomUUID(), trick, kind, at: Date.now(), type: file.type || 'video/mp4', data: await file.arrayBuffer() }; await run('readwrite', s => s.put(c)); navigator.storage?.persist?.().catch(() => {}); return c; },
    remove: id => run('readwrite', s => s.delete(id)), url: c => URL.createObjectURL(new Blob([c.data], { type: c.type }))
  };
})();
