/* Live updates. An open game asks every two minutes whether a newer version is out. If so you get a card over the ride, a dot on Menu and "New update" at
   the top of the pause menu, which opens a few slides: what changed, the version number and the time. Every version stays listed under What's new.
   The versions are in updates.json. How to add one: docs/updates.md. */
export const KEY = 'steez-version', EVERY = 120000, SURE = 25000, MOST = 8, PLAIN = '/relief/copper-card.webp';

/* A title and line in the player's language if the version brought its own, else in English. A page that is already open can't know new words any other way. */
export const words = (e, lang) => { const own = lang !== 'en' && e[lang]; return own ? { title: own[0], line: own[1] || '', own: true } : { title: e.title, line: e.line || '', own: false }; };
const tongue = lang => { const mine = globalThis.navigator?.language || ''; return mine.slice(0, 2) === lang ? mine : lang; };
const midnight = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export function day(at, lang = 'en', now = new Date()) {
  const d = new Date(at), ago = Math.round((midnight(now) - midnight(d)) / 864e5), l = tongue(lang);
  const s = ago === 0 || ago === 1 ? new Intl.RelativeTimeFormat(l, { numeric: 'auto' }).format(-ago, 'day') : d.toLocaleDateString(l, { month: 'long', day: 'numeric', ...d.getFullYear() !== now.getFullYear() && { year: 'numeric' } });
  return s[0].toLocaleUpperCase(l) + s.slice(1);
}
export const time = (at, lang = 'en') => new Date(at).toLocaleTimeString(tongue(lang), { hour: 'numeric', minute: '2-digit' });
export const when = (at, lang, now) => `${day(at, lang, now)}, ${time(at, lang)}`;

/* What this player has not looked at yet, newest first. Somebody new has seen everything: to them all of it is new. */
export const fresh = (list, seen) => list.filter(e => e.v > seen).slice(0, MOST);
export function lastSeen(store, now, isNew) {
  try { const v = Number(store.getItem(KEY)); if (v > 0) return Math.min(v, now); const first = isNew ? now : Math.ceil(now) - 1; store.setItem(KEY, first); return first; } catch { return now; }
}

export const deck = (list, { esc, lang, waiting }) => `<div class="newsDeck live"><header><p>${waiting ? 'Live now' : 'Update'}</p><h2>${waiting ? 'New update' : 'What’s new'}</h2></header>
  <div class="newsRow" tabindex="-1">${list.map((e, i) => { const w = words(e, lang), no = w.own ? ' translate="no"' : ''; return `<article aria-label="${i + 1} / ${list.length}"><img src="${esc(e.pic || PLAIN)}" alt="" width="800" height="500" decoding="async"><p class="newsWhen"><b>Version ${e.v}</b><time translate="no" datetime="${esc(e.at)}">${esc(when(e.at, lang))}</time></p><h3${no}>${esc(w.title)}</h3>${w.line ? `<p${no}>${esc(w.line)}</p>` : ''}</article>`; }).join('')}</div>
  ${waiting ? '<p class="newsNote">Updating restarts the game. You keep your progress, but not this run.</p>' : ''}
  <footer><button data-news="skip">${waiting ? 'Later' : 'Skip'}</button><i aria-hidden="true">${list.length > 1 ? list.map(() => '<b></b>').join('') : ''}</i><button data-news="next" class="main">Next</button></footer></div>`;

/* Every version, by day. Only the newest day is open, so the list stays short. */
export function history(list, { esc, lang, now = new Date() }) {
  const days = []; for (const e of list) { const d = day(e.at, lang, now); if (days.at(-1)?.d !== d) days.push({ d, all: [] }); days.at(-1).all.push(e); }
  return days.map(({ d, all }, i) => `<details class="versions"${i ? '' : ' open'}><summary><b translate="no">${esc(d)}</b><small>${all.length === 1 ? '1 update' : all.length + ' updates'}</small></summary><ul>${all.map(e => { const w = words(e, lang); return `<li><button data-version="${e.v}"><small><b>Version ${e.v}</b><time translate="no" datetime="${esc(e.at)}">${esc(time(e.at, lang))}</time></small><span${w.own ? ' translate="no"' : ''}>${esc(w.title)}</span></button></li>`; }).join('')}</ul></details>`).join('');
}

/* Keeps watch. `ask(v)` answers {v, updates}, `told()` is called when something changed. A new version only counts once it is there twice,
   some seconds apart: for up to a minute after it goes live, some of Cloudflare's servers still hand out the old one. */
export function makeLive({ list, store, isNew, ask, told = () => {}, wait = (f, ms) => setTimeout(f, ms), clock = Date.now }) {
  const mine = list[0].v; let seen = lastSeen(store, mine, isNew), next = [], maybe = 0, last = clock(), busy = false;
  const o = {
    get version() { return mine; }, get waiting() { return next.length > 0; }, get all() { return [...next, ...list]; }, get fresh() { return fresh(o.all, seen); },
    async look(least = 0) {
      if (busy || clock() - last < least) return; busy = true; last = clock();
      try {
        const r = await ask(mine), top = r?.updates?.[0]?.v || 0; if (!(top > (next[0]?.v || mine))) { maybe = 0; return; }
        if (maybe !== top) { maybe = top; wait(() => o.look(), SURE); return; }
        maybe = 0; next = r.updates; told();
      } catch { /* no signal: the next look will do */ } finally { busy = false; }
    },
    saw() { const top = o.all[0].v; if (top === seen) return; seen = top; try { store.setItem(KEY, top); } catch {} told(); }
  };
  return o;
}
