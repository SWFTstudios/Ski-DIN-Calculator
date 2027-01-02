// The way in to riding with strangers: where someone is, how old they say they are, a parent's permission from 13 to 17, and a yes to the rules.
// Everything that puts strangers together asks missing() first. docs/shared-mountain.md explains why each step is there.
import { random, sha } from './api.js';
import { flag } from './safety.js';
export const RULES = '2026-12-27'; // the version of public/shared.html. A new one asks everyone, and every parent, again
const DAY = 864e5, LINK = 7 * DAY, MONTHS = 12;
const HEAD = { 'cache-control': 'no-store' }, no = (error, status) => Response.json({ error }, { status, headers: HEAD }), yes = b => Response.json(b, { headers: HEAD });
const list = v => String(v || '').toUpperCase().split(/[\s,]+/).filter(Boolean);
/* Only where the rules were checked. STRANGERS_IN lists countries (just the US unless it is set), STRANGERS_NOT lists US states to leave out. */
export function here(env, req) { const c = req.cf || {}; return list(env.STRANGERS_IN || 'US').includes(c.country) && !(c.country === 'US' && list(env.STRANGERS_NOT).includes(c.regionCode)); }
// Which side of 13 and 18. In the birthday month the day would decide, and we don't ask for it, so that waits a month.
export function band(born, now) {
  const d = new Date(now), y = born?.year, m = born?.month; if (!Number.isInteger(y) || !Number.isInteger(m) || m < 1 || m > MONTHS || y < d.getUTCFullYear() - 120 || y > d.getUTCFullYear()) return null;
  const age = (d.getUTCFullYear() - y) * MONTHS + d.getUTCMonth() + 1 - m; if (age === 13 * MONTHS) return 'soon'; return age > 216 ? 'adult' : age > 156 ? 'teen' : 'young';
}
const row = (env, uid) => env.DB.prepare('SELECT * FROM shared_entry WHERE user_id = ?').bind(uid).first();
/* What still has to happen, or null when they may go in: place, age, young, parent, waiting (for a parent), rules. */
export async function missing(env, req, user, e) {
  if (!here(env, req)) return 'place'; e ??= await row(env, user.id);
  if (!e) return 'age'; if (e.band === 'young') return 'young';
  if (e.band !== 'adult' && !(e.allowed && e.parent_rules === RULES)) return e.token && e.asked > Date.now() - LINK && !e.allowed ? 'waiting' : 'parent';
  return e.rules === RULES ? null : 'rules';
}
const same = a => { const [n, d] = a.split('@'); return n.split('+')[0].replace(/\./g, '') + '@' + d; }; // ana+mum@ and a.na@ are the same mailbox
const veil = a => a[0] + '•••@' + a.split('@')[1]; // a mistyped address must not hand a teen's email to a stranger

/* POST /api/lobby/enter: one step at a time, {born}, {parent} or {agree}. Answers with what is next. */
export async function enter(env, req, user, b, now, origin) {
  if (!here(env, req)) return no('place', 403);
  const db = env.DB; let e = await row(env, user.id);
  if (b.born && !e) { // the first answer counts, so going back and trying another year doesn't work
    const at = band(b.born, now); if (!at) return no('date', 400); if (at === 'soon') return no('soon', 403);
    await db.prepare('INSERT INTO shared_entry (user_id, band, aged) VALUES (?, ?, ?) ON CONFLICT DO NOTHING').bind(user.id, at, now).run();
    if (at === 'young') await flag(env, user.id, 'age', 'Said they are under 13 when asking to ride on the shared mountain. Accounts are for 13 and up.', now, origin);
  } else if (b.parent !== undefined && e?.band === 'teen' && !(e.allowed && e.parent_rules === RULES)) {
    const to = String(b.parent).trim().toLowerCase(); if (to.length > 200 || !/^[^\s@<>"',;:]+@[^\s@<>"',;:]+\.[a-z0-9-]{2,}$/.test(to)) return no('email', 400);
    if (same(to) === same(user.email.toLowerCase())) return no('own', 400);
    const key = await sha('parent ' + to), mine = await sha('asks ' + user.id), c = await db.prepare('SELECT COUNT(*) AS app, COALESCE(SUM(email_hash = ?1), 0) AS them, COALESCE(SUM(email_hash = ?2), 0) AS me FROM sends WHERE at > ?3').bind(key, mine, now - DAY).first();
    if (c.them >= 3 || c.me >= 3 || c.app >= 300) return no('slow', 429);
    const token = random(32); await db.batch([db.prepare('INSERT INTO sends VALUES (?, ?)').bind(key, now), db.prepare('INSERT INTO sends VALUES (?, ?)').bind(mine, now),
      db.prepare('UPDATE shared_entry SET parent = ?, token = ?, asked = ?, allowed = NULL, parent_rules = NULL WHERE user_id = ?').bind(to, await sha(token), now, user.id)]);
    try { await mail(env, to, 'Can your teen ride with other players on SWFT SNOW?', `${origin}/parent.html#${token}`, 'Read about it and decide', [
      `Someone with the SWFT SNOW account ${veil(user.email)} says you are their parent or guardian.`, 'SWFT SNOW is a free ski and snowboard game. They want to ride with players they don’t know, up to eight at a time, on the shared mountain and on worlds other players built. There is no chat, and the game makes up everyone’s name.',
      'They can’t do that unless you say yes. The link works for 7 days. If you do nothing, the answer is no. If you don’t know this person, ignore this email.']); }
    catch (x) { console.error('parent email failed', x?.code || x?.name); await db.prepare('UPDATE shared_entry SET token = NULL, parent = NULL, asked = NULL WHERE user_id = ?').bind(user.id).run(); return no('mail_off', 503); }
  } else if (b.agree !== undefined) {
    if (b.agree !== RULES) return no('rules', 409); if (await missing(env, req, user, e) !== 'rules') return no('order', 409);
    await db.prepare('UPDATE shared_entry SET rules = ?, agreed = ? WHERE user_id = ?').bind(RULES, now, user.id).run();
  }
  return status(env, req, user);
}
export async function status(env, req, user) { const e = await row(env, user.id), need = await missing(env, req, user, e); return yes({ need, rules: RULES, ...need === 'waiting' ? { parent: e.parent } : {} }); }

async function mail(env, to, subject, link, label, lines) {
  const h = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), end = 'SWFT SNOW · hello@swftstudios.com';
  await env.EMAIL.send({ from: { email: env.MAIL_FROM, name: 'SWFT SNOW' }, to, subject, text: `${lines.join('\n\n')}\n\n${label}:\n${link}\n\n${end}`,
    html: `<div style="font-family:system-ui,sans-serif;max-width:480px;margin:auto;color:#14181b;font-size:16px;line-height:1.5">${lines.map(l => `<p>${h(l)}</p>`).join('')}<p><a href="${h(link)}" style="display:inline-block;background:#14181b;color:#dbff71;padding:13px 24px;border-radius:6px;text-decoration:none;font-weight:700">${h(label)}</a></p><p style="color:#5a6268;font-size:14px">${end}</p></div>` });
}

/* POST /api/lobby/parent: {token} says how things stand, {token, answer: 'yes', adult: true, rules} allows it, {token, answer: 'no'} refuses or takes it back. No account needed. */
export async function parent(env, b, now, origin) {
  const e = /^[0-9a-f]{64}$/.test(b.token) && await env.DB.prepare('SELECT s.*, u.email FROM shared_entry s JOIN users u ON u.id = s.user_id WHERE s.token = ?').bind(await sha(b.token)).first();
  if (!e || !e.allowed && e.asked <= now - LINK) return no('expired', 404);
  const who = veil(e.email), link = `${origin}/parent.html#${b.token}`;
  if (b.answer === 'yes') {
    if (b.adult !== true || b.rules !== RULES) return no('tick', 400);
    if (!e.allowed) { await env.DB.prepare('UPDATE shared_entry SET allowed = ?, parent_rules = ? WHERE user_id = ?').bind(now, RULES, e.user_id).run();
      await mail(env, e.parent, 'You said yes to riding with other players on SWFT SNOW', link, 'See or take back your permission', [`You allowed the SWFT SNOW account ${who} to ride with players they don’t know, on the shared mountain and on worlds other players built.`, 'You can take that back at any time with the link below. Keep this email. If this wasn’t you, use the link to take it back now.']).catch(x => console.error('parent email failed', x?.code || x?.name)); }
    return yes({ who, allowed: true, rules: RULES });
  }
  if (b.answer === 'no') { // the parent's address goes too: there is nothing left to use it for
    await env.DB.prepare('UPDATE shared_entry SET allowed = NULL, parent_rules = NULL, parent = NULL, token = NULL, asked = NULL WHERE user_id = ?').bind(e.user_id).run(); await out(env, e.user_id); return yes({ who, stopped: true });
  }
  return yes({ who, allowed: !!e.allowed, rules: RULES });
}

// Remembers where someone is: a shared mountain's id, or the room of a world players built (world:…). Nobody is in two places.
export async function went(env, uid, id) { const was = (await row(env, uid))?.lobby; if (was && was !== id) await out(env, uid); await env.DB.prepare('UPDATE shared_entry SET lobby = ? WHERE user_id = ?').bind(id, uid).run(); }
// Takes someone off the shared mountain right now: the owner put them on hold, or a parent said no.
export async function out(env, uid) {
  const id = (await row(env, uid))?.lobby; if (!id) return;
  try { await env.ROOMS.get(env.ROOMS.idFromName(id.startsWith('world:') ? id : 'lobby:' + id)).fetch('https://room/out', { method: 'POST', body: JSON.stringify({ uid }) }); } catch (x) { console.error('taking off failed', x?.name); }
}
