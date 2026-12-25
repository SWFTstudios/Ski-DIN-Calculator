// Riding together. Each group is one Room: up to eight riders joined by a WebSocket, passing on each other's moves.
// Nothing about anyone is stored. A name and a look live only as long as that rider is connected, and a group is forgotten a day after it was last used.
import { publicLook } from './api.js';
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', CODE = /^[A-HJKMNP-Z2-9]{6}$/, DAY = 864e5;
export const SEATS = 8;
const MOVE = 512, TALK = 4096, QUIET = 45e3; // biggest move and message in bytes, and how long until a silent phone loses its seat
export const FULL = 4003, GONE = 4004, MOVED = 4005;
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

const text = (v, n) => typeof v === 'string' ? v.replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, n) : '';
// What the others are told about a rider. Field by field, so nothing else someone's phone sends gets passed on.
export const card = m => ({ name: text(m.name, 16) || 'Rider', sport: m.sport === 'board' ? 'board' : 'ski', goofy: m.goofy === true, poles: m.poles === true, run: /^[a-z0-9]{1,20}$/i.test(m.run) ? m.run : 'laps', look: publicLook(m.look && typeof m.look === 'object' ? m.look : {}) });

export class Room {
  constructor(ctx) { this.ctx = ctx; this.seen = new Map(); this.swept = 0;
    if (globalThis.WebSocketRequestResponsePair) ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); } // answers without waking the room
  riders() { return this.ctx.getWebSockets().map(ws => [ws, ws.deserializeAttachment()]).filter(([, a]) => a?.n).sort((x, y) => x[1].n - y[1].n); }
  say(ws, m) { try { ws.send(m instanceof ArrayBuffer ? m : JSON.stringify(m)); } catch {} }
  tell(m, but) { for (const [ws] of this.riders()) if (ws !== but) this.say(ws, m); }
  async fetch(req) {
    const s = this.ctx.storage;
    if (req.method === 'POST') { await s.put('open', Date.now()); await s.setAlarm(Date.now() + DAY); return new Response('ok'); }
    const pair = new WebSocketPair(), [mine, ws] = Object.values(pair), open = await s.get('open');
    // A browser can't read why a join was refused, only why a connection was closed. So say it that way.
    if (!open || this.ctx.getWebSockets().length >= SEATS * 2) { ws.accept(); ws.close(open ? FULL : GONE, open ? 'full' : 'gone'); }
    else { this.ctx.acceptWebSocket(ws); await s.setAlarm(Date.now() + DAY); }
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
    if (a?.n) { ws.serializeAttachment(null); this.tell({ t: 'gone', n: a.n }, ws); }
    try { ws.close(why === 'full' ? FULL : why === 'moved' ? MOVED : 1000, why); } catch {}
  }
  async webSocketMessage(ws, m) {
    const now = Date.now(), me = ws.deserializeAttachment(); if (this.busy(ws, now)) return; this.sweep(now);
    if (typeof m !== 'string') { // a move: pass it on with the rider's number in front
      if (!me?.n || m.byteLength > MOVE || m.byteLength % 4) return;
      const out = new Uint8Array(m.byteLength + 4); new DataView(out.buffer).setUint32(0, me.n, true); out.set(new Uint8Array(m), 4);
      return this.tell(out.buffer, ws);
    }
    if (m.length > TALK) return; let d; try { d = JSON.parse(m); } catch { return; } if (!d || typeof d !== 'object') return;
    if (d.t === 'hi' && !me?.n) {
      const key = text(d.key, 40), all = this.riders(), old = key && all.find(([, a]) => a.key === key);
      if (old) this.leave(old[0], 'moved'); // the same phone coming back after losing signal
      const others = this.riders(); if (others.length >= SEATS) return this.leave(ws, 'full');
      const a = { n: Math.max(await this.ctx.storage.get('last') || 0, ...others.map(([, o]) => o.n)) + 1, key, ...card(d) };
      await this.ctx.storage.put('last', a.n);
      if (this.riders().length >= SEATS) return this.leave(ws, 'full');
      ws.serializeAttachment(a);
      const { key: _, ...shown } = a;
      this.say(ws, { t: 'in', you: a.n, riders: others.map(([, { key, ...o }]) => o) });
      return this.tell({ t: 'rider', ...shown }, ws);
    }
    if (!me?.n) return;
    if (d.t === 'look') { const a = { n: me.n, key: me.key, ...card(d) }; ws.serializeAttachment(a); const { key: _, ...shown } = a; return this.tell({ t: 'rider', ...shown }, ws); }
    if (d.t === 'trick') { const name = text(d.name, 60), pts = Math.round(+d.pts); if (name && pts > 0 && pts < 1e5) this.tell({ t: 'trick', n: me.n, name, pts }, ws); return; }
    if (d.t === 'drop') { if (now - (this.dropped || 0) < 5000) return; this.dropped = now; return this.tell({ t: 'drop', n: me.n, run: me.run }); }
  }
  webSocketClose(ws) { this.leave(ws); }
  webSocketError(ws) { this.leave(ws); }
  async alarm() { if (this.ctx.getWebSockets().length) return this.ctx.storage.setAlarm(Date.now() + DAY); await this.ctx.storage.deleteAll(); }
}
