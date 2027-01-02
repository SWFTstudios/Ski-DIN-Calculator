/* The page about the full game: its price, or the downloads for somebody who has it. */
(async () => {
  const $ = id => document.getElementById(id), show = id => { for (const s of document.querySelectorAll('main > section')) s.hidden = s.id !== id; };
  const ask = async path => { const r = await fetch('/api/' + path, { credentials: 'same-origin', cache: 'no-store' }); if (!r.ok) throw r.status; return r.json(); };
  const go = $('go');
  go.onclick = async () => {
    go.disabled = true; $('msg').textContent = 'Opening the payment page…'; let r = {};
    try { r = await (await fetch('/api/pay/buy', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ item: 'game', adult: true }) })).json(); } catch {}
    if (r.url) return location.assign(r.url); if (r.error === 'have') return location.reload();
    go.disabled = false; $('msg').textContent = r.error === 'slow' ? 'Too many tries. Wait a minute and try again.' : 'The payment page didn’t open, and nothing was charged. Try again.';
  };
  addEventListener('pageshow', e => { if (e.persisted) { go.disabled = false; $('msg').textContent = ''; } });
  let me, files;
  try { me = await ask('me'); if (!me.sale) return show('free'); if (me.user?.game) files = (await ask('download')).files; }
  catch { $('waiting').textContent = 'That didn’t load. Check your signal and reload the page.'; return; }
  $('test').hidden = me.pay !== 'test' || !!me.user?.game;
  if (!me.user?.game) { for (const el of document.querySelectorAll('.price')) el.textContent = `$${(me.sale.cents / 100).toFixed(2)}`; $('clean').hidden = !me.sale.pro; return show('buy'); }
  $('who').textContent = me.user.email;
  $('files').innerHTML = [['mac', 'Mac'], ['windows', 'Windows']].map(([k, name]) => files[k] ? `<a class="btn" href="/api/download/${k}">Download for ${name}</a> <span class="soft">${Math.max(1, Math.round(files[k] / 1e6))} MB</span>` : `<span class="soft">${name}: coming soon</span>`).join('<br>');
  show('mine');
})();
