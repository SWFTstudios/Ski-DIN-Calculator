/* Where a parent pays for a player, and where everybody lands after paying. The link's secret stays after the #, so it is never sent in an address. */
(() => {
  const $ = id => document.getElementById(id), token = /^#[0-9a-f]{64}$/.test(location.hash) ? location.hash.slice(1) : '', came = new URLSearchParams(location.search).has('paid');
  const call = async (path, more) => { const r = await fetch('/api/pay/' + path, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token, ...more }) }); return { ok: r.ok, ...await r.json().catch(() => ({})) }; };
  const show = id => { for (const s of document.querySelectorAll('main > section')) s.hidden = s.id !== id; };
  const wait = ms => new Promise(ok => setTimeout(ok, ms));
  async function look() { try { return await call('look'); } catch { return { error: 'offline' }; } }
  async function start() {
    if (!token) return show('gone');
    let r = await look(); for (let i = 0; came && r.ok && !r.paid && i < 5; i++) { $('waiting').textContent = 'Checking your payment…'; await wait(2000); r = await look(); }
    if (!r.ok) { if (r.error === 'expired' || r.error === 'missing') return show('gone'); $('waiting').textContent = 'That didn’t load. Check your signal and try again.'; return; }
    for (const el of document.querySelectorAll('.who')) el.textContent = r.who; for (const el of document.querySelectorAll('.price')) el.textContent = `$${(r.cents / 100).toFixed(2)}`;
    for (const el of document.querySelectorAll('[data-for]')) el.hidden = !el.dataset.for.split(' ').includes(r.item);
    $('title').textContent = document.title = r.item === 'pro' ? 'SWFT SNOW Pro' : 'The full game'; $('test').hidden = !r.test || r.paid; $('other').hidden = !r.guest;
    if (r.guest && !r.paid) { $('waiting').textContent = 'We haven’t seen your payment yet. If you paid, wait a minute and reload this page. Please don’t pay twice.'; return; }
    if (r.guest && (r.again || !r.signed)) { $('enterSay').textContent = r.again ? `${r.who} already had the full game, so we sent this payment back.` : `The full game is open for ${r.who}.`; return show('enter'); }
    if (r.paid) return show('done'); if (came) $('msg').textContent = 'We haven’t seen your payment yet. If you paid, wait a minute and reload this page before you try again.'; show('buy');
  }
  $('go').onclick = async () => {
    $('go').disabled = true; $('msg').textContent = 'Opening the payment page…';
    let r; try { r = await call('start', { adult: true }); } catch { r = {}; }
    if (r.url) return location.assign(r.url); if (r.error === 'have') return show('done'); if (r.error === 'expired') return show('gone');
    $('go').disabled = false; $('msg').textContent = r.error === 'slow' ? 'Too many tries. Wait a minute and try again.' : 'The payment page didn’t open, and nothing was charged. Try again.';
  };
  addEventListener('pageshow', e => { if (e.persisted) { $('go').disabled = false; $('msg').textContent = ''; } });
  start();
})();
