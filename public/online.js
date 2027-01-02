/* Riding with friends: joining a group, who is in it, and lining up to drop in together. The other riders are drawn by world.js from
   the moves in net.js, and src/room.js passes those moves around. Groups are private: you need the link or the code to get in.
   You can also ride with whoever is on a world from the gallery (`pub`), or on the shared mountain (`lobby`): your group and one more (src/lobby.js). Those are
   strangers to each other: names are made up, nobody can write, and both are off until the server says they are open. */
const WAVES = ['Hey!', 'Nice one!', 'Follow me', 'Wait for me', 'Let’s take the lift', 'Want to race?', 'That was close', 'Oops', 'Again!', 'Thanks', 'This way', 'See you']; // for your own group. src/room.js counts them (PHRASES). Add at the end only
const makeOnline = app => {
  const $ = id => document.getElementById(id), esc = app.esc, KEY = 'laps-group', RATE = 66, UP = 10200 /* how long the ride up is given (END in rideup.js, and a second to load) */, FULL = 4003, GONE = 4004, MOVED = 4005;
  const COLOURS = ['#dbff71', '#ff9d5c', '#7fd0ff', '#ff8fc0', '#ffd84d', '#b79cff', '#7ff0c0', '#ffffff'];
  const keep = v => { try { v ? sessionStorage.setItem(KEY, JSON.stringify(v)) : sessionStorage.removeItem(KEY); } catch {} }, saved = () => { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; } };
  let code = '', key = '', ws = null, state = 'off', me = 0, riders = new Map(), tries = 0, retry = 0, timer = 0, heard = 0, pinged = 0, sent = 0, points = 0, sentCard = '', mates = [], mine = new Set(), wanted = '', note = '', round = false, event = '', count = 0, said = 0, drawn = 0, first = true, pub = null, full = 0, lined = -1e4, rule = 'all', lead = false /* you started this group */, poll = null /* the vote that is open */, lobby = null /* on the shared mountain: {id, run, name (made up), back (your own group)} */, went = null /* a friend who went there */;
  const W = () => app.world(), colour = n => COLOURS[(n - 1) % COLOURS.length], link = () => pub ? `${location.origin}/play#meet-${pub.id}` : `${location.origin}/play#join-${code}`, myName = () => pub ? pub.me || 'You' : lobby?.name || app.name() || 'You';
  const strange = () => !!(pub || lobby), card = () => strange() ? { ...app.me(), name: '' } : app.me(), door = () => pub ? `room/world-${pub.id}${pub.room ? '?room=' + pub.room : ''}` : `${lobby ? 'lobby' : 'room'}/${code}`;
  const where = () => `${location.protocol === 'http:' ? 'ws' : 'wss'}://${location.host}/api/${door()}`;
  const tidy = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6), good = c => /^[A-HJKMNP-Z2-9]{6}$/.test(c);
  const send = m => { if (ws?.readyState === 1 && ws.bufferedAmount < 20000) ws.send(m instanceof ArrayBuffer ? m : JSON.stringify(m)); }; // on a bad signal, skip moves instead of queueing old ones

  /* ---------- the others on this screen ----------
     In split screen everyone after the first rider takes a place in the group too, over a line of their own. Friends see them like anyone else. */
  function mateIn(m, i) {
    const s = m.ws = new WebSocket(where()), host = me; s.binaryType = 'arraybuffer'; m.host = host; m.n = 0; m.card = JSON.stringify(m.me());
    s.onopen = () => s.send(JSON.stringify({ t: 'hi', key: m.key, with: host, mute: true, ...m.me() }));
    s.onmessage = e => { if (typeof e.data !== 'string') return; let d; try { d = JSON.parse(e.data); } catch { return; } if (d.t === 'in') { m.n = d.you; mine.add(d.you); if (riders.has(d.you)) drop1(d.you); } };
    s.onclose = e => { if (s !== m.ws) return; m.ws = null; m.n = 0; m.wait = performance.now() + 4000; if (e.code === FULL) { m.full = true; note = 'The group is full, so not everyone here could join.'; draw(true); } };
  }
  function mateOut(m) { const s = m.ws; m.ws = null; m.n = 0; s?.close(1000); }
  function tellMates(now, away) {
    if (strange()) return; // among strangers everyone has an account and a screen of their own
    mates.forEach((m, i) => {
      if (m.ws && m.host !== me) mateOut(m); if (!m.ws) { if (!m.full && now > (m.wait || 0)) mateIn(m, i); return; }
      if (!m.n || m.ws.readyState !== 1) return; const p = m.stats(); if (!p) return;
      const card = JSON.stringify(m.me()); if (card !== m.card) { m.card = card; m.ws.send(JSON.stringify({ t: 'look', ...m.me() })); }
      if (now - (m.sent || 0) >= (away || p.v < .05 && p.surface !== 'air' && !p.held ? 900 : RATE - 8) && m.ws.bufferedAmount < 20000) { m.sent = now; m.ws.send(m.tell(away)); }
    });
  }

  /* ---------- connection ---------- */
  function connect() {
    clearTimeout(retry); if (!code) return; state = 'joining'; draw(true);
    const s = ws = new WebSocket(where()); s.binaryType = 'arraybuffer'; heard = pinged = performance.now();
    s.onopen = () => { if (s !== ws) return; sentCard = JSON.stringify(card()); send({ t: 'hi', key, ...card() }); };
    s.onmessage = e => { if (s !== ws) return; heard = performance.now(); if (e.data === 'pong') return; if (typeof e.data !== 'string') return W()?.hear(new DataView(e.data).getUint32(0, true), e.data.slice(4), me, strange()); let m; try { m = JSON.parse(e.data); } catch { return; } on[m.t]?.(m); };
    s.onclose = e => { if (s !== ws) return; ws = null;
      if (pub && e.code === FULL && full++ < 4) { pub.room = 0; retry = setTimeout(connect, 600); return; } // that room filled up: ask for another one
      if (lobby && [FULL, GONE, MOVED].includes(e.code)) return home(e.code === MOVED ? 'You went to the shared mountain in another window.' : 'Your place on the shared mountain is gone.');
      if (e.code === FULL) return quit(pub ? 'It’s full up there right now. Try again in a minute.' : 'That group is full. Eight can ride together.'); if (e.code === GONE) return quit(pub ? 'This world isn’t open for riding together any more.' : 'That group has ended. Start a new one.'); if (e.code === MOVED) return quit('You joined this group in another window.');
      state = 'lost'; retry = setTimeout(connect, Math.min(15000, 500 * 1.7 ** tries++)); draw(true); };
    clearInterval(timer); timer = setInterval(tick, RATE);
  }
  /* ---------- moving the group ----------
     The host asks everyone to come along to another mountain, and they have half a minute to answer (src/vote.js). Anyone can go anywhere by themselves. */
  const leader = () => { if (strange()) return 0; if (lead) return me; const all = [...riders.values()].sort((a, b) => a.n - b.n); return all.find(r => r.host)?.n || Math.min(me || 1e9, ...all.filter(r => !r.with).map(r => r.n)); };
  const nameOf = n => n === me ? myName() || 'You' : riders.get(n)?.name || 'The host';
  const leads = () => state === 'in' && !!code && !strange() && riders.size > 0 && leader() === me;
  function hold(m) { poll = { id: m.id, n: m.n, run: m.run, of: m.of, yes: m.yes, no: m.no, by: nameOf(m.n), until: performance.now() + m.left }; drawPoll(); app.voted?.(); }
  function drawPoll() {
    const el = $('crewVote'); if (!el) return; if (poll && performance.now() > poll.until + 4000) poll = null; const v = app.split() ? null : poll, said = v && (v.yes.includes(me) ? 'You said yes.' : v.no.includes(me) ? 'You said no.' : v.of.includes(me) ? '' : null);
    const html = !v || said === null ? '' : `<p><b>${esc(v.by)} wants to go to ${esc(app.place(v.run))}</b></p>${said ? `<p>${said}</p>` : '<div><button data-ballot="no">Stay here</button><button data-ballot="yes" class="yes">Let’s go</button></div>'}<small>${v.yes.length} of ${v.of.length} said yes · ${Math.max(0, Math.ceil((v.until - performance.now()) / 1000))} s left</small>`;
    if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html; el.hidden = !html; if ($('crewPage')) draw(true); }
  }
  const unanswered = () => !!poll && poll.of.includes(me) && !poll.yes.includes(me) && !poll.no.includes(me);
  function ballot(yes, mate) { if (!poll) return; const m = { t: 'ballot', id: poll.id, yes: !!yes }; if (mate) { if (mate.ws?.readyState === 1) mate.ws.send(JSON.stringify(m)); } else send(m); }
  function shout(text) { if (app.split()) return app.split().tell(text); const el = $('crewSay'); el.textContent = text; clearTimeout(said); said = setTimeout(() => el.replaceChildren(), 5000); }
  function drop1(n) { W()?.unfriend(n); riders.get(n)?.el.remove(); riders.delete(n); }
  const ours = c => mine.has(c.n) || mine.has(c.with);
  function clear() { for (const n of [...riders.keys()]) drop1(n); }
  function quit(why = '') { const s = ws; W()?.dig?.alone(); ws = null; code = ''; lobby = went = pub = poll = null; full = 0; asking = 0; rule = 'all'; lead = false; drawPoll(); state = 'off'; round = false; first = true; clearTimeout(retry); clearInterval(timer); stopCount(); keep(null); clear(); mates.forEach(m => { mateOut(m); m.full = false; }); mine.clear(); s?.close(1000); note = why; draw(true); if (why && !$('crewPage')) app.sheet(page()), wire(); }
  function join(c, name) { if (code) quit(); note = ''; code = c; tries = 0; app.name(name); key = saved()?.code === c && saved().key || [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join(''); keep({ code, key }); connect(); }
  // To the shared mountain, and back to your own group afterwards.
  async function goShared(run) {
    if (!app.signedIn()) return app.signIn('Sign in to ride on the shared mountain. It’s for riders who are 13 or older.');
    if (mates.length) return tell('Leave split screen first. Everyone on the shared mountain rides on their own screen.');
    const group = code; let r; try { r = await app.call('POST', 'lobby', { run, group }); } catch { return tell('Check your signal and try again.'); } if (code !== group) return;
    if (r.error === 'entry') return app.gate(() => { show(); goShared(run); }); // age, a parent's permission or the rules come first
    if (!r.ok) return r.error === 'signed_out' ? app.signIn('Sign in once more to ride on the shared mountain.') : tell({ full: 'Your friends’ side of that mountain is full. Four can ride together there.', apart: 'You can’t join your friends there right now.', held: 'You can’t ride on the shared mountain right now, because something was reported.', run: 'Pick one of the game’s own mountains first.', slow: 'Too many tries. Wait a minute.' }[r.error] || 'Couldn’t get there. Try again.');
    if (group) send({ t: 'shared', run: r.run }); quit(); lobby = { id: r.id, run: r.run, name: r.name, back: group }; code = r.id; tries = 0; keep({ code, lobby }); connect();
  }
  function home(why = '') { const back = lobby?.back; quit(); if (back) { join(back, app.name()); note = why; draw(true); } else if (why) { note = why; draw(true); } }
  /* Ride with whoever is on a world from the gallery: {id, run, name}. True, or why not ('' when another sheet took over). `then` is for after the way in. */
  async function meet(w, then) {
    if (!app.signedIn()) { app.signIn('Sign in to ride with people you don’t know. It’s for riders who are 13 or older.'); return ''; }
    if (mates.length) return 'Leave split screen first. Everyone here rides on their own screen.';
    let r; try { r = await app.call('POST', `room/world-${w.id}`, {}); } catch { return 'Check your signal and try again.'; }
    if (r.error === 'entry') { app.gate(() => meet(w).then(ok => ok === true ? then?.() : ok && (note = ok, show()))); return ''; } // age, a parent's permission or the rules come first
    if (!r.ok) return { signed_out: 'Sign in once more to ride here.', held: 'You can’t ride with others right now, because something was reported.', slow: 'Too many tries. Wait a minute.' }[r.error] || 'Couldn’t get there. Try again.';
    if (code) quit(); if (!await app.run(w.run)) return 'That one couldn’t be opened.'; pub = { id: w.id, run: w.run, name: w.name }; joinPub(); return true;
  }
  function joinPub() { note = ''; code = 'world'; tries = 0; key = [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join(''); keep({ code, key, pub }); connect(); }
  function seat(c) { // someone came in, or changed their clothes or mountain
    const old = riders.get(c.n), el = old?.el || document.createElement('span'); if (!old) { el.hidden = true; el.append(document.createElement('b'), document.createElement('i')); el.style.setProperty('--c', colour(c.n)); $('crewTags').append(el); }
    el.firstChild.textContent = c.name; FLAGS.on(el.firstChild, c.look?.flag); riders.set(c.n, { ...c, el, final: old?.final || null, result: old?.result ?? null }); W()?.friend(c.n, { ...app.dress(c), name: c.name, run: c.run, el });
  }
  /* Contests with the group (contestui.js): everyone lines up at the start of the same event, and each tells the others their time or score. */
  const events = {
    get on() { return !!code && !strange() && riders.size > 0; }, drop(event, run) { send({ t: 'drop', event, run }); if (!app.riding()) app.ride(); },
    result(event, v) { send({ t: 'result', event, v }); }, field: () => [...riders.values()].map(r => ({ name: r.name, flag: r.look?.flag, colour: colour(r.n), v: r.result ?? null, away: !r.at || r.at.away }))
  };
  const on = {
    result(m) { const r = riders.get(m.n); if (r && m.event === event) { r.result = m.v; } },
    in(m) { me = m.you; rule = m.rule || 'all'; lead = !!m.host; poll = null; if (pub) { pub.me = m.name; pub.room = m.room; full = 0; keep({ code, key, pub }); } mine.add(me); state = 'in'; tries = 0; clear(); m.riders = m.riders.filter(c => !ours(c)); m.riders.forEach(seat); (m.ghosts || []).forEach(id => app.ghost(id)); (m.guests || []).forEach(id => app.guest(id)); const spread = () => { if (m.riders.length) W()?.sideStep([0, 1.7, -1.7, 3.4, -3.4, 5.1, -5.1, 6.8][(me - 1) % 8]); changed(); showWorks(app.me().run); draw(true); }; const to = lobby ? first && app.me().run !== lobby.run && lobby.run : first && !pub && m.riders[0]?.run; if (to) app.run(to).then(spread); else spread(); first = false; },
    rider(m) { if (ours(m)) return; const fresh = !riders.has(m.n), was = riders.get(m.n)?.run; seat(m); if (fresh) say(m.n, 'joined'); if (was !== m.run) showWorks(m.run); draw(true); },
    gone(m) { const r = riders.get(m.n); if (r) { say(m.n, 'left'); drop1(m.n); } draw(true); },
    // A friend digs a booter or packs a trail (dig.js), and it grows on your mountain too.
    dig(m) { if (strange()) return; const r = riders.get(m.n); if (!r) return; const got = W()?.dig?.heard(m, r.name); if (got?.fresh && got.live && got.site.k === 'booter' && got.site.n === 1) say(m.n, 'is digging a booter'); },
    trick(m) { say(m.n, `${m.name || 'landed'} +${m.pts}`); },
    wave(m) { if (WAVES[m.k]) say(m.n, `“${WAVES[m.k]}”`); },
    wait() { note = 'Someone just called a race. Give it a moment.'; draw(true); },
    race(m) { if (app.riding() || m.n === me) app.race({ n: m.n, name: riders.get(m.n)?.name || 'Someone', r: m.r, run: m.run, mine: m.n === me, world: pub?.id }); },
    ready(m) { app.raced(m); }, time(m) { app.raced(m); say(m.n, `finished in ${app.clock(m.ms)}`); },
    shared(m) { const r = riders.get(m.n); if (!r) return; went = { name: r.name, run: m.run }; say(m.n, 'went to the shared mountain'); draw(true); },
    line(m) { const text = app.lines?.()[m.i]; if (!text) return; say(m.n, `“${text}”`); const el = riders.get(m.n)?.el; if (el) { el.dataset.say = text; clearTimeout(el.quiet); el.quiet = setTimeout(() => { delete el.dataset.say; }, 5000); } },
    async ghost(m) { const g = await app.ghost(m.id); if (g) say(m.n, 'left you a ghost'); },
    async guest(m) { const g = await app.guest(m.id); if (g) say(m.n, 'left you their rider'); },
    vote(m) { hold(m); }, rule(m) { rule = m.rule; draw(true); app.voted?.(); },
    voted(m) { if (poll?.id !== m.id) return; poll = null; drawPoll(); shout(m.ok ? `Off to ${app.place(m.run)}` : 'Not enough of you said yes, so you stay here.'); app.voted?.(); draw(true); },
    no(m) { note = m.why === 'host' ? 'Only the host can move everyone. You can go anywhere by yourself.' : 'Someone just asked. Give it a moment.'; shout(note); draw(true); },
    drop(m) { if (app.riding()) lineUp(m); }
  };
  function changed() { if (state !== 'in') return; const c = JSON.stringify(card()); if (c !== sentCard) { sentCard = c; send({ t: 'look', ...card() }); } }
  // Somebody has just come to your mountain, or you to theirs: show them what you dug there.
  function showWorks(run) { if (!strange() && run === app.me().run && riders.size) W()?.dig?.tell(); }

  /* ---------- while you ride ---------- */
  let dugOn = '';
  function tick() {
    const now = performance.now(), w = W();
    if (ws && now - heard > 12000) { const s = ws; ws = null; s.close(); state = 'lost'; draw(true); return connect(); } // the signal went without saying so
    if (now - pinged > 5000) { pinged = now; if (ws?.readyState === 1) ws.send('ping'); }
    if (state !== 'in' || !w) return;
    if (pub && app.me().run !== pub.run) return quit(); // you went somewhere else, so you are riding by yourself again
    changed(); if (dugOn !== app.me().run) { dugOn = app.me().run; showWorks(dugOn); }
    const p = w.stats(), away = !app.riding() || app.paused() || document.hidden, still = away || !p.fix && p.v < .05 && p.surface !== 'air' && !p.held;
    if (now - sent >= (still ? 900 : RATE - 8)) { sent = now; send(w.tell(away)); }
    if (!away) { const crowd = w.herd(me); if (crowd) send(crowd); }
    tellMates(now, away);
    if (p.points > points && p.msg && !app.racing()) send({ t: 'trick', name: p.msg.split('  +')[0], pts: p.points - points }); points = p.points;
    for (const r of riders.values()) { const at = w.whereIs(r.n); r.at = at; if (at?.done && !r.final) r.final = { points: at.points }; }
    if (now - drawn > 400) draw(); if (poll) drawPoll();
  }
  function say(n, text) { const r = riders.get(n); if (!r) return; const el = $('crewSay'), b = document.createElement('b'); b.textContent = r.name; b.style.color = colour(n); el.replaceChildren(b, ' ' + text); clearTimeout(said); said = setTimeout(() => el.replaceChildren(), 3000); }
  /* Everyone lines up at the top of the same mountain, and one countdown lets you all go. */
  async function lineUp(m) {
    const called = performance.now(), group = code; app.ride(); let inEvent = m.event && !mates.length && app.contest(m.event); const there = await app.run(inEvent ? inEvent.run : m.run); if (inEvent && !there) { inEvent = null; $('crewSay').textContent = 'That mountain didn’t load, so you can’t join this contest. Check your signal.'; clearTimeout(said); said = setTimeout(() => $('crewSay').replaceChildren(), 6000); } if (code !== group) return; /* you left while the mountain loaded */ for (const r of riders.values()) r.final = r.result = null; event = inEvent ? m.event : ''; round = true; points = 0;
    const line = [me, ...riders.keys(), ...mates.map(m => m.n).filter(Boolean)].sort((a, b) => a - b), spot = n => (line.indexOf(n) - (line.length - 1) / 2) * 1.7, x = spot(me), el = $('crewCount'), lift = !inEvent && W().lifts(m.run) && !mates.length, end = Math.max(called + (lift ? UP + 3600 : 3600), performance.now() + 1200);
    if (!inEvent || !app.enter(m.event, x)) W().lineUp(x, mates.map(m => m.n ? spot(m.n) : undefined)); stopCount(true); el.hidden = false;
    // On a real mountain you ride up on the lift together first, everyone in the same seat on every screen. The countdown starts at the top.
    if (lift) app.up({ crew: line.map(n => n === me ? null : n), from: Math.max(0, performance.now() - called - 1000) / 1000 });
    count = setInterval(() => { const left = end - performance.now(), text = left > 600 ? String(Math.ceil((left - 600) / 1000)) : 'Go!'; if (el.textContent !== text) el.textContent = text; el.hidden = !!W().aboard; if (left < 600) W().gate(false); if (left < 0) stopCount(); }, 50);
  }
  function stopCount(again) { clearInterval(count); const el = $('crewCount'); if (el) { el.hidden = true; el.textContent = ''; } if (!again) W()?.gate(false); }

  /* ---------- what you see ---------- */
  const others = () => [...riders.values()], ownFlag = () => strange() ? '' : app.flag?.(); // people you don't know don't get to see it, so it isn't shown there
  function board(live) { // best first. The results keep the run a friend finished, the list on the mountain shows the one they are on now
    const p = W()?.stats(), mine = { n: me, name: myName() || 'You', flag: ownFlag(), you: true, points: p?.points || 0, done: !!p?.done };
    return [mine, ...others().map(r => ({ n: r.n, name: r.name, flag: r.look?.flag, run: r.run, at: r.at, points: (live ? null : r.final?.points) ?? r.at?.points ?? 0, done: !!r.final, away: !r.at || r.at.away }))].sort((a, b) => b.points - a.points);
  }
  function draw(all) {
    drawn = performance.now(); const el = $('crew'); if (!el) return; el.hidden = !code;
    if (code) { const list = board(true), top = list.slice(0, 4), html = '<u>Online</u>' + (state === 'in' ? '' : `<em>${state === 'joining' && !tries ? 'Joining…' : 'Reconnecting…'}</em>`) + (state === 'in' && list.length === 1 ? `<em>${pub ? 'Just you so far' : lobby ? 'Nobody else yet' : 'Invite friends'}</em>` : list.length > 1 ? top.map(r => `<span style="--c:${colour(r.n || 1)}" class="${r.you ? 'you' : r.away ? 'off' : ''}"><b translate="no"${FLAGS.attr(r.flag)}>${esc(r.name)}</b><i>${r.points}</i></span>`).join('') + (list.length > 4 ? `<em>+${list.length - 4} more</em>` : '') : ''); if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html; } }
    if ($('crewFinish')) $('crewFinish').innerHTML = results();
    if ($('crewPage')) { if (all) { $('crewPage').innerHTML = inside(); wire(); } else if ($('crewList')) { const h = list(); if ($('crewList').dataset.h !== h) { $('crewList').dataset.h = h; $('crewList').innerHTML = h; } } }
  }
  const results = () => { if (!riders.size) return ''; const b = board(), over = b.every(r => r.done || r.away && !r.you); return `<h3>${over && b[0].points && b[0].points !== b[1].points ? `${b[0].you ? 'You win' : esc(b[0].name) + ' wins'}` : lobby ? 'On this mountain' : 'Your group'}</h3><ol>${b.map(r => `<li style="--c:${colour(r.n || 1)}"><b${FLAGS.attr(r.flag)}>${esc(r.you ? 'You' : r.name)}</b><span>${r.done ? '' : r.away ? 'Paused' : 'Still riding'}</span><i>${r.points}</i></li>`).join('')}</ol>`; };
  const finish = () => code && riders.size ? `<div id="crewFinish">${results()}</div>` : '';
  const list = () => { const w = W(), here = w?.stats().s || 0, names = w?.runs() || {}, run = app.me().run;
    return `<li style="--c:${colour(me || 1)}"><b${FLAGS.attr(ownFlag())}>${esc(myName() || 'You')}</b><span>You</span></li>` + others().map(r => `<li style="--c:${colour(r.n)}"><b translate="no"${FLAGS.attr(r.look?.flag)}>${esc(r.name)}</b><span>${lobby && r.mate ? 'Your group. ' : ''}${r.run !== run ? 'On ' + esc(names[r.run] || 'another mountain') : !r.at || r.at.away ? 'Paused' : Math.abs(r.at.s - here) < 15 ? 'Next to you' : Math.round(Math.abs(r.at.s - here)) + (r.at.s > here ? ' m below' : ' m above')}</span>${app.riding() && (!lobby || r.mate && r.run !== 'own') && (r.run !== run || r.at && !r.at.away) ? `<button data-crew="find" data-n="${r.n}">${r.run !== run ? 'Go there' : 'Ride with'}</button>` : ''}${strange() ? `<button data-crew="hide" data-n="${r.n}">Hide or report</button>` : ''}</li>`).join(''); };
  function inside() {
    const msg = `<p class="msg" id="crewMsg" role="alert">${esc(note)}</p>`;
    if (asking) return askHide(msg);
    if (lobby) return `<p class="soft">You are <b>${esc(lobby.name)}</b> here. The game made up everyone’s name, and nobody can write to you.</p>${state === 'in' ? '' : `<p role="status">${tries ? 'Reconnecting…' : 'Joining…'}</p>`}
      <ul id="crewList">${list()}</ul><button data-crew="home">${lobby.back ? 'Back to your own group' : 'Leave the shared mountain'}</button>${msg}`;
    if (!code) return `<p class="soft">Ride the same mountain live with up to seven friends. Only people with your link can join. Computer riders share the hill with you, the same ones for everyone.</p>
      <label class="lab">Your name on the mountain<input id="crewName" maxlength="16" autocomplete="off" value="${esc(app.name())}"></label>
      <button data-page="flag">Your flag</button>
      ${wanted ? '<button class="main" data-crew="join">Join the group</button><button data-crew="skip">Not now</button>' : `<button class="main" data-crew="start">Start a group</button>
      <div class="row"><input id="crewCode" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Have a code?" aria-label="Group code"><button data-crew="code">Join</button></div>${sharedDoor()}`}${msg}`;
    const talk = state === 'in' ? `${pub ? '' : `<h4>Say something</h4><div class="crewWaves">${WAVES.map((w, i) => `<button data-crew="wave" data-k="${i}">${w}</button>`).join('')}</div>`}${app.races().length ? `<h4>Call a race</h4><div class="crewWaves">${app.races().map(r => `<button data-crew="race" data-r="${r.r}">${esc(r.name)}</button>`).join('')}</div>` : ''}` : '';
    if (pub) return `<p class="soft">You’re on <b translate="no">${esc(pub.name)}</b> with whoever is here. You are <b>${esc(myName())}</b> here. The game made up everyone’s name, and nobody can write to you.</p>${state === 'in' ? '' : `<p role="status">${tries ? 'Reconnecting…' : 'Joining…'}</p>`}
      <ul id="crewList">${list()}</ul>${talk}<button data-crew="share">Invite friends here</button><button data-crew="leave">Ride by yourself</button>${msg}`;
    return `<div class="crewCode"><strong aria-label="Group code">${code}</strong><button class="main" data-crew="share">Invite friends</button></div>${state === 'in' ? '' : `<p role="status">${tries ? 'Reconnecting…' : 'Joining…'}</p>`}
      <ul id="crewList">${list()}</ul>
      ${unanswered() ? `<h4>${esc(poll.by)} wants to go to ${esc(app.place(poll.run))}</h4><div class="row"><button data-crew="nay">Stay here</button><button class="main" data-crew="yea">Let’s go</button></div>` : ''}
      <button data-crew="drop" ${state === 'in' ? '' : 'disabled'}>Line up and drop in together</button><p class="soft">Everyone goes to the top of your mountain, on the lift together where there is one. Most points at the bottom wins.</p>${moving()}${talk}${sharedDoor()}<button data-crew="leave">Leave the group</button>${msg}`;
  }
  const moving = () => !riders.size || state !== 'in' ? '' : leads() ? `<h4>Move everyone</h4><p class="soft">You are the host. Pick a mountain and everyone has 30 seconds to answer.</p>
      <label class="lab">Mountain<select id="crewTo">${app.places().map(p => { const list = p.runs.map(([k, n]) => `<option value="${esc(k)}" ${k === app.me().run ? 'selected' : ''}>${esc(n)}</option>`).join(''); return p.runs.length > 1 ? `<optgroup label="${esc(p.name)}">${list}</optgroup>` : list; }).join('')}</select></label>
      <label class="lab">How we decide<select id="crewRule">${Object.entries(VOTES.RULES).map(([k, n]) => `<option value="${k}" ${k === rule ? 'selected' : ''}>${n}</option>`).join('')}</select></label><button data-crew="move">Ask everyone</button>` : `<p class="soft"><b translate="no">${esc(nameOf(leader()))}</b> is the host and can ask everyone to move to another mountain. You can go anywhere by yourself.</p>`;
  const sharedDoor = () => app.shared() ? `<h3>Shared mountain</h3><p class="soft">Up to four of you ride with another group you don’t know. For riders 13 or older with an account. Under 18, a parent has to say yes. The game makes up your name, and there is no chat.</p>${went ? `<button class="main" data-crew="follow">Go with ${esc(went.name)}</button>` : `<button data-crew="shared">Go to the shared mountain</button>`}` : '';
  /* ---------- hiding and reporting someone on the shared mountain ---------- */
  const WHY = { bullying: 'Bullying or following me around', sexual: 'Something sexual', minor: 'I think a child is at risk', other: 'Something else' }; let asking = 0;
  const askHide = msg => { const r = riders.get(asking); return `<h3>${esc(r?.name || 'They left')}</h3><p>If you hide them, you stop seeing each other now and won’t be put together again. They won’t be told it was you.</p><button class="main" data-crew="hideNow">Hide</button><p class="soft">Did they do something wrong? Tell us what, and we’ll look at it. They are hidden too.</p>${Object.entries(WHY).map(([k, v]) => `<button data-crew="hideNow" data-why="${k}">${v}</button>`).join('')}<button data-crew="keep">Cancel</button>${msg}`; };
  const page = () => `<div class="rideSettings"><div class="brand"><h2>${pub ? 'Riders here' : lobby ? 'Shared mountain' : 'Ride with friends'}</h2><button data-shut>Done</button></div>${html()}</div>`, html = () => `<div id="crewPage">${inside()}</div>`;
  const tell = t => { note = t; if ($('crewMsg')) $('crewMsg').textContent = t; };
  const name = () => ($('crewName')?.value || '').trim().slice(0, 16) || app.name() || 'Rider';
  const act = {
    async start(b) { b.disabled = true; try { const r = await fetch('/api/room', { method: 'POST' }), j = await r.json(); if (!r.ok) throw r.status; join(j.code, name()); share(); } catch (e) { b.disabled = false; tell(e === 429 ? 'Too many tries. Wait a minute.' : 'Couldn’t start a group. Check your signal and try again.'); } },
    code() { const c = tidy($('crewCode').value); good(c) ? join(c, name()) : tell('Codes are six letters and numbers.'); },
    join() { const c = wanted; wanted = ''; join(c, name()); app.ride(); }, skip() { wanted = ''; draw(true); },
    shared() { return goShared(app.me().run); }, follow() { return goShared(went.run); }, home() { home(); },
    hide(b) { asking = +b.dataset.n; note = ''; draw(true); }, keep() { asking = 0; draw(true); },
    async hideNow(b) { const n = asking; b.disabled = true; let r; try { r = await app.call('POST', pub ? `room/world-${pub.id}/report` : `lobby/${code}/report`, { n, reason: b.dataset.why, ...pub ? { room: pub.room } : {} }); } catch {} if (!r?.ok) { b.disabled = false; return tell('That didn’t go through. Check your signal and try again.'); } drop1(n); asking = 0; note = b.dataset.why ? 'Thanks for telling us. We’ll look at it, and you won’t see each other again.' : 'Hidden. You won’t see each other again.'; draw(true); },
    share, drop() { send({ t: 'drop' }); if (!app.riding()) app.ride(); }, leave() { quit(); },
    yea() { ballot(true); app.back(); }, nay() { ballot(false); app.back(); }, move() { const to = $('crewTo').value; if (to === app.me().run && others().every(r => r.run === to)) return tell('You’re all on that mountain now.'); send({ t: 'move', run: to }); app.back(); },
    wave(b) { send({ t: 'wave', k: +b.dataset.k }); $('crewSay').textContent = `“${WAVES[b.dataset.k]}”`; clearTimeout(said); said = setTimeout(() => $('crewSay').replaceChildren(), 2500); app.back(); },
    race(b) { send({ t: 'race', r: +b.dataset.r }); app.back(); },
    async find(b) { const r = riders.get(+b.dataset.n); if (!r) return; if (r.run !== app.me().run) { await app.run(r.run); changed(); return draw(true); } app.ride(); W().dropBy(r.n); points = 0; }
  };
  async function share() {
    const data = { title: 'SWFT SNOW', text: 'Come ride with me', url: link() };
    if (navigator.share && matchMedia('(pointer:coarse)').matches) try { return await navigator.share(data); } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(link()); tell('Link copied. Send it to your friends.'); } catch { tell(link()); }
  }
  function wire() { const el = $('crewPage'); if (!el) return; el.onclick = e => { const b = e.target.closest('[data-crew]'); if (b) act[b.dataset.crew](b); }; el.onchange = e => { const n = e.target.id === 'crewName' && e.target.value.trim().slice(0, 16); if (n) app.name(n); if (e.target.id === 'crewRule') send({ t: 'rule', rule: e.target.value }); }; /* kept while you go and pick a flag */ el.onkeydown = e => { if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return; e.preventDefault(); el.querySelector(e.target.id === 'crewCode' ? '[data-crew=code]' : '.main').click(); }; }
  const show = () => { app.sheet(page()); wire(); };
  // A link opens the mountain and asks for a name. The page's own address loses the code, so reloading doesn't ask again.
  function invited() { const m = location.hash.match(/^#join-([a-z0-9]{6})$/i); if (!m) return; wanted = tidy(m[1]); if (!good(wanted) || wanted === code) wanted = ''; history.replaceState(null, '', (globalThis.DEMO?.PATH||'/play')+'#ride'); return true; }
  invited(); addEventListener('hashchange', () => { if (invited() && wanted) setTimeout(show); });
  addEventListener('visibilitychange', () => { if (!document.hidden && code && (!ws || performance.now() - heard > 12000)) { tries = 0; const s = ws; ws = null; s?.close(); connect(); } }, true);
  addEventListener('DOMContentLoaded', () => { $('crew').onclick = show; if ($('crewVote')) $('crewVote').onclick = e => { const b = e.target.closest('[data-ballot]'); if (b) { b.blur(); ballot(b.dataset.ballot === 'yes'); } }; });
  return {
    // Once the mountain has loaded: go back to the group you were in before a reload, or answer an invite.
    ready() { if (wanted) return show(); const s = saved(); if (s?.pub && !code) { pub = s.pub; code = 'world'; key = s.key; first = false; app.run(pub.run).then(ok => ok ? connect() : quit()); } else if (s?.lobby && !code) { ({ code, lobby } = s); first = false; connect(); } else if (s && good(s.code) && !code) { code = s.code; key = s.key; first = false; connect(); } for (const r of riders.values()) seat(r); },
    // Who else rides on this screen: [{key, me(), stats(), tell(away)}]. The same object stays the same rider.
    mates(list) { mates.filter(m => !list.includes(m)).forEach(mateOut); mates = list; },
    // Leave a line you rode for everyone in the group, also those who join later.
    ghost(id) { send({ t: 'ghost', id }); },
    // The same for how you ride.
    guest(id) { if (!lobby) send({ t: 'guest', id }); },
    // Say one of the ready-made lines. Only its number is sent.
    line(i) { if (state !== 'in' || strange() || performance.now() - lined < 1600) return false; lined = performance.now(); send({ t: 'line', i }); return true; }, get company() { return state === 'in' && !strange() && riders.size; },
    // From the Share page: make sure there is a group, then send its link.
    async invite() { if (!strange()) await (code ? share() : act.start({})); },
    // Votes: whether you lead, what was asked, and your answer. `mate` is somebody else on this screen.
    get leads() { return leads(); }, get rule() { return rule; }, setRule(r) { send({ t: 'rule', rule: r }); }, propose(run) { send({ t: 'move', run }); }, get vote() { return poll; }, get asked() { return unanswered(); }, ballot,
    meet, send, say, dig(m) { if (state === 'in' && !strange()) send({ t: 'dig', ...m }); }, get pub() { return pub; }, me: () => me, names: () => new Map([...riders.values()].map(r => [r.n, r.name])), flags: () => new Map([...riders.values()].map(r => [r.n, r.look?.flag])),
    changed, finish, show, events, leave: () => quit(), get joined() { return state === 'in'; }, get others() { return riders.size; }, board: () => code ? others().map(r => ({ name: r.name, points: r.final?.points ?? r.at?.points ?? 0, colour: colour(r.n) })) : [], draw: () => draw(true), get code() { return code; }, get lobby() { return !!lobby; }, get private() { return strange() ? '' : code; },
    menu: { title: 'Ride with friends', note: () => pub ? `On ${pub.name}` : lobby ? 'On the shared mountain' : code ? riders.size ? `${riders.size + 1} riding` : 'Waiting for friends' : 'Off', html, wire }
  };
};
