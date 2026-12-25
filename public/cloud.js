/* Backing clips up to the account, in small pieces that pick up where they left off. hub.js passes in the clips and redraws. */
const makeCloud = app => {
  const STOP = { big: 'over 250 MB', type: 'a type we can’t back up', full: 'no space left in your account' }, failed = new Map();
  let list = null, max = 1e9, uid = '', running = false, again = false, timer = 0, text = '';
  const err = m => Object.assign(new Error(m), { known: true }), user = () => app.user()?.id || '', find = id => list?.find(c => c.id === id);
  const say = t => { text = t; const el = document.getElementById('cloudState'); if (el) el.textContent = status(); };
  const used = () => (list || []).reduce((n, c) => n + c.size, 0);
  const status = () => text || (list ? `${list.length} backed up, ${(used() / 1e6).toFixed(0)} MB of ${(max / 1e6).toFixed(0)} MB used.` : '');
  const ask = async (m, p, b) => { const r = await app.call(m, p, b); if (!r.ok) throw r.status === 429 ? new Error('slow') : err(r.error); return r; };
  const put = async (path, body) => { const r = await fetch('/api/' + path, { method: 'PUT', credentials: 'same-origin', body }); if (!r.ok) { const e = (await r.json().catch(() => ({}))).error; throw r.status >= 500 ? new Error('server') : err(e || 'type'); } };
  const blobOf = async url => (await fetch(url)).blob();

  async function upload(c, me) {
    const image = c.type.startsWith('image'); let data = await app.bytes(c.id); if (!data) throw err('type');
    if (image) data = await (await blobOf(await app.photo(data, c.type, 2048, .85).catch(() => { throw err('type'); }))).arrayBuffer(); else try { STRIP(data); } catch { throw err('type'); }
    const name = app.name(c), s = await ask('POST', 'clips', { id: c.id, trick: c.trick, kind: c.kind, at: c.at, type: image ? 'image/jpeg' : 'video/mp4', size: data.byteLength });
    if (!s.ready) {
      const n = Math.ceil(data.byteLength / s.part), done = new Set(s.done);
      for (let i = 1; i <= n; i++) { if (user() !== me) throw err('user'); if (done.has(i)) continue; say(`Backing up ${name}, ${Math.round((i - 1) / n * 100)}%. Keep STEEZ! open.`); await put(`clips/${c.id}/${i}`, data.slice((i - 1) * s.part, i * s.part)); }
      if (c.thumb) await put(`clips/${c.id}/thumb`, await blobOf(c.thumb)).catch(() => {});
      const now = app.clips().find(x => x.id === c.id); if (!now || user() !== me) { if (!now) await app.call('DELETE', 'clips/' + c.id); throw err('user'); }
      await ask('POST', `clips/${c.id}/done`, { shown: !!now.show });
    } else if (c.show) await ask('PUT', 'clips/' + c.id, { shown: true });
    await app.patch(c.id, { cloud: true, show: false });
  }
  const next = me => app.clips().find(c => c.owner === me && !find(c.id) && !failed.has(c.id) && (c.show || (app.backup() && !c.cloud)));
  async function run() {
    clearTimeout(timer); if (running) { again = true; return; } const me = user(); if (!me || !list) return; running = true; let wait = 0;
    try { for (let c; user() === me && (c = next(me));) {
      try { await upload(c, me); list = (await ask('GET', 'clips')).clips; app.redraw(); }
      catch (e) { if (!e.known) { wait = 1; break; } if (e.message === 'signed_out') break; failed.set(c.id, STOP[e.message] || 'something went wrong'); app.redraw(); if (e.message === 'full') break; } } }
    finally { running = false; } say(wait ? 'Backup is waiting for a better signal.' : ''); if (wait) timer = setTimeout(run, 30000); else if (again) { again = false; run(); } }
  async function refresh() { const me = user(); if (me !== uid) { uid = me; list = null; failed.clear(); text = ''; } if (!me) return; try { const r = await ask('GET', 'clips'); if (user() !== me) return; list = r.clips; max = r.max; app.redraw(); run(); } catch { timer = setTimeout(refresh, 30000); } }
  return { refresh, run, find, status, all: () => list || [], problem: id => failed.get(id) || '', retry: id => { failed.delete(id); run(); },
    show: async (id, on) => { const r = find(id); if (r) { await ask('PUT', 'clips/' + id, { shown: on }); r.shown = on ? 1 : 0; } else { await app.patch(id, { show: on }); failed.delete(id); run(); } },
    // the account copy goes first, so a clip never vanishes here while others can still see it
    remove: async id => { if (user() && (find(id) || running)) { const r = await app.call('DELETE', 'clips/' + id); if (!r.ok && r.status !== 404) throw new Error('server'); list = list?.filter(c => c.id !== id); } else if (!list && user()) throw new Error('offline'); } };
};
