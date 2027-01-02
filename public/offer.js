/* The full game and SWFT SNOW Pro inside the game: one sheet with a picture, the price and one button that goes to Stripe's page. The look is deal.css. */
const makeOffer = app => {
  const LATER = 'steez-offer', wait = v => { try { v ? localStorage.setItem(LATER, JSON.stringify({ item: v, at: Date.now() })) : localStorage.removeItem(LATER); } catch {} };
  const usd = c => `$${(c / 100).toFixed(2)}`, $ = id => document.getElementById(id);
  const pic = name => `<div class="dealPic"><img src="/art/${name}.webp" alt=""><button data-shut aria-label="Not now">×</button></div>`;
  const WHY = r => r.error === 'slow' ? 'Too many tries. Wait a minute and try again.' : 'That didn’t load. Check your signal and try again.';
  async function open(want = 'pro') {
    const sale = app.sale(), game = !!sale && (want === 'game' || sale.pro); if (want === 'game' && !sale) return;
    if (game && app.full()) return app.sheet(`<div class="deal">${pic('load-rider')}<h2>The full game is yours</h2><button class="main dealGo" data-shut>Ride</button><p class="dealAlt"><a href="/get.html" target="_blank">Get it for your computer</a></p></div>`);
    // Inside the iPhone and Android apps the stores have their own rules about paying, so those only open what somebody already owns.
    if (window.STEEZ_APP === 'ios' || window.STEEZ_APP === 'android') return app.user() ? app.sheet('<h2>This is in the full game</h2><p>This account has the free demo.</p><div class="row"><button class="main" data-shut>Keep riding</button></div>') : app.signIn('Already have the full game? Sign in and it opens here too.');
    const PRICE = usd(game ? sale.cents : 1999), NAME = game ? 'the SWFT SNOW full game' : 'SWFT SNOW Pro', item = game ? 'game' : 'pro';
    app.sheet(`<div class="deal" id="offer">${pic('load-film')}<h2>${game ? 'Get the full game' : 'SWFT SNOW Pro'}</h2><p class="dealPrice"><b>${PRICE}</b><span>Pay once. No subscription.</span></p>
      ${game ? '<ul class="dealShots"><li><img src="/art/load-leviathan.webp" alt="">Every mountain</li><li><img src="/art/load-foundry.webp" alt="">Every contest</li><li><img src="/art/load-hollow.webp" alt="">The whole story</li></ul>' : '<p>Your films save with no SWFT SNOW mark.</p>'}
      <button class="main dealGo" id="offerGo">Pay ${PRICE}</button><p class="msg" id="offerMsg" role="alert"></p>
      <p class="dealLaw">By paying, you say you’re 18 or older and agree to the <a href="/terms.html" target="_blank">terms</a> and <a href="/privacy.html" target="_blank">privacy policy</a>.</p>
      <p class="dealAlt"><button id="offerAsk">Ask a parent</button>${app.user() ? '' : '<button id="offerHave">I already have it</button>'}</p></div>`);
    const msg = $('offerMsg'), go = $('offerGo');
    go.onclick = async () => {
      if (window.STEEZ_APP) return window.open(`${location.origin}/get.html`, '_blank'); // the computer apps leave paying to the browser
      go.disabled = true; msg.textContent = ''; go.textContent = 'Opening…'; let r; try { r = await app.call('POST', 'pay/buy', { item, adult: true }); } catch { r = {}; }
      if (r.url) { wait(); return location.assign(r.url); }
      go.disabled = false; go.textContent = `Pay ${PRICE}`; if (r.error === 'have') { msg.textContent = 'You already have this.'; return app.fresh(); } msg.textContent = WHY(r);
    };
    // Somebody too young to pay needs an account for the game to go to. Then a parent gets a link.
    $('offerAsk').onclick = async () => {
      if (!app.user()) { wait(want); return app.signIn('First make your account. Then send your parent the link.'); }
      msg.textContent = ''; let r; try { r = await app.call('POST', 'pay/ask', { item }); } catch { r = {}; } if (!r.ok) { msg.textContent = r.error === 'have' ? 'You already have this.' : WHY(r); return; }
      const link = `${location.origin}/pro.html#${r.token}`;
      try { if (navigator.share) await navigator.share({ title: 'SWFT SNOW', text: `Can I get ${NAME}? It’s ${PRICE} once, not a subscription.`, url: link }); else { await navigator.clipboard.writeText(link); msg.textContent = 'Link copied. Send it to your parent. It works for 7 days.'; } }
      catch (x) { if (x.name !== 'AbortError') prompt('Copy this link for your parent', link); }
    };
    if ($('offerHave')) $('offerHave').onclick = () => app.signIn('Use the email you paid with.');
  }
  addEventListener('pageshow', e => { const go = $('offerGo'); if (e.persisted && go?.disabled) { go.disabled = false; open('game'); } }); // back from Stripe's page without paying
  // Signing in was on the way to asking a parent, maybe through the email's link in a new tab, so carry on with it.
  function again() { let w = null; try { w = JSON.parse(localStorage.getItem(LATER)); } catch {} wait(); if (w && Date.now() - w.at < 36e5) open(w.item); }
  document.addEventListener('click', e => { if (e.target.closest('[data-game]')) open('game'); else if (e.target.closest('[data-pro]')) open('pro'); });
  return { open, again, marks: () => app.marks() };
};
