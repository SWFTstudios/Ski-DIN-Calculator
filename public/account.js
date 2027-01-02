/* Sign-in, saving to the account and the privacy controls. hub.js passes in how to read and replace what's on this device. */
const makeAccount = app => {
  const KEY = 'laps-sync', esc = app.esc, read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
  const keep = v => { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch {} };
  // Whether Pro is on sale and whether this player has it, remembered so films come out right with no signal too.
  const PAID = 'steez-pay', pays = () => { try { return JSON.parse(localStorage.getItem(PAID)) || {}; } catch { return {}; } }, note = r => { try { localStorage.setItem(PAID, JSON.stringify({ on: !!r.pay, pro: !!r.user?.pro, sale: r.sale || null, game: !!r.user?.game })); } catch {} tell(); };
  // Whether this player may open everything: anybody while the full game isn't for sale, else only those who have it. Says 'steez-full' when that changes.
  const sale = () => pays().sale || null, full = () => { const p = pays(); return !p.sale || !!(me ? me.game : !known && p.game); };
  let could = null; const tell = () => { const f = full(); if (could !== null && f !== could) setTimeout(() => document.dispatchEvent(new Event('steez-full'))); could = f; };
  const marks = () => { const p = pays(); return !!p.on && !(me ? me.pro : !known && p.pro); };
  let me = null, known = false, shared = false, state = '', timer = 0, busy = null, again = false, token = '', rid = '', email = '', wants = false /* came here to be a beta tester */;
  const call = async (method, path, body, more) => { const r = await fetch('/api/' + path, { method, credentials: 'same-origin', cache: 'no-store', headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, ...more }); const j = await r.json().catch(() => ({})); return { ok: r.ok, status: r.status, ...j }; };
  const SAY = { email: 'Check the email address.', age: 'We can’t make you an account yet.', slow: 'Too many tries. Wait 15 minutes and try again.', mail_off: 'Sign-in emails aren’t switched on yet. Your progress is still safe on this phone.', mail_to: 'We can’t email that address yet.', expired: 'That code or link has run out or was already used. Ask for a new one.', handle: 'Use 3 to 20 letters, numbers or underscores.', taken: 'That username is taken.', held: 'Your profile is on hold, so it can’t be public right now.', signed_out: 'You’ve been signed out. Sign in again.' };
  const say = r => SAY[r.error] || 'Something went wrong. Try again.', OFF = 'No connection. Try again when you have signal.';
  const show = s => { state = s; const el = document.getElementById('syncState'); if (el) el.textContent = s; };

  /* ---------- saving ---------- */
  async function push(keepalive) {
    for (let i = 0; i < 4 && me; i++) {
      const sync = read(), here = app.data(); if (sync?.uid !== me.id) return; if (sync.rev === me.rev && SYNC.same(sync.base, here)) return show('Saved to your account');
      const r = await call('PUT', 'data', { rev: sync.rev, data: here }, { keepalive });
      if (r.ok) { keep({ uid: me.id, rev: r.rev, base: here }); me.rev = r.rev; if (SYNC.same(app.data(), here)) return show('Saved to your account'); }
      else if (r.status === 409) { const joined = SYNC.merge(sync.base, app.data(), r.data || { p: {}, g: {} }); keep({ uid: me.id, rev: r.rev, base: r.data }); me.rev = r.rev; app.apply(joined); }
      else if (r.status === 401) { me = null; show(''); return app.redraw(); } else return show(say(r));
    }
  }
  const flush = keepalive => { clearTimeout(timer); if (!me) return Promise.resolve(); if (busy) { again = true; return busy; } show('Saving…');
    return busy = push(keepalive).catch(() => show('Waiting for signal. Saved on this phone.')).finally(() => { busy = null; if (again) { again = false; return flush(); } }); };
  const changed = () => { if (me) { clearTimeout(timer); timer = setTimeout(flush, 1200); } };

  async function start(user) { // bring this device and the account together
    const sync = read(), here = app.data(); me = user; known = true; tell(); let next;
    if (sync?.uid === user.id) next = SYNC.merge(sync.base, here, user.data || { p: {}, g: {} });
    else if (sync?.uid) next = user.data || app.blank(); // someone else's data was on this device: never mix the two
    else { next = SYNC.first(here, user.data); await app.claim('', user.id).catch(() => {}); }
    keep({ uid: user.id, rev: user.rev, base: user.data }); app.apply(next); await flush(); app.cloud();
  }
  async function boot() {
    const m = location.hash.match(/^#signin=([0-9a-f]{64})$/); if (m) { token = m[1]; history.replaceState(null, '', (globalThis.DEMO?.PATH || '/play') + '#me'); }
    let r = null; try { r = await call('GET', 'me'); } catch {} shared = !!r?.shared; if (r?.ok) note(r);
    if (r?.user) await start(r.user); else if (r?.ok) known = true; app.redraw(); if (token) linkSheet();
  }

  /* ---------- sheets ---------- */
  // Age comes first, on its own and without a hint, so nobody under 13 gives us an email address. The birthday itself is never kept.
  let born = null; const young = () => { try { return sessionStorage.getItem('steez-young') === '1'; } catch { return false; } };
  const old = b => { const d = new Date(); return (d.getFullYear() - b.year) * 12 + d.getMonth() + 1 - b.month > 156; };
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const noAccount = () => app.sheet('<h2>You’re good to ride</h2><p>We can’t make you an account yet. You can still ride, film, edit and save everything on this device.</p><button class="main" data-back-home>Got it</button>');
  function signIn(note = '', beta = false) { wants = beta;
    if (young()) return noAccount(); if (born) return emailSheet(note);
    app.sheet(`<form data-acct="born"><p class="steps" aria-hidden="true"><i class="on"></i><i></i><i></i></p><h2>When were you born?</h2><p class="soft">${note || 'We use this once and don’t keep it.'}</p><div class="form"><label>Month<select id="a-month" autocomplete="bday-month" required><option value="">Choose</option>${MONTHS.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('')}</select></label><label>Year<input id="a-year" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="bday-year" placeholder="YYYY" required></label></div><p class="msg" role="alert"></p><div class="row goRow"><button class="main">Next</button><button type="button" data-back-home>Not now</button></div></form>`); }
  function emailSheet(note = '') { app.sheet(`<form data-acct="email"><p class="steps" aria-hidden="true"><i class="on"></i><i class="on"></i><i></i></p><h2>What’s your email?</h2><p class="soft">We’ll send you a code. No password to remember.</p><div class="form"><label class="full">Email<input id="a-email" type="email" autocomplete="email" inputmode="email" required value="${esc(email)}"></label></div>${wants ? `<label class="tick"><input id="a-beta" type="checkbox" checked>Make me a beta tester: email me early versions and news about SWFT SNOW and SWFT Studios. I can stop at any time.</label>` : ''}<p class="msg" role="alert">${note}</p><div class="row goRow"><button class="main">Send my code</button><button type="button" data-back-home>Not now</button></div><p class="soft">By making an account you agree to the <a href="/terms.html" target="_blank">terms</a> and <a href="/privacy.html" target="_blank">privacy policy</a>.</p></form>`); }
  function codeSheet() { app.sheet(`<form data-acct="code"><p class="steps" aria-hidden="true"><i class="on"></i><i class="on"></i><i class="on"></i></p><h2>Type your code</h2><p>It’s in the email we sent to <b>${esc(email)}</b>.</p><label class="lab">6-digit code<input id="a-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required class="codeIn"></label><p class="msg" role="alert"></p><div class="row"><button class="main">Sign in</button><button type="button" data-signin="again">Use another email</button></div></form>`); document.getElementById('a-code').focus(); }
  async function linkSheet() { let r; try { r = await call('POST', 'link', { token }); } catch { return app.sheet(`<h2>No connection</h2><p>${OFF}</p><button class="main" data-retry-link>Try again</button>`); }
    if (!r.ok) { token = ''; return signIn(say(r)); } app.sheet(`<form data-acct="link"><h2>Ready to sign in?</h2><p>You’ll be signed in as <b>${esc(r.email)}</b>.</p><p class="msg" role="alert"></p><div class="row"><button class="main">Sign in</button><button type="button" data-back-home>Cancel</button></div></form>`); }
  const link = () => `${location.origin}/play#u-${me.handle}`;
  function section() {
    const store = ['ios', 'android'].includes(window.STEEZ_APP), game = !sale() ? '' : me?.game ? '<p><b>The full game is yours</b><br><span class="soft">Play it here, or <a href="/get.html" target="_blank">get it for your computer</a>.</span></p>' : store ? '' : '<div class="row"><button data-game>Get the full game</button></div>';
    if (!me) return `${game}<h2>Account</h2><p class="soft">${known || !read()?.uid ? 'Save your progress and use it on any phone.' : 'You’re offline. Changes save to your account when you have signal.'}</p><button class="main" data-signin>Sign in with email</button>`;
    return `${app.safety()}<h2>Account</h2><p class="soft">${esc(me.email)}<br><span id="syncState" role="status">${esc(state)}</span></p>${game}${me.pro ? '<p><b>SWFT SNOW Pro</b><br><span class="soft">Your films save with no mark or end card.</span></p>' : marks() && !store && !sale()?.pro ? '<div class="row"><button data-pro>Get SWFT SNOW Pro</button></div>' : ''}
    <form data-acct="profile" class="fix"><label class="lab">Username<input id="a-handle" maxlength="20" autocapitalize="none" autocomplete="off" spellcheck="false" value="${esc(me.handle || '')}"></label>
    <label class="tick"><input id="a-public" type="checkbox" ${me.public ? 'checked' : ''}>Let anyone with my link see my profile</label>
    <p class="soft">${me.public ? 'Your profile is public.' : 'Your profile is private.'} A public profile shows your name, tricks, attributes, skis and boots. Clips show only if you turn them on one by one. It never shows your email, height or weight.</p><p class="msg" role="status"></p><div class="row" style="flex-wrap:wrap"><button class="main">Save</button>${me.public && me.handle ? `<button type="button" data-share>Share my link</button><a href="#u-${esc(me.handle)}">See it</a>` : ''}</div></form>
    <label class="tick"><input id="a-tester" type="checkbox" ${me.beta ? 'checked' : ''}>Beta tester: email me early versions and news about SWFT SNOW and SWFT Studios</label><p class="msg" id="testerMsg" role="status"></p>
    <details id="blocked"><summary>Blocked people</summary><div id="blockList"></div></details><div class="row" style="flex-wrap:wrap"><button data-signout>Sign out</button><button data-delete-account>Delete account</button></div><p class="soft"><a href="/privacy.html" target="_blank">Privacy</a> · <a href="/terms.html" target="_blank">Terms</a></p><p class="msg" id="acctMsg" role="alert"></p>`;
  }

  document.addEventListener('submit', async e => {
    const f = e.target.closest('[data-acct]'); if (!f) return; e.preventDefault(); const kind = f.dataset.acct, msg = f.querySelector('.msg'), b = f.querySelector('.main'), val = id => document.getElementById(id); if (b.disabled) return; b.disabled = true; msg.textContent = '';
    try {
      let r;
      if (kind === 'born') { const b = { month: +val('a-month').value, year: +val('a-year').value }, y = new Date().getFullYear(); if (b.year < y - 120 || b.year > y) { msg.textContent = 'Check the year.'; return; }
        if (!old(b)) { try { sessionStorage.setItem('steez-young', '1'); } catch {} return noAccount(); } born = b; return emailSheet(); }
      if (kind === 'email') { email = val('a-email').value.trim(); r = await call('POST', 'login', { email, born, beta: wants = !!val('a-beta')?.checked }); if (r.ok) { rid = r.rid; return codeSheet(); } }
      else if (kind === 'profile') { r = await call('PUT', 'profile', { handle: val('a-handle').value, public: val('a-public').checked }); if (r.ok) { me.handle = r.handle; me.public = r.public; app.redraw(); const m = document.querySelector('[data-acct=profile] .msg'); if (m) m.textContent = r.public ? 'Saved. Anyone with your link can see it.' : 'Saved. Only you can see it.'; return; } if (r.error === 'handle' && !val('a-handle').value.trim()) { msg.textContent = 'Pick a username first. It goes in your link.'; return; } }
      else { r = await call('POST', 'verify', kind === 'link' ? { token } : { rid, code: val('a-code').value.trim() }); if (r.ok) { token = rid = ''; app.close(); await start(r.user); app.signedIn(); return; } }
      msg.textContent = kind === 'code' && r.error === 'expired' ? 'That code isn’t right, or it has run out. Check the newest email.' : say(r); if (r.error === 'signed_out') { me = null; app.redraw(); }
    } catch { msg.textContent = OFF; } finally { b.disabled = false; }
  });
  // The sixth digit sends the code by itself.
  document.addEventListener('input', e => { if (e.target.id === 'a-code' && /^\d{6}$/.test(e.target.value.trim())) e.target.form.requestSubmit(); });
  document.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, msg = document.getElementById('acctMsg');
    if (d.signin !== undefined) signIn('', d.signin === 'again' && wants); else if (d.retryLink !== undefined) linkSheet(); else if (d.backHome !== undefined) { token = ''; app.close(); app.home(); }
    else if (d.share !== undefined) { try { if (navigator.share) await navigator.share({ title: 'My SWFT SNOW profile', url: link() }); else { await navigator.clipboard.writeText(link()); b.textContent = 'Link copied'; } } catch (x) { if (x.name !== 'AbortError') prompt('Copy your link', link()); } }
    else if (d.signout !== undefined) { b.disabled = true; msg.textContent = '';
      try { await flush(); if (!me) return; if (!SYNC.same(read()?.base, app.data())) throw 0; const r = await call('POST', 'logout', {}); if (!r.ok) throw 0; me = null; tell(); keep(null); app.wipe(); if (location.pathname === '/play' && !location.hash) location.reload(); else { location.replace('/play'); if (location.pathname === '/play') location.reload(); }; }
      catch { b.disabled = false; msg.textContent = 'Some changes aren’t saved yet. Sign out when you have signal.'; } }
    else if (d.deleteAccount !== undefined) { if (!d.sure) { d.sure = 1; b.textContent = 'Tap again to delete for good'; msg.textContent = 'This removes your account and public profile. Clips that aren’t on this phone will be gone. What’s on this phone stays here.' + (sale() && me?.game ? ' The full game goes with your account, so you would lose that too.' : ''); return; }
      b.disabled = true; try { await busy; const r = await call('POST', 'delete', {}); if (!r.ok) throw 0; await app.claim(me.id, '').catch(() => {}); me = null; keep(null); app.redraw(); } catch { b.disabled = false; msg.textContent = 'That didn’t work, so your account is still there. ' + OFF; } }
  });
  // On or off the beta testers' list. Returns what to say when it didn't work.
  async function tester(on) { try { const r = await call('PUT', 'beta', { on }); if (r.ok) { me.beta = r.beta; return ''; } if (r.error === 'signed_out') me = null; return say(r); } catch { return OFF; } }
  document.addEventListener('change', async e => { const t = e.target; if (t.id !== 'a-tester') return; t.disabled = true; const on = t.checked, bad = await tester(on), msg = document.getElementById('testerMsg'); t.disabled = false; if (bad) t.checked = !on; if (msg) msg.textContent = bad || (on ? 'You’re on the list.' : 'You’re off the list.'); });
  addEventListener('online', () => me ? flush() : boot()); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (me) flush(true); } else if (me) call('GET', 'me').then(r => { if (r.ok) note(r); if (r.user) return start(r.user); if (r.ok) { me = null; app.redraw(); } }).catch(() => {}); });
  const fresh = () => call('GET', 'me').then(r => { if (r.ok) note(r); if (r.user && me?.id === r.user.id) { me.pro = r.user.pro; me.game = r.user.game; tell(); app.redraw(); } }).catch(() => {});
  addEventListener('focus', () => { if (me && !full()) fresh(); }); // back from paying in another window
  return { tester, call, flush: () => flush(), user: () => me, marks, full, sale, fresh, shared: () => shared /* the shared mountain is open (online.js) */, boot, changed, section, signIn, owner: () => me?.id || read()?.uid || '', linking: () => !!token || /^#signin=/.test(location.hash), profile: h => call('GET', 'u/' + encodeURIComponent(h)) };
};
