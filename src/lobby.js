// The shared mountain: two groups of up to four strangers on one mountain. Off unless the Worker has STRANGERS=on (docs/shared-mountain.md says what has to happen first).
// It is a Room like a private group's (room.js), with stricter rules, because these people don't know each other:
// - Only signed-in accounts that went through the way in (entry.js): 13 and up, a parent's permission under 18, and a yes to the rules.
// - Names are made up here. Nothing a player typed reaches anyone: no name, no chat, no trick names, no parks they built, no ghosts.
// - Anyone can hide or report anyone. Hidden people stop seeing each other at once and are never put together again.
// Until an unused mountain is forgotten, a day later, it remembers which account rode under which made-up name, so a report reaches the right person.
import { viewer } from './api.js';
import { enter, missing, parent, status, went } from './entry.js';
import { strangers } from './room.js';
import { OUT_AFTER, REASONS, blockRider, crossed, ridersReports, reportRider } from './safety.js';
export const GROUPS = 2, GROUP = 4, SEATS = GROUPS * GROUP;
const HOLD = 60e3, TRIES = 20, KEPT = 40; // a seat kept for someone on their way, and mountains to try
const ID = /^[0-9a-f]{24}$/, RUN = /^(?!own)[a-z0-9]{1,20}$/i, PARTY = /^[A-HJKMNP-Z2-9]{6}$/;
const FIRST = 'Frosty Sunny Swift Mellow Cosmic Lucky Rapid Golden Silver Misty Breezy Bouncy Dusty Electric Chilly Bold Gentle Jolly Mighty Quiet Snowy Sleepy Zippy Early'.split(' ');
const LAST = 'Falcon Otter Lynx Marmot Badger Husky Raven Puffin Moose Fox Heron Hare Owl Bison Beaver Panda Penguin Wolf Pika Ibex Seal Robin Gecko Koala'.split(' ');
const no = (error, status) => Response.json({ error }, { status, headers: { 'cache-control': 'no-store' } });
const yes = b => Response.json(b, { headers: { 'cache-control': 'no-store' } });
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const pick = l => l[crypto.getRandomValues(new Uint32Array(1))[0] % l.length];
export const madeUp = taken => { for (let i = 0; i < 200; i++) { const n = `${pick(FIRST)} ${pick(LAST)}`; if (!taken.includes(n)) return n; } return `Rider ${taken.length + 1}`; };
const ask = async (env, name, path, body) => (await env.ROOMS.get(env.ROOMS.idFromName(name)).fetch('https://room' + path, { method: 'POST', body: JSON.stringify(body) })).json();

/* ---------- what the game asks for ---------- */
export async function lobby(req, env) {
  const url = new URL(req.url), [, , , id, what] = url.pathname.split('/'), now = Date.now();
  if (!strangers(env)) return no('missing', 404);
  if ((req.method !== 'GET' || req.headers.get('upgrade')) && req.headers.get('origin') !== url.origin) return no('origin', 403);
  let body = {};
  if (req.method === 'POST') { const t = await req.text(); if (t.length > 1000) return no('big', 413); try { body = JSON.parse(t || '{}'); } catch { return no('json', 400); } if (!body || typeof body !== 'object') return no('json', 400); }
  if (id === 'parent' && req.method === 'POST') return (await env.LIMIT.limit({ key: `parent:${req.headers.get('cf-connecting-ip')}` })).success ? parent(env, body, now, url.origin) : no('slow', 429);
  const user = await viewer(req, env, now); if (!user) return no('signed_out', 401);
  if (!(await env.CLIP_LIMIT.limit({ key: `lobby:${user.id}` })).success) return no('slow', 429);
  if (!id && req.method === 'GET') return status(env, req, user);
  if (id === 'enter' && req.method === 'POST') return enter(env, req, user, body, now, url.origin);
  if (id && !ID.test(id)) return no('missing', 404);
  if (id && what === 'report' && req.method === 'POST') {
    if (body.reason !== undefined && !REASONS.includes(body.reason)) return no('reason', 400);
    const them = await ask(env, 'lobby:' + id, '/hide', { uid: user.id, n: body.n }); if (them.error) return no(them.error, 404);
    await blockRider(env, user.id, them.uid, now); if (body.reason) await reportRider(env, user.id, them.uid, them.name, body.reason, now, url.origin);
    return yes({ ok: true });
  }
  // Coming in, and coming back after losing signal
  if (user.held || await ridersReports(env, user.id) >= OUT_AFTER) return no('held', 403);
  const need = await missing(env, req, user); if (need) return Response.json({ error: 'entry', need }, { status: 403, headers: { 'cache-control': 'no-store' } });
  if (id) {
    if (what || req.headers.get('upgrade') !== 'websocket') return no('missing', 404);
    const h = new Headers(req.headers); h.set('x-rider', user.id); h.delete('cookie');
    return env.ROOMS.get(env.ROOMS.idFromName('lobby:' + id)).fetch(new Request(req.url, { headers: h }));
  }
  if (req.method !== 'POST') return no('missing', 404);
  if (typeof body.run !== 'string' || !RUN.test(body.run)) return no('run', 400);
  // Friends come from one private group. Only a scrambled form of its code is kept, so nobody on the mountain can get at the group.
  const party = PARTY.test(body.group) ? hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('group ' + body.group))).slice(0, 32) : 'alone ' + user.id;
  const r = await ask(env, 'board:' + body.run.toLowerCase(), '/find', { run: body.run, uid: user.id, party, avoid: await crossed(env, user.id) });
  if (r.error) return no(r.error, 409); await went(env, user.id, r.id); return yes(r);
}

/* ---------- inside a Room ---------- */
export async function inside(room, path, b) {
  if (path === '/find') { const turn = (room.turn || Promise.resolve()).then(() => find(room, b)); room.turn = turn.catch(() => {}); return Response.json(await turn); } // one at a time, so two groups who arrive together meet
  if (path === '/place') return Response.json(await place(room, b));
  if (path === '/hide') return Response.json(await hide(room, b));
  if (path === '/out') { const { uid } = b; for (const [ws, a] of room.all()) if (a.uid === uid || a.rider === uid) room.leave(ws, 'out'); return Response.json({ ok: true }); }
  return no('missing', 404);
}
// The board of one mountain: which shared mountains are open, newest first.
async function find(room, b) {
  const s = room.ctx.storage, now = Date.now(); let list = await s.get('board') || [], got = null;
  const to = async (l, o) => { const r = await ask(room.env, 'lobby:' + l.id, '/place', { ...b, ...o }); return r.error ? r : { id: l.id, ...r }; };
  const done = async (l, r) => { if (!l.groups.includes(b.party)) l.groups = [...l.groups, b.party].slice(-8); await s.put('board', list.slice(0, KEPT)); await s.setAlarm(now + 864e5); return r; };
  // Friends first: go where the rest of your group already is, or say why not.
  for (const l of list.filter(l => l.groups.includes(b.party))) { got = await to(l, { ours: true }); if (!got.error) return done(l, got); if (got.ours) return { error: got.error }; }
  for (const l of list.slice(0, TRIES)) { got = await to(l, {}); if (!got.error) return done(l, got); if (got.error === 'empty') list = list.filter(o => o !== l); }
  const l = { id: hex(crypto.getRandomValues(new Uint8Array(12))), groups: [] }; got = await to(l, { make: true }); if (got.error) return got;
  list = [l, ...list]; return done(l, got);
}
const here = (room, L, now) => { const live = new Set(room.all().map(([, a]) => a.uid)); return Object.entries(L.guests).filter(([uid, g]) => live.has(uid) || now - g.at < HOLD); };
async function place(room, b) {
  const s = room.ctx.storage, now = Date.now(), L = await s.get('lobby') || (b.make ? { run: b.run, last: 0, guests: {} } : null); if (!L) return { error: 'empty' };
  const all = here(room, L, now), rest = all.filter(([uid]) => uid !== b.uid), groups = new Set(rest.map(([, g]) => g.party)), ours = groups.has(b.party);
  if (!rest.length && !b.make && !b.ours && !L.guests[b.uid]) return { error: 'empty' };
  if (rest.some(([uid]) => b.avoid.includes(uid))) return { error: 'apart', ours };
  if (!ours && groups.size >= GROUPS || rest.filter(([, g]) => g.party === b.party).length >= GROUP) return { error: 'full', ours };
  const old = L.guests[b.uid], stay = new Set(all.map(([uid]) => uid));
  L.guests[b.uid] = { party: b.party, name: old?.name || madeUp(Object.values(L.guests).map(g => g.name)), n: old?.n || ++L.last, at: now, cut: old?.cut || [] };
  const gone = Object.keys(L.guests).filter(uid => !stay.has(uid) && uid !== b.uid); for (const uid of gone.slice(0, Math.max(0, gone.length - 40))) delete L.guests[uid]; // the last few stay, for a report made after someone left
  await s.put('lobby', L); await s.setAlarm(now + 864e5);
  return { run: L.run, name: L.guests[b.uid].name };
}
async function hide(room, b) {
  const s = room.ctx.storage, L = await s.get('lobby'), me = L?.guests[b.uid], [uid, them] = Object.entries(L?.guests || {}).find(([, g]) => g.n === b.n) || []; if (!me || !them || uid === b.uid) return { error: 'missing' };
  if (!me.cut.includes(them.n)) me.cut.push(them.n); if (!them.cut.includes(me.n)) them.cut.push(me.n); await s.put('lobby', L);
  for (const [ws, a] of room.riders()) if (a.uid === b.uid || a.uid === uid) { const mine = a.uid === b.uid ? me : them; ws.serializeAttachment({ ...a, cut: mine.cut }); room.say(ws, { t: 'gone', n: mine === me ? them.n : me.n }); }
  return { uid, name: them.name };
}
// A connection asks to come in. The Worker has checked who it is.
export async function admit(room, ws, uid) {
  const L = await room.ctx.storage.get('lobby'), g = L?.guests[uid]; if (!g) return false;
  room.ctx.acceptWebSocket(ws); ws.serializeAttachment({ uid, party: g.party }); return true;
}
const clean = (c, name) => { const look = c.look; delete look.flag; if (look.wear?.body) { delete look.wear.body.tall; delete look.wear.body.build; } return { ...c, name, look, run: RUN.test(c.run) ? c.run : 'own' }; };
const shown = ({ uid, party, cut, ...a }, to) => ({ ...a, ...party === to.party ? { mate: true } : {} });
export async function hear(room, ws, me, m, card) {
  const others = () => room.riders().filter(([w, a]) => w !== ws && !(me.cut || []).includes(a.n));
  if (typeof m !== 'string') {
    const out = new Uint8Array(m.byteLength + 4); new DataView(out.buffer).setUint32(0, me.n, true); out.set(new Uint8Array(m), 4);
    for (const [w] of others()) room.say(w, out.buffer); return;
  }
  let d; try { d = JSON.parse(m); } catch { return; } if (!d || typeof d !== 'object') return;
  if (d.t === 'hi' && !me.n || d.t === 'look' && me.n) {
    const L = await room.ctx.storage.get('lobby'), g = L?.guests[me.uid]; if (!g) return room.leave(ws, 'full');
    if (d.t === 'hi') {
      for (const [w, a] of room.riders()) if (a.uid === me.uid) room.leave(w, 'moved');
      const r = room.riders(), groups = new Set(r.map(([, a]) => a.party)); // whoever was away too long may find their seat taken
      if (r.length >= SEATS || !groups.has(g.party) && groups.size >= GROUPS || r.filter(([, a]) => a.party === g.party).length >= GROUP) return room.leave(ws, 'full');
    }
    const a = { uid: me.uid, party: g.party, cut: g.cut, n: g.n, ...clean(card(d), g.name) }; ws.serializeAttachment(a); me = a;
    if (d.t === 'hi') room.say(ws, { t: 'in', you: a.n, name: g.name, riders: others().map(([, o]) => shown(o, a)) });
    for (const [w, o] of others()) room.say(w, { t: 'rider', ...shown(a, o) }); return;
  }
  // Points, without the name of the trick: that name comes from their phone, so it could say anything.
  if (d.t === 'trick' && me.n) { const pts = Math.round(+d.pts); if (pts > 0 && pts < 1e5) for (const [w] of others()) room.say(w, { t: 'trick', n: me.n, pts }); }
}
