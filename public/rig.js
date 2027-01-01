/* "My skis" and "My board" (#rig): someone types in, or picks from the makers' own numbers, exactly what they ride. shapes.js turns it into the 3D
   and into how it rides. Skis share their sizes with the binding page (gear.html); a board has its own drawer, `board`, beside them. */
import { PROFILES, SHAPES, DEFAULT, LIMITS, BARS, STYLES, STANCES, stanced, stanceOf, MONO, APART, build, feel, bar, notes, styled, clean, tagOf } from './shapes.js';
export * as FIT from './fitted.js';
import { MODELS } from './models.js';

const FROM = { nose: 'tip', waist: 'waist', tail: 'tail', len: 'len', mount: 'mount' }; // what the binding page calls the sizes of a ski
/* What is saved, as one setup. Nothing has been chosen until there is a profile. */
export { tagOf };
export function setupOf(g, board) {
  if (board) return clean(g?.board, true)?.profile ? clean(g.board, true) : null;
  if (g?.mono?.on) return clean({ shape: 'mono', stiff: g.mono.stiff }, false); // the mono board waits beside your skis, so their sizes stay as they are
  const r = clean(g?.skiRide, false); if (!r?.profile) return null; const own = {};
  for (const [k, from] of Object.entries(FROM)) if (typeof g[from] === 'number') own[k] = g[from]; return clean({ ...r, ...own }, false);
}
export function store(g, board, o) { // `o` null puts the standard ones back. The sizes on the binding page stay, because the bindings need them.
  const out = { ...g }; if (board) { if (o) out.board = o; else delete out.board; return out; }
  if (o?.shape === 'mono') { out.mono = { on: true, stiff: clean(o, false).stiff }; return out; } if (g?.mono?.on) { out.mono = { ...g.mono, on: false }; if (!o) return out; } // off the mono board you are back on your own skis
  if (!o) { delete out.skiRide; return out; } const { brand, model, year } = o, { nose, waist, tail, len, mount, ...ride } = clean(o, false); out.skiRide = ride; out.mine = { ...g?.mine };
  for (const [k, from] of Object.entries(FROM)) if (typeof o[k] === 'number') { out[from] = o[k]; out.mine[from] = 1; }
  out.twin = ['flattail', 'pintail', 'swallow'].includes(o.shape) ? 'no' : 'yes'; for (const [k, v] of [['skiBrand', brand], ['skiModel', model], ['skiYear', year]]) if (v !== undefined) out[k] = v; return out;
}
const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(), tight = s => norm(s).replace(/ /g, '');
// Every typed word has to be in the name somewhere. "doa" finds "D.O.A.".
export function look(kind, text) { const words = norm(text).split(' ').filter(Boolean); return words.length ? MODELS[kind].filter(m => { const n = tight(m.b + m.m); return n.includes(tight(text)) || words.every(w => n.includes(w)); }) : []; }
// One size of a real model as a setup. A size reads [length, nose, waist, tail, sidecut radius, stance]; what the maker doesn't say stays out, and is worked out instead.
export function fromModel(m, z) { const o = { brand: m.b, model: m.m, year: m.y ? String(m.y) : '', profile: m.p, shape: m.s, len: parseFloat(z[0]) }; ['nose', 'waist', 'tail', 'radius', 'stance'].forEach((k, i) => { if (z[i + 1]) o[k] = z[i + 1]; }); for (const [k, v] of [['stiff', m.f], ['setback', m.k], ['mount', m.o]]) if (typeof v === 'number') o[k] = v; return o; }

/* ---------- drawings ---------- */
const deg = v => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}°`;
const N = 60, steps = Array.from({ length: N + 1 }, (_, i) => i / N * 2 - 1);
// From above, nose to the right. `w` is how many units long the drawing is.
export function above(b, w, boots) {
  const k = w / 2 / b.half, h = Math.max(b.nose, b.tail) * k + 6, X = t => (t + 1) * w / 2, y = h / 2, side = s => steps.map(t => [X(t) + b.notch(t, 1) * k, y + s * b.wide(t) / 2 * k]);
  const tail = Array.from({ length: 9 }, (_, i) => { const x = 1 - i / 4; return [b.notch(-1, x) * k, y - x * b.wide(-1) / 2 * k]; }), line = [...side(-1), ...side(1).reverse(), ...tail.reverse()].map(p => p.map(v => v.toFixed(1)).join(' ')).join('L');
  const feet = !boots ? '' : b.board ? [1, -1].map((s, i) => { const at = X(-b.ahead / b.half + s * (b.stance || .26) / b.half); return `<g transform="translate(${at.toFixed(1)} ${y}) rotate(${(b.turned[i] * 180 / Math.PI).toFixed(0)})"><rect x="${(-.055 * k).toFixed(1)}" y="${(-.125 * k).toFixed(1)}" width="${(.11 * k).toFixed(1)}" height="${(.25 * k).toFixed(1)}" rx="4"/></g>`; }).join('') : (b.mono ? [-1, 1] : [0]).map(s => `<rect x="${(X(-b.ahead / b.half) - .155 * k).toFixed(1)}" y="${(y - .035 * k + s * APART * .6 * k).toFixed(1)}" width="${(.31 * k).toFixed(1)}" height="${(.07 * k).toFixed(1)}" rx="4"/>`).join('');
  return `<svg class="rigTop" viewBox="0 0 ${w} ${h.toFixed(0)}" aria-hidden="true"><path d="M${line}Z"/>${feet ? `<g class="feet">${feet}</g>` : ''}</svg>`;
}
// From the side with nobody on it. Heights are drawn 4 times too big, because real camber is only a few millimetres.
export function beside(b, w, small) { // `small` is the sign on a tile: camber drawn 12 times too big, and the turned-up ends cut down so it stands out
  const TALLER = small ? 12 : 4, k = w / 2 / b.half, y = t => { const v = b.lift(t); return (small && v > .016 ? .016 + (v - .016) * .15 : v) + b.slack(t); }, low = Math.min(...steps.map(y)), top = Math.max(...steps.map(y)), h = (top - low) * k * TALLER + 12, P = t => `${((t + 1) * w / 2).toFixed(1)} ${(h - 6 - (y(t) - low) * k * TALLER).toFixed(1)}`;
  return `<svg class="rigSide" viewBox="0 0 ${w} ${h.toFixed(0)}" aria-hidden="true"><path class="snow" d="M0 ${(h - 2).toFixed(1)}H${w}"/><path d="M${steps.map(P).join('L')}"/></svg>`;
}

/* ---------- the page ---------- */
export function makeRig({ esc, el, top, sport, body, load, keep, open, rare }) { // `rare` is the mono board: {mine(), cash(), price, how, buy()}
  let found = [], chosen = null, note = '';
  const board = () => sport() === 'board', kind = () => board() ? 'board' : 'ski', usual = () => body() * (board() ? 88 : 95);
  const now = () => { const g = load(), o = setupOf(g, board()), d = DEFAULT[kind()]; return { on: !!o, o: o || { ...d, len: Math.round(usual()), ...(board() ? {} : clean(Object.fromEntries(Object.entries(FROM).map(([k, f]) => [k, g[f]])), false)) } }; };
  const named = () => { const g = load(), b = g.board || {}; return (board() ? [b.brand, b.model, b.year] : [g.skiBrand, g.skiModel, g.skiYear]).filter(Boolean).join(' '); };
  function set(change, redraw = true) { const g = load(), { o } = now(), extra = board() ? { brand: g.board?.brand, model: g.board?.model, year: g.board?.year } : {}; keep(store(g, board(), { ...extra, ...o, ...change }), tagOf({ ...o, ...change })); redraw ? draw() : live(); }
  const built = (o, on = true) => build(on ? o : { ...o, profile: undefined, shape: undefined }, board(), usual() / 100); // the standard ones until something is entered
  const word = (k, label, v) => `<label>${label}<input type="text" name="rig-${k}" maxlength="40" autocomplete="off" spellcheck="false" value="${esc(v || '')}"></label>`;
  const field = (k, label, unit, v) => { const [a, b] = LIMITS[kind()][k]; return `<label>${label}<span class="rigNum"><input type="number" inputmode="${a < 0 ? 'text' : 'decimal'}" name="rig-${k}" min="${a}" max="${b}" step="any" value="${v ?? ''}"><i>${unit}</i></span></label>`; };
  const tiles = (name, all, on, art) => `<div class="kits rig" role="group" aria-label="${name === 'shape' ? 'Shape' : 'Camber'}">${Object.entries(all).map(([k, p]) => `<label><input type="radio" name="rig-${name}" value="${k}" ${k === on ? 'checked' : ''}>${art(k)}<b>${p.name}</b><small>${p.note}</small></label>`).join('')}</div>`;
  const says = b => notes(b, feel(b, body())).map(t => `<li>${t}</li>`).join('');
  const bars = b => { const f = feel(b, body()); return Object.entries(BARS).map(([k, n]) => { const v = f ? bar(k, f) : 50; return `<div><span>${n}</span><span class="num">${v}</span><i style="--v:${v}%"></i></div>`; }).join(''); };
  const picture = b => `${above(b, 640, true)}${beside(b, 640)}`;
  const sizes = () => chosen ? `<div class="rigSizes" role="group" aria-label="Size"><p><b translate="no">${esc(chosen.b)} ${esc(chosen.m)}</b>${chosen.y ? ' ' + chosen.y : ''}. Pick your size.</p><div class="chips">${chosen.z.map((z, i) => `<button data-size="${i}">${esc(String(z[0]))}</button>`).join('')}</div></div>` : '';
  const list = text => { found = look(kind(), text).slice(0, 12); return found.length ? found.map((m, i) => `<li><button data-model="${i}"><b translate="no">${esc(m.b)}</b> <span translate="no">${esc(m.m)}</span>${m.y ? ` <small>${m.y}</small>` : ''}</button></li>`).join('') : norm(text).length > 1 ? `<li class="soft">We don’t have the numbers for that one yet. Type them in below. They are printed on ${board() ? 'the board or its product page' : 'the ski'}.</li>` : ''; };
  // Typing a number changes the drawing, the bars and the 3D without redrawing the box being typed in.
  function live() { const { o } = now(), b = built(o), way = board() && stanceOf(o); for (const e of el().querySelectorAll('[data-stance]')) e.setAttribute('aria-pressed', e.dataset.stance === way); const says_ = el().querySelector('#rigStance'); if (says_) says_.textContent = STANCES[way]?.note || 'Your own angles.'; el().querySelector('#rigPic').innerHTML = picture(b); el().querySelector('#rigBars').innerHTML = bars(b); el().querySelector('#rigSays').innerHTML = says(b); el().querySelector('#rigSwitch').hidden = false; }
  function draw() {
    const { on, o } = now(), b = built(o, on), B = board(), g = load(), k = kind(), one = on && b.mono, name = one ? '' : named(), auto = v => v === undefined ? '' : v;
    el().innerHTML = `${top()}<div id="rig">
      <div class="row rigSport" role="group" aria-label="What you ride"><button data-sport="ski" aria-pressed="${!B}">Skis</button><button data-sport="board" aria-pressed="${B}">Snowboard</button></div>
      <p class="soft">${one ? 'You’re riding the mono board. Your own skis are waiting for you.' : on ? `You’re riding ${name ? `your <span translate="no">${esc(name)}</span>` : B ? 'your own board' : 'your own skis'}. Every change shows on your rider and in how it rides.` : `Set up the ${B ? 'board' : 'skis'} you ride in real life. Until you do, you ride the standard ${B ? 'board' : 'pair'}.`}</p>
      ${one ? '' : `<h2>What do you ride for?</h2><div class="chips rigStyles">${Object.entries(STYLES[k]).map(([id, s]) => `<button data-style="${id}">${s.name}</button>`).join('')}</div><p class="soft">Each one sets up ${B ? 'a board' : 'a pair'} made for that. Change anything you like afterwards.</p>
      <label class="lab" for="rigFind">Find yours</label><input id="rigFind" type="text" autocomplete="off" spellcheck="false" maxlength="60" placeholder="${B ? 'Brand or board' : 'Brand or ski'}"><ul id="rigList"></ul><div id="rigChosen">${sizes()}</div>`}
      <p role="status" class="soft">${note}</p>
      <figure id="rigPic">${picture(b)}</figure><p class="soft rigCap">Seen from above and from the side with nobody on ${B || one ? 'it' : 'them'}. The side view is drawn 4 times taller, so you can see the camber.</p>
      <h2>How it rides</h2><div class="stats" id="rigBars">${bars(b)}</div><ul id="rigSays">${says(b)}</ul><p class="soft">50 is the standard ${B ? 'board' : 'ski'}. These are estimates for the game, not the maker’s ratings.</p>
      ${one ? '' : `<h2>Camber</h2>${tiles('profile', PROFILES[k], on ? o.profile : '', p => beside(build({ ...o, profile: p }, B, b.L), 160, true))}
      <h2>Shape</h2>${tiles('shape', Object.fromEntries(Object.entries(SHAPES[k]).filter(([, s]) => !s.rare)), on ? o.shape || 'twin' : '', s => { const { tail, ...rest } = o; return above(build({ ...rest, profile: b.profile, shape: s }, B, b.L), 160); })}
      <h2>Name and sizes</h2><div class="form rigForm">${word('brand', 'Brand', B ? g.board?.brand : g.skiBrand)}${word('model', 'Model', B ? g.board?.model : g.skiModel)}${field('len', 'Length', 'cm', o.len)}${field('waist', 'Waist width', 'mm', o.waist)}${field('nose', B ? 'Nose width' : 'Tip width', 'mm', o.nose)}${field('tail', 'Tail width', 'mm', Math.round(b.tail * 1000))}${field('radius', 'Sidecut radius', 'm', auto(o.radius))}</div>
      <p class="soft">Leave the radius empty and we work it out from the widths: ${b.radius.toFixed(1)} m.</p>`}
      <h2>Flex</h2><label class="rigFlex"><span>Soft</span><input type="range" name="rig-stiff" min="1" max="10" step="1" value="${b.stiff}" aria-label="Flex from 1, soft, to 10, stiff"><span>Stiff</span><output>${b.stiff}</output></label>
      ${one ? '' : B ? `<h2>Bindings</h2><p class="soft">How do you stand? Pick one to start from, then change any number.</p><div class="chips rigStances" role="group" aria-label="How you stand">${Object.entries(STANCES).map(([id, s]) => `<button data-stance="${id}" aria-pressed="${stanceOf(o) === id}">${s.name} <small>${deg(s.front)} ${deg(s.back)}</small></button>`).join('')}</div><p class="soft" id="rigStance">${STANCES[stanceOf(o)]?.note || 'Your own angles.'}</p><div class="form rigForm">${field('stance', 'Stance width', 'cm', auto(o.stance))}${field('setback', 'Set back', 'cm', +(b.ahead * 100).toFixed(1))}${field('front', 'Front angle', '°', o.front ?? DEFAULT.board.front)}${field('back', 'Back angle', '°', o.back ?? DEFAULT.board.back)}</div><p class="soft">Stance width is from the middle of one binding to the other. A minus angle points that foot back, as in a duck stance of 15 and −15.</p>`
        : `<h2>Bindings</h2><div class="form rigForm">${field('mount', 'Mount from true center', 'cm', o.mount ?? DEFAULT.ski.mount)}</div><p class="soft">Minus is behind center. Far back floats and lifts the tips in powder. Close to center spins, balances and lands backwards more easily. Boots, DIN and how to measure are in <a href="#setup">Ski setup</a>.</p>`}
      <p class="soft">Which boots and bindings you wear, and how stiff they are, is in the <a href="#gear" data-boots>Wardrobe, under Boots</a>.</p>
      ${B || one || !rare ? '' : `<h2>Mono board</h2><div class="rigRare">${above(build(MONO, false), 420)}<p>One wide board with both boots side by side, facing forward. It floats like a boat and turns in its own way. ${rare.mine() ? 'It’s yours.' : `It’s a rare one: ${rare.how}, or yours for $${rare.price}. You have $${rare.cash()}.`}</p><button data-rig="${rare.mine() ? 'mono' : 'buy'}" ${rare.mine() || rare.cash() >= rare.price ? '' : 'disabled'}>${rare.mine() ? 'Ride the mono board' : `Buy it for $${rare.price}`}</button></div>`}
      <div class="row rigEnd"><button class="main" data-rig="ride">Ride ${B || one ? 'it' : 'them'}</button><button id="rigSwitch" data-rig="off" ${on ? '' : 'hidden'}>${one ? 'Back to your skis' : `Use the standard ${B ? 'board' : 'skis'}`}</button></div></div>`;
  }
  const inside = e => e.target.closest?.('#rig');
  const pick = (m, i) => { note = ''; const full = fromModel(m, m.z[i]), g = load(), fresh = store(g, board(), null); if (!board()) for (const k of ['radius', 'stiff']) delete fresh[k]; const o = { ...DEFAULT[kind()], ...full }; if (!full.tail && full.nose) delete o.tail; if (!full.nose) { note = 'The maker doesn’t give the nose and tail width of this size. Measure them if you want them exact.'; const wide = (full.waist || o.waist) - DEFAULT[kind()].waist; o.nose = DEFAULT[kind()].nose + wide; o.tail = DEFAULT[kind()].tail + wide; }
    chosen = null; keep(store(fresh, board(), o), tagOf(o)); draw(); note = ''; };
  function click(e) {
    if (!inside(e)) return; const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.sport) { if (d.sport !== sport()) { chosen = null; open.sport(d.sport); draw(); el().querySelector(`[data-sport=${d.sport}]`)?.focus({ preventScroll: true }); } }
    else if (d.model) { chosen = found[+d.model]; el().querySelector('#rigList').innerHTML = ''; el().querySelector('#rigFind').value = ''; if (chosen.z.length === 1) return pick(chosen, 0); el().querySelector('#rigChosen').innerHTML = sizes(); el().querySelector('[data-size]')?.focus({ preventScroll: true }); }
    else if (d.size) pick(chosen, +d.size);
    else if (d.style) { const fresh = store(load(), board(), null), o = styled(kind(), d.style, usual()); chosen = null; keep(store(fresh, board(), { ...DEFAULT[kind()], ...o, brand: '', model: '', year: '' }), tagOf(o)); draw(); el().querySelector(`[data-style="${d.style}"]`)?.focus({ preventScroll: true }); }
    else if (d.stance) { set(stanced(d.stance, body())); el().querySelector(`[data-stance="${d.stance}"]`)?.focus({ preventScroll: true }); }
    else if (d.rig === 'mono' || d.rig === 'buy' && rare.buy()) { chosen = null; keep(store(load(), false, { shape: 'mono', stiff: load().mono?.stiff }), tagOf(MONO)); draw(); el().querySelector('[data-rig=ride]')?.focus({ preventScroll: true }); }
    else if (d.rig === 'ride') open.ride(); else if (d.rig === 'off') { chosen = null; const g = store(load(), board(), null); keep(g, tagOf(setupOf(g, board()))); draw(); }
  }
  function input(e) {
    if (!inside(e)) return; const { id, name, value } = e.target;
    if (id === 'rigFind') { el().querySelector('#rigList').innerHTML = list(value); return; } if (!name?.startsWith('rig-')) return; const k = name.slice(4);
    if (k === 'profile' || k === 'shape') { const { tail, setback, ...o } = now().o; // another outline brings its own tail and set back
      set(k === 'shape' ? { [k]: value, tail: undefined, setback: undefined } : { [k]: value }); el().querySelector(`[name="${name}"]:checked`)?.focus({ preventScroll: true }); return; }
    if (k === 'stiff') e.target.parentNode.querySelector('output').textContent = value;
    if (k === 'brand' || k === 'model') return set({ [k]: value.trim() }, false);
    const [a, b] = LIMITS[kind()][k], v = value.trim() === '' ? undefined : +value; if (v !== undefined && !(v >= a && v <= b)) return; // half a number so far, or one no maker makes
    set({ [k]: v }, false);
  }
  function done(e) { if (!inside(e) || e.target.type !== 'number') return; const k = e.target.name.slice(4), [a, b] = LIMITS[kind()][k], v = +e.target.value; if (e.target.value !== '' && !(v >= a && v <= b)) { e.target.value = Math.min(b, Math.max(a, v)); input(e); } }
  return { draw, click, input, done };
}
