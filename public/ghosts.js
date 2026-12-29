/* Ghosts: lines your friends sent you, kept on this device, and sending them yours. ghostline.js draws them and src/ghosts.js holds the file behind
   a link for 90 days. A line only ever goes to someone when its rider sends it, by link or to the group they ride with. */
const GHOSTBOX = (() => {
  let db; const open = () => db ||= new Promise((ok, no) => { const r = indexedDB.open('steez-ghosts', 1); r.onupgradeneeded = () => { r.result.createObjectStore('ghosts', { keyPath: 'id' }); r.result.createObjectStore('sent', { keyPath: 'id' }); }; r.onsuccess = () => ok(r.result); r.onerror = () => { db = null; no(r.error); }; });
  const run = async (store, mode, f) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction(store, mode), q = f(t.objectStore(store)); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error || new Error('storage')); }); };
  return { all: s => run(s, 'readonly', o => o.getAll()), put: (s, v) => run(s, 'readwrite', o => o.put(v)), remove: (s, id) => run(s, 'readwrite', o => o.delete(id)) };
})();

/* app: {world(), esc, name(n), card(), dress(card), run(id), ride(), riding(), sheet(html), shut(), takes(), group: {code, ghost(id)}, busy()} */
const makeGhostBook = app => {
  const $ = id => document.getElementById(id), esc = app.esc, KEEP = 40, SHOWN = 5, TINTS = ['#4fd8ff', '#ff8be0', '#b69cff', '#ffc55c', '#6dffa6'], ID = /^[a-hjkmnp-z2-9]{20}$/;
  let rivals = null, list = [], sent = [], lines = new Map(), tags = new Map(), wanted = '', note = '', ready = null, on = '', fresh = null, root = '';
  const W = () => app.world(), rootOf = r => String(r).split('~')[0], link = id => `${location.origin}/play#ghost-${id}`;
  const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, place = r => W()?.runs()[rootOf(r)] || 'Another mountain';
  const load = () => ready ||= (async () => { try { list = (await GHOSTBOX.all('ghosts')).map(g => ({ ...g, head: head(g.file) })).filter(g => g.head).sort((a, b) => b.at - a.at); sent = await GHOSTBOX.all('sent'); } catch (e) { console.warn(e); } })();
  function head(file) { try { const n = new DataView(file).getUint32(4), h = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 8, n))); return { name: String(h.name || 'Rider'), run: String(h.run), sport: h.sport, points: +h.points || 0, length: h.n / h.hz, card: h }; } catch { return null; } }
  const tint = g => TINTS[[...g.id].reduce((a, c) => a + c.charCodeAt(0), 0) % TINTS.length];
  // Which ghosts belong on the run you are on now. Only their files are opened.
  const here = () => { const now = rootOf(W()?.currentRun()); return list.filter(g => rootOf(g.head.run) === now); };
  function show() {
    const w = W(); if (!w) return; root = w.currentRun(); const used = new Set(), out = [];
    // In a race you only see the riders you chase (racing.js).
    for (const [i, g] of (rivals || []).entries()) { let el = tags.get(g.id); if (!el) { el = document.createElement('span'); el.className = 'ghost'; el.hidden = true; el.append(document.createElement('b'), document.createElement('i')); $('crewTags').append(el); tags.set(g.id, el); }
      el.firstChild.textContent = g.name; FLAGS.on(el.firstChild, g.line.look?.flag); const c = TINTS[i % TINTS.length]; el.style.setProperty('--c', c); out.push({ id: g.id, name: g.name, colour: c, el, line: g.line, o: app.dress(g.line) }); }
    if (!rivals) for (const g of here().filter(g => g.on)) {
      if (out.length >= SHOWN) break; let line = lines.get(g.id); if (!line) { try { lines.set(g.id, line = w.openGhost(g.file)); } catch (e) { console.warn(e); g.bad = true; continue; } }
      let c = tint(g); for (let i = 0; used.has(c) && i < TINTS.length; i++) c = TINTS[(TINTS.indexOf(c) + 1) % TINTS.length]; used.add(c); g.colour = c;
      let el = tags.get(g.id); if (!el) { el = document.createElement('span'); el.className = 'ghost'; el.hidden = true; el.append(document.createElement('b'), document.createElement('i')); $('crewTags').append(el); tags.set(g.id, el); }
      el.firstChild.textContent = g.head.name; FLAGS.on(el.firstChild, g.head.card.look?.flag); el.style.setProperty('--c', c); out.push({ id: g.id, name: g.head.name, colour: c, el, line, o: app.dress(g.head.card) });
    }
    for (const [id, el] of tags) if (!out.some(g => g.id === id)) { el.remove(); tags.delete(id); lines.delete(id); }
    w.ghosts(out);
  }

  /* ---------- getting one ---------- */
  async function fetchOne(id) {
    await load(); const had = list.find(g => g.id === id); if (had) { if (!had.on) await turn(had, true); return had; }
    const r = await fetch('/api/ghost/' + id).catch(() => null); if (!r?.ok) throw Object.assign(new Error(r?.status === 404 ? 'That ghost is gone. Links stop working after 90 days, or when their rider takes them back.' : r?.status === 429 ? 'Too many tries. Wait a minute and open the link again.' : 'The ghost couldn’t be loaded. Check your signal and open the link again.'), { known: true });
    const file = await r.arrayBuffer(), g = { id, file, at: Date.now(), on: true, head: head(file) }; W().openGhost(file); // throws if it can't be ridden
    list = [g, ...list.filter(o => o.id !== id)]; await GHOSTBOX.put('ghosts', { id, file, at: g.at, on: true }).catch(() => {}); for (const old of list.slice(KEEP)) await drop(old); show(); return g;
  }
  const drop = async g => { list = list.filter(o => o !== g); await GHOSTBOX.remove('ghosts', g.id).catch(() => {}); };
  const turn = async (g, v) => { g.on = v; await GHOSTBOX.put('ghosts', { id: g.id, file: g.file, at: g.at, on: v }).catch(() => {}); };
  const invited = () => { const m = location.hash.match(/^#ghost-([a-z0-9]{20})$/); if (!m || !ID.test(m[1])) return false; wanted = m[1]; history.replaceState(null, '', '/play#ride'); return true; };
  async function answer() {
    const id = wanted; wanted = ''; app.sheet('<div class="rideSettings"><h2>A ghost for you</h2><p role="status">Getting their line…</p></div>');
    let g; try { g = await fetchOne(id); } catch (e) { return app.sheet(`<div class="rideSettings"><div class="brand"><h2>No ghost here</h2><button data-shut>Done</button></div><p>${esc(e.known ? e.message : 'This line can’t be opened.')}</p></div>`); }
    app.sheet(`<div class="rideSettings"><div class="brand"><h2>${esc(g.head.name)} sent you a line</h2><button data-shut>Not now</button></div><p>${esc(about(g))}</p><p class="soft">Their ghost rides it just as they did, and the line shows on the snow. You ride right through them.</p><button class="main" id="ghostGo">Ride with their ghost</button><p class="msg" id="ghostMsg" role="alert"></p></div>`);
    $('ghostGo').onclick = e => ride(g, e.currentTarget);
  }
  async function ride(g, b) {
    if (b) { b.disabled = true; b.textContent = 'Riding up…'; } if (!g.on) await turn(g, true);
    if (!await app.run(rootOf(g.head.run))) { if (b) { b.disabled = false; b.textContent = 'Try again'; } return tell('That mountain couldn’t be loaded. Check your signal.'); }
    list = [g, ...list.filter(o => o !== g)]; show(); if (W().ghost(g.id)?.changed) { if (b) { b.disabled = false; b.textContent = 'Ride with their ghost'; } return tell('This mountain has been rebuilt since that run, so the line no longer fits. Ask for a new one.'); }
    app.ride(); W().rideGhost(g.id);
  }
  const about = g => `${place(g.head.run)} · ${clock(g.head.length)}${g.head.points ? ` · ${g.head.points} points` : ''}`;

  /* ---------- sending one ---------- */
  async function send(take) { // gives the id. The same line is only sent up once
    await load(); const had = sent.find(s => s.take === take.id && Date.now() - s.at < 80 * 864e5); if (had) return had.id;
    const { run, ...card } = app.card(), body = await W().ghostLine(take, card), r = await fetch('/api/ghost', { method: 'POST', body }), j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(r.status === 429 ? 'That’s a lot of lines at once. Wait a minute.' : 'The line couldn’t be sent. Try again later.'), { known: true });
    const s = { id: j.id, key: j.key, take: take.id, at: Date.now() }; sent.push(s); await GHOSTBOX.put('sent', s).catch(() => {}); return s.id;
  }
  async function takeBack(s) { const r = await fetch('/api/ghost/' + s.id, { method: 'DELETE', headers: { 'x-ghost-key': s.key } }).catch(() => null); if (!r?.ok) throw Object.assign(new Error('That didn’t go through. Check your signal and try again.'), { known: true }); sent = sent.filter(o => o !== s); await GHOSTBOX.remove('sent', s.id).catch(() => {}); }
  async function pass(id) { // the phone's own share sheet needs a fresh tap, so this runs straight from a button
    if (navigator.share && matchMedia('(pointer:coarse)').matches) try { return await navigator.share({ title: 'STEEZ!', text: 'Ride my line with my ghost', url: link(id) }); } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(link(id)); tell('Link copied. Send it to a friend.'); } catch { tell(link(id)); }
  }

  /* ---------- its page in the menu ---------- */
  const tell = t => { note = t; if ($('ghostMsg')) $('ghostMsg').textContent = t; };
  const row = g => `<li style="--c:${g.colour || tint(g)}"><b${FLAGS.attr(g.head.card.look?.flag)}>${esc(g.head.name)}</b><span>${esc(about(g))}</span><div class="row"><button data-ghost="ride" data-id="${g.id}">Ride</button><button data-ghost="turn" data-id="${g.id}" aria-pressed="${!!g.on}">${g.on ? 'Showing' : 'Hidden'}</button><button data-ghost="drop" data-id="${g.id}" aria-label="Remove ${esc(g.head.name)}’s ghost">Remove</button></div></li>`;
  const day = at => new Date(at).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' });
  const mine = t => { const s = sent.find(s => s.take === t.id), up = fresh === t.id || s; return `<li><b>${esc(place(t.run))}</b><span>${day(t.at)} · ${clock(t.length)}</span><div class="row">${up ? `<button class="main" data-ghost="pass" data-id="${s?.id}">Send link</button>` : `<button data-ghost="send" data-id="${esc(t.id)}">Make a link</button>`}${app.group.code ? `<button data-ghost="group" data-id="${esc(t.id)}">To my group</button>` : ''}${s ? `<button data-ghost="back" data-id="${s.id}">Take back</button>` : ''}</div></li>`; };
  const html = only => `<div id="ghostPage">${inside(only)}</div>`;
  function inside(only) {
    const now = here(), away = list.filter(g => !now.includes(g)), takes = only ? app.takes().filter(t => t.id === only) : app.takes().slice(0, 8), msg = `<p class="msg" id="ghostMsg" role="alert">${esc(note)}</p>`;
    const share = `${only ? '' : '<h4>Send a line you rode</h4>'}${takes.length ? `<label class="lab">Your name on it<input id="ghostName" maxlength="16" autocomplete="off" value="${esc(app.name())}"></label><ul>${takes.map(mine).join('')}</ul><small>Anyone with the link sees your name, your rider’s clothes and this one line, for 90 days. Take back stops the link. Friends who already opened it keep their copy.</small>` : '<p>Ride a run and it shows up here, ready to send.</p>'}`;
    if (only) return share + msg;
    return `${list.length ? `${now.length ? `<h4>On this mountain</h4><ul>${now.map(row).join('')}</ul>` : ''}${away.length ? `<h4>On other runs</h4><ul>${away.map(row).join('')}</ul>` : ''}` : '<p>Your friends’ ghosts ride the lines they really rode. When someone sends you a link, their ghost waits for you here.</p>'}${share}${msg}`;
  }
  let only = '';
  const draw = () => { const el = $('ghostPage'); if (el) { const n = $('ghostName')?.value; el.innerHTML = inside(only); if (n !== undefined && $('ghostName')) $('ghostName').value = n; } };
  const act = {
    ride: (id, b) => ride(list.find(g => g.id === id), b),
    async turn(id) { const g = list.find(g => g.id === id); await turn(g, !g.on); show(); draw(); },
    async drop(id) { await drop(list.find(g => g.id === id)); show(); draw(); },
    pass, back: async id => { await takeBack(sent.find(s => s.id === id)); fresh = null; tell('The link no longer works.'); draw(); },
    async send(id) { await send(named(id)); fresh = id; tell('The link is ready.'); draw(); },
    async group(id) { app.group.ghost(await send(named(id))); tell('Your group has it. They see your ghost on that run.'); draw(); }
  };
  const named = id => { const n = ($('ghostName')?.value || '').trim().slice(0, 16); if (n) app.name(n); return app.takes().find(t => t.id === id); };
  function wire() { const el = $('ghostPage'); if (!el) return; note = ''; load().then(draw);
    el.onclick = async e => { const b = e.target.closest('[data-ghost]'); if (!b || b.disabled) return; e.stopPropagation(); b.disabled = true; try { await act[b.dataset.ghost](b.dataset.id, b); } catch (x) { console.warn(x); tell(x.known ? x.message : 'That didn’t work. Check your signal and try again.'); } if (b.isConnected && b.dataset.ghost !== 'ride') b.disabled = false; }; }
  invited(); addEventListener('hashchange', () => { if (invited() && W()) setTimeout(answer); });
  return {
    ready() { load().then(show); if (wanted) answer(); },
    // Called while you ride: another run has other ghosts.
    tick() { const w = W(); if (w && w.currentRun() !== root) show(); },
    // The riders to chase in a race: [{id, name, line}], or null for your friends' ghosts again.
    rivals(l) { if (!l && !rivals) return; rivals = l; if (W()) { W().ghosts([]); for (const [id, el] of tags) { el.remove(); tags.delete(id); } show(); } },
    // Someone in your group left one.
    async got(id) { try { return (await fetchOne(id)).head; } catch (e) { console.warn(e); return null; } },
    share(id) { only = id; app.sheet(`<div class="rideSettings"><div class="brand"><h2>Send your line</h2><button data-shut>Done</button></div><p>A friend gets your ghost to ride with, on the very line you just rode.</p>${html(id)}</div>`); wire(); },
    menu: { title: 'Ghosts', note: () => { const n = W() ? here().filter(g => g.on).length : 0; return n ? `${n} on this mountain` : list.length ? `${list.length} saved` : 'Friends’ lines'; }, html: () => { only = ''; return html(); }, wire }
  };
};
