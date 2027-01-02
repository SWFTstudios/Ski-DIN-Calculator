/* Your friends and the clips you show each other: the Friends page of the pause menu, a friend's link, and the tick on a clip.
   Someone is only found through a link they sent. The server keeps the rules (src/pals.js, docs/friends.md). */
const makePals = app => {
  const $ = id => document.getElementById(id), esc = app.esc, KEY = 'steez-pal', CODE = /^[a-hjkmnp-z2-9]{10}$/, OFF = 'No connection. Try again when you have signal.';
  const CHEERS = { stoked: ['🙌', 'Stoked'], steezy: ['😎', 'So smooth'], gnarly: ['🤘', 'Gnarly'] };
  const WHY = { slow: 'Too many tries. Wait a minute and try again.', missing: 'That link doesn’t work any more. Ask your friend for a new one.', self: 'That’s your own link. Send it to a friend.', held: 'Your profile is on hold, so you can’t add friends right now.', full: 'One of you has too many friends or questions waiting.', signed_out: 'You’ve been signed out. Sign in and try again.' };
  let me = '', list = null, clips = null, asked = null /* whose link you opened: {name, state} */, msg = '', bad = '';
  const user = () => app.user(), say = r => WHY[r.error] || 'Something went wrong. Try again.';
  const waiting = () => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } }, keep = c => { try { c ? localStorage.setItem(KEY, c) : localStorage.removeItem(KEY); } catch {} };
  const get = async (...a) => { const r = await app.call(...a); if (!r.ok) throw Object.assign(new Error(say(r)), { known: true, r }); return r; };
  const link = () => list?.code ? `${location.origin}/play#pal-${list.code}` : '';
  const ago = at => { const s = (at - Date.now()) / 1000, [n, u] = s > -3600 ? [s / 60, 'minute'] : s > -86400 ? [s / 3600, 'hour'] : [s / 86400, 'day']; return new Intl.RelativeTimeFormat(LANG.id, { numeric: 'auto' }).format(Math.min(0, Math.round(n)), u); };
  const who = p => `<b translate="no"${app.flag(p.flag)}>${esc(p.name || 'No name')}</b>`, kind = p => p.sport === 'board' ? 'Snowboarder' : 'Skier';

  async function load() {
    const u = user()?.id || ''; if (u !== me) { me = u; list = clips = asked = null; } if (!u) return;
    try {
      const code = waiting(), [l, f, w] = await Promise.all([get('GET', 'friends'), get('GET', 'friends/feed'), code ? get('POST', 'friends', { code }).catch(e => { if (!e.known) throw e; if (e.r.status !== 429) keep(''); msg = e.message; }) : null]); if (me !== u) return;
      list = l; clips = f.clips; bad = ''; asked = w || null; if (asked?.state === 'friends' || asked?.state === 'sent') { keep(''); if (asked.state === 'friends') asked = null; }
    } catch (e) { bad = e.known ? e.message : OFF; }
  }

  /* ---------- the page ---------- */
  const row = (p, buttons) => `<li data-pal="${p.id}"><span>${who(p)}<small>${kind(p)}</small></span><span class="palDo">${buttons}</span></li>`;
  const more = '<details class="palMore"><summary aria-label="More">•••</summary><div><button data-end="report">Report</button><button data-end="block">Block</button>', shut = '</div></details>';
  function clip(c) {
    const image = c.type.startsWith('image'), n = c.cheers, name = esc(app.name(c));
    return `<article class="palClip" data-clip-id="${c.id}"><button class="palPlay${image ? '' : ' film'}" data-play aria-label="Open ${name} clip">${c.thumb ? `<img src="/api/clip/${c.id}/thumb" alt="" loading="lazy">` : `<span>${name}</span>`}</button>
      <div class="palWho"><span>${c.mine ? '<b>You</b>' : who(c.who)}<small>${name}</small></span><small>${ago(c.at)}</small></div>
      ${c.mine ? c.from.length ? `<p class="palFrom">${c.from.map(f => `<span>${CHEERS[f.kind][0]} <b translate="no">${esc(f.name || 'No name')}</b></span>`).join('')}</p>` : '<small>No cheers yet.</small>'
      : `<div class="palCheer" role="group" aria-label="Cheer">${Object.entries(CHEERS).map(([k, [i, w]]) => `<button data-cheer="${k}" aria-pressed="${c.cheer === k}"><span aria-hidden="true">${i}</span><b>${w}</b><i>${n[k] || ''}</i></button>`).join('')}</div><button class="palTell" data-tell>Report this clip</button>`}</article>`;
  }
  function html() {
    if (!user()) return `<div id="palPage"><section class="setBox shareAll"><h3>${waiting() ? 'A friend wants to add you' : 'Keep up with your friends'}</h3><p>See your friends’ newest clips and send them a cheer. You both have to say yes, and nobody else sees what you show here.</p><button class="main" data-in>Sign in with email</button></section></div>`;
    if (!list) return `<div id="palPage"><section class="setBox shareAll"><p role="status">${bad || 'Loading…'}</p>${bad ? '<button data-again>Try again</button>' : ''}</section></div>`;
    return `<div id="palPage"><p class="msg shareAll" id="palMsg" role="status">${esc(msg)}</p>
      ${asked ? `<section class="setBox shareAll palAsk"><h3>Is this your friend?</h3><p>${who(asked)}</p>${asked.state === 'sent' ? '<p>They have to say yes. Then you see each other’s clips.</p><button data-drop>Okay</button>' : '<p>Only add people you know in real life.</p><div class="row"><button class="main" data-ask>Yes, be friends</button><button data-drop>No thanks</button></div>'}</section>` : ''}
      ${list.asks.length ? `<section class="setBox shareAll"><h3>They want to be friends</h3><p>Only say yes to people you know in real life.</p><ul class="pals">${list.asks.map(p => row(p, `<button class="main" data-yes>Yes</button><button data-no>No thanks</button>${more}${shut}`)).join('')}</ul></section>` : ''}
      <section class="setBox palFeed"><h3>Newest clips</h3>${clips.length ? clips.map(clip).join('') : `<p>${list.friends.length ? 'Nothing here yet.' : 'Add a friend first. Their clips show up here.'}</p><small>To show a clip, open it on the Me tab and tick “Show to my friends”.</small>`}<button data-darkroom>Edit a photo to share</button></section>
      <section class="setBox palSide"><h3>Your friends</h3>${list.friends.length ? `<ul class="pals">${list.friends.map(p => row(p, `${p.handle ? `<a class="btn" href="#u-${esc(p.handle)}" data-leave>Profile</a>` : ''}${more}<button data-end="no">Not friends any more</button>${shut}`)).join('')}</ul>` : '<p>Nobody yet. Send your link to a friend.</p>'}
        ${list.sent.length ? `<h4>Waiting for a yes</h4><ul class="pals">${list.sent.map(p => row(p, '<button data-no>Take back</button>')).join('')}</ul>` : ''}
        <button class="main" data-send>Send my friend link</button><small>Send it only to people you know. They ask, and you say yes.</small>${list.code ? '<button data-fresh-link>Stop the old link and make a new one</button>' : ''}</section></div>`;
  }
  const told = t => { msg = t; if ($('palMsg')) $('palMsg').textContent = t; };
  async function send(fresh) {
    if (!list.code || fresh) { list.code = (await get('POST', 'friends/link', { fresh: !!fresh })).code; if (fresh) return told('The old link stopped working. Send the new one.'); }
    const data = { title: 'SWFT SNOW', text: LANG.t('Be my friend on SWFT SNOW and see my clips.'), url: link() };
    if (navigator.share && matchMedia('(pointer:coarse)').matches) try { return await navigator.share(data); } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(`${data.text} ${data.url}`); told('Link copied. Send it to a friend.'); } catch { told(link()); }
  }
  function wire(el, redraw) {
    const page = $('palPage'), again = async () => { await load(); if (page.isConnected) redraw(); };
    if (page.dataset.on) return; page.dataset.on = 1; if (wire.fresh) wire.fresh = false; else if (user()) { wire.fresh = true; msg = ''; again(); } // new every time the page is opened, once
    page.onclick = async e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset, id = b.closest('[data-pal]')?.dataset.pal, cid = b.closest('[data-clip-id]')?.dataset.clipId, c = cid && clips.find(c => c.id === cid);
      if ('in' in d) return app.signIn();
      if ('play' in d) { const film = !c.type.startsWith('image'), x = Object.assign(document.createElement(film ? 'video' : 'img'), { src: '/api/clip/' + c.id }, film ? { controls: true, autoplay: true, loop: true, muted: true, playsInline: true } : { alt: app.name(c) }); x.className = 'palShown'; x.onerror = () => told(navigator.onLine ? 'This clip can’t be played here.' : OFF); b.replaceWith(x); return; }
      if ('tell' in d) return app.report(c.id);
      if (d.end && !d.sure) { d.sure = 1; b.textContent = 'Tap again to be sure'; return; }
      if (d.end === 'report') return app.reportPal(id);
      b.disabled = true; msg = ''; told('');
      try {
        if (d.cheer) { const was = c.cheer, to = was === d.cheer ? null : d.cheer; await get('PUT', 'friends/cheer', { clip: c.id, kind: to }); if (was) c.cheers[was]--; if (to) c.cheers[to] = (c.cheers[to] || 0) + 1; c.cheer = to;
          b.parentNode.querySelectorAll('[data-cheer]').forEach(x => { x.setAttribute('aria-pressed', x.dataset.cheer === to); x.querySelector('i').textContent = c.cheers[x.dataset.cheer] || ''; }); b.disabled = false; return; }
        if ('send' in d) { await send(); b.disabled = false; return; }
        if ('freshLink' in d) await send(true);
        else if ('ask' in d) { const r = await get('POST', 'friends', { code: waiting(), ask: true }); keep(''); msg = r.state === 'friends' ? 'You’re friends now.' : 'Sent. You’re friends once they say yes.'; }
        else if ('drop' in d) { keep(''); asked = null; }
        else if ('yes' in d) { await get('PUT', 'friends/' + id, {}); msg = 'You’re friends now.'; }
        else if ('no' in d || d.end === 'no') await get('DELETE', 'friends/' + id, {});
        else if (d.end === 'block') { await get('POST', `friends/${id}/block`, {}); msg = 'Blocked. They won’t be told. You can undo it on the Me tab.'; }
        wire.fresh = true; await again();
      } catch (x) { b.disabled = false; told(x.known ? x.message : OFF); }
    };
  }
  // A friend's link: remember it until it is answered, also while someone makes an account first.
  function came() { const m = location.hash.match(/^#pal-(\w+)$/); if (!m) return false; if (CODE.test(m[1])) keep(m[1]); return true; }
  return { came, waiting, refresh: load, tick: (c, r) => `<label class="tick"><input type="checkbox" id="palClip" data-id="${c.id}" ${(r ? r.pals : c.pals) ? 'checked' : ''}>Show to my friends</label>`,
    menu: { title: 'My friends', note: () => list?.asks.length ? `${list.asks.length} waiting for your answer` : list?.friends.length ? `${list.friends.length} friends` : '', html, wire } };
};
