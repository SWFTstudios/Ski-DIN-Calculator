/* Friends' riders: computer riders who ride the way a friend does, with their look and their name. style.js learns the style and rides it, src/guests.js
   keeps a sent one behind a link. Your own goes to nobody until you send it, by link or to the group you ride with, and what was learned stays on this device. */
/* app: {world(), esc, name(n), card(), dress(card), sport(), ride(), sheet(html), group: {code, guest(id)}, alone()} */
const makeGuestBook = app => {
  const $ = id => document.getElementById(id), esc = app.esc, KEEP = 30, ID = /^[a-hjkmnp-z2-9]{20}$/, BOOK = 'steez-guests', STYLE = 'steez-style', HOUR = 36e5, SPORT = { ski: 'skis', board: 'snowboard' };
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { console.warn(e); } };
  const was = read(BOOK) || {}, list = (Array.isArray(was.list) ? was.list : []).filter(g => g && ID.test(g.id) && g.card?.style), mine = was.mine && typeof was.mine === 'object' ? was.mine : {};
  let off = was.off === true, me = false, note = '', wanted = '', study = null, saved = 0, busy = false;
  const W = () => app.world(), keep = () => write(BOOK, { list, mine, off }), link = id => `${location.origin}/play#rider-${id}`, known = t => Object.assign(new Error(t), { known: true });
  const mySport = () => app.sport() === 'board' ? 'board' : 'ski', myStyle = () => study?.card(mySport()) || null, myCard = () => ({ ...app.card(), sport: mySport(), style: myStyle() });
  // Everyone whose rider may turn up. You are on it yourself once you asked to meet your own, until the game is closed.
  function show() {
    const w = W(); if (!w) return; const own = me && myStyle() && { id: 'me', card: { ...myCard(), name: app.name() || 'You' } };
    w.guests(off ? [] : [...own ? [own] : [], ...list.filter(g => g.on)].map(g => ({ ...app.dress(g.card), id: g.id, name: g.card.name, style: g.card.style })));
  }

  /* ---------- getting one ---------- */
  const ask = async id => { const r = await fetch('/api/guest/' + id).catch(() => null); if (r?.ok) { const c = await r.json().catch(() => null); if (c?.style && c.name) return c; } return r?.status || 0; };
  async function fetchOne(id) {
    let g = list.find(g => g.id === id); const c = await ask(id);
    if (typeof c === 'number') { if (g && c !== 404) return g; if (g) drop(g); throw known(c === 404 ? 'That rider is gone. Their owner took them back, or hasn’t played for 90 days.' : c === 429 ? 'Too many tries. Wait a minute and open the link again.' : 'The rider couldn’t be loaded. Check your signal and open the link again.'); }
    if (!W().styleWords(c)) throw known('This rider can’t be opened. Ask for a new link.');
    if (g) Object.assign(g, { card: c, at: Date.now(), on: true }); else { list.unshift(g = { id, card: c, at: Date.now(), on: true }); list.length = Math.min(list.length, KEEP); } keep(); show(); return g;
  }
  const drop = g => { const i = list.indexOf(g); if (i >= 0) list.splice(i, 1); keep(); };
  const invited = () => { const m = location.hash.match(/^#rider-([a-z0-9]{20})$/); if (!m || !ID.test(m[1])) return false; wanted = m[1]; history.replaceState(null, '', '/play#ride'); return true; };
  async function answer() {
    const id = wanted; wanted = ''; app.sheet('<div class="rideSettings"><h2>A rider for you</h2><p role="status">Getting their rider…</p></div>');
    let g; try { g = await fetchOne(id); } catch (e) { return app.sheet(`<div class="rideSettings"><div class="brand"><h2>No rider here</h2><button data-shut>Done</button></div><p>${esc(e.known ? e.message : 'This rider can’t be opened.')}</p></div>`); }
    app.sheet(`<div class="rideSettings"><div class="brand"><h2>Meet ${esc(g.card.name)}’s rider</h2><button data-shut>Not now</button></div><p>${esc(W().styleWords(g.card))}</p><p class="soft">The computer rides it, in ${esc(g.card.name)}’s style, look and name. From now on they may turn up on mountains ${esc(g.card.name)} has ridden, also when ${esc(g.card.name)} isn’t playing.${off ? ' Friends’ riders are switched off. Riding together switches them on.' : ''}</p><button class="main" id="guestGo">Ride together now</button><p class="msg" id="guestMsg" role="alert"></p></div>`);
    $('guestGo').onclick = () => together(g.id);
  }
  function together(id) {
    if (off) { off = false; keep(); } const g = list.find(g => g.id === id); if (g && !g.on) { g.on = true; keep(); } show();
    const why = app.alone() || W().meet(id); if (why) return tell(why); app.ride();
  }

  /* ---------- sending yours ---------- */
  const post = (method, s, body) => fetch('/api/guest' + (s ? '/' + s.id : ''), { method, body: body && JSON.stringify(body), headers: s ? { 'x-guest-key': s.key } : {} }).catch(() => null);
  async function send() { // gives the id. Each of skis and snowboard has one, which keeps up with how you ride
    const k = mySport(), c = myCard(); if (!c.style) throw known('Ride a little more first, so there is a style to send.');
    if (mine[k]) { const r = await post('PUT', mine[k], c); if (r?.ok) { mine[k].at = Date.now(); keep(); return mine[k].id; } if (r?.status !== 404) throw known('That didn’t go through. Try again in a minute.'); delete mine[k]; keep(); }
    const r = await post('POST', null, c), j = await r?.json().catch(() => null); if (!r?.ok || !j?.id) throw known(r?.status === 429 ? 'Too many tries. Wait a minute.' : 'Your rider couldn’t be sent. Try again later.');
    mine[k] = { id: j.id, key: j.key, at: Date.now() }; keep(); return j.id;
  }
  async function takeBack(k) { const r = await post('DELETE', mine[k]); if (!r?.ok) throw known('That didn’t go through. Check your signal and try again.'); delete mine[k]; keep(); }
  async function pass(id) { // the phone's own share sheet needs a fresh tap, so this runs straight from a button
    if (navigator.share && matchMedia('(pointer:coarse)').matches) try { return await navigator.share({ title: 'STEEZ!', text: 'Ride with my rider', url: link(id) }); } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(link(id)); tell('Link copied. Send it to a friend.'); } catch { tell(link(id)); }
  }
  // Now and then: a rider you sent keeps up with you, and your friends' riders keep up with them. One that was taken back leaves here too.
  async function refresh() {
    if (busy || !navigator.onLine) return; busy = true; let changed = false;
    try {
      const k = mySport(), s = mine[k]; if (s && Date.now() - s.at > 20 * HOUR && myStyle()) await send().catch(e => console.warn(e));
      for (const g of [...list]) if (Date.now() - g.at > 12 * HOUR) {
        const c = await ask(g.id); if (!list.includes(g)) continue; if (c === 404) { drop(g); show(); } else if (typeof c === 'object' && W()?.styleWords(c)) { g.card = c; g.at = Date.now(); keep(); changed = true; } else break;
        await new Promise(r => setTimeout(r, 3000));
      }
    } finally { busy = false; } if (changed) show();
  }

  /* ---------- its page in the menu ---------- */
  const tell = t => { note = t; if ($('guestMsg')) $('guestMsg').textContent = t; };
  const act1 = (what, id, text, more = '') => `<button data-guest="${what}" data-id="${id}" ${more}>${text}</button>`;
  const row = g => `<li><b translate="no"${FLAGS.attr(g.card.look?.flag)}>${esc(g.card.name)}</b><span>${esc(`On ${SPORT[g.card.sport] || 'skis'}. ${W()?.styleWords(g.card) || ''}`)}</span><div class="row">${act1('meet', g.id, 'Ride together')}${act1('turn', g.id, g.on ? 'Showing' : 'Hidden', `aria-pressed="${!!g.on}"`)}${act1('drop', g.id, 'Remove', `aria-label="Remove ${esc(g.card.name)}’s rider"`)}</div></li>`;
  function inside() {
    const k = mySport(), st = myStyle(), s = mine[k], other = k === 'ski' ? 'board' : 'ski', left = Math.ceil(90 - (study?.time(k) || 0));
    return `<p>The game learns how your friends ride. A computer rider with their style, look and name may turn up on mountains they have ridden, also when they aren’t playing.</p>
      <div class="row">${act1('all', '', off ? 'Friends’ riders: Off' : 'Friends’ riders: On', `aria-pressed="${!off}"`)}</div>${off ? '<small>You ride without them. Nobody turns up until you switch this on.</small>' : ''}
      ${list.length ? `<h4>Your friends’ riders</h4><ul>${list.map(row).join('')}</ul>` : '<p class="soft">Nobody yet. When a friend sends you a link, their rider waits for you here.</p>'}
      <h4>Your own rider</h4>${st ? `<p>${esc(W()?.styleWords({ sport: k, style: st }) || '')}</p>
        <label class="lab">Name over their head<input id="guestName" maxlength="16" autocomplete="off" value="${esc(app.name())}"></label>
        <div class="row">${s ? act1('pass', s.id, 'Send link', 'class="main"') : act1('send', '', 'Make a link')}${app.group.code ? act1('group', '', 'To my group') : ''}${s ? act1('back', k, 'Take back') : ''}${act1('me', '', 'Meet your own rider')}</div>
        <small>Nobody has your rider until you send it. Anyone with the link sees the name above, your rider’s clothes, how you ride and which mountains, never where you are or how big you are. A nickname works fine. It keeps up with you while you play, and goes when you take it back or after 90 days without playing.</small>`
      : `<p>Ride ${left > 60 ? 'about a minute and a half' : `${Math.max(5, left)} seconds`} more on ${SPORT[k]} and your own rider is ready. It learns your speed, turns and tricks from every run.</p>`}
      ${mine[other] ? `<div class="row">${act1('back', other, `Take back your rider on ${SPORT[other]}`)}</div>` : ''}${study?.time(k) ? `<div class="row">${act1('forget', '', 'Forget how I ride')}</div>` : ''}<p class="msg" id="guestMsg" role="alert">${esc(note)}</p>`;
  }
  const draw = () => { const el = $('guestPage'); if (el) { const n = $('guestName')?.value; el.innerHTML = inside(); if (n !== undefined && $('guestName')) $('guestName').value = n; } };
  const named = () => { const n = ($('guestName')?.value || '').trim().slice(0, 16); if (n) app.name(n); };
  const act = {
    all() { off = !off; keep(); show(); draw(); }, meet: id => together(id), pass,
    turn(id) { const g = list.find(g => g.id === id); g.on = !g.on; keep(); show(); draw(); }, drop(id) { drop(list.find(g => g.id === id)); show(); draw(); },
    async send() { named(); await send(); tell('The link is ready.'); draw(); }, async group() { named(); app.group.guest(await send()); tell('Your group has your rider.'); draw(); },
    async back(k) { await takeBack(k); tell('Taken back. It leaves your friends’ games the next time they play with a signal.'); draw(); },
    me() { named(); me = true; together('me'); },
    forget() { study = W().study(null); write(STYLE, study.data); tell('Forgotten. It starts learning again on your next run.' + (mine.ski || mine.board ? ' A rider you already sent stays until you take it back.' : '')); draw(); }
  };
  function wire() { const el = $('guestPage'); if (!el) return; note = ''; draw();
    el.onclick = async e => { const b = e.target.closest('[data-guest]'); if (!b || b.disabled) return; e.stopPropagation(); b.disabled = true; try { await act[b.dataset.guest](b.dataset.id, b); } catch (x) { console.warn(x); tell(x.known ? x.message : 'That didn’t work. Check your signal and try again.'); } if (b.isConnected) b.disabled = false; }; }
  const put = () => { if (study) { write(STYLE, study.data); saved = performance.now(); } };
  invited(); addEventListener('hashchange', () => { if (invited() && W()) setTimeout(answer); }); addEventListener('pagehide', put);
  return {
    ready() { study = W().study(read(STYLE)); saved = performance.now(); show(); if (wanted) answer(); setTimeout(refresh, 15000); },
    // Called while you ride. What was learned is saved now and then.
    tick() { if (study && performance.now() - saved > 20000) { put(); if (!busy) refresh(); } },
    // Someone in your group left theirs.
    async got(id) { if (Object.values(mine).some(s => s.id === id)) return null; const had = list.some(g => g.id === id); try { const g = await fetchOne(id); return had ? null : g.card; } catch (e) { console.warn(e); return null; } },
    // The name over one of the riders. world.js fills it in and moves it.
    tag() { const el = document.createElement('span'); el.className = 'ghost'; el.hidden = true; el.style.setProperty('--c', '#ceff29'); el.translate = false; el.append(document.createElement('b'), document.createElement('i')); $('crewTags').append(el); return el; },
    menu: { title: 'Friends’ riders', note: () => off ? 'Off' : list.length ? `${list.filter(g => g.on).length} may turn up` : 'Friends, ridden by the computer', html: () => `<div id="guestPage">${inside()}</div>`, wire }
  };
};
