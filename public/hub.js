{
const $ = id => document.getElementById(id), KEY = 'laps-v1', GEARKEY = 'ski-din-v1';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const { DISC, LEVELS, all, byId } = TRICKS, DISCS = { all: 'All-round', ...DISC };
const BLANK = { name: '', sport: 'ski', disc: 'park', goofy: false, jacket: '#ff5a2b', pants: '#101a3c', helmet: '#f4f6ff', skin: '#c98d62', boardLen: null, status: {}, dates: {}, pick: '', ready: false };
let S = { ...structuredClone(BLANK), ...read(KEY) };
if (!read(KEY)) for (const [k, v] of Object.entries(read(GEARKEY)?.tricks || {})) if (byId[k]) S.status[k] = v; // progress from the first version
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} }, save = () => { keep(); ACCOUNT.changed(); };
const gear = () => read(GEARKEY) || {};
const mine = (g, ...k) => k.some(x => g.mine?.[x]);
const LOCAL = ['tab', 'tricks', 'goal']; // stays out of the account
const ACCOUNT = makeAccount({
  esc, data: () => ({ p: JSON.parse(JSON.stringify(S)), g: Object.fromEntries(Object.entries(gear()).filter(([k]) => !LOCAL.includes(k))) }), blank: () => ({ p: structuredClone(BLANK), g: {} }),
  apply(d) { const g = gear(); S = { ...structuredClone(BLANK), ...d.p }; keep(); try { localStorage.setItem(GEARKEY, JSON.stringify({ ...Object.fromEntries(LOCAL.filter(k => k in g).map(k => [k, g[k]])), ...d.g })); } catch {} redrawAll(); },
  redraw: () => redrawAll(), sheet: h => openSheet(h), close: () => shut(), home: () => { if (!S.ready) editSheet(); }, signedIn: () => { if (location.hash === '#me') route(); else location.hash = 'me'; if (!S.ready) editSheet(); },
  claim: async (from, to) => { await CLIPS.claim(from, to); clips.forEach(c => { if ((c.owner || '') === from) c.owner = to; }); }, wipe: () => [KEY, GEARKEY].forEach(k => localStorage.removeItem(k))
});
const STAT = ['Not yet', 'Learning', 'Landed'];
const st = id => S.status[id] || 0, sportTricks = () => all.filter(t => t.sport === S.sport);

/* ---------- 3D ---------- */
let W = null, view = '', trickId = '', paused = false, clips = [], guest = null, guestH = '';
const myClips = () => clips.filter(c => !c.owner || c.owner === ACCOUNT.owner());
const guestRider = () => ({ sport: guest.sport, goofy: guest.goofy, ...guest.look, poles: guest.disc !== 'park' });
const rider = () => { if (view === 'u' && guest) return guestRider(); const g = gear(); return { sport: S.sport, goofy: S.goofy, cm: g.inches ? g.inches * 2.54 : 175, kg: g.lb ? g.lb / 2.2046 : 74, skiLen: g.len, tip: g.tip, waist: g.waist, tail: g.tail, twin: g.twin !== 'no', mount: g.mount, bsl: g.bsl, boardLen: S.boardLen, jacket: S.jacket, pants: S.pants, helmet: S.helmet, skin: S.skin, poles: S.disc !== 'park' }; };
const bag = () => sportTricks().filter(t => st(t.id) === 2 && ['jump', 'rail'].includes(t.motion.kind));
const B = (name, sport, look, ids) => ({ name, sport, ...look, ids, bag: ids.map(i => byId[i].motion), want: ['jump', 'rail'], poles: false });
const BOTS = [
  { ...B('Pip', 'ski', { cm: 168, kg: 62, jacket: '#1b46d1', pants: '#f4f6ff', helmet: '#101a3c', skin: '#8a5a3c' }, ['pop', 'safety', '180', 'box', 'slide']), lane: 5, v: 6.6 },
  { ...B('Moss', 'board', { cm: 181, kg: 80, jacket: '#ffd23f', pants: '#101a3c', helmet: '#101a3c', skin: '#e0ac86' }, ['b-air', 'b-indy', 'b-fs180', 'b-fs360', 'b-5050', 'b-board']), lane: -4.5, v: 7.7 },
  { ...B('Juno', 'ski', { cm: 160, kg: 55, jacket: '#ffffff', pants: '#c93a7a', helmet: '#c93a7a', skin: '#e8bd9c' }, ['pop', '360', '360safety', '540', 'rail', '270out']), lane: 2, v: 7.4 },
  { ...B('Tuck', 'board', { cm: 172, kg: 90, jacket: '#c93a7a', pants: '#1b46d1', helmet: '#ffffff', skin: '#6d4630', goofy: true }, ['b-air', 'b-melon', 'b-bs180', 'b-5050']), lane: -6.5, v: 6.3 }];
const motions = { ride: () => W.ride(), me: () => W.show(), u: () => W.show(), trick: () => W.demo(byId[trickId].motion) };
function sync3d() { if (!W) return; document.body.dataset.view = view; const on = view !== 'tricks' && !document.hidden; if (on) { motions[view](); $('play').textContent = W.paused() ? 'Play' : 'Pause'; } W.run(on && !(view === 'ride' && paused) && !W.isStill()); }
async function start3d() {
  try {
    const m = await import('./world.js'); const L = $('labels'), tag = (txt, cls, f) => { const b = document.createElement('button'), s = document.createElement('span'); s.textContent = txt; b.className = cls; b.hidden = true; b.append(s); b.onclick = f; L.append(b); return b; };
    const meTag = tag(S.name || 'You', 'you', () => location.hash = 'me');
    W = m.makeWorld($('canvas'), { labels: { me: meTag } }); W.meTag = meTag; if (matchMedia('(prefers-reduced-motion:reduce)').matches) { W.still(true); $('pause').hidden = true; }
    W.setMe(rider()); W.setBots(BOTS.map((b, i) => ({ ...b, el: tag(`${b.name}, robot`, '', () => botSheet(i)) })));
    W.setPick(f => { const p = byId[S.pick]?.motion, b = bag().map(t => t.motion).filter(m => m.kind === f.kind); if (p && p.kind === f.kind && byId[S.pick].sport === S.sport) return p; if (b.length) return b[Math.floor(Math.random() * b.length)]; return f.kind === 'jump' ? { kind: 'jump' } : null; }, m => { const t = all.find(t => t.motion === m); $('called').textContent = t ? t.name : ''; clearTimeout(W.ct); W.ct = setTimeout(() => $('called').textContent = '', 3200); });
    sync3d(); window.lapsReady = true;
  } catch (e) { console.warn(e); $('no3d').hidden = false; $('canvas').hidden = true; }
}
const redraw = () => { if (W) { W.setMe(rider()); W.meTag.firstChild.textContent = S.name || 'You'; sync3d(); } };

/* ---------- pages ---------- */
const row = t => `<button class="t" data-open="${t.id}" data-s="${st(t.id)}"><strong>${t.name}</strong><span>${DISC[t.disc]}, ${LEVELS[t.level].toLowerCase()}</span><em>${STAT[st(t.id)]}</em></button>`;
const levelName = () => { const l = TRICKS.levelOf(S.sport, S.disc, S.status); return l ? LEVELS[l] : 'New here'; };
function drawRide() {
  $('hello').innerHTML = `<strong>${esc(S.name || 'Your rider')}</strong><span>${S.sport === 'ski' ? 'Skier' : 'Snowboarder'}, ${levelName().toLowerCase()}</span>`;
  $('pick').textContent = byId[S.pick]?.sport === S.sport ? `Next feature: ${byId[S.pick].name}` : bag().length ? 'Next feature: from my bag' : 'Choose a trick to throw';
}
function drawTricks() {
  document.querySelectorAll('#sport button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === S.sport));
  $('discs').innerHTML = Object.entries(DISCS).map(([k, v]) => `<button data-d="${k}" aria-pressed="${S.disc === k}">${v}</button>`).join('');
  const q = $('find').value.trim().toLowerCase(), up = TRICKS.next(S.sport, S.disc, S.status);
  $('upnext').innerHTML = q || !up.length ? '' : `<h2>Up next for you</h2>${up.map(row).join('')}`;
  const ts = sportTricks().filter(t => q ? `${t.name} ${DISC[t.disc]} ${LEVELS[t.level]} ${t.motion.grab || ''}`.toLowerCase().includes(q) : S.disc === 'all' || t.disc === S.disc || t.disc === 'base');
  $('list').innerHTML = LEVELS.map((n, l) => { const g = ts.filter(t => t.level === l); return g.length ? `<h2>${n}</h2>${g.map(row).join('')}` : ''; }).join('') || '<p class="soft">Nothing matches that. Try a shorter word.</p>';
}
const clipGrid = cs => cs.length ? `<div class="clips">${cs.map(c => { const u = c.url ||= CLIPS.url(c); return `<button data-clip="${c.id}" aria-label="Open ${esc(byId[c.trick]?.name)} clip">${c.type.startsWith('image') ? `<img src="${u}" alt="">` : `<video src="${u}#t=0.1" muted playsinline preload="metadata"></video>`}<span>${esc(byId[c.trick]?.name)}</span></button>`; }).join('')}</div>` : '';
function drawTrick() {
  const t = byId[trickId], s = st(t.id), b = Object.keys(TRICKS.builds(t)), after = all.filter(x => x.needs.includes(t.id)), pill = x => `<button data-open="${x.id}">${x.name}${st(x.id) === 2 ? ', landed' : ''}</button>`;
  $('v-trick').innerHTML = `<button class="back" data-back>Back to tricks</button><h1>${t.name}</h1><p class="soft">${DISC[t.disc]}, ${LEVELS[t.level].toLowerCase()}. Builds ${b.join(' and ').toLowerCase()}.</p>
  <div class="seg wide" role="group" aria-label="Your progress">${STAT.map((l, i) => `<button data-v="${i}" id="s-${i}" aria-pressed="${s === i}">${l}</button>`).join('')}</div>
  ${t.note ? `<div class="fix care"><p>${t.note}</p></div>` : ''}
  <ol class="how">${t.how.map((h, i) => `<li><b>${i + 1}</b><span>${h}</span></li>`).join('')}</ol><div class="fix"><p><b>If it’s not working:</b> ${t.fix}</p></div>
  ${t.needs.length ? `<h2>Learn first</h2><div class="pills">${t.needs.map(k => pill(byId[k])).join('')}</div>` : ''}${after.length ? `<h2>Opens up</h2><div class="pills">${after.map(pill).join('')}</div>` : ''}
  <h2>Your clips</h2><div class="row" style="flex-wrap:wrap"><span class="pick">Add a landed clip<input type="file" accept="video/*,image/*" data-kind="landed" aria-label="Add a landed clip"></span><span class="pick alt">Add progress<input type="file" accept="video/*,image/*" data-kind="progress" aria-label="Add a progress clip"></span></div><p class="soft" id="clipMsg" role="status">Clips stay on this device. Keep the originals in your camera roll.</p>${clipGrid(myClips().filter(c => c.trick === t.id))}`;
}
function drawMe() {
  const g = gear(), kit = (a, b, c) => [g[a], g[b], g[c]].filter(Boolean).join(' '), landed = sportTricks().filter(t => st(t.id) === 2).sort((a, b) => b.level - a.level), din = S.sport === 'ski' && mine(g, 'bsl') && mine(g, 'lb', 'kg') ? DIN.calc(g) : null;
  const facts = S.sport === 'ski' ? [['Skis', kit('skiBrand', 'skiModel', 'skiYear') || 'Not added'], ['Boots', kit('bootBrand', 'bootModel', 'bootYear') || 'Not added'], ['DIN', din?.ok ? din.z : 'Finish your gear to see it']] : [['Board', S.boardLen ? S.boardLen + ' cm' : 'Not added'], ['Stance', S.goofy ? 'Goofy, right foot forward' : 'Regular, left foot forward']];
  $('v-me').innerHTML = `<div class="row" style="justify-content:space-between"><h1>${esc(S.name || 'Your rider')}</h1><button data-edit>Edit</button></div><p class="soft">${S.sport === 'ski' ? 'Skier' : 'Snowboarder'}, ${DISCS[S.disc].toLowerCase()}, ${levelName().toLowerCase()}</p>
  ${stats(S.sport, S.status)}
  <h2>Bag of tricks</h2>${landed.length ? `<div class="pills">${landed.map(t => `<button data-open="${t.id}">${t.name}</button>`).join('')}</div>` : '<p class="soft">Mark a trick as landed and it goes in here. Your rider starts doing it on the mountain too.</p><button data-quick class="main">Add what I can already do</button>'}${landed.length ? '<p><button data-quick>Add more</button></p>' : ''}
  <h2>Setup</h2><dl class="facts">${facts.map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>${S.sport === 'ski' ? '<p><a href="/gear.html#gear">Edit gear</a></p>' : ''}
  <h2>Clips</h2>${clipGrid(myClips()) || '<p class="soft">Open any trick to add a video or photo.</p>'}${ACCOUNT.section()}`;
}
const stats = (sport, status) => `<div class="stats">${TRICKS.attributes(sport, status).map(([a, v]) => `<div><span>${a}</span><span class="num">${v}</span><i style="--v:${v}%"></i></div>`).join('')}</div>`;
function drawGuest() { // someone's public profile
  const u = guest, h = guestH; if (!u) { $('v-u').innerHTML = `<p class="soft" role="status">${u === null ? 'Loading…' : u === false ? 'This profile is private or doesn’t exist.' : 'No connection. Try again when you have signal.'}</p>`; return; }
  const landed = all.filter(t => t.sport === u.sport && u.status[t.id] === 2).sort((a, b) => b.level - a.level), l = TRICKS.levelOf(u.sport, DISCS[u.disc] ? u.disc : 'all', u.status), kit = (...k) => k.map(x => u.gear[x]).filter(Boolean).join(' '), rows = u.sport === 'ski' ? [['Skis', kit('skiBrand', 'skiModel', 'skiYear')], ['Boots', kit('bootBrand', 'bootModel', 'bootYear')]].filter(r => r[1]) : [];
  $('v-u').innerHTML = `<h1>${esc(u.name || h)}</h1><p class="soft">@${esc(u.handle)}. ${u.sport === 'ski' ? 'Skier' : 'Snowboarder'}${l ? ', ' + LEVELS[l].toLowerCase() : ''}</p>${stats(u.sport, u.status)}<h2>Bag of tricks</h2>${landed.length ? `<div class="pills">${landed.map(t => `<button data-open="${t.id}">${t.name}</button>`).join('')}</div>` : '<p class="soft">Nothing landed yet.</p>'}${rows.length ? `<h2>Setup</h2><dl class="facts">${rows.map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>` : ''}`; }
function openGuest(h) { guest = null; guestH = h; ACCOUNT.profile(h).then(r => r.ok ? r : r.status === 404 ? false : undefined, () => undefined).then(r => { if (guestH !== h) return; guest = r; if (view === 'u') { drawGuest(); redraw(); } }); }
const draw = { ride: drawRide, tricks: drawTricks, trick: drawTrick, me: drawMe, u: drawGuest };
function route() { if (/^#signin=/.test(location.hash) && view) return ACCOUNT.boot(); const was = view, h = location.hash.slice(1), t = h.startsWith('t-') && byId[h.slice(2)]; trickId = t ? t.id : trickId; const v = t ? 'trick' : /^u-[a-z0-9_]+$/i.test(h) ? 'u' : ['ride', 'tricks', 'me'].includes(h) ? h : 'ride', same = v === view; view = v; document.body.dataset.view = v; if (v === 'u' && (was !== 'u' || guestH !== h.slice(2))) openGuest(h.slice(2)); if (W && (was === 'u') !== (v === 'u')) W.setMe(rider());
  if (t && t.sport !== S.sport) { S.sport = t.sport; save(); if (W) W.setMe(rider()); } draw[v](); $('demoBar').hidden = v !== 'trick' || !W;
  document.querySelectorAll('.dock a').forEach(a => a.getAttribute('href') === '#' + (v === 'trick' ? 'tricks' : v === 'u' ? '' : v) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); if (!same || t) scrollTo(0, v === 'tricks' ? route.y || 0 : 0); $('slow').setAttribute('aria-pressed', false); sync3d(); }
addEventListener('scroll', () => { if (view === 'tricks') route.y = scrollY; }, { passive: true });

function redrawAll() { if (!view) return; draw[view](); redraw(); }

/* ---------- sheets ---------- */
const sheet = $('sheet'), openSheet = h => { sheet.innerHTML = h; if (!sheet.open) sheet.showModal(); }, shut = () => sheet.close();
sheet.addEventListener('close', () => sheet.innerHTML = ''); sheet.addEventListener('click', e => { if (e.target === sheet && S.ready || e.target.closest('[data-shut]')) shut(); }); sheet.addEventListener('cancel', e => { if (!S.ready) e.preventDefault(); });
function botSheet(i) { const b = BOTS[i]; openSheet(`<h2>${b.name}</h2><p class="soft">Robot ${b.sport === 'ski' ? 'skier' : 'snowboarder'}. Not a real person.</p><h3 style="margin:16px 0 8px">Bag of tricks</h3><div class="pills">${b.ids.map(k => `<button data-open="${k}">${byId[k].name}</button>`).join('')}</div><p><button data-shut class="main">Close</button></p>`); }
const COL = { jacket: ['#ff5a2b', '#1b46d1', '#ffd23f', '#c93a7a', '#ffffff', '#101a3c'], pants: ['#101a3c', '#f4f6ff', '#1b46d1', '#ff5a2b', '#c93a7a', '#6b7391'], helmet: ['#f4f6ff', '#101a3c', '#ff5a2b', '#1b46d1', '#ffd23f', '#c93a7a'], skin: ['#f0cbb0', '#e0ac86', '#c98d62', '#a06a45', '#7b4d32', '#54331f'] };
function editSheet() {
  const g = gear(), first = !S.ready, seen = mine(g, 'lb', 'kg', 'ft', 'inch', 'cm'), lb = seen && g.lb ? Math.round(g.lb) : '', inch = seen && g.inches ? g.inches : null, sel = (id, v, o) => `<select id="${id}">${Object.entries(o).map(([k, n]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  openSheet(`<form id="edit"><h2>${first ? 'Make your rider' : 'Edit your rider'}</h2>${first ? '<p class="soft">You can change all of this later. <button type="button" class="back" data-signin>I have an account</button></p>' : ''}<div class="form">
  <label class="full">Name<input id="e-name" maxlength="24" autocomplete="off" value="${esc(S.name)}"></label>
  <label>I ride<span>${sel('e-sport', S.sport, { ski: 'Skis', board: 'Snowboard' })}</span></label><label>Focus<span>${sel('e-disc', S.disc, DISCS)}</span></label>
  <div><span class="lab">Height</span><div class="pair" style="margin-top:5px"><input id="e-ft" aria-label="Feet" placeholder="ft" inputmode="numeric" value="${inch ? Math.floor(inch / 12) : ''}"><input id="e-in" aria-label="Inches" placeholder="in" inputmode="decimal" value="${inch ? Math.round(inch % 12 * 4) / 4 : ''}"></div></div><label>Weight, lb<input id="e-lb" inputmode="decimal" value="${lb}"></label>
  <label>Board stance<span>${sel('e-goofy', S.goofy ? '1' : '0', { 0: 'Regular', 1: 'Goofy' })}</span></label><label>Board length, cm<input id="e-board" inputmode="numeric" value="${S.boardLen || ''}"></label>
  ${Object.entries(COL).map(([k, cs]) => `<div class="full"><span class="lab">${{ jacket: 'Jacket', pants: 'Pants', helmet: 'Helmet', skin: 'Skin' }[k]}</span><div class="cols">${cs.map((c, i) => `<label style="--c:${c}"><input type="radio" name="${k}" value="${c}" aria-label="${k} color ${i + 1}" ${S[k] === c ? 'checked' : ''}></label>`).join('')}</div></div>`).join('')}</div><button class="main" style="width:100%">${first ? 'Drop in' : 'Save'}</button></form>`);
}
function quickSheet() { openSheet(`<h2>What can you land?</h2><p class="soft">Tick your hardest ones. Everything they build on gets ticked too.</p><div>${sportTricks().filter(t => S.disc === 'all' || t.disc === S.disc || t.disc === 'base').map(t => `<label class="t" style="cursor:pointer"><strong>${t.name}</strong><span>${LEVELS[t.level]}</span><em><input type="checkbox" style="width:26px;height:26px;min-height:0;accent-color:var(--hot)" data-q="${t.id}" ${st(t.id) === 2 ? 'checked' : ''}></em></label>`).join('')}</div><p style="position:sticky;bottom:-22px;background:var(--bg);padding:12px 0;margin:0"><button data-shut class="main" style="width:100%">Done</button></p>`); }
function clipSheet(id) { const c = clips.find(c => c.id === id); if (!c) return; openSheet(`${c.type.startsWith('image') ? `<img src="${c.url}" alt="${esc(byId[c.trick]?.name)}">` : `<video src="${c.url}" controls playsinline autoplay loop muted></video>`}<h2 style="margin-top:14px">${esc(byId[c.trick]?.name)}</h2><p class="soft">${c.kind === 'landed' ? 'Landed' : 'Progress'}, ${new Date(c.at).toLocaleDateString()}</p><div class="row"><button data-shut class="main">Close</button><button data-del="${c.id}">Delete clip</button></div>`); }

/* ---------- events ---------- */
// landing a trick also ticks the ones it builds on
const setStatus = (id, v) => { if (v === 2) TRICKS.path(id).forEach(k => { if (st(k) !== 2) { S.status[k] = 2; S.dates[k] = Date.now(); } }); else { S.status[id] = v; delete S.dates[id]; } save(); };
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.open) { shut(); location.hash = 't-' + d.open; }
  else if (d.back !== undefined) location.hash = 'tricks'; else if (d.edit !== undefined) editSheet(); else if (d.quick !== undefined) quickSheet(); else if (d.clip) clipSheet(d.clip);
  else if (d.d) { S.disc = d.d; save(); drawTricks(); redraw(); } else if (b.closest('#sport')) { S.sport = d.v; save(); drawTricks(); redraw(); }
  else if (b.closest('.wide')) { setStatus(trickId, +d.v); drawTrick(); $('s-' + d.v).focus({ preventScroll: true }); }
  else if (d.del) { if (d.sure) { try { await CLIPS.remove(d.del); clips = clips.filter(c => c.id !== d.del); shut(); draw[view](); } catch { b.textContent = 'Couldn’t delete it'; } } else { d.sure = 1; b.textContent = 'Tap again to delete'; } }
});
$('hello').onclick = () => location.hash = 'me';
$('pause').onclick = () => { paused = !paused; $('pause').textContent = paused ? 'Ride' : 'Pause'; W?.run(!paused); };
$('pick').onclick = () => { const o = sportTricks().filter(t => ['jump', 'rail'].includes(t.motion.kind)); openSheet(`<h2>What should your rider do?</h2><p class="soft">It happens on the next matching jump or rail.</p><div class="pills" style="margin:14px 0">${bag().length ? '<button data-pick="">From my bag</button>' : ''}${o.map(t => `<button data-pick="${t.id}">${t.name}</button>`).join('')}</div><button data-shut>Close</button>`); };
sheet.addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (b) { S.pick = b.dataset.pick; save(); shut(); drawRide(); } });
sheet.addEventListener('change', e => { if (e.target.dataset.q) { setStatus(e.target.dataset.q, e.target.checked ? 2 : 0); sheet.querySelectorAll('[data-q]').forEach(x => x.checked = st(x.dataset.q) === 2); draw[view](); } });
sheet.addEventListener('submit', e => { if (e.target.id !== 'edit') return; e.preventDefault(); const v = id => $(id).value.trim(), n = id => { const x = parseFloat(v(id)); return isFinite(x) && x > 0 ? x : null; };
  S.name = v('e-name'); S.sport = v('e-sport'); S.disc = v('e-disc'); S.goofy = v('e-goofy') === '1'; S.boardLen = n('e-board'); Object.keys(COL).forEach(k => { const r = sheet.querySelector(`[name=${k}]:checked`); if (r) S[k] = r.value; }); S.ready = true; save();
  const g = gear(), ft = n('e-ft'), lb = n('e-lb'), m = { ...g.mine }; if (ft) { g.inches = ft * 12 + (n('e-in') || 0); m.ft = 1; } if (lb) { g.lb = lb; m.lb = 1; } if (ft || lb) { g.mine = m; try { localStorage.setItem(GEARKEY, JSON.stringify(g)); } catch {} }
  shut(); draw[view](); redraw(); });
$('v-trick').addEventListener('change', async e => { const f = e.target.files?.[0], kind = e.target.dataset.kind; if (!f) return; const id = trickId, msg = $('clipMsg');
  if (!/^(video|image)\//.test(f.type || 'video/')) return msg.textContent = 'That isn’t a photo or video.'; if (f.size > 250e6) return msg.textContent = 'That file is over 250 MB. Trim it and try again.'; msg.textContent = 'Saving…';
  try { clips.unshift(await CLIPS.add(f, id, kind, ACCOUNT.owner())); if (kind === 'landed') setStatus(id, 2); else if (!st(id)) setStatus(id, 1); if (view === 'trick') drawTrick(); } catch { msg.textContent = 'There wasn’t room to save that. Free up space or trim the clip.'; } });
$('find').addEventListener('input', drawTricks);
$('play').onclick = () => { const p = !W.paused(); W.pauseDemo(p); $('play').textContent = p ? 'Play' : 'Pause'; if (!p) { W.still(false); W.run(true); } };
$('slow').onclick = () => { const on = $('slow').getAttribute('aria-pressed') !== 'true'; $('slow').setAttribute('aria-pressed', on); W.slow(on); };
document.addEventListener('visibilitychange', () => { if (W) W.run(!document.hidden && view !== 'tricks' && !(view === 'ride' && paused) && !W.isStill()); });
addEventListener('hashchange', route); const viaLink = ACCOUNT.linking(); route(); if (!S.ready && !viaLink && view !== 'u') editSheet(); ACCOUNT.boot();
CLIPS.all().then(c => { clips = c; if (c.length && view !== 'ride') draw[view](); }).catch(() => {});
start3d().then(() => $('demoBar').hidden = view !== 'trick' || !W);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
}
