// Accounts: emailed sign-in, saved profiles and the public profile page. Only hashes of tokens and codes are stored.
import { clips, isRaw, publicClips, removeAll, serve } from './clips.js';
import { all, beta, isTester, join, review } from './feedback.js';
import { gallery } from './gallery.js';
import { pals } from './pals.js';
import { download, gameSale, hasGame, hook, isPro, pay, selling } from './pay.js';
import { strangers } from './room.js';
import { SEEN, appeal, blocks, claimOwner, moderate, queue, report } from './safety.js';
const MIN = 60e3, DAY = 864e5, LINK_LIFE = 15 * MIN, MAX_BODY = 60000, COOKIE = '__Host-laps';
const SESSION_LIFE = 90 * DAY;
const HEAD = { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
const json = (body, status = 200, extra = {}) => new Response(JSON.stringify(body), { status, headers: { ...HEAD, ...extra } });
const fail = (error, status = 400) => json({ error }, status);
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
export const random = n => hex(crypto.getRandomValues(new Uint8Array(n)));
export const sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const sixDigits = () => { const b = new Uint32Array(1); do crypto.getRandomValues(b); while (b[0] >= 4294000000); return String(b[0] % 1e6).padStart(6, '0'); };
const cookie = (v, age) => ({ 'set-cookie': `${COOKIE}=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}` });
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);
const RESERVED = new Set(['admin', 'administrator', 'support', 'help', 'laps', 'steez', 'swft', 'swftsnow', 'official', 'staff', 'moderator', 'security', 'root', 'me', 'api']);

const parse = d => { try { return d ? JSON.parse(d) : null; } catch { return null; } };
const mine = async (env, u) => ({ id: u.id, pro: await isPro(env, u.id), game: u.role === 'owner' || await hasGame(env, u.id), beta: await isTester(env, u.id), email: u.email, handle: u.handle, public: !!u.public, held: !!u.held, owner: u.role === 'owner', rev: u.rev, data: parse(u.data) });

// The colours and clothes of a rider someone else sent, with everything else dropped.
export function publicLook(p) {
  const look = {}; for (const k of ['jacket', 'pants', 'helmet', 'skin']) if (/^#[0-9a-f]{6}$/i.test(p[k])) look[k] = p[k];
  if (/^[a-z]{2,8}$/.test(p.kit)) look.kit = p.kit;
  if (typeof p.flag === 'string' && /^[a-z]{2}(-[a-z]{3})?$/.test(p.flag)) look.flag = p.flag; // their nation's flag (flags.js)
  if (plain(p.wear)) { const w = {}; for (const k of ['hat', 'cut', 'legs', 'hands', 'art', 'eyes', 'head', 'face', 'skiboot', 'skibind', 'boardboot', 'boardbind']) if (typeof p.wear[k] === 'string' && /^[a-z]{2,10}$/.test(p.wear[k])) w[k] = p.wear[k];
    for (const k of ['deck', 'ink', 'lens', 'frame', 'strap', 'mitts', 'second', 'trim', 'mask', 'boots', 'binds']) if (/^#[0-9a-f]{6}$/i.test(p.wear[k])) w[k] = p.wear[k];
    for (const k of ['ktop', 'khat', 'kneck']) if (typeof p.wear[k] === 'string' && /^[a-z0-9-]{2,24}\.\d$/.test(p.wear[k])) w[k] = p.wear[k];
    for (const k of ['gtop', 'geyes', 'ghat', 'gdeck', 'ghands']) if (typeof p.wear[k] === 'string' && /^[a-z]{2,10}$/.test(p.wear[k])) w[k] = p.wear[k];
    if (typeof p.wear.ride === 'string' && /^[a-z]{2,16}-[a-z]{2,16}$/.test(p.wear.ride)) w.ride = p.wear.ride; // the kind of skis or board, never how long: that says how tall someone is
    for (const k of ['topEase', 'legEase']) if (Number.isInteger(p.wear[k]) && Math.abs(p.wear[k]) <= 10) w[k] = p.wear[k];
    if (['usual', 'baggy'].includes(p.wear.fit)) w.fit = p.wear.fit;
    if (['tee', 'hoodie'].includes(p.wear.beneath)) w.beneath = p.wear.beneath;
    if (p.wear.open === true) w.open = true;
    if (/^#[0-9a-f]{6}$/i.test(p.wear.inner)) w.inner = p.wear.inner;
    if (Array.isArray(p.wear.extras)) w.extras = p.wear.extras.filter(x => typeof x === 'string' && /^[a-z]{2,10}$/.test(x)).slice(0, 24);
    if (plain(p.wear.body)) { const b = {}; for (const k of ['tall', 'build', 'shoulders', 'chest', 'waist', 'arms', 'reach', 'hips', 'legs', 'stride', 'head']) if (Number.isInteger(p.wear.body[k]) && Math.abs(p.wear.body[k]) <= 10) b[k] = p.wear.body[k]; if (Object.keys(b).length) w.body = b; }
    look.wear = w; }
  return look;
}

// What strangers may see. Listed field by field so email, height, weight and age can't slip in.
export function publicProfile(u) {
  const d = parse(u.data) || {}, p = plain(d.p) ? d.p : {}, g = plain(d.g) ? d.g : {}, str = (v, n) => typeof v === 'string' ? v.slice(0, n) : typeof v === 'number' ? String(v) : '';
  const status = {}; for (const [k, v] of Object.entries(plain(p.status) ? p.status : {}).slice(0, 300)) if (/^[a-z0-9-]{1,24}$/i.test(k) && v === 2) status[k] = 2;
  const look = publicLook(p); if (look.wear?.body) { delete look.wear.body.tall; delete look.wear.body.build; } // friends you ride with see these, strangers don't
  const gear = {}; for (const k of ['skiBrand', 'skiModel', 'skiYear', 'bootBrand', 'bootModel', 'bootYear']) gear[k] = str(g[k], 60);
  return { handle: u.handle, name: str(p.name, 24), sport: p.sport === 'board' ? 'board' : 'ski', disc: str(p.disc, 12), goofy: p.goofy === true, status, look, gear };
}

async function sendMail(env, to, link, code) {
  await env.EMAIL.send({
    from: { email: env.MAIL_FROM, name: 'SWFT SNOW' }, to, subject: `${code} is your SWFT SNOW sign-in code`,
    text: `Sign in to SWFT SNOW\n\nOpen this link:\n${link}\n\nOr type this code in the app: ${code}\n\nUsing SWFT SNOW from your home screen? Use the code.\n\nBoth work once and stop after 15 minutes. If you didn't ask for this, ignore it.`,
    html: `<div style="font-family:system-ui,sans-serif;max-width:440px;margin:auto;color:#101a3c;font-size:16px;line-height:1.5"><h1 style="font-size:24px">Sign in to SWFT SNOW</h1><p><a href="${link}" style="display:inline-block;background:#1b46d1;color:#fff;padding:13px 24px;border-radius:10px;text-decoration:none;font-weight:600">Sign in</a></p><p>Or type this code in the app:</p><p style="font-size:32px;font-weight:700;letter-spacing:5px;margin:8px 0">${code}</p><p>Using SWFT SNOW from your home screen? Use the code.</p><p style="color:#4d5777;font-size:14px">Both work once and stop after 15 minutes. If you didn’t ask for this, ignore it.</p></div>`
  });
}

// 13 or older, from a month and a year. In the month of the 13th birthday the day decides, and we don't ask for it, so that waits a month.
export const oldEnough = (b, now) => { const d = new Date(now), y = b?.year, m = b?.month; return Number.isInteger(y) && Number.isInteger(m) && m >= 1 && m <= 12 && y >= d.getUTCFullYear() - 120 && (d.getUTCFullYear() - y) * 12 + d.getUTCMonth() + 1 - m > 156; };

async function login(env, url, body, now) {
  const email = String(body.email || '').trim().toLowerCase();
  if (email.length > 200 || !/^[^\s@<>"',;:]+@[^\s@<>"',;:]+\.[a-z0-9-]{2,}$/.test(email)) return fail('email');
  if (!oldEnough(body.born, now)) return fail('age'); // only the answer is used, the birthday is never stored
  const key = await sha(email), db = env.DB;
  await db.batch([db.prepare('DELETE FROM logins WHERE expires < ?').bind(now), db.prepare('DELETE FROM sessions WHERE expires < ?').bind(now), db.prepare('DELETE FROM sends WHERE at < ?').bind(now - DAY)]);
  // at most 3 emails per address in 15 minutes and 10 a day, and a daily ceiling for the whole app
  const c = await db.prepare('SELECT COUNT(*) AS app, COALESCE(SUM(email_hash = ?1), 0) AS day, COALESCE(SUM(email_hash = ?1 AND at > ?2), 0) AS recent FROM sends').bind(key, now - LINK_LIFE).first();
  if (c.recent >= 3 || c.day >= 10 || c.app >= 300) return fail('slow', 429);
  const rid = random(16), token = random(32), code = sixDigits();
  await db.batch([db.prepare('INSERT INTO sends VALUES (?, ?)').bind(key, now),
    db.prepare('INSERT INTO logins (rid, token_hash, code_hash, email, expires) VALUES (?, ?, ?, ?, ?)').bind(rid, await sha(token), await sha(rid + code), email, now + LINK_LIFE)]);
  if (body.beta === true) await db.prepare('UPDATE logins SET beta = 1 WHERE rid = ?').bind(rid).run();
  try { await sendMail(env, email, `${url.origin}/play#signin=${token}`, code); }
  catch (e) { // log the reason, never the address
    console.error('sign-in email failed', e?.code || e?.name); await db.prepare('DELETE FROM logins WHERE rid = ?').bind(rid).run();
    return fail(['E_RECIPIENT_PLAN_RESTRICTED', 'E_RECIPIENT_SUPPRESSED'].includes(e?.code) ? 'mail_to' : 'mail_off', 503);
  }
  return json({ rid });
}

async function verify(env, body, now, here) {
  const db = env.DB; let row = null;
  if (typeof body.token === 'string') row = await db.prepare('DELETE FROM logins WHERE token_hash = ? AND expires > ? RETURNING email, beta').bind(await sha(body.token), now).first();
  else if (typeof body.rid === 'string' && /^\d{6}$/.test(body.code)) { // five guesses per email sent
    const t = await db.prepare('UPDATE logins SET tries = tries + 1 WHERE rid = ? AND tries < 5 AND expires > ? RETURNING code_hash').bind(body.rid, now).first();
    if (t && t.code_hash === await sha(body.rid + body.code)) row = await db.prepare('DELETE FROM logins WHERE rid = ? RETURNING email, beta').bind(body.rid).first();
  }
  if (!row) return fail('expired', 401);
  await db.prepare('INSERT INTO users (id, email, created) VALUES (?, ?, ?) ON CONFLICT(email) DO NOTHING').bind(random(12), row.email, now).run();
  const user = await db.prepare('SELECT * FROM users WHERE email = ?').bind(row.email).first();
  // A payment made this account from a typed address (pay.js). Now its owner is here, so whoever else was let in signs in again, by email.
  if (user.unproven) await db.batch([db.prepare('DELETE FROM sessions WHERE user_id = ? AND hash != ?').bind(user.id, here || ''), db.prepare('UPDATE users SET unproven = NULL WHERE id = ?').bind(user.id)]);
  const head = await enter(env, user.id, now);
  if (row.beta) await join(env, user.id, now); // they opened the email, so the address is really theirs
  return json({ user: await mine(env, user) }, 200, head);
}
const enter = async (env, id, now) => { const s = random(32); await env.DB.prepare('INSERT INTO sessions VALUES (?, ?, ?)').bind(await sha(s), id, now + SESSION_LIFE).run(); return cookie(s, SESSION_LIFE / 1000); };

// Who is signed in, or nothing.
const session = async req => { const raw = (req.headers.get('cookie') || '').match(/(?:^|;\s*)__Host-laps=([0-9a-f]{64})(?:;|$)/)?.[1]; return raw && await sha(raw); };
const signedIn = (env, hash, now) => env.DB.prepare('SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.hash = ? AND s.expires > ?').bind(hash, now).first();
export const viewer = async (req, env, now) => { const hash = await session(req); return hash ? signedIn(env, hash, now) : null; };

export async function api(req, env) {
  const url = new URL(req.url), path = url.pathname.slice(5), now = Date.now(), db = env.DB, get = req.method === 'GET';
  if (path === 'pay/hook' && req.method === 'POST') return hook(req, env, now); // Stripe signs these itself
  const hash = await session(req), user = hash && await signedIn(env, hash, now);
  if (get && path.startsWith('u/')) { // unknown and private look the same
    const u = await db.prepare(`SELECT id, handle, data FROM users WHERE handle = ?1 AND public = 1 AND held = 0 AND ${SEEN('?2', 'users.id')}`).bind(path.slice(2).toLowerCase(), user?.id || '').first();
    return u ? json({ ...publicProfile(u), clips: await publicClips(env, u.id) }) : fail('missing', 404);
  }
  let body = {};
  if (!get) {
    if (req.headers.get('origin') !== url.origin) return fail('origin', 403);
    if (!isRaw(req.method, path)) {
    if (+req.headers.get('content-length') > MAX_BODY) return fail('big', 413);
    const t = await req.text(); if (t.length > MAX_BODY) return fail('big', 413);
    try { body = JSON.parse(t || '{}'); } catch { return fail('json'); } if (!plain(body)) return fail('json');
    }
  }
  if (req.method === 'POST' && ['login', 'link', 'verify', 'report', 'owner', 'stars'].includes(path)) {
    if (!(await env.LIMIT.limit({ key: `${path}:${req.headers.get('cf-connecting-ip')}` })).success) return fail('slow', 429);
    if (path === 'stars') return /^[0-9a-f]{32}$/.test(body.key) ? review(env, body, await sha(body.key), now) : fail('json');
    if (path === 'report') return report(env, user, body, now, url.origin);
    if (path === 'owner') return user ? claimOwner(env, user, await sha(String(body.code || '').trim())) : fail('signed_out', 401);
    if (path === 'login') return login(env, url, body, now); if (path === 'verify') return verify(env, body, now, hash);
    const l = await db.prepare('SELECT email FROM logins WHERE token_hash = ? AND expires > ?').bind(await sha(String(body.token)), now).first(); return l ? json(l) : fail('expired', 401);
  }
  if (path.startsWith('pay/')) return (await env.LIMIT.limit({ key: `pay:${req.headers.get('cf-connecting-ip')}` })).success ? pay(req, env, path, user, body, now, url.origin, id => enter(env, id, now)) : fail('slow', 429);
  if (get && (path === 'download' || path.startsWith('download/'))) return download(env, path, user);
  if (get && path === 'me') return json({ user: user ? await mine(env, user) : null, pay: selling(env), ...gameSale(env) ? { sale: gameSale(env) } : {}, ...strangers(env) ? { shared: true } : {} }); // shared: the shared mountain is open (lobby.js)
  if (get && path.startsWith('clip/')) return serve(req, env, path, user);
  if (path === 'gallery' || path.startsWith('gallery/')) return gallery(req, env, path, user, body, now, url);
  if (!user) return fail('signed_out', 401);
  if (path === 'clips' || path === 'projects' || path.startsWith('clips/')) return clips(req, env, path, user, body, now);
  if (path === 'friends' || path.startsWith('friends/')) return pals(env, req.method, path, user, body, now, url.origin);
  if (path === 'blocks' || path.startsWith('blocks/')) return blocks(env, req.method, path, user, body, now);
  if (path === 'review') { if (user.role !== 'owner') return fail('missing', 404); return get ? queue(env) : req.method === 'POST' ? moderate(env, user, body, now) : fail('missing', 404); }
  if (get && path === 'feedback') return user.role === 'owner' ? all(env) : fail('missing', 404);
  switch (`${req.method} ${path}`) {
    case 'PUT beta': return beta(env, user, body, now);
    case 'POST appeal': return appeal(env, user, body, now, url.origin);
    case 'PUT data': {
      if (!plain(body.data) || !plain(body.data.p) || !plain(body.data.g) || !Number.isInteger(body.rev)) return fail('json');
      const r = await db.prepare('UPDATE users SET data = ?, rev = rev + 1 WHERE id = ? AND rev = ?').bind(JSON.stringify({ p: body.data.p, g: body.data.g }), user.id, body.rev).run();
      if (r.meta.changes) return json({ rev: body.rev + 1 });
      const u = await db.prepare('SELECT rev, data FROM users WHERE id = ?').bind(user.id).first(); return json({ error: 'newer', rev: u.rev, data: parse(u.data) }, 409);
    }
    case 'PUT profile': {
      const h = String(body.handle || '').trim().toLowerCase().replace(/^@/, ''), pub = body.public === true;
      if (pub && user.held) return fail('held', 403);
      if (h ? !/^[a-z0-9_]{3,20}$/.test(h) || RESERVED.has(h) : pub) return fail('handle');
      try { await db.prepare('UPDATE users SET handle = ?, public = ? WHERE id = ?').bind(h || null, pub ? 1 : 0, user.id).run(); }
      catch (e) { if (/UNIQUE/i.test(e.message)) return fail('taken', 409); throw e; }
      return json({ handle: h || null, public: pub });
    }
    case 'POST logout': await db.prepare('DELETE FROM sessions WHERE hash = ?').bind(hash).run(); return json({ ok: true }, 200, cookie('', 0));
    case 'POST delete': await removeAll(env, user.id); await db.batch([db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id), db.prepare('DELETE FROM logins WHERE email = ?').bind(user.email), db.prepare('DELETE FROM reports WHERE user_id = ?').bind(user.id), db.prepare('UPDATE reports SET reporter = NULL WHERE reporter = ?').bind(user.id), db.prepare('DELETE FROM users WHERE id = ?').bind(user.id)]); return json({ ok: true }, 200, cookie('', 0));
  }
  return fail('missing', 404);
}
