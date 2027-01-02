// Riding together. Each group is one Room: up to eight riders joined by a WebSocket, passing on each other's moves.
// A Room also pairs a big screen with the phones that steer its riders: the phones talk to the screen, the screen to each phone, never to each other.
// Nothing about anyone is stored. A name and a look live only as long as that rider is connected, and a group is forgotten a day after it was last used.
// The one thing it keeps until then is which ghosts and riding styles were left for the group (ghosts.js, guests.js), for friends who join later.
import { publicLook, viewer } from './api.js';
import { GHOST } from './ghosts.js';
import { GUEST } from './guests.js';
import { LIVE, madeUp } from './gallery.js';
import { admit, hear, inside } from './lobby.js';
import { dug } from './dug.js';
import { missing, went } from './entry.js';
import { RULES, TIME, ballot, decide, leader, open as ask, shown, without } from './vote.js';
import { OUT_AFTER, REASONS, blockRider, crossed, reportRider, ridersReports } from './safety.js';
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', CODE = /^[A-HJKMNP-Z2-9]{6}$/, DAY = 864e5;
export const SEATS = 8;
export const PADS = 8; // phones on one screen
export const MOVE = 2048; // the biggest move in bytes: a rider's own (BYTES in net.js), or the computer riders their phone looks after (public/herd.js). Anything bigger is dropped
const TALK = 4096, QUIET = 45e3; // the biggest message in bytes, and how long until a silent phone loses its seat
export const PHRASES = 12, CALL = 2e4; // how many set phrases there are (public/online.js has the words), and how long between two calls to race
export const FULL = 4003, GONE = 4004, MOVED = 4005;
const SAYS = 12; // how many ready-made lines there are (LINES in public/smalltalk.js)
const newCode = () => [...crypto.getRandomValues(new Uint8Array(6))].map(b => LETTERS[b % LETTERS.length]).join('');
const no = (error, status) => Response.json({ error }, { status, headers: { 'cache-control': 'no-store' } });

export async function rooms(req, env) {
  const url = new URL(req.url), ip = req.headers.get('cf-connecting-ip'), code = url.pathname.split('/')[3];
  if (req.headers.get('origin') !== url.origin) return no('origin', 403);
  const room = c => env.ROOMS.get(env.ROOMS.idFromName(c));
  if (!code) {
    if (req.method !== 'POST') return no('missing', 404);
    if (!(await env.LIMIT.limit({ key: `room:${ip}` })).success) return no('slow', 429);
    const c = newCode(); await room(c).fetch('https://room/open', { method: 'POST' });
    return Response.json({ code: c }, { headers: { 'cache-control': 'no-store' } });
  }
  if (code.startsWith('world-')) return hangout(req, env, url, code.slice(6), ip, room);
  if (!CODE.test(code)) return no('missing', 404);
  if (req.headers.get('upgrade') !== 'websocket') return no('upgrade', 426);
  if (!(await env.CLIP_LIMIT.limit({ key: `join:${ip}` })).success) return no('slow', 429);
  return room(code).fetch(req);
}

// Elombe chose on December 27, 2026 that strangers only meet once Elombe and a lawyer say yes. Until STRANGERS is "on" in wrangler.jsonc nobody can, and the buttons are hidden.
export const strangers = env => env.STRANGERS === 'on';

/* Riding with whoever is there, on a world from the gallery. Strangers meet here, so the rules of the shared mountain hold (lobby.js): signed in, through the
   way in (entry.js), names made up by the server, and no words of any kind: not even the set phrases friends can send. Each room holds eight, and the
   fullest with a free place and nobody you hid (or who hid you) is picked first. */
async function hangout(req, env, url, id, ip, room) {
  if (!strangers(env) || !/^[0-9a-f-]{36}$/.test(id)) return no('missing', 404);
  const now = Date.now(), user = await viewer(req, env, now); if (!user) return no('signed_out', 401);
  if (!(await env.CLIP_LIMIT.limit({ key: `world:${user.id}` })).success) return no('slow', 429);
  if (req.method === 'POST' && url.pathname.endsWith('/report')) return tellOn(req, env, url, id, user, now, room);
  if (user.held || await ridersReports(env, user.id) >= OUT_AFTER) return no('held', 403);
  const need = await missing(env, req, user); if (need) return Response.json({ error: 'entry', need }, { status: 403, headers: { 'cache-control': 'no-store' } });
  if (req.method === 'POST') return Response.json({ ok: true }, { headers: { 'cache-control': 'no-store' } }); // the game asks this way first, because a refused connection can't say why
  if (req.headers.get('upgrade') !== 'websocket') return no('upgrade', 426);
  const w = await env.DB.prepare('SELECT w.run FROM worlds w JOIN users u ON u.id = w.user_id WHERE w.id = ? AND w.state = 1 AND u.held = 0').bind(id).first();
  const { results } = await env.DB.prepare('SELECT room, riders FROM world_rooms WHERE world_id = ? AND at > ? ORDER BY riders DESC, room').bind(id, now - LIVE).all();
  const avoid = await crossed(env, user.id), back = +url.searchParams.get('room'), top = Math.max(0, ...results.map(r => r.room)), names = n => `world:${id}:${n}`;
  const clear = async n => !avoid.length || !(await (await room(names(n)).fetch('https://room/apart', { method: 'POST', body: JSON.stringify({ avoid }) })).json()).apart;
  let n = 0; for (const r of [...Number.isInteger(back) && back > 0 && back <= top + 1 ? [back] : [], ...results.filter(r => r.riders < SEATS).map(r => r.room)]) if (await clear(r)) { n = r; break; } // coming back after losing signal: the same room
  if (!n) { n = 1; while (results.some(r => r.room === n) || !await clear(n)) n++; }
  const to = new URL('https://room/world'); to.searchParams.set('id', id); to.searchParams.set('room', n); to.searchParams.set('run', w?.run || '');
  const h = new Headers(req.headers); h.set('x-rider', user.id); h.delete('cookie');
  await went(env, user.id, names(n)); return room(names(n)).fetch(new Request(to, { headers: h }));
}
// Hide someone you met there, and say what they did if they did something wrong. They stop seeing each other at once, and blocks keep them apart from then on.
async function tellOn(req, env, url, id, user, now, room) {
  const t = await req.text(); let b; try { b = t.length < 500 && JSON.parse(t); } catch {} if (!b || typeof b !== 'object' || !Number.isInteger(b.n) || !Number.isInteger(b.room)) return no('missing', 404);
  if (b.reason !== undefined && !REASONS.includes(b.reason)) return no('reason', 400);
  const them = await (await room(`world:${id}:${b.room}`).fetch('https://room/cut', { method: 'POST', body: JSON.stringify({ uid: user.id, n: b.n }) })).json(); if (them.error) return no(them.error, 404);
  await blockRider(env, user.id, them.uid, now); if (b.reason) await reportRider(env, user.id, them.uid, `${them.name}, on a world a player built`, b.reason, now, url.origin);
  return Response.json({ ok: true }, { headers: { 'cache-control': 'no-store' } });
}

const text = (v, n) => typeof v === 'string' ? v.replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, n) : '';
const RUN = /^([a-z0-9]{1,20}|own1[a-z0-9]{1,701}|own2[a-z0-9]{20,900})$/i; // a mountain, or a park or a world someone built: its name holds the whole layout (public/parks.js, public/realm.js)
const EVENT = /^[a-z0-9-]{1,40}$/; // a contest (public/contest.js)
// What the others are told about a rider. Field by field, so nothing else someone's phone sends gets passed on.
export const card = m => ({ name: text(m.name, 16) || 'Rider', sport: m.sport === 'board' ? 'board' : 'ski', goofy: m.goofy === true, poles: m.poles === true, run: typeof m.run === 'string' && RUN.test(m.run) ? m.run : 'laps', look: publicLook(m.look && typeof m.look === 'object' ? m.look : {}) });

// The same for people who don't know each other: a made-up name, and not how tall or heavy they are or which flag they ride with.
export const stranger = (c, name) => { const look = structuredClone(c.look); delete look.flag; if (look.wear?.body) { delete look.wear.body.tall; delete look.wear.body.build; } return { ...c, name, look }; };

// Friends on one screen each hold a place of their own. `with` is the rider whose screen it is, and `mute` asks for no copies.
const sharing = m => ({ ...Number.isInteger(m.with) && m.with > 0 ? { with: m.with } : {}, ...m.mute === true ? { mute: true } : {} });
const seen = ({ key, mute, rider, cut, ...a }) => a, toScreen = ({ mute, ...a }) => a; // a screen keeps its phones' keys, so one that comes back gets its own rider

export class Room {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; this.seen = new Map(); this.swept = 0;
    if (globalThis.WebSocketRequestResponsePair) ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); } // answers without waking the room
  all() { return this.ctx.getWebSockets().map(ws => [ws, ws.deserializeAttachment()]).filter(([, a]) => a); }
  screen() { return this.all().find(([, a]) => a.role === 'screen'); }
  pads() { return this.all().filter(([, a]) => a.role === 'pad'); }
  riders() { return this.all().filter(([, a]) => a.n).sort((x, y) => x[1].n - y[1].n); }
  say(ws, m) { try { ws.send(m instanceof ArrayBuffer ? m : JSON.stringify(m)); } catch {} }
  tell(m, but) { const from = m.n ?? but?.deserializeAttachment()?.n; for (const [ws, a] of this.riders()) if (ws !== but && !a.mute && !a.cut?.includes(from)) this.say(ws, m); } // the second rider on one screen needs no copy of what the first one hears
  async fetch(req) {
    const s = this.ctx.storage, url = new URL(req.url), path = url.pathname;
    if (req.method === 'POST' && ['/find', '/place', '/hide', '/out'].includes(path)) return inside(this, path, await req.json()); // the shared mountain, lobby.js
    if (req.method === 'POST' && path === '/apart') { const { avoid } = await req.json(); return Response.json({ apart: this.all().some(([, a]) => avoid.includes(a.rider)) }); }
    if (req.method === 'POST' && path === '/cut') return Response.json(await this.cut(await req.json()));
    if (req.method === 'POST') { await s.put('open', Date.now()); await s.setAlarm(Date.now() + DAY); return new Response('ok'); }
    const pair = new WebSocketPair(), [mine, ws] = Object.values(pair), stranger = path.startsWith('/api/lobby/'), rider = path === '/world' && req.headers.get('x-rider'), shared = rider && url.searchParams.get('run');
    if (shared) { this.world = { id: url.searchParams.get('id'), room: +url.searchParams.get('room'), run: shared }; await s.put('world', this.world); await s.put('open', Date.now()); }
    const open = stranger ? await s.get('lobby') : path === '/world' ? !!shared : await s.get('open');
    // A browser can't read why a join was refused, only why a connection was closed. So say it that way.
    if (!open || this.ctx.getWebSockets().length >= SEATS * 2) { ws.accept(); ws.close(open ? FULL : GONE, open ? 'full' : 'gone'); }
    else if (stranger && !(await admit(this, ws, req.headers.get('x-rider')))) { ws.accept(); ws.close(GONE, 'gone'); }
    else { if (!stranger) this.ctx.acceptWebSocket(ws); if (rider) ws.serializeAttachment({ rider }); await s.setAlarm(Date.now() + DAY); }
    return new Response(null, { status: 101, webSocket: mine });
  }
  // At most about 40 messages a second from anyone, with room for a burst after a bad patch of signal.
  busy(ws, now) { const b = this.seen.get(ws) || { left: 80, at: now }; b.left = Math.min(80, b.left + (now - b.at) * .04) - 1; b.at = now; this.seen.set(ws, b); return b.left < 0; }
  sweep(now) {
    if (now - this.swept < 1e4) return; this.swept = now;
    for (const ws of this.ctx.getWebSockets()) { const b = this.seen.get(ws); if (!b) this.seen.set(ws, { left: 80, at: now }); else if (now - b.at > QUIET) this.leave(ws, 'quiet'); }
  }
  // Two people on a world stop seeing each other.
  async cut({ uid, n }) {
    const people = await this.ctx.storage.get('people') || [], them = people.find(g => g.n === n); if (!them || them.uid === uid || !people.some(g => g.uid === uid)) return { error: 'missing' };
    const here = u => this.riders().find(([, a]) => a.rider === u), a = here(uid), b = here(them.uid);
    if (a && b) for (const [[ws, x], o] of [[a, b[1]], [b, a[1]]]) { ws.serializeAttachment({ ...x, cut: [...x.cut || [], o.n] }); this.say(ws, { t: 'gone', n: o.n }); }
    return { uid: them.uid, name: them.name };
  }
  // The world this room belongs to, or null for a group of friends.
  async shared() { return this.world === undefined ? this.world = await this.ctx.storage.get('world') || null : this.world; }
  // Keeps the number of riders for the gallery. It must never stop anyone from riding.
  async count() {
    const w = await this.shared(); if (!w || !this.env?.DB) return; const n = this.riders().length;
    try { await (n ? this.env.DB.prepare('INSERT INTO world_rooms (world_id, room, riders, at) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (world_id, room) DO UPDATE SET riders = ?3, at = ?4').bind(w.id, w.room, n, Date.now()) : this.env.DB.prepare('DELETE FROM world_rooms WHERE world_id = ? AND room = ?').bind(w.id, w.room)).run(); } catch (e) { console.error(e?.message); }
  }
  async face(d, key) { const w = await this.shared(), c = card(d); return w ? { ...stranger(c, await madeUp('rider:' + key)), run: w.run } : c; }
  leave(ws, why = '') {
    const a = ws.deserializeAttachment(); this.seen.delete(ws);
    if (a) ws.serializeAttachment(null);
    if (a?.n) this.tell({ t: 'gone', n: a.n }, ws);
    if (a?.n && this.vote) { without(this.vote, a.n); if (this.vote.of.length) this.tally(); else this.closeVote(); }
    if (a?.role === 'pad' && why !== 'moved') { const s = this.screen(); if (s) this.say(s[0], { t: 'gone', id: a.id }); }
    if (a?.role === 'screen' && why !== 'moved') for (const [p] of this.pads()) this.say(p, { t: 'dark' });
    try { ws.close(why === 'full' ? FULL : why === 'moved' ? MOVED : why === 'out' ? GONE : 1000, why); } catch {}
    if (a?.n || why === 'full') return this.count();
  }
  /* Moving the whole group to another mountain. Only the host can ask (vote.js says who that is), and everyone has half a minute to answer.
     Anyone can still go anywhere by themselves. A vote lives in memory: the timer keeps the room awake until it is settled. */
  async rule() { return this.ruled ??= await this.ctx.storage.get('rule') || 'all'; }
  closeVote() { clearTimeout(this.timer); this.vote = null; }
  go(n, run, event) { this.dropped = Date.now(); return this.tell({ t: 'drop', n, run, ...event ? { event } : {} }); }
  async call(ws, me, goal) {
    const all = this.riders().map(([, a]) => a), now = Date.now(), rule = await this.rule();
    if (me.n !== leader(all) && me.with !== leader(all)) return this.say(ws, { t: 'no', why: 'host' });
    if (this.vote || now - (this.dropped || 0) < 5000) return this.say(ws, { t: 'no', why: 'wait' });
    if (decide(rule, all.length, 1, 0)) return this.go(me.n, goal.run, goal.event);
    this.vote = ask((this.votes = (this.votes || 0) + 1), me.n, goal, all.map(a => a.n), now); this.tell(shown(this.vote, now));
    this.timer = setTimeout(() => this.tally(true), TIME + 200); this.timer.unref?.();
  }
  async tally(late = false) {
    const v = this.vote; if (!v) return; const ok = decide(await this.rule(), v.of.length, v.yes.length, v.no.length, late || Date.now() > v.end);
    if (ok === null || this.vote !== v) return; this.closeVote(); this.tell({ t: 'voted', id: v.id, run: v.run, ok }); if (ok) this.go(v.n, v.run, v.event);
  }
  async webSocketMessage(ws, m) {
    const now = Date.now(), me = ws.deserializeAttachment(); if (this.busy(ws, now)) return; this.sweep(now); if (this.vote && now > this.vote.end) this.tally(true);
    if (me?.uid) return (typeof m === 'string' ? m.length > TALK : !me.n || m.byteLength > MOVE || m.byteLength % 4) ? undefined : hear(this, ws, me, m, card);
    if (typeof m !== 'string') { // a move: pass it on with the rider's number in front
      if (!me || !me.n && me.role !== 'pad' || m.byteLength > MOVE || m.byteLength % 4) return;
      const out = new Uint8Array(m.byteLength + 4); new DataView(out.buffer).setUint32(0, me.n || me.id, true); out.set(new Uint8Array(m), 4);
      if (me.role) { const s = this.screen(); if (s) this.say(s[0], out.buffer); return; }
      return this.tell(out.buffer, ws);
    }
    if (m.length > TALK) return; let d; try { d = JSON.parse(m); } catch { return; } if (!d || typeof d !== 'object') return;
    const world = await this.shared(); if (world && ['screen', 'pad', 'drop', 'ghost', 'guest', 'result', 'line', 'wave', 'shared', 'dig', 'move', 'ballot', 'rule'].includes(d.t)) return; // only for friends
    if (d.t === 'screen' || d.t === 'pad') return me ? undefined : this.pair(ws, d);
    if (me?.role) return this.pass(me, d);
    if (d.t === 'hi' && !me?.n && (!world || me?.rider)) { // on a world, only who the Worker let in
      const key = text(d.key, 40), all = this.riders(), old = world ? all.find(([, a]) => a.rider === me.rider) : key && all.find(([, a]) => a.key === key);
      if (old) this.leave(old[0], 'moved'); // the same phone coming back after losing signal
      const others = this.riders(); if (others.length >= SEATS) return this.leave(ws, 'full');
      const a = { n: Math.max(await this.ctx.storage.get('last') || 0, ...others.map(([, o]) => o.n)) + 1, key, ...await this.face(d, key), ...world ? { rider: me.rider, cut: [] } : sharing(d) };
      if (!world) { const first = await this.ctx.storage.get('host'); if (!first && key && !a.with) await this.ctx.storage.put('host', key); if (key && !a.with && (!first || first === key)) a.host = true; } // whoever started the group stays the host, also after losing signal
      if (world) await this.ctx.storage.put('people', [...await this.ctx.storage.get('people') || [], { n: a.n, uid: me.rider, name: a.name }].slice(-60)); // for a report made after someone left
      await this.ctx.storage.put('last', a.n);
      if (this.riders().length >= SEATS) return this.leave(ws, 'full');
      ws.serializeAttachment(a);
      const shown = seen(a);
      const rule = world ? 'all' : await this.rule(), left = await this.ctx.storage.get('ghosts'), styles = !world && await this.ctx.storage.get('guests');
      this.say(ws, { t: 'in', you: a.n, riders: others.map(([, o]) => seen(o)), ...left ? { ghosts: left } : {}, ...styles ? { guests: styles } : {}, ...rule !== 'all' ? { rule } : {}, ...a.host ? { host: true } : {}, ...world ? { name: a.name, room: world.room } : {} });
      this.tell({ t: 'rider', ...shown }, ws); return this.count();
    }
    if (!me?.n) return;
    if (d.t === 'look') { const a = { n: me.n, key: me.key, ...await this.face(d, me.key), ...world ? { rider: me.rider, cut: me.cut } : { ...sharing(me), ...me.host ? { host: true } : {} } }; ws.serializeAttachment(a); return this.tell({ t: 'rider', ...seen(a) }, ws); }
    if (d.t === 'trick') { const name = world ? 'Trick' : text(d.name, 60), pts = Math.round(+d.pts); if (name && pts > 0 && pts < 1e5) this.tell({ t: 'trick', n: me.n, name, pts }, ws); return; }
    if (d.t === 'ghost') { if (!GHOST.test(d.id)) return; const left = await this.ctx.storage.get('ghosts') || []; if (!left.includes(d.id)) await this.ctx.storage.put('ghosts', [...left, d.id].slice(-12)); return this.tell({ t: 'ghost', n: me.n, id: d.id }, ws); }
    if (d.t === 'guest') { if (!GUEST.test(d.id)) return; const left = await this.ctx.storage.get('guests') || []; if (!left.includes(d.id)) await this.ctx.storage.put('guests', [...left, d.id].slice(-12)); return this.tell({ t: 'guest', n: me.n, id: d.id }, ws); }
    if (d.t === 'wave') { if (Number.isInteger(d.k) && d.k >= 0 && d.k < PHRASES && now - (this.waved?.get(me.n) || 0) > 1200) { (this.waved ||= new Map()).set(me.n, now); this.tell({ t: 'wave', n: me.n, k: d.k }, ws); } return; }
    /* Racing down a route of the world they are all on. One rider calls it, whoever wants to says so, and every phone counts down by itself. */
    if (d.t === 'race') { if (!Number.isInteger(d.r) || d.r < 0 || d.r > 3 || !/^own/.test(me.run) || now - (this.called || 0) < CALL) return this.say(ws, { t: 'wait' }); this.called = now; return this.tell({ t: 'race', n: me.n, r: d.r, run: me.run }); }
    // A booter or a trail somebody shovelled (public/dig.js). Nothing is kept here: whoever dug it tells those who come later.
    if (d.t === 'dig') { const m = typeof d.run === 'string' && RUN.test(d.run) ? dug(d) : null; if (m) this.tell({ t: 'dig', n: me.n, run: d.run, ...m }, ws); return; }
    if (d.t === 'ready') return this.tell({ t: 'ready', n: me.n }, ws);
    if (d.t === 'time') { if (Number.isInteger(d.ms) && d.ms > 0 && d.ms < 6e5) this.tell({ t: 'time', n: me.n, ms: d.ms }, ws); return; }
    if (d.t === 'shared') { if (typeof d.run === 'string' && RUN.test(d.run)) this.tell({ t: 'shared', n: me.n, run: d.run }, ws); return; } // off to the shared mountain: the others can follow
    // A ready-made line from the list in public/smalltalk.js, sent as its number. There are no typed messages between players.
    if (d.t === 'line') { if (!Number.isInteger(d.i) || d.i < 0 || d.i >= SAYS || now - (me.said || 0) < 1500) return; ws.serializeAttachment({ ...me, said: now }); return this.tell({ t: 'line', n: me.n, i: d.i }, ws); }
    // Lining up at the top. If that would take anyone to another mountain it is the host's to ask, like any other move.
    if (d.t === 'drop') {
      if (now - (this.dropped || 0) < 5000) return; const event = typeof d.event === 'string' && EVENT.test(d.event) ? d.event : '', run = event && typeof d.run === 'string' && RUN.test(d.run) ? d.run : me.run;
      return this.riders().every(([, a]) => a.run === run) ? this.go(me.n, run, event) : this.call(ws, me, { run, event });
    }
    if (d.t === 'move') return typeof d.run === 'string' && RUN.test(d.run) ? this.call(ws, me, { run: d.run }) : undefined;
    if (d.t === 'ballot') { const v = this.vote; if (!v || v.id !== d.id || typeof d.yes !== 'boolean' || !ballot(v, me.n, d.yes)) return; this.tell(shown(v, now)); return this.tally(); }
    if (d.t === 'rule') { if (!RULES.includes(d.rule) || me.n !== leader(this.riders().map(([, a]) => a))) return; this.ruled = d.rule; await this.ctx.storage.put('rule', d.rule); this.tell({ t: 'rule', rule: d.rule }); return this.tally(); }
    // A time in seconds or a score, at the end of a contest among friends.
    if (d.t === 'result') { const v = Math.round(+d.v * 100) / 100; if (typeof d.event === 'string' && EVENT.test(d.event) && typeof d.v === 'number' && v >= 0 && v < 3600) this.tell({ t: 'result', n: me.n, event: d.event, v }, ws); return; }
  }
  /* A screen shows the code. Phones that scan it become controllers. */
  async pair(ws, d) {
    const key = text(d.key, 40); if (!key) return;
    if (d.t === 'screen') {
      const had = this.screen(); if (had) { if (had[1].key !== key) return this.leave(ws, 'full'); this.leave(had[0], 'moved'); }
      ws.serializeAttachment({ role: 'screen', key });
      this.say(ws, { t: 'pads', pads: this.pads().map(([, a]) => toScreen(a)) });
      for (const [p] of this.pads()) this.say(p, { t: 'lit' });
      return;
    }
    const old = this.pads().find(([, a]) => a.key === key), id = old ? old[1].id : (await this.ctx.storage.get('pad') || 0) + 1;
    if (old) this.leave(old[0], 'moved'); else { if (this.pads().length >= PADS) return this.leave(ws, 'full'); await this.ctx.storage.put('pad', id); }
    const a = { role: 'pad', id, key, ...card(d), named: !!text(d.name, 16), own: d.own === true }; ws.serializeAttachment(a);
    const s = this.screen(); this.say(ws, { t: 'you', id, lit: !!s }); if (s) this.say(s[0], { t: 'pad', ...toScreen(a) });
  }
  // Short notes between a screen and one of its phones. Whoever gets one checks it.
  pass(me, d) {
    if (d.t !== 'say' || !d.d || typeof d.d !== 'object') return;
    if (me.role === 'pad') { const s = this.screen(); if (s) this.say(s[0], { t: 'say', id: me.id, d: d.d }); return; }
    const p = this.pads().find(([, a]) => a.id === d.id); if (p) this.say(p[0], { t: 'say', d: d.d });
  }
  webSocketClose(ws) { return this.leave(ws); }
  webSocketError(ws) { return this.leave(ws); }
  async alarm() { if (this.ctx.getWebSockets().length) return this.ctx.storage.setAlarm(Date.now() + DAY); await this.ctx.storage.deleteAll(); }
}
