/* Play counts, on the pages of the game and the site. How it works and what is never sent: docs/stats.md.
   Cloudflare counts visits for everybody, without cookies or an id. Google Analytics and PostHog count only after a clear yes from someone of 16 or older. */
const STATS = (() => {
  const KEY = 'steez-stats', AGE = 16;
  const oldEnough = (b, now = new Date()) => (now.getFullYear() - b.year) * 12 + now.getMonth() + 1 - b.month > AGE * 12; // the month itself waits: we don't ask for the day
  // Links can carry a sign-in code, a friend's name or a whole world after the #. Only these page names are ever counted.
  const VIEWS = ['start', 'learn', 'ride', 'tricks', 'me', 'replay', 'gear', 'wardrobe', 'setup', 'rig', 'colors'];
  const pageOf = (path, hash) => { const p = path === '/' ? 'home' : path.replace(/^\/|\.html$/g, ''), h = hash.slice(1); return !/^(play|index)$/.test(p) ? /^[a-z]{1,20}$/.test(p) ? p : 'other' : 'play-' + (VIEWS.includes(h) ? h : !h ? 'start' : /^lesson-|^practice-/.test(h) ? 'lesson' : /^(t|pov)-/.test(h) ? 'trick' : 'other'); };
  const plain = hash => /^#?[a-z]{0,10}$/.test(hash);
  return { KEY, AGE, oldEnough, pageOf, plain };
})();
if (typeof module !== 'undefined') module.exports = STATS;
else (() => {
  const { KEY } = STATS, framed = window !== parent; let on = null, queue = [], timer = 0, last = '', google = false;
  const clean = STATS.plain(location.hash) && !location.search; // as the page was opened, before a sign-in code is tidied away
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, keep = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} };
  const script = (src, more = {}) => { const s = document.createElement('script'); s.src = src; s.async = true; Object.assign(s.dataset, more); document.head.append(s); };
  const yes = () => read().ok === true && !!on && (on.posthog || !!on.google);
  function startGoogle() {
    if (google || !on.google) return; google = true; window['ga-disable-' + on.google] = false;
    window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); };
    gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
    gtag('js', new Date()); gtag('set', { page_location: location.origin + '/', page_referrer: '' });
    gtag('config', on.google, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false, cookie_expires: 180 * 86400 });
    script('https://www.googletagmanager.com/gtag/js?id=' + on.google);
  }
  function flush() {
    clearTimeout(timer); timer = 0; if (!queue.length || !yes()) { queue = []; return; }
    const events = queue.splice(0, 20); if (on.posthog) fetch('/api/stats', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: read().id, events }), keepalive: true }).catch(() => {});
  }
  function hit(name, more = {}) {
    if (framed || !yes()) return; queue.push({ name, ...more }); if (!timer) timer = setTimeout(flush, 5000);
    if (on.google) { startGoogle(); const at = location.origin + '/' + (more.page || ''); name === 'page' ? gtag('event', 'page_view', { page_location: at, page_title: more.page }) : gtag('event', 'game_' + name, { ...more, page_location: location.origin + '/' }); }
  }
  const page = () => { const p = STATS.pageOf(location.pathname, location.hash); if (p !== last && yes()) { last = p; hit('page', { page: p }); } };
  // Turning it off forgets the id and Google's cookies at once.
  function set(ok, young) {
    if (ok) { keep({ ok: true, id: read().id || [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('') }); if (on?.google) window['ga-disable-' + on.google] = false; last = ''; page(); return; }
    queue = []; keep({ ok: false, ...young && { young: true } }); if (on?.google) window['ga-disable-' + on.google] = true;
    for (const c of document.cookie.split('; ')) if (/^_ga/.test(c)) { const n = c.split('=')[0]; for (const d of ['', ...location.hostname.split('.').map((_, i, a) => ';domain=.' + a.slice(i).join('.'))]) document.cookie = `${n}=;path=/;max-age=0${d}`; }
  }

  /* The question: age first, on its own and without a hint why, then a yes and a no of the same size. */
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function ask(sheet, then = () => {}) { // sheet: {open(html), shut()}
    const box = sheet.open(`<form data-stats="age"><h2>When were you born?</h2><p class="soft">We use this once and don’t keep it.</p><div class="form"><label>Month<select name="month" required><option value="">Choose</option>${MONTHS.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('')}</select></label><label>Year<input name="year" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" placeholder="YYYY" required></label></div><p class="msg" role="alert"></p><div class="row"><button class="main">Next</button><button type="button" data-stats-no>Not now</button></div></form>`);
    const done = ok => { set(ok); sheet.shut(); then(); };
    box.querySelector('[data-stats-no]').onclick = () => done(false);
    box.querySelector('form').onsubmit = e => {
      e.preventDefault(); const f = e.target, b = { month: +f.month.value, year: +f.year.value }, y = new Date().getFullYear();
      if (b.year < y - 120 || b.year > y) { f.querySelector('.msg').textContent = 'Check the year.'; return; }
      if (!STATS.oldEnough(b)) { set(false, true); sheet.shut(); return then(); }
      const next = sheet.open(`<h2>May we count how you play?</h2><p>It shows us what works and what to fix: which pages you open, which mountains you ride, your points, and whether the game loads. It goes to PostHog and Google Analytics under a random number, never with your name or email. No ads.</p><p class="soft"><a href="/privacy.html" target="_blank">Privacy</a>. You can change this in the menu under Settings.</p><div class="row"><button data-stats-yes>Yes, count</button><button data-stats-no>No thanks</button></div>`);
      next.querySelector('[data-stats-yes]').onclick = () => done(true); next.querySelector('[data-stats-no]').onclick = () => done(false);
    };
  }
  window.STATS = Object.defineProperties(STATS, Object.getOwnPropertyDescriptors({ hit, set, ask, get on() { return yes(); }, get young() { return !!read().young; }, get can() { return !!on && (on.posthog || !!on.google); }, get open() { return this.can && read().ok === undefined && navigator.globalPrivacyControl !== true; } }));
  if (framed) return;
  STATS.ready = fetch('/api/stats').then(r => r.ok ? r.json() : null).then(r => { on = r; if (!on) return;
    if (on.cloudflare && clean && STATS.plain(location.hash)) script('https://static.cloudflareinsights.com/beacon.min.js', { cfBeacon: JSON.stringify({ token: on.cloudflare, spa: false }) });
    page(); addEventListener('hashchange', () => page()); addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  }).catch(() => {});
})();
