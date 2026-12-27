// Riding together. Each group is one Room: up to eight riders joined by a WebSocket, passing on each other's moves.
// A Room also pairs a big screen with the phones that steer its riders: the phones talk to the screen, the screen to each phone, never to each other.
// Nothing about anyone is stored. A name and a look live only as long as that rider is connected, and a group is forgotten a day after it was last used.
// The one thing it keeps until then is which ghosts and riding styles were left for the group (ghosts.js, guests.js), for friends who join later.
import { publicLook } from './api.js';
import { GHOST } from './ghosts.js';
import { GUEST } from './guests.js';
import { admit, hear, inside } from './lobby.js';
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', CODE = /^[A-HJKMNP-Z2-9]{6}$/, DAY = 864e5;
export const SEATS = 8;
export const PADS = 8; // phones on one screen
export const MOVE = 2048; // the biggest move in bytes: a rider's own (BYTES in net.js), or the computer riders their phone looks after (public/herd.js). Anything bigger is dropped
const TALK = 4096, QUIET = 45e3; // the biggest message in bytes, and how long until a silent phone loses its seat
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
  if (!CODE.test(code)) return no('missing', 404);
  if (req.headers.get('upgrade') !== 'websocket') return no('upgrade', 426);
  if (!(await env.CLIP_LIMIT.limit({ key: `join:${ip}` })).success) return no('slow', 429);
  return room(code).fetch(req);
}

// Elombe chose on December 27, 2026 that strangers only meet once Elombe and a lawyer say yes. Until STRANGERS is "on" in wrangler.jsonc nobody can, and the buttons are hidden.
export const strangers = env => env.STRANGERS === 'on';

const text = (v, n) => typeof v === 'string' ? v.replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, n) : '';
const RUN = /^([a-z0-9]{1,20}|own1[a-z0-9]{1,241})$/i; // a mountain, or a park someone built: its name holds the whole layout (public/parks.js)
const EVENT = /^[a-z0-9-]{1,40}$/; // a contest (public/contest.js)
// What the others are told about a rider. Field by field, so nothing else someone's phone sends gets passed on.
export const card = m => ({ name: text(m.name, 16) || 'Rider', sport: m.sport === 'board' ? 'board' : 'ski', goofy: m.goofy === true, poles: m.poles === true, run: typeof m.run === 'string' && RUN.test(m.run) ? m.run : 'laps', look: publicLook(m.look && typeof m.look === 'object' ? m.look : {}) });

// Friends on one screen each hold a place of their own. `with` is the rider whose screen it is, and `mute` asks for no copies.
const sharing = m => ({ ...Number.isInteger(m.with) && m.with > 0 ? { with: m.with } : {}, ...m.mute === true ? { mute: true } : {} });
const seen = ({ key, mute, ...a }) => a, toScreen = ({ mute, ...a }) => a; // a screen keeps its phones' keys, so one that comes back gets its own rider

export class Room {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; this.seen = new Map(); this.swept = 0;
    if (globalThis.WebSocketRequestResponsePair) ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); } // answers without waking the room
  all() { return this.ctx.getWebSockets().map(ws => [ws, ws.deserializeAttachment()]).filter(([, a]) => a); }
  screen() { return this.all().find(([, a]) => a.role === 'screen'); }
  pads() { return this.all().filter(([, a]) => a.role === 'pad'); }
  riders() { return this.all().filter(([, a]) => a.n).sort((x, y) => x[1].n - y[1].n); }
  say(ws, m) { try { ws.send(m instanceof ArrayBuffer ? m : JSON.stringify(m)); } catch {} }
  tell(m, but) { for (const [ws, a] of this.riders()) if (ws !== but && !a.mute) this.say(ws, m); } // the second rider on one screen needs no copy of what the first one hears
  async fetch(req) {
    const s = this.ctx.storage, path = new URL(req.url).pathname;
    if (req.method === 'POST' && ['/find', '/place', '/hide', '/out'].includes(path)) return inside(this, path, await req.json()); // the shared mountain, lobby.js
    if (req.method === 'POST') { await s.put('open', Date.now()); await s.setAlarm(Date.now() + DAY); return new Response('ok'); }
    const pair = new WebSocketPair(), [mine, ws] = Object.values(pair), stranger = path.startsWith('/api/lobby/'), open = stranger ? await s.get('lobby') : await s.get('open');
    // A browser can't read why a join was refused, only why a connection was closed. So say it that way.
    if (!open || this.ctx.getWebSockets().length >= SEATS * 2) { ws.accept(); ws.close(open ? FULL : GONE, open ? 'full' : 'gone'); }
    else if (stranger && !(await admit(this, ws, req.headers.get('x-rider')))) { ws.accept(); ws.close(GONE, 'gone'); }
    else { if (!stranger) this.ctx.acceptWebSocket(ws); await s.setAlarm(Date.now() + DAY); }
    return new Response(null, { status: 101, webSocket: mine });
  }
  // At most about 40 messages a second from anyone, with room for a burst after a bad patch of signal.
  busy(ws, now) { const b = this.seen.get(ws) || { left: 80, at: now }; b.left = Math.min(80, b.left + (now - b.at) * .04) - 1; b.at = now; this.seen.set(ws, b); return b.left < 0; }
  sweep(now) {
    if (now - this.swept < 1e4) return; this.swept = now;
    for (const ws of this.ctx.getWebSockets()) { const b = this.seen.get(ws); if (!b) this.seen.set(ws, { left: 80, at: now }); else if (now - b.at > QUIET) this.leave(ws, 'quiet'); }
  }
  leave(ws, why = '') {
    const a = ws.deserializeAttachment(); this.seen.delete(ws);
    if (a) ws.serializeAttachment(null);
    if (a?.n) this.tell({ t: 'gone', n: a.n }, ws);
    if (a?.role === 'pad' && why !== 'moved') { const s = this.screen(); if (s) this.say(s[0], { t: 'gone', id: a.id }); }
    if (a?.role === 'screen' && why !== 'moved') for (const [p] of this.pads()) this.say(p, { t: 'dark' });
    try { ws.close(why === 'full' ? FULL : why === 'moved' ? MOVED : why === 'out' ? GONE : 1000, why); } catch {}
  }
  async webSocketMessage(ws, m) {
    const now = Date.now(), me = ws.deserializeAttachment(); if (this.busy(ws, now)) return; this.sweep(now);
    if (me?.uid) return (typeof m === 'string' ? m.length > TALK : !me.n || m.byteLength > MOVE || m.byteLength % 4) ? undefined : hear(this, ws, me, m, card);
    if (typeof m !== 'string') { // a move: pass it on with the rider's number in front
      if (!me || !me.n && me.role !== 'pad' || m.byteLength > MOVE || m.byteLength % 4) return;
      const out = new Uint8Array(m.byteLength + 4); new DataView(out.buffer).setUint32(0, me.n || me.id, true); out.set(new Uint8Array(m), 4);
      if (me.role) { const s = this.screen(); if (s) this.say(s[0], out.buffer); return; }
      return this.tell(out.buffer, ws);
    }
    if (m.length > TALK) return; let d; try { d = JSON.parse(m); } catch { return; } if (!d || typeof d !== 'object') return;
    if (d.t === 'screen' || d.t === 'pad') return me ? undefined : this.pair(ws, d);
    if (me?.role) return this.pass(me, d);
    if (d.t === 'hi' && !me) {
      const key = text(d.key, 40), all = this.riders(), old = key && all.find(([, a]) => a.key === key);
      if (old) this.leave(old[0], 'moved'); // the same phone coming back after losing signal
      const others = this.riders(); if (others.length >= SEATS) return this.leave(ws, 'full');
      const a = { n: Math.max(await this.ctx.storage.get('last') || 0, ...others.map(([, o]) => o.n)) + 1, key, ...card(d), ...sharing(d) };
      await this.ctx.storage.put('last', a.n);
      if (this.riders().length >= SEATS) return this.leave(ws, 'full');
      ws.serializeAttachment(a);
      const shown = seen(a);
      const left = await this.ctx.storage.get('ghosts'), styles = await this.ctx.storage.get('guests');
      this.say(ws, { t: 'in', you: a.n, riders: others.map(([, o]) => seen(o)), ...left ? { ghosts: left } : {}, ...styles ? { guests: styles } : {} });
      return this.tell({ t: 'rider', ...shown }, ws);
    }
    if (!me?.n) return;
    if (d.t === 'look') { const a = { n: me.n, key: me.key, ...card(d), ...sharing(me) }; ws.serializeAttachment(a); return this.tell({ t: 'rider', ...seen(a) }, ws); }
    if (d.t === 'trick') { const name = text(d.name, 60), pts = Math.round(+d.pts); if (name && pts > 0 && pts < 1e5) this.tell({ t: 'trick', n: me.n, name, pts }, ws); return; }
    if (d.t === 'ghost') { if (!GHOST.test(d.id)) return; const left = await this.ctx.storage.get('ghosts') || []; if (!left.includes(d.id)) await this.ctx.storage.put('ghosts', [...left, d.id].slice(-12)); return this.tell({ t: 'ghost', n: me.n, id: d.id }, ws); }
    if (d.t === 'guest') { if (!GUEST.test(d.id)) return; const left = await this.ctx.storage.get('guests') || []; if (!left.includes(d.id)) await this.ctx.storage.put('guests', [...left, d.id].slice(-12)); return this.tell({ t: 'guest', n: me.n, id: d.id }, ws); }
    if (d.t === 'shared') { if (typeof d.run === 'string' && RUN.test(d.run)) this.tell({ t: 'shared', n: me.n, run: d.run }, ws); return; } // off to the shared mountain: the others can follow
    // A ready-made line from the list in public/smalltalk.js, sent as its number. There are no typed messages between players.
    if (d.t === 'line') { if (!Number.isInteger(d.i) || d.i < 0 || d.i >= SAYS || now - (me.said || 0) < 1500) return; ws.serializeAttachment({ ...me, said: now }); return this.tell({ t: 'line', n: me.n, i: d.i }, ws); }
    if (d.t === 'drop') { if (now - (this.dropped || 0) < 5000) return; this.dropped = now; const event = typeof d.event === 'string' && EVENT.test(d.event) ? d.event : ''; return this.tell({ t: 'drop', n: me.n, run: event && typeof d.run === 'string' && RUN.test(d.run) ? d.run : me.run, ...event ? { event } : {} }); }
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
  webSocketClose(ws) { this.leave(ws); }
  webSocketError(ws) { this.leave(ws); }
  async alarm() { if (this.ctx.getWebSockets().length) return this.ctx.storage.setAlarm(Date.now() + DAY); await this.ctx.storage.deleteAll(); }
}
