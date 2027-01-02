/* On every page, loaded first: the player's colors, the one navigation bar (<app-bar>) and full screen.
   The colors live in the rider's saved profile as `colors: {main, second}`; none saved means lime and pine. */
const COLORS = (() => {
  const USUAL = { main: '#ceff29', second: '#18343d' }, INK = '#0b0e0f', root = document.documentElement;
  const good = c => /^#[0-9a-f]{6}$/i.test(c || ''), rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), hex = a => '#' + a.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  const light = c => { const [r, g, b] = rgb(c).map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
  const mix = (c, to, k) => { const a = rgb(c), b = rgb(to); return hex(a.map((v, i) => v + (b[i] - v) * k)); };
  const until = (c, to, ok) => { let k = 0, out = c; while (!ok(light(out)) && k < 1) out = mix(c, to, k += .04); return out; };
  // Any color can be picked, so each use gets the nearest shade that can still be seen or read there.
  function shades({ main, second } = {}) {
    const m = good(main) ? main : USUAL.main, s = good(second) ? second : USUAL.second;
    const fill = until(m, '#ffffff', l => l >= .125); // a key on the dark pages, 3 to 1
    return { '--acc': fill, '--onacc': light(fill) > .18 ? INK : '#ffffff', '--acct': until(m, '#ffffff', l => l >= .37) /* words, 4.5 to 1 on --alt and 8 to 1 on ink */, '--alt': until(s, '#000000', l => l <= .042) };
  }
  const show = c => { for (const [k, v] of Object.entries(shades(c || {}))) root.style.setProperty(k, v); };
  const saved = () => { try { return JSON.parse(localStorage.getItem('laps-v1'))?.colors; } catch { return null; } };
  // The two colors that say most about an outfit: the strongest one, and the strongest that differs from it.
  function fromOutfit(list) {
    const strong = c => { const v = rgb(c); return Math.max(...v) - Math.min(...v); }, apart = (a, b) => { const x = rgb(a), y = rgb(b); return Math.hypot(...x.map((v, i) => v - y[i])); };
    const l = [...new Set(list.filter(good))].sort((a, b) => strong(b) - strong(a)), main = l[0] || USUAL.main;
    return { main, second: l.find(c => apart(c, main) > 70) || USUAL.second };
  }
  return { USUAL, shades, show, saved, fromOutfit, light, good };
})();
if (typeof module !== 'undefined') module.exports = COLORS;
else {
  COLORS.show(COLORS.saved());
  addEventListener('storage', () => COLORS.show(COLORS.saved()));

  const game = /^\/(play|demo|index\.html)$/.test(location.pathname), inside = window !== parent && location.search === '?in=1', page = document.documentElement;
  if (inside) page.classList.add('inside'); // the gear page, shown within the game so full screen carries on
  const draw = d => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const LOGO = '<svg viewBox="0 0 540 72" aria-hidden="true"><g transform="translate(16 0) skewX(-12)" fill="currentColor"><path d="M10,0 54,0 54,16 19,16 19,26 44,26 54,36 54,62 44,72 0,72 0,56 35,56 35,46 10,46 0,36 0,10ZM58,0 76,0 79,43 88,0 104,0 112,43 116,0 134,0 124,72 103,72 96,38 89,72 68,72ZM138,0 186,0 186,17 158,17 158,29 182,29 182,46 158,46 158,72 138,72ZM190,0 244,0 244,18 227,18 227,72 207,72 207,18 190,18Z"/><path fill="var(--acc,#ceff29)" d="M276,0 320,0 320,16 285,16 285,26 310,26 320,36 320,62 310,72 266,72 266,56 301,56 301,46 276,46 266,36 266,10ZM325,0 345,0 364,37 364,0 382,0 382,72 363,72 343,35 343,72 325,72ZM397,0 434,0 444,10 444,62 434,72 397,72 387,62 387,10ZM407,17 407,55 424,55 424,17ZM448,0 466,0 469,43 478,0 494,0 502,43 506,0 524,0 514,72 493,72 486,38 479,72 458,72Z"/></g></svg>';
  const PAGES = [['ride', 'Mountain', 'M2 19 10 4l5 9 3-5 5 11ZM7 10l3 2 2-3'], ['tricks', 'Tricks', 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14'], ['me', 'Rider', 'M4 21a8 8 0 0 1 16 0M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0']];

  const FULL = {
    can: !!page.requestFullscreen && document.fullscreenEnabled, on: () => !!document.fullscreenElement,
    enter: () => page.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}),
    toggle: () => FULL.on() ? document.exitFullscreen().catch(() => {}) : FULL.enter()
  };
  window.FULL = FULL;
  const label = () => document.querySelectorAll('.dock [data-full]').forEach(b => {
    const t = FULL.on() ? 'Leave full screen' : 'Full screen'; b.setAttribute('aria-label', t); b.title = FULL.on() ? t + ' (Esc)' : t; b.innerHTML = draw(FULL.on() ? 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5' : 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5');
  });
  document.addEventListener('fullscreenchange', label);
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-full]'); if (b) { b.blur(); /* or Space would press it again mid-ride */ return FULL.toggle(); }
    const a = e.target.closest('a[href]'); if (!a) return;
    if (inside && a.pathname === '/play') { e.preventDefault(); parent.location.hash = a.hash; return; } // only the hash moves, so full screen stays on
    // A browser leaves full screen when another page loads, and only a press may bring it back.
    if (!game && FULL.on() && a.pathname === '/play') try { sessionStorage.setItem('steez-full', '1'); } catch {}
  });
  if (game && FULL.can) try {
    if (sessionStorage.getItem('steez-full')) { sessionStorage.removeItem('steez-full'); const back = () => { removeEventListener('pointerup', back); removeEventListener('keydown', back); if (!FULL.on()) FULL.enter(); }; addEventListener('pointerup', back); addEventListener('keydown', back); }
  } catch {}

  customElements.define('app-bar', class extends HTMLElement {
    connectedCallback() {
      if (inside) return this.remove();
      const here = location.pathname === '/gear.html' ? 'me' : '', to = k => (game ? '#' : '/play#') + k;
      this.innerHTML = `<nav class="dock" aria-label="App"><a class="home" href="/" aria-label="SWFT SNOW home">${LOGO}</a>${PAGES.map(([k, n, d]) => `<a href="${to(k)}"${k === here ? ' aria-current="page"' : ''}>${draw(d)}${n}</a>`).join('')}<a class="tool" href="${to('colors')}" aria-label="Colors" title="Colors"><i></i></a>${FULL.can ? '<button class="tool" data-full></button>' : ''}</nav>`;
      label();
    }
  });
}
