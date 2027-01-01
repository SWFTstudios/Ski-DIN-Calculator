/* The Share page of the pause menu: bring a friend in (their own game, online or on this screen), review the game, become a beta tester, and who made it. */
const makeSharing = app => {
  const $ = id => document.getElementById(id), KEY = 'steez-review', STUDIO = 'https://swftstudios.com/', link = () => location.origin + '/play';
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, keep = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} };
  const icon = (...k) => DECK.icon(...k), say = (id, t) => { if ($(id)) $(id).textContent = t; };
  const WORDS = ['Not for me', 'Needs work', 'It’s okay', 'Really good', 'Love it'];
  let stars = 0, note = '';
  const way = (k, pic, title, line) => `<button ${k} class="shareWay">${icon(pic)}<span><b>${title}</b><small>${line}</small></span></button>`;
  const tester = () => { const u = app.user(); return u?.beta ? '<p><b>You’re a beta tester.</b> We’ll email you when there is something new to try.</p><button data-beta="off">Leave the list</button>'
    : `<p>Get early versions by email, and news about SWFT SNOW and SWFT Studios. You can leave at any time.</p><button data-beta="on">${u ? 'Join the beta testers' : 'Sign in with email and join'}</button>`; };
  const html = () => { const was = read(); if (!stars) { stars = was.stars || 0; note = was.note || ''; }
    return `<div id="sharePage">
    <section class="setBox shareAll"><h3>Play with a friend</h3><div class="shareWays">
      ${way('data-send', 'share', 'Send them the game', 'They start a new game of their own. It’s free and opens in the browser.')}
      ${way('data-page="online" data-invite', 'online', 'Ride online together', 'Starts a group and gives you a link to send.')}
      ${way('data-page="party"', 'party', 'Split this screen', 'Up to four of you, with phones as controllers.')}</div>
      <p class="msg" id="shareMsg" role="status"></p>
      <details><summary>Is your friend next to you?</summary><div class="shareCode">${QR.svg(link())}<p>Let them scan this to start a new game on their phone.</p></div></details></section>
    <section class="setBox"><h3>Review the game</h3><div class="shareStars" role="group" aria-label="Your stars">${WORDS.map((w, i) => `<button data-star="${i + 1}" aria-pressed="${i < stars}" aria-label="${i + 1} out of 5">★</button>`).join('')}</div><p id="starWord">${stars ? WORDS[stars - 1] : 'How many stars?'}</p>
      <label>What do you like, and what should we change?<textarea id="starNote" rows="3" maxlength="600"></textarea></label><small>We read these without your name. Please leave out anything private.</small>
      <button class="main" id="starSend" ${stars ? '' : 'disabled'}>${was.stars ? 'Update my review' : 'Send review'}</button><p class="msg" id="starMsg" role="status"></p></section>
    <section class="setBox"><h3>Beta testers</h3><div id="testerBox">${tester()}</div><p class="msg" id="betaMsg" role="status"></p></section>
    <section class="setBox shareAll studio"><h3>Made by SWFT Studios</h3><p>We’re the studio behind SWFT SNOW. We also make websites, apps, photos and videos for other people. Got something you want built?</p><div class="row"><a class="btn main" href="${STUDIO}contact.html" target="_blank" rel="noopener">Work with us</a><a class="btn" href="${STUDIO}" target="_blank" rel="noopener">See what we do</a></div></section></div>`; };
  async function send() {
    const data = { title: 'SWFT SNOW', text: LANG.t('Come ride SWFT SNOW It’s free and opens in your browser.'), url: link() };
    if (navigator.share && matchMedia('(pointer:coarse)').matches) try { return await navigator.share(data); } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(`${data.text} ${data.url}`); say('shareMsg', 'Link copied. Send it to your friends.'); } catch { say('shareMsg', data.url); }
  }
  async function rate() {
    const b = $('starSend'), was = read(), key = was.key || [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
    b.disabled = true; let r; try { r = await app.call('POST', 'stars', { key, stars, note, lang: LANG.id }); } catch {}
    b.disabled = false;
    if (r?.ok) { keep({ key, stars, note }); b.textContent = 'Update my review'; }
    say('starMsg', r?.ok ? 'Thank you! We read every one.' : r?.error === 'slow' ? 'Too many tries. Wait a minute.' : r ? 'Something went wrong. Try again.' : 'No connection. Try again when you have signal.');
  }
  async function beta(b) {
    if (!app.user()) return app.signIn();
    b.disabled = true; const bad = await app.tester(b.dataset.beta === 'on'); if (!$('testerBox')) return;
    $('testerBox').innerHTML = tester(); say('betaMsg', bad); $('testerBox').querySelector('button').focus({ preventScroll: true });
  }
  function wire() {
    const el = $('sharePage'), t = $('starNote'); t.value = note; t.oninput = () => { note = t.value; };
    el.onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if ('send' in d) send(); else if ('invite' in d) app.invite(); // the menu opens the group's page itself, and what happened is said there
      else if (d.star) { stars = +d.star; el.querySelectorAll('[data-star]').forEach(s => s.setAttribute('aria-pressed', +s.dataset.star <= stars)); say('starWord', WORDS[stars - 1]); $('starSend').disabled = false; }
      else if (b.id === 'starSend') rate(); else if (d.beta) beta(b); };
  }
  return { html, wire };
};
