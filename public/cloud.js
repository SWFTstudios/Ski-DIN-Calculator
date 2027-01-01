/* Backing clips up to the account, in small pieces that pick up where they left off. hub.js passes in the clips and redraws. */
const makeCloud = app => {
  const STOP = { big: 'over 250 MB', type: 'a type we can’t back up', full: 'no space left in your account' }, failed = new Map();
  let list = null, max = 1e9, total = 0, saved = [], uid = '', running = false, again = false, timer = 0, text = '';
  const err = m => Object.assign(new Error(m), { known: true }), user = () => app.user()?.id || '', find = id => list?.find(c => c.id === id);
  const say = t => { text = t; const el = document.getElementById('cloudState'); if (el) el.textContent = status(); };
  const status = () => text || (list ? `${list.length} backed up, ${(total / 1e6).toFixed(0)} MB of ${(max / 1e6).toFixed(0)} MB used.` : '');
  const load = async () => { const [r, p] = await Promise.all([ask('GET', 'clips'), ask('GET', 'projects')]); total = r.used; max = r.max; saved = p.projects.map(p => ({ ...p, thumb: p.thumb ? `/api/clip/${p.id}/thumb` : '' })); return r.clips; };
  const ask = async (m, p, b) => { const r = await app.call(m, p, b); if (!r.ok) throw r.status === 429 ? new Error('slow') : err(r.error); return r; };
  const put = async (path, body) => { const r = await fetch('/api/' + path, { method: 'PUT', credentials: 'same-origin', body }); if (!r.ok) { const e = (await r.json().catch(() => ({}))).error; throw r.status >= 500 ? new Error('server') : err(e || 'type'); } };
  const blobOf = async url => (await fetch(url)).blob();

  const parts = async (id, data, s, me, tell) => { const n = Math.ceil(data.byteLength / s.part), done = new Set(s.done);
    for (let i = 1; i <= n; i++) { if (user() !== me) throw err('user'); tell((i - 1) / n); if (!done.has(i)) await put(`clips/${id}/${i}`, data.slice((i - 1) * s.part, i * s.part)); } };

  /* Saving a finished film or a project straight to the account, without a copy on this device. */
  const WHY = { big: 'This is over 250 MB, which is too big for your account. Save it to this device instead.', full: 'There’s no space left in your account. Delete a clip or project on the Me tab, or save to this device.', slow: 'That’s a lot of saves at once. Wait a minute and try again.', signed_out: 'Sign in on the Me tab to save to your account.', user: 'You signed out, so it wasn’t saved.', type: 'This file can’t be saved to your account.' };
  async function keep(data, about, poster, tell) {
    const me = user(); if (!me) throw Object.assign(new Error(WHY.signed_out), { known: true });
    const id = crypto.randomUUID(); let begun = false;
    try {
      const s = await ask('POST', 'clips', { id, trick: 'line', kind: 'landed', at: Date.now(), size: data.byteLength, ...about }); begun = true;
      await parts(id, data, s, me, tell);
      if (poster) await put(`clips/${id}/thumb`, await blobOf(poster)).catch(() => {});
      await ask('POST', `clips/${id}/done`, {}); tell(1);
    } catch (e) { if (begun && user() === me) app.call('DELETE', 'clips/' + id).catch(() => {}); throw Object.assign(new Error(WHY[e.message] || 'The connection dropped, so it wasn’t saved. Try again.'), { known: true }); }
    await load().then(l => { if (user() === me) { list = l; app.redraw(); } }).catch(() => {}); return id;
  }
  const save = async (file, meta = {}, tell = () => {}) => { const data = await file.arrayBuffer(), poster = typeof meta.poster === 'string' ? meta.poster : await app.thumb(data, 'video/mp4');
    try { STRIP(data); } catch { throw Object.assign(new Error(WHY.type), { known: true }); } return keep(data, { type: 'video/mp4' }, poster, tell); };
  const projects = {
    all: () => user() ? saved : [],
    save: (take, meta = {}, tell = () => {}) => keep(PROJECT.pack(take), { type: PROJECT.TYPE, ref: take.id, name: meta.name || '' }, meta.poster, tell),
    open: async id => { const r = await fetch('/api/clip/' + id, { credentials: 'same-origin' }).catch(() => null); if (!r?.ok) throw Object.assign(new Error('That project couldn’t be loaded. Try again.'), { known: true }); return PROJECT.unpack(await r.arrayBuffer()); },
    remove: async id => { await ask('DELETE', 'clips/' + id); list = await load(); app.redraw(); }
  };

  async function upload(c, me) {
    const image = c.type.startsWith('image'); let data = await app.bytes(c.id); if (!data) throw err('type');
    if (image) data = await (await blobOf(await app.photo(data, c.type, 2048, .85).catch(() => { throw err('type'); }))).arrayBuffer(); else try { STRIP(data); } catch { throw err('type'); }
    const name = app.name(c), s = await ask('POST', 'clips', { id: c.id, trick: c.trick, kind: c.kind, at: c.at, type: image ? 'image/jpeg' : 'video/mp4', size: data.byteLength });
    if (!s.ready) {
      await parts(c.id, data, s, me, p => say(`Backing up ${name}, ${Math.round(p * 100)}%. Keep SWFT SNOW open.`));
      if (c.thumb) await put(`clips/${c.id}/thumb`, await blobOf(c.thumb)).catch(() => {});
      const now = app.clips().find(x => x.id === c.id); if (!now || user() !== me) { if (!now) await app.call('DELETE', 'clips/' + c.id); throw err('user'); }
      await ask('POST', `clips/${c.id}/done`, { shown: !!now.show, pals: !!now.pals });
    } else { if (c.show) await ask('PUT', 'clips/' + c.id, { shown: true }); if (c.pals) await ask('PUT', 'clips/' + c.id, { pals: true }); }
    await app.patch(c.id, { cloud: true, show: false, pals: false });
  }
  const next = me => app.clips().find(c => c.owner === me && !find(c.id) && !failed.has(c.id) && (c.show || c.pals || (app.backup() && !c.cloud)));
  async function run() {
    clearTimeout(timer); if (running) { again = true; return; } const me = user(); if (!me || !list) return; running = true; let wait = 0;
    try { for (let c; user() === me && (c = next(me));) {
      try { await upload(c, me); list = await load(); app.redraw(); }
      catch (e) { if (!e.known) { wait = 1; break; } if (e.message === 'signed_out') break; failed.set(c.id, STOP[e.message] || 'something went wrong'); app.redraw(); if (e.message === 'full') break; } } }
    finally { running = false; } say(wait ? 'Backup is waiting for a better signal.' : ''); if (wait) timer = setTimeout(run, 30000); else if (again) { again = false; run(); } }
  async function refresh() { const me = user(); if (me !== uid) { uid = me; list = null; saved = []; failed.clear(); text = ''; } if (!me) return; try { const l = await load(); if (user() !== me) return; list = l; app.redraw(); run(); } catch { timer = setTimeout(refresh, 30000); } }
  return { save, projects, room: () => user() && list ? { used: total, total: max } : null, refresh, run, find, status, all: () => list || [], problem: id => failed.get(id) || '', retry: id => { failed.delete(id); run(); },
    show: async (id, on) => { const r = find(id); if (r) { await ask('PUT', 'clips/' + id, { shown: on }); r.shown = on ? 1 : 0; } else { await app.patch(id, { show: on }); failed.delete(id); run(); } },
    pals: async (id, on) => { const r = find(id); if (r) { await ask('PUT', 'clips/' + id, { pals: on }); r.pals = on ? 1 : 0; } else { await app.patch(id, { pals: on }); failed.delete(id); run(); } }, // shown to friends (pals.js)
    // the account copy goes first, so a clip never vanishes here while others can still see it
    remove: async id => { if (user() && (find(id) || running)) { const r = await app.call('DELETE', 'clips/' + id); if (!r.ok && r.status !== 404) throw new Error('server'); list = list?.filter(c => { if (c.id === id) total -= c.size; return c.id !== id; }); } else if (!list && user()) throw new Error('offline'); } };
};
