/* SWFT SNOW Pro inside the game: what it does, and the link to the page where a grown-up pays. */
const makeOffer = app => {
  const PRICE = '$19.99';
  async function open(e) {
    if (!app.user()) return app.signIn('Pro goes with your account, so sign in first.');
    app.sheet(`<div id="offer"><h2>SWFT SNOW Pro</h2><p><b>${PRICE}, one time.</b> It’s not a subscription.</p><ul><li>Every film you save comes out clean, with no SWFT SNOW mark or end card.</li><li>It goes with your account, so it works on every device you sign in on.</li></ul><p class="soft">Only someone 18 or older can pay. If that’s not you, send a parent the link.</p><p class="msg" id="offerMsg" role="status">Getting your link…</p><div class="row" style="flex-wrap:wrap" id="offerGo"></div><div class="row"><button data-shut>Not now</button></div></div>`);
    let r; try { r = await app.call('POST', 'pay/ask', {}); } catch { r = {}; }
    const msg = document.getElementById('offerMsg'), go = document.getElementById('offerGo'); if (!msg) return;
    if (r.error === 'have') { msg.textContent = 'You already have Pro.'; return app.fresh(); }
    if (!r.ok) { msg.textContent = r.error === 'slow' ? 'Too many tries. Wait a minute and try again.' : 'That didn’t load. Check your signal and try again.'; return; }
    const link = `${location.origin}/pro.html#${r.token}`; msg.textContent = '';
    go.innerHTML = `<a class="btn main" href="${link}" target="_blank" rel="noopener">I’m 18 or older</a><button id="offerAsk">Ask a parent</button>`;
    document.getElementById('offerAsk').onclick = async () => {
      try { if (navigator.share) await navigator.share({ title: 'SWFT SNOW Pro', text: `Can I get SWFT SNOW Pro? It’s ${PRICE} once, not a subscription.`, url: link }); else { await navigator.clipboard.writeText(link); msg.textContent = 'Link copied. Send it to your parent. It works for 7 days.'; } }
      catch (x) { if (x.name !== 'AbortError') prompt('Copy this link for your parent', link); }
    };
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-pro]')) open(); });
  return { open, marks: () => app.marks() };
};
