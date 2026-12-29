/* Every nation's flag, for riders who want to show theirs. The pictures are one sheet, flags.webp, drawn by tools/flags.mjs, which also writes CODES.
   A rider's flag is saved as its code, `flag` beside the colours of their clothes, so it travels with their look to friends (publicLook in src/api.js).
   It sits before their name (FLAGS.attr in a page, FLAGS.on for a tag over a head) and as a patch on the chest and back (kioskprint.js).
   Countries are named by the browser, in the player's language and in the one spoken there. */
const FLAGS = (() => {
  const CODES = 'ad ae af ag ai al am ao ar as at au aw ax az ba bb bd be bf bg bh bi bj bl bm bn bo bq br bs bt bw by bz ca cc cd cf cg ch ci ck cl cm cn co cr cu cv cw cx cy cz de dj dk dm do dz ec ee eg eh er es et fi fj fk fm fo fr ga gb gb-eng gb-sct gb-wls gd ge gf gg gh gi gl gm gn gp gq gr gt gu gw gy hk hn hr ht hu id ie il im in iq ir is it je jm jo jp ke kg kh ki km kn kp kr kw ky kz la lb lc li lk lr ls lt lu lv ly ma mc md me mf mg mh mk ml mm mn mo mp mq mr ms mt mu mv mw mx my mz na nc ne nf ng ni nl no np nr nu nz om pa pe pf pg ph pk pl pm pn pr ps pt pw py qa re ro rs ru rw sa sb sc sd se sg sh si sj sk sl sm sn so sr ss st sv sx sy sz tc td tg th tj tk tl tm tn to tr tt tv tw tz ua ug us uy uz va vc ve vg vi vn vu wf ws xk ye yt za zm zw'.split(' '), COLS = 16, W = 128, H = 96, ROWS = Math.ceil(CODES.length / COLS), at = new Map(CODES.map((c, i) => [c, i]));
  // The three that have no code of their own for the browser to name.
  const HOME = { 'gb-eng': { en: 'England', fr: 'Angleterre', de: 'England', es: 'Inglaterra', ja: 'イングランド' }, 'gb-sct': { en: 'Scotland', fr: 'Écosse', de: 'Schottland', es: 'Escocia', ja: 'スコットランド', own: 'Alba' }, 'gb-wls': { en: 'Wales', fr: 'Pays de Galles', de: 'Wales', es: 'Gales', ja: 'ウェールズ', own: 'Cymru' } };
  const has = c => typeof c === 'string' && at.has(c), makers = new Map(), lang = () => typeof LANG !== 'undefined' && LANG.id || 'en';
  const maker = (l, style) => { const k = l + style; if (!makers.has(k)) { let m = null; try { m = new Intl.DisplayNames([l], { type: 'region', style, fallback: 'none' }); } catch {} makers.set(k, m); } return makers.get(k); };
  const say = (c, l, style = ['hk', 'mo', 'ps'].includes(c) ? 'short' : 'long') => HOME[c] ? HOME[c][l] || HOME[c].en : maker(l, style)?.of(c.toUpperCase()); // the long name of those three is a sentence
  const name = (c, l = lang()) => has(c) ? say(c, l) || say(c, 'en') || c.toUpperCase() : '';
  // What the people there call it: Schweiz, 日本, Suomi.
  const own = c => { if (HOME[c]) return HOME[c].own || HOME[c].en; try { const l = new Intl.Locale('und-' + c.toUpperCase()).maximize(); return say(c, l.language + (l.script ? '-' + l.script : '')) || ''; } catch { return ''; } };
  const flat = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  // All of them by name, or only the ones that match what somebody types in any of the game's languages, or the country's own.
  const list = (find = '', l = lang()) => { const q = flat(find.trim()); return CODES.map(c => ({ c, name: name(c, l), own: own(c) })).filter(o => !q || [o.name, o.own, ...['en', 'fr', 'de', 'es', 'ja'].flatMap(k => [name(o.c, k), say(o.c, k, 'short') || ''])].some(n => flat(n).split(/[\s\-(]+/).some((_, i, w) => w.slice(i).join(' ').startsWith(q)) || flat(n).startsWith(q)) || o.c === q).sort((a, b) => a.name.localeCompare(b.name, l)); };
  const spot = c => { const i = at.get(c); return [i % COLS, Math.floor(i / COLS)]; }, style = c => { const [x, y] = spot(c); return `--fx:${x / (COLS - 1) * 100}%;--fy:${y / (ROWS - 1) * 100}%`; };
  const attr = c => has(c) ? ` data-flag="${c}" style="${style(c)}" title="${name(c).replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"` : '';
  // The page you pick one on: page() is what it looks like, wire() makes it work. `set` gets the code, or '' for none.
  const page = () => `<div class="flagPick"><p class="soft">It shows beside your name and as a patch on your jacket. Friends you ride with see it.</p><label class="lab">Find your nation<input type="search" autocomplete="off" spellcheck="false" enterkeyhint="search"></label><div class="flagGrid" role="group" aria-label="Your flag"></div><p class="soft" role="status"></p></div>`;
  function wire(el, now, set) {
    const box = el.querySelector('.flagPick'), find = box.querySelector('input'), grid = box.querySelector('.flagGrid'), said = box.querySelector('[role=status]'); if (!has(now)) now = '';
    const tile = (c, text, sub) => `<button type="button" data-nation="${c}" aria-pressed="${c === now}"><i${c ? attr(c).replace(/ title="[^"]*"/, '') : ' class="none"'}></i><span${c ? ' translate="no"' : ''}>${text}${sub ? `<small>${sub}</small>` : ''}</span></button>`;
    const fill = () => { const l = list(find.value), mine = !find.value && now ? l.filter(o => o.c === now) : []; grid.innerHTML = (find.value ? '' : tile('', 'No flag')) + [...mine, ...l.filter(o => !mine.includes(o))].map(o => tile(o.c, o.name, o.own !== o.name ? o.own : '')).join(''); said.textContent = l.length ? '' : 'No flag by that name. Try another spelling.'; };
    find.oninput = fill; grid.onclick = e => { const b = e.target.closest('[data-nation]'); if (!b) return; now = b.dataset.nation; grid.querySelectorAll('[data-nation]').forEach(x => x.setAttribute('aria-pressed', x === b)); set(now); }; fill();
  }
  return {
    page, wire, attr, CODES, COLS, ROWS, W, H, has, name, own, list, spot, style,
    on(el, c) { if (!el || (el.dataset.flag || '') === (has(c) ? c : '')) return; if (!has(c)) { delete el.dataset.flag; return; } const [x, y] = spot(c); el.dataset.flag = c; el.style.setProperty('--fx', x / (COLS - 1) * 100 + '%'); el.style.setProperty('--fy', y / (ROWS - 1) * 100 + '%'); }
  };
})();
if (typeof module !== 'undefined') module.exports = FLAGS;
