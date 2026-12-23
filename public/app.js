{
const $ = id => document.getElementById(id);
const KEY = 'ski-din-v1';
// Opens on a worked park-skier example; `mine` records which sample values the person has replaced.
const SAMPLE = { units: 'us', tab: 'you', lb: 190, inches: 71.75, age: 'mid', type: 3, style: 'park', bsl: 315, sole: 'gripwalk', foot: 27.5, bootSize: 27.5, flex: 110,
  len: 177, tip: 118, waist: 88, tail: 110, twin: 'yes', mount: -2, min: 4, max: 13, takes: 'gw', brake: 90, mine: {}, now: {}, steps: {}, tricks: {}, goal: '540',
  skiBrand: '', skiModel: '', skiYear: '', bootBrand: '', bootModel: '', bootYear: '' };
const EMPTY = { ...SAMPLE, lb: null, inches: null, age: '', type: 0, style: '', bsl: null, sole: '', foot: null, bootSize: null, flex: null, len: null, tip: null, waist: null, tail: null, twin: '', mount: null, min: null, max: null, takes: '', brake: null };
let S = structuredClone(SAMPLE), R;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const has = v => typeof v === 'number' && isFinite(v);
const fmt = z => String(z);
const us = () => S.units === 'us';

/* ---------- form ---------- */
const num = (k, unit, min, max, step = 1) => ({ k, unit, min, max, step });
const gearName = g => [S[g + 'Brand'], S[g + 'Model'], S[g + 'Year']].map(v => String(v || '').trim()).filter(Boolean).join(' ');
const nameField = (g, lab, hint) => ({ lab, name: g, hint });
const TABS = {
  you: ['You', () => [
    { lab: 'Weight', ins: [us() ? num('lb', 'lb', 22, 500) : num('kg', 'kg', 10, 227, .5)], hint: 'Your body weight without gear.' },
    { lab: 'Height', ins: us() ? [num('ft', 'ft', 2, 7), num('inch', 'in', 0, 11.75, .25)] : [num('cm', 'cm', 76, 228, .5)], hint: 'Without boots.' },
    { lab: 'Age', k: 'age', opts: [['kid', '9 or under'], ['mid', '10 to 49'], ['fifty', '50 or over']], hint: 'Younger and older skiers get one step lower.' }]],
  ride: ['Riding', () => [
    { lab: 'How you ski', k: 'type', opts: [[1, 'Easy', 'Slow, gentle runs. Also pick this if you’re new.'], [2, 'Moderate', 'Varied speed and terrain, in control.'], [3, 'Aggressive', 'Fast, steep or hard landings.']], hint: 'Between two? Pick the lower one. If the ski comes off without a fall, check the binding fit before raising the number.' },
    { lab: 'What you ski most', k: 'style', opts: [['park', 'Park'], ['groom', 'Groomers'], ['all', 'All-mountain'], ['powder', 'Powder']], hint: 'Changes the ski and mount advice. It doesn’t change DIN.' }]],
  boots: ['Boots', () => [
    nameField('boot', 'Your boots', 'Not listed? Type any brand or model. The name is usually on the cuff.'),
    { lab: 'Boot sole length', ins: [num('bsl', 'mm', 180, 400)], hint: 'Three digits stamped on the side of the heel or under the sole, such as 315 mm. It’s not your boot size.' },
    { lab: 'Sole type', k: 'sole', opts: [['alpine', 'Alpine', 'Flat, hard plastic. ISO 5355'], ['gripwalk', 'GripWalk', 'Curved rubber. Says GripWalk'], ['tour', 'Touring', 'Full rubber, toe pin holes. ISO 9523']], hint: 'Look for the name on the sole or toe.' },
    { lab: 'Foot length', ins: [num('foot', 'cm', 14, 34, .1)], hint: 'Heel to the wall, mark your longest toe, then measure. Use your longer foot.' },
    { lab: 'Boot size', ins: [num('bootSize', 'mondo', 14, 34, .5)], hint: 'Printed on the liner or shell, such as 27.5.' },
    { lab: 'Flex', ins: [num('flex', 'flex', 30, 160, 5)], hint: 'Often printed on the cuff. Brands don’t measure it the same way.' }]],
  skis: ['Skis', () => [
    nameField('ski', 'Your skis', 'Not listed? Type any brand or model. The name is on the topsheet.'),
    { lab: 'Length', ins: [num('len', 'cm', 70, 220)], hint: 'Printed near the tail or on the sidewall.' },
    { lab: 'Widths', ins: [num('tip', 'tip', 60, 200), num('waist', 'waist', 50, 150), num('tail', 'tail', 55, 190)], hint: 'Three numbers on the topsheet, such as 118/88/110. The middle one is under your foot.' },
    { lab: 'Twin tip', k: 'twin', opts: [['yes', 'Yes', 'Tail curves up too'], ['no', 'No', 'Flat tail']] },
    { lab: 'Mount from true centre', ins: [num('mount', 'cm', -20, 8, .5)], hint: 'Minus means behind centre. Halve the tip-to-tail length, then measure to the mid-sole mark on your boot. Or use the photo tool below.' }]],
  binds: ['Bindings', () => [
    { lab: 'DIN range', ins: [num('min', 'lowest', .5, 10, .25), num('max', 'highest', 2, 20, .5)], hint: 'The first and last numbers on the scale by the adjustment screw.' },
    { lab: 'Soles it accepts', k: 'takes', opts: [['alpine', 'Alpine only'], ['gw', 'Alpine and GripWalk', 'Often marked GW'], ['multi', 'Multi-norm', 'Marked MNC or Sole.ID']], hint: 'Printed on the binding, or search the model name.' },
    { lab: 'Brake width', ins: [num('brake', 'mm', 60, 160)], hint: 'Stamped on the brake arm.' }]]
};
const get = k => k === 'kg' ? (has(S.lb) ? +(S.lb / 2.20462).toFixed(1) : '') : k === 'cm' ? (has(S.inches) ? +(S.inches * 2.54).toFixed(1) : '')
  : k === 'ft' ? (has(S.inches) ? Math.floor(S.inches / 12) : '') : k === 'inch' ? (has(S.inches) ? Math.round(S.inches % 12 * 4) / 4 : '') : S[k] ?? '';
const nval = e => e.value.trim() === '' || !isFinite(e.value) ? null : +e.value;
function put(k, v) {
  if (k === 'kg') S.lb = v === null ? null : v * 2.20462;
  else if (k === 'cm') S.inches = v === null ? null : v / 2.54;
  else if (k === 'ft' || k === 'inch') { const f = nval($('f-ft')), i = nval($('f-inch')); S.inches = f === null ? null : f * 12 + (i || 0); }
  else S[k] = v;
  S.mine[k] = 1;
}
const combo = (id, label, ph, val, n, data) => `<div class="combo"><label for="${id}">${label}</label><input type="text" id="${id}" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${id}-list" autocomplete="off" spellcheck="false" maxlength="${n}" placeholder="${ph}" value="${esc(val)}" ${data}><ul id="${id}-list" role="listbox" aria-label="${label}" hidden></ul></div>`;
const drawName = ({ name: g, lab, hint }) => `<fieldset><legend>${lab}</legend>
  ${combo(`f-${g}Find`, 'Search', g === 'ski' ? 'Try “arv 96”, “line” or “park”' : 'Try “hawx”, “lange” or “freestyle”', '', 60, `data-c="find" data-g="${g}"`)}
  <div class="names">${combo(`f-${g}Brand`, 'Brand', 'All brands', S[g + 'Brand'] || '', 40, `data-c="brand" data-g="${g}" data-s="${g}Brand"`)}${combo(`f-${g}Model`, 'Model', 'Model', S[g + 'Model'] || '', 60, `data-c="model" data-g="${g}" data-s="${g}Model"`)}
  <div><label for="f-${g}Year">Year</label><input type="text" id="f-${g}Year" data-s="${g}Year" maxlength="9" inputmode="numeric" value="${esc(S[g + 'Year'] || '')}"></div></div><p class="hint">${hint} <a id="look-${g}" target="_blank" rel="noopener noreferrer"></a></p></fieldset>`;

/* searchable drop-downs: one open list at a time, options kept in `open.items` */
let open = null;
function closeList() { if (!open) return; const { el, ul } = open; ul.hidden = true; ul.innerHTML = ''; el.setAttribute('aria-expanded', 'false'); el.removeAttribute('aria-activedescendant'); open = null; }
function openList(el, all) {
  const { c, g } = el.dataset, text = all ? '' : el.value.trim(), ul = $(el.id + '-list'), brand = $(`f-${g}Brand`).value;
  let items = c === 'model' ? GEAR.models(g, brand).filter(r => !text || GEAR.norm(r.model).includes(GEAR.norm(text))) : GEAR.search(g, text);
  if (c === 'brand') items = items.filter(r => !r.model);
  const more = Math.max(0, items.length - 150); items = items.slice(0, 150);
  if (open && open.el !== el) closeList();
  open = { el, ul, items, at: -1 };
  const msg = items.length ? (more ? `${more} more. Keep typing to narrow it.` : '') : c === 'find' ? 'Not in the list. Type it in the boxes below.' : c === 'model' && !brand ? 'Pick a brand first, or type any model.' : 'Not in the list. What you type is kept.';
  ul.innerHTML = items.map((r, i) => `<li role="option" id="${el.id}-${i}" data-i="${i}" aria-selected="false">${c === 'model' ? esc(r.model) : `<b>${esc(r.brand)}</b> ${r.model ? esc(r.model) : c === 'find' && r.n ? `<span>${r.n} model${r.n > 1 ? 's' : ''}</span>` : ''}`}</li>`).join('') + (msg ? `<li role="presentation" class="none">${msg}</li>` : '');
  ul.hidden = false; ul.scrollTop = 0; el.setAttribute('aria-expanded', 'true'); el.removeAttribute('aria-activedescendant');
}
function moveTo(i) {
  if (!open || !open.items.length) return; const n = open.items.length; open.at = (i + n) % n;
  open.ul.querySelectorAll('[role=option]').forEach((li, k) => li.setAttribute('aria-selected', k === open.at));
  const li = $(`${open.el.id}-${open.at}`); open.el.setAttribute('aria-activedescendant', li.id); li.scrollIntoView({ block: 'nearest' });
}
function choose(i) {
  const { el, items } = open, { c, g } = el.dataset, r = items[i], other = GEAR.norm(S[g + 'Brand']) !== GEAR.norm(r.brand);
  if (c === 'model') S[g + 'Model'] = r.model;
  else { S[g + 'Brand'] = r.brand; if (r.model || other) { S[g + 'Model'] = r.model; S[g + 'Year'] = ''; } }
  closeList(); ['Brand', 'Model', 'Year'].forEach(k => $(`f-${g + k}`).value = S[g + k]); $(`f-${g}Find`).value = ''; render();
  if (!S[g + 'Model'] && GEAR.models(g, r.brand).length) $(`f-${g}Model`).focus(); else $(`f-${g}Year`).focus();
}
function drawLookup() {
  [['ski', 'skis specs length tip waist tail width recommended mount point'], ['boot', `ski boots ${S.bootSize ? S.bootSize + ' ' : ''}boot sole length mm sole type flex`]].forEach(([g, q]) => {
    const a = $('look-' + g); if (!a) return; a.hidden = !(S[g + 'Brand'] || '').trim() || !(S[g + 'Model'] || '').trim();
    a.textContent = 'Search the web for its specs'; a.href = 'https://www.google.com/search?q=' + encodeURIComponent(gearName(g) + ' ' + q);
  });
}
function drawForm() {
  closeList();
  $('tabs').innerHTML = Object.entries(TABS).map(([k, t]) => `<button type="button" role="tab" id="tab-${k}" aria-controls="form" aria-selected="${S.tab === k}" data-t="${k}">${t[0]}</button>`).join('');
  document.querySelectorAll('#units button').forEach(b => b.setAttribute('aria-pressed', b.dataset.u === S.units));
  const keys = Object.keys(TABS), nx = keys[keys.indexOf(S.tab) + 1];
  $('form').innerHTML = TABS[S.tab][1]().map(f => f.name ? drawName(f) : f.opts
    ? `<fieldset><legend>${f.lab}</legend><div class="opts">${f.opts.map(o => `<label><input type="radio" id="f-${f.k}-${o[0]}" name="${f.k}" value="${o[0]}" ${S[f.k] === o[0] ? 'checked' : ''}><b>${o[1]}</b>${o[2] ? `<span>${o[2]}</span>` : ''}</label>`).join('')}</div>${f.hint ? `<p class="hint">${f.hint}</p>` : ''}</fieldset>`
    : `<div class="fld"><span class="lab">${f.lab}</span><div class="ins">${f.ins.map(i => `<label><input type="number" inputmode="${i.min < 0 ? 'text' : 'decimal'}" id="f-${i.k}" data-k="${i.k}" min="${i.min}" max="${i.max}" step="any" value="${esc(get(i.k))}" aria-label="${f.lab}, ${i.unit}">${i.unit}</label>`).join('')}</div><p class="hint">${f.hint}</p></div>`).join('')
    + (nx ? `<button type="button" class="main" data-t="${nx}">Next: ${TABS[nx][0].toLowerCase()}</button>` : `<a href="#set"><button type="button" class="main" tabindex="-1">Set my bindings</button></a>`);
  drawLookup();
}

/* ---------- advice ---------- */
const between = (v, a, b) => v >= a && v <= b;
const LEN = { park: [-14, 0], groom: [-18, -4], all: [-13, 2], powder: [-6, 8] };
const WAIST = { park: [80, 98], groom: [65, 88], all: [84, 104], powder: [100, 125] };
const MOUNT = { park: [-4, 0], groom: [-14, -6], all: [-11, -4], powder: [-11, -3] };
const NAME = { park: 'park', groom: 'groomers', all: 'all-mountain', powder: 'powder' };
const sign = v => v === 0 ? 'true centre' : `${Math.abs(v)} cm ${v < 0 ? 'behind' : 'ahead of'} centre`;
function checks() {
  const c = [], add = (lv, t, d) => c.push([lv, t, d]);
  if (has(S.min) && has(S.max) && R.ok) {
    if (R.z > S.max) add('stop', 'Binding range', `You need ${fmt(R.z)} and this binding stops at ${S.max}. Use a stronger binding.`);
    else if (R.z < S.min) add('stop', 'Binding range', `You need ${fmt(R.z)} and this binding starts at ${S.min}. Use a lighter one.`);
    else if (R.z > S.max - 1 || R.z < S.min + .5) add('look', 'Binding range', `${fmt(R.z)} fits ${S.min}–${S.max}, but it’s close to the end of the scale.`);
    else add('ok', 'Binding range', `${fmt(R.z)} sits well inside ${S.min}–${S.max}.`);
  }
  if (S.sole && S.takes) {
    const ok = S.takes === 'multi' || S.sole === 'alpine' || (S.sole === 'gripwalk' && S.takes === 'gw');
    add(ok ? 'ok' : 'stop', 'Boot and binding', ok ? 'These soles and bindings work together.' : 'This binding isn’t made for that sole, so its release can’t be trusted. Don’t ski it.');
  }
  if (has(S.waist) && has(S.brake)) { const g = S.brake - S.waist; add(g < -2 ? 'stop' : between(g, -2, 15) ? 'ok' : 'look', 'Brakes', g < -2 ? `${S.brake} mm brakes won’t clear a ${S.waist} mm ski.` : g <= 15 ? `${S.brake} mm brakes suit a ${S.waist} mm ski.` : `${g} mm wider than the ski. They can catch on rails and snow.`); }
  if (has(S.foot) && has(S.bootSize)) { const g = S.bootSize - S.foot; add(between(g, -1, .6) ? 'ok' : 'look', 'Boot size', g > .6 ? `${(+g.toFixed(1))} cm longer than your foot. Your heel may lift.` : g < -1 ? `${(+(-g).toFixed(1))} cm shorter than your foot. Very tight.` : 'Matches your foot. Toes brush the front standing and pull back when you flex.'); }
  if (has(S.flex) && has(S.lb) && S.type) {
    let [a, b] = [[60, 95], [80, 115], [100, 130]][S.type - 1]; if (S.lb < 135) { a -= 20; b -= 15; } if (S.lb < 90) { a = 30; b = 70; }
    add(between(S.flex, a, b) ? 'ok' : 'look', 'Boot flex', between(S.flex, a, b) ? `${S.flex} is in the usual ${a}–${b} range for you.` : `${S.flex} is ${S.flex < a ? 'softer' : 'stiffer'} than the usual ${a}–${b}.`);
  }
  if (S.style && has(S.len) && has(S.inches)) {
    const h = S.inches * 2.54, o = LEN[S.style], shift = S.type === 1 ? -7 : 0, a = Math.round(h + o[0] + shift), b = Math.round(h + o[1] + shift);
    add(between(S.len, a, b) ? 'ok' : 'look', 'Ski length', between(S.len, a, b) ? `${S.len} cm is in your ${a}–${b} cm range.` : `Try ${a}–${b} cm for ${NAME[S.style]}. Yours are ${S.len < a ? 'shorter: quick, less stable' : 'longer: stable, slower to turn'}.`);
  }
  if (S.style && has(S.waist)) { const [a, b] = WAIST[S.style]; add(between(S.waist, a, b) ? 'ok' : 'look', 'Ski width', between(S.waist, a, b) ? `${S.waist} mm underfoot suits ${NAME[S.style]}.` : `${NAME[S.style][0].toUpperCase() + NAME[S.style].slice(1)} skis are usually ${a}–${b} mm underfoot.`); }
  if (S.style && has(S.mount)) { const [a, b] = MOUNT[S.style], ok = between(S.mount, a, b); add(ok ? 'ok' : 'look', 'Mount point', `Boots sit ${sign(S.mount)}. ` + (S.mount > b ? 'That’s far forward: easy to spin, less tip in front of you.' : S.mount < a ? 'That’s far back: steady at speed, harder to spin and land switch.' : S.style === 'park' ? 'Balanced for spins and switch.' : 'Usual for this kind of skiing.')); }
  if (S.style === 'park' && S.twin === 'no') add('look', 'Tail shape', 'Flat tails dig in when you land or ride switch. Twin tips fix that.');
  const rank = { stop: 0, look: 1, ok: 2 }; return c.sort((a, b) => rank[a[0]] - rank[b[0]]);
}

/* ---------- drawings ---------- */
function drawSki() {
  const L = S.len || 175, mm = 960 / (L * 10), k = mm * 1.5, w = [S.tip || 118, S.waist || 88, S.tail || 110].map(v => Math.min(200, Math.max(40, v)) / 2 * k);
  const y = 80, tail = S.twin === 'no' ? `L980 ${y + w[2] * .9}Q986 ${y} 980 ${y - w[2] * .9}L880 ${y - w[2]}` : `C950 ${y + w[2]} 980 ${y + w[2] * .5} 980 ${y}C980 ${y - w[2] * .5} 950 ${y - w[2]} 880 ${y - w[2]}`;
  const path = `M20 ${y}C20 ${y + w[0] * .5} 55 ${y + w[0]} 130 ${y + w[0]}C300 ${y + w[0]} 380 ${y + w[1]} 530 ${y + w[1]}S760 ${y + w[2]} 880 ${y + w[2]}${tail}C760 ${y - w[2]} 680 ${y - w[1]} 530 ${y - w[1]}S300 ${y - w[0]} 130 ${y - w[0]}C55 ${y - w[0]} 20 ${y - w[0] * .5} 20 ${y}Z`;
  const m = Math.max(-25, Math.min(15, S.mount || 0)), cx = 500 - m * 10 * mm, b = Math.min(400, Math.max(180, S.bsl || 310)) * mm, bw = 46 * k, x0 = cx - b / 2, x1 = cx + b / 2;
  $('ski').innerHTML = `<svg viewBox="0 0 1000 160" role="img" aria-label="Ski from above with the boot ${sign(m)}"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#cfdbff"/></linearGradient><clipPath id="c"><path d="${path}"/></clipPath></defs>
  <path d="${path}" fill="#0b1230" opacity=".35" transform="translate(5 9)"/><path d="${path}" fill="url(#g)"/>
  <g clip-path="url(#c)"><path d="M0 0H150L250 160H0Z" fill="#ff5a2b"/><path d="M178 0H196L296 160H278Z" fill="#ff5a2b"/><path d="M800 0H1000V160H900Z" fill="#101a3c"/><path d="M756 0H774L874 160H856Z" fill="#101a3c"/></g>
  <rect x="${x0 - 44}" y="${y - bw * .72}" width="58" height="${bw * 1.44}" rx="9" fill="#101a3c"/><rect x="${x0 - 36}" y="${y - 7}" width="24" height="14" rx="3" fill="#fff"/><path d="M${x0 - 24} ${y - 7}v14" stroke="#ff5a2b" stroke-width="4"/>
  <rect x="${x1 - 14}" y="${y - bw * .66}" width="78" height="${bw * 1.32}" rx="9" fill="#101a3c"/><rect x="${x1 + 26}" y="${y - 7}" width="24" height="14" rx="3" fill="#fff"/><path d="M${x1 + 38} ${y - 7}v14" stroke="#ff5a2b" stroke-width="4"/>
  <path d="M${x0} ${y - bw * .42}Q${x0} ${y - bw * .7} ${x0 + b * .16} ${y - bw * .78}Q${cx - b * .1} ${y - bw * .86} ${cx} ${y - bw * .6}T${x1 - 12} ${y - bw * .55}Q${x1} ${y - bw * .5} ${x1} ${y}T${x1 - 12} ${y + bw * .55}Q${cx + b * .2} ${y + bw * .5} ${cx} ${y + bw * .6}T${x0 + b * .16} ${y + bw * .78}Q${x0} ${y + bw * .7} ${x0} ${y + bw * .42}Z" fill="#5f78c9" stroke="#101a3c" stroke-width="3"/>
  <path d="M500 0V${y - bw * .9}" stroke="#fff" stroke-width="3" stroke-dasharray="7 6"/><path d="M${cx} ${y - bw * .6}V160" stroke="#ff5a2b" stroke-width="4"/></svg>
  <span class="tag t" style="left:50%">True centre</span><span class="tag b" style="left:${cx / 10}%">${has(S.mount) ? (S.mount === 0 ? 'Boot on true centre' : 'Boot ' + sign(S.mount)) : 'Boot centre'}</span>`;
}
const G = 34; let ticks = '';
for (let i = 0; i <= 32; i++) { const x = i * G + 1; ticks += `<path d="M${x} 0v${i % 2 ? 22 : 36}" stroke="#101a3c" stroke-width="${i % 2 ? 2 : 3}"/>` + (i % 2 ? '' : `<text x="${x}" y="68" text-anchor="middle" font-size="28" font-weight="600" fill="#101a3c" font-family="Saira,sans-serif">${i / 2}</text>`); }
$('dial').innerHTML = `<svg width="${33 * G}" height="112" overflow="visible">${ticks}</svg>`;

/* ---------- outputs ---------- */
const TYPES = { 1: 'Easy', 2: 'Moderate', 3: 'Aggressive' };
const at = o => DIN.calc({ ...S, ...o });
const bars = list => { const top = Math.max(1, ...list.map(l => l[1] || 0)); return list.map(([n, z, on]) => `<div class="${on ? 'on' : ''}"><span>${n}</span><i style="width:${z ? z / top * 100 : 0}%"></i><b>${z ? fmt(z) : '–'}</b></div>`).join(''); };
function samples() {
  const m = S.mine, out = [], used = (n, v, ...k) => { if (v !== null && v !== '' && v !== 0 && !k.some(x => m[x])) out.push(n); };
  used('weight', S.lb, 'lb', 'kg'); used('height', S.inches, 'ft', 'inch', 'cm'); used('sole length', S.bsl, 'bsl'); used('skis', S.len, 'len'); used('bindings', S.max, 'min', 'max'); return out;
}
function render() {
  R = DIN.calc(S); const z = R.ok ? fmt(R.z) : '–', sm = samples(), bslSample = R.ok && !S.mine.bsl;
  $('bigZ').textContent = z; $('miniZ').textContent = z;
  $('zNote').textContent = R.ok ? 'Toe and heel, both skis' : R.why;
  $('zSub').textContent = R.ok ? (bslSample ? `Based on a sample ${S.bsl} mm sole. Read yours off the boot.` : `${TYPES[S.type]}, ${S.bsl} mm sole`) : 'No number until this is filled in';
  $('lede').textContent = sm.length ? `Showing sample ${sm.join(', ').replace(/, ([^,]*)$/, ' and $1')}. Swap in yours below.` : 'Set from your body, your skiing and your boots.';
  $('dial').firstChild.style.transform = `translateX(${-((R.ok ? R.z : 0) * 2 * G + 1)}px)`;
  $('dialCap').textContent = R.ok ? `Line your binding’s marker up with ${z}` : 'Your binding’s scale will line up here';
  drawSki(); drawLookup();
  const names = [['Skis', gearName('ski')], ['Boots', gearName('boot')]].filter(n => n[1]);
  $('gearNames').hidden = !names.length; $('gearNames').innerHTML = names.map(n => `<span><b>${n[0]}</b> ${esc(n[1])}</span>`).join('');
  const c = checks(), W = { ok: 'Good', look: 'Take a look', stop: 'Don’t ski it' };
  $('checks').innerHTML = c.map(([l, t, d]) => `<li class="${l}"><em>${W[l]}</em><b>${t}</b><span>${esc(d)}</span></li>`).join('') || '<li>Fill in your boots, skis and bindings to check they fit together.</li>';
  const row = i => i === undefined ? '–' : DIN.ROWS[i].code;
  $('chain').innerHTML = [
    ['Body', row(R.base), R.base === undefined ? 'Needs weight and height' : R.byWeight === R.byHeight ? 'Weight and height agree' : `The lower of ${row(R.byWeight)} (weight) and ${row(R.byHeight)} (height)`],
    ['How you ski', row(R.typed), S.type ? (R.typed === R.base ? `${TYPES[S.type]}: no change` : `${TYPES[S.type]}: up ${R.typed - R.base} code${R.typed - R.base > 1 ? 's' : ''}`) : 'Pick a level'],
    ['Age', row(R.final), S.age ? (S.age === 'mid' ? '10 to 49: no change' : R.final === R.typed ? 'Already the lowest code' : 'Back one code') : 'Pick an age group'],
    ['Boot sole', z, R.band === undefined ? 'Needs sole length' : `${DIN.BANDS[R.band][0]} mm column`]
  ].map(s => `<li><span>${s[0]}</span><strong>${s[1]}</strong><span>${s[2]}</span></li>`).join('');
  $('byType').innerHTML = bars([1, 2, 3].map(t => [TYPES[t], at({ type: t }).z, S.type === t]));
  $('byBoot').innerHTML = R.final === undefined ? '' : bars(DIN.BANDS.map((b, i) => [b[0] + (i ? '' : ' mm'), DIN.ROWS[R.final].z[i], R.band === i]).filter(b => b[1] || b[2]));
  $('chart').innerHTML = `<tr><th>Code</th><th>Weight, lb</th><th>Height</th>${DIN.BANDS.map((b, i) => `<th>${b[0]}${i ? '' : ' mm'}</th>`).join('')}</tr>` + DIN.ROWS.map((r, i) => `<tr class="${i === R.final ? 'on' : ''}"><th>${r.code}</th><td>${r.w || '–'}</td><td>${r.h || '–'}</td>${r.z.map((v, j) => `<td class="${i === R.final && j === R.band ? 'on' : ''}">${v ?? ''}</td>`).join('')}</tr>`).join('');
  drawReads(); drawSteps();
  save();
}
const READS = [['lt', 'Left ski, toe'], ['lh', 'Left ski, heel'], ['rt', 'Right ski, toe'], ['rh', 'Right ski, heel']];
$('reads').innerHTML = READS.map(([k, n]) => `<div class="fld"><label class="lab" for="n-${k}">${n}</label><input type="number" step="any" min="0" max="20" inputmode="decimal" id="n-${k}" data-n="${k}"><p id="o-${k}"></p></div>`).join('');
function drawReads() {
  READS.forEach(([k]) => { const v = S.now[k], d = R.ok && has(v) ? R.z - v : null, out = has(S.max) && R.ok && (R.z > S.max || R.z < S.min);
    $('o-' + k).textContent = !has(v) ? '' : !R.ok ? 'Finish your setup for a target.' : out ? `Your target of ${fmt(R.z)} is off this binding’s scale. Don’t turn it.` : Math.abs(d) < .13 ? 'Set. Leave it.' : `Turn ${d > 0 ? 'up' : 'down'} ${+Math.abs(d).toFixed(2)} to reach ${fmt(R.z)}.`; });
}
function drawSteps() {
  const z = R.ok ? fmt(R.z) : 'your number';
  const list = [['Clean up', 'Wipe grit off soles and bindings. Stop here if a sole is badly worn or anything is cracked.'],
    ['Click the boot in and check heel pressure', 'Find the forward-pressure mark by the heel track. It should sit where your binding’s manual shows. If not, take the boot out, move the heel, and check again.'],
    ['Check the toe gap', 'If your toe height adjusts, a strip of paper under the boot toe should slide out with light drag and not tear.'],
    [`Turn both toe screws to ${z}`, 'Look at the scale straight on. Turn slowly and never past the last number.'],
    [`Turn both heel screws to ${z}`, 'Same number as the toe.'],
    ['Click in and out three times', 'The brakes should snap down each time. Then recheck heel pressure and all four numbers.'],
    ['Book a torque test', R.ok ? `Bring boots and skis. Your chart row (${R.code}) calls for about ${DIN.ROWS[R.final].nm[0]} Nm in twist and ${DIN.ROWS[R.final].nm[1]} Nm in forward lean.` : 'A shop can do it with your boots and skis.']];
  $('steps').innerHTML = list.map((s, i) => `<li><label><input type="checkbox" id="step-${i}" data-s="${i}" ${S.steps[i] ? 'checked' : ''}><span><b>${s[0]}</b><span>${s[1]}</span></span></label></li>`).join('');
}

/* ---------- tricks ---------- */
const TR = [['pop', 'Straight air', [], 'Pop from both feet, land soft with hands forward.'], ['switch', 'Ride switch', [], 'Look over one shoulder. Learn both sides.'],
  ['180', '180', ['pop', 'switch'], 'Turn your head first. Land switch and keep looking uphill.'], ['box', '50-50 box', ['pop'], 'Flat skis, straight line, eyes on the end.'],
  ['slide', 'Sideways rail slide', ['box'], 'Feet wide, weight centred, skis flat. No edges.'], ['360', '360', ['180'], 'Set the spin at the lip. Spot the landing past halfway.'],
  ['swout', 'Slide, switch out', ['slide', 'switch'], 'Turn your head to the tail side as the rail ends.'], ['270out', '270 off a rail', ['swout', '360'], 'Wind your shoulders against the slide, then let go at the end.'],
  ['270on', '270 onto a rail', ['slide', '360'], 'Start on a low, wide box. See the rail before your feet land.'], ['540', '540', ['360'], 'Same takeoff as a 360, tighter tuck. You land switch.']];
const T = Object.fromEntries(TR.map(t => [t[0], t]));
$('goal').innerHTML = TR.map(t => `<option value="${t[0]}">${t[1]}</option>`).join('');
const path = (k, s = new Set) => { T[k][2].forEach(p => path(p, s)); s.add(k); return s; };
function drawTricks() {
  $('goal').value = S.goal; const need = path(S.goal), done = k => S.tricks[k] === 2, n = TR.find(t => need.has(t[0]) && !done(t[0]) && t[2].every(done));
  $('next').textContent = n ? `Next up: ${n[1]}. Move on when you land it most tries, on a feature that feels easy.` : `${T[S.goal][1]} landed. Pick a new goal.`;
  $('ladder').innerHTML = TR.map(t => `<li class="${n === t ? 'now' : need.has(t[0]) ? '' : 'off'}"><strong>${t[1]}</strong><span>${t[3]}</span><div class="seg" role="group" aria-label="${t[1]}">${['Not yet', 'Learning', 'Landed'].map((l, i) => `<button type="button" id="t-${t[0]}-${i}" data-k="${t[0]}" data-v="${i}" aria-pressed="${(S.tricks[t[0]] || 0) === i}">${l}</button>`).join('')}</div></li>`).join('');
}

/* ---------- photos ---------- */
const SHOTS = [
  { id: 'mount', t: 'Whole ski, from above', d: 'Lay the ski flat with tip on the left. Click a boot in. Stand over the middle and hold the phone level.', w: 800, h: 460,
    art: `<rect width="800" height="460" fill="#dfe8ff"/><g transform="translate(0 80)"><path d="M40 150C50 105 90 106 150 108L400 122L650 110C720 106 750 108 760 150C750 192 720 194 650 190L400 178L150 192C90 194 50 195 40 150Z" fill="#fff" stroke="#101a3c" stroke-width="4"/><rect x="330" y="125" width="150" height="50" rx="22" fill="#5f78c9"/></g>`,
    pts: [['Tip', .05, .5], ['Tail', .95, .5], ['Mid-sole mark on boot', .52, .5]], go: p => has(S.len) ? DIN.mountFromPoints(p[0], p[1], p[2], S.len) : null, key: 'mount', say: v => v === null ? 'Add your ski length first.' : `Boot is ${sign(v)}` },
  { id: 'waist', t: 'Width under your foot', d: 'Lay a bank card face down across the narrowest part, long side across the ski. Shoot straight down.', w: 800, h: 460,
    art: `<rect width="800" height="460" fill="#dfe8ff"/><path d="M225 0Q265 230 225 460H575Q535 230 575 0Z" fill="#fff" stroke="#101a3c" stroke-width="4"/><rect x="235" y="120" width="330" height="205" rx="14" fill="#ff5a2b"/><path d="M235 160H565" stroke="#101a3c" stroke-width="26"/>`,
    pts: [['Card left', .294, .4], ['Card right', .706, .4], ['Ski left edge', .306, .8], ['Ski right edge', .694, .8]], go: p => DIN.widthFromCard(p[0], p[1], p[2], p[3]), key: 'waist', say: v => v === null ? '' : `About ${v} mm underfoot` },
  { id: 'sole', t: 'Boot sole length', d: 'Shoot the side of the heel, close and square. Look for three digits followed by mm.', w: 800, h: 400,
    art: `<rect width="800" height="400" fill="#dfe8ff"/><path d="M170 0L190 210Q160 250 165 330H800V190Q640 180 560 0Z" fill="#5f78c9"/><path d="M165 330H800V370H165Z" fill="#101a3c"/><rect x="220" y="235" width="190" height="66" rx="8" fill="#fff"/><text x="315" y="281" font-size="38" font-weight="700" text-anchor="middle" fill="#101a3c" font-family="Saira,sans-serif">315 mm</text>`, read: 'bsl', lab: 'Sole length, mm' },
  { id: 'scale', t: 'Binding scale', d: 'Look straight down at the window by the screw. An angle can shift the reading by half a number.', w: 800, h: 400,
    art: `<rect width="800" height="400" fill="#dfe8ff"/><rect x="110" y="70" width="580" height="260" rx="40" fill="#101a3c"/><rect x="230" y="135" width="340" height="130" rx="12" fill="#fff"/>${[6, 7, 8, 9, 10].map((n, i) => `<path d="M${270 + i * 65} 135v34" stroke="#101a3c" stroke-width="5"/><text x="${270 + i * 65}" y="225" font-size="40" font-weight="700" text-anchor="middle" fill="#101a3c" font-family="Saira,sans-serif">${n}</text>`).join('')}<path d="M432 135v130" stroke="#ff5a2b" stroke-width="7"/>`, read: 'max', lab: 'Highest number on it' }];
$('shots').innerHTML = SHOTS.map(s => `<article class="shot" id="shot-${s.id}"><h3>${s.t}</h3><p>${s.d}</p><div class="stage"></div><div class="row"><span class="pick"><span>Add photo</span><input type="file" accept="image/*" id="file-${s.id}" aria-label="Add photo: ${s.t}"></span>${s.read ? `<label>${s.lab} <input type="number" step="any" id="read-${s.id}"></label>` : `<b id="val-${s.id}" role="status"></b><button type="button" id="use-${s.id}" hidden>Use this</button>`}</div><p class="note" id="msg-${s.id}" role="status"></p></article>`).join('');
SHOTS.forEach(s => {
  const el = $('shot-' + s.id), stage = el.querySelector('.stage'); let url, W = s.w, H = s.h, P = [], live = false;
  const show = () => {
    const r = W / 42;
    stage.innerHTML = `<svg viewBox="0 0 ${W} ${H}">${live ? `<image width="${W}" height="${H}" href="${url}"/>` : s.art}${live && s.pts ? s.pts.map((p, i) => `<g><circle id="pt-${s.id}-${i}" data-i="${i}" tabindex="0" role="button" aria-label="${p[0]}. Arrow keys move it" r="${r * 1.5}" fill="#ff5a2b55" stroke="#fff" stroke-width="${r * .22}"/><circle r="${r * .22}" fill="#fff" pointer-events="none"/><text font-size="${r * 1.15}" font-weight="600" fill="#fff" stroke="#101a3c" stroke-width="${r * .28}" paint-order="stroke" text-anchor="middle" font-family="sans-serif">${p[0]}</text></g>`).join('') : ''}</svg>`;
    if (live && s.pts) place();
  };
  const place = () => {
    stage.querySelectorAll('g').forEach((g, i) => { if (!P[i]) return; const p = P[i], r = W / 42; [...g.children].forEach((c, j) => { if (j < 2) { c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); } else { c.setAttribute('x', Math.min(W * .84, Math.max(W * .16, p.x))); c.setAttribute('y', p.y < r * 4 ? p.y + r * 3 : p.y - r * 2); } }); });
    const v = s.go(P); $('val-' + s.id).textContent = s.say(v); $('use-' + s.id).hidden = v === null; return v;
  };
  show(); s.refresh = () => live && s.pts && place();
  $('file-' + s.id).addEventListener('change', e => {
    const f = e.target.files[0]; if (!f) return; const u = URL.createObjectURL(f), im = new Image;
    im.onload = () => { if (url) URL.revokeObjectURL(url); url = u; W = im.naturalWidth; H = im.naturalHeight; live = true; if (s.pts) P = s.pts.map(p => ({ x: p[1] * W, y: p[2] * H })); show(); el.querySelector('.pick span').textContent = 'Retake';
      $('msg-' + s.id).textContent = s.pts ? 'Drag each dot to its spot. Good to within a few mm if the phone was level, so confirm with a tape.' : 'Type in what you can read.'; };
    im.onerror = () => { URL.revokeObjectURL(u); $('msg-' + s.id).textContent = 'This browser can’t open that photo. Try a JPEG or PNG.'; };
    im.src = u; e.target.value = '';
  });
  if (s.pts) {
    let drag = null; const lim = (v, m) => Math.max(0, Math.min(m, v));
    stage.addEventListener('pointerdown', e => { const i = e.target.dataset?.i; if (i === undefined) return; drag = +i; e.target.setPointerCapture(e.pointerId); e.preventDefault(); e.target.focus({ preventScroll: true }); });
    stage.addEventListener('pointermove', e => { if (drag === null) return; const b = stage.firstChild.getBoundingClientRect(); P[drag] = { x: lim((e.clientX - b.left) / b.width * W, W), y: lim((e.clientY - b.top) / b.height * H, H) }; place(); });
    ['pointerup', 'pointercancel'].forEach(n => stage.addEventListener(n, () => drag = null));
    stage.addEventListener('keydown', e => { const i = e.target.dataset?.i, d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (i === undefined || !d) return; e.preventDefault(); const q = W / (e.shiftKey ? 80 : 400); P[i] = { x: lim(P[i].x + d[0] * q, W), y: lim(P[i].y + d[1] * q, H) }; place(); });
    $('use-' + s.id).addEventListener('click', () => { const v = place(); if (v === null) return; S[s.key] = v; S.mine[s.key] = 1; drawForm(); render(); $('msg-' + s.id).textContent = 'Added to your setup.'; });
  } else $('read-' + s.id).addEventListener('input', e => { S[s.read] = nval(e.target); S.mine[s.read] = 1; drawForm(); render(); });
});

/* ---------- events and saving ---------- */
let hot = null;
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} }
$('form').addEventListener('submit', e => e.preventDefault());
$('form').addEventListener('input', e => { const t = e.target; if (t.type === 'radio') put(t.name, t.name === 'type' ? +t.value : t.value); else if (t.dataset.k) put(t.dataset.k, nval(t)); else if (t.dataset.s) S[t.dataset.s] = t.value; if (t.dataset.c) openList(t); if (t.dataset.c === 'find') return; render(); SHOTS.forEach(s => s.refresh()); });
$('form').addEventListener('focusin', e => { if (e.target.dataset.c) openList(e.target, true); else closeList(); });
$('form').addEventListener('focusout', e => { if (open && !e.relatedTarget?.closest?.('.combo')) closeList(); });
$('form').addEventListener('mousedown', e => { if (e.target.closest('[role=listbox]')) e.preventDefault(); });
$('form').addEventListener('click', e => { const li = e.target.closest('[role=option]'); if (li) choose(+li.dataset.i); else if (e.target.dataset.c && !open) openList(e.target, true); });
$('form').addEventListener('keydown', e => {
  const el = e.target; if (!el.dataset.c) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!open) openList(el, true); moveTo(e.key === 'ArrowDown' ? open.at + 1 : open.at < 0 ? -1 : open.at - 1); }
  else if (e.key === 'Enter') { e.preventDefault(); if (open?.items.length && (open.at >= 0 || (el.dataset.c === 'find' && el.value.trim()))) choose(Math.max(0, open.at)); else closeList(); }
  else if (e.key === 'Escape' && open) { e.preventDefault(); closeList(); }
});
const goTab = e => { const b = e.target.closest('[data-t]'); if (!b) return; const next = b.closest('form'); S.tab = b.dataset.t; drawForm(); save(); $('tab-' + S.tab).focus({ preventScroll: true }); if (next) $('gear').scrollIntoView(); };
$('tabs').addEventListener('click', goTab); $('form').addEventListener('click', goTab);
$('tabs').addEventListener('keydown', e => { const k = Object.keys(TABS), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; S.tab = k[(k.indexOf(S.tab) + d + k.length) % k.length]; drawForm(); save(); $('tab-' + S.tab).focus(); });
$('units').addEventListener('click', e => { if (e.target.dataset.u) { S.units = e.target.dataset.u; drawForm(); save(); } });
let undo = null, undoT;
$('fresh').addEventListener('click', () => { const b = $('fresh'); if (undo) { clearTimeout(undoT); S = undo; undo = null; b.textContent = 'Start fresh'; } else { clearTimeout(undoT); undo = S; S = structuredClone({ ...EMPTY, units: S.units }); b.textContent = 'Undo'; undoT = setTimeout(() => { undo = null; b.textContent = 'Start fresh'; }, 12000); } all(); });
$('reads').addEventListener('input', e => { S.now[e.target.dataset.n] = nval(e.target); drawReads(); save(); });
$('steps').addEventListener('change', e => { S.steps[e.target.dataset.s] = e.target.checked; save(); });
$('goal').addEventListener('change', e => { S.goal = e.target.value; drawTricks(); save(); });
$('ladder').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.tricks[b.dataset.k] = +b.dataset.v; drawTricks(); $(b.id).focus({ preventScroll: true }); save(); });
$('copy').addEventListener('click', async () => {
  const text = [`DIN: ${R.ok ? fmt(R.z) : 'not set'} (toe and heel)`, `Skier: ${S.lb ? Math.round(S.lb) + ' lb' : '?'}, ${S.inches ? Math.round(S.inches * 2.54) + ' cm' : '?'}, ${TYPES[S.type] || '?'}, code ${R.code || '?'}`, ...(R.ok ? [`Torque test target: ${DIN.ROWS[R.final].nm.join(' Nm twist, ')} Nm forward lean`] : []), ...(gearName('boot') ? [`Boots: ${gearName('boot')}`] : []), `Boot sole: ${S.bsl || '?'} mm, ${S.sole || '?'}`, `Skis: ${gearName('ski') ? gearName('ski') + ', ' : ''}${S.len || '?'} cm, ${S.tip || '?'}/${S.waist || '?'}/${S.tail || '?'}, mount ${S.mount ?? '?'} cm`, `Binding: ${S.min ?? '?'}–${S.max ?? '?'}, ${S.brake || '?'} mm brake`, ...(samples().length ? [`Still sample values: ${samples().join(', ')}`] : [])].join('\n');
  try { await navigator.clipboard.writeText(text); $('copied').textContent = 'Copied'; } catch { $('copied').textContent = 'Copy was blocked by the browser'; }
});
function all() { READS.forEach(([k]) => $('n-' + k).value = S.now[k] ?? ''); drawForm(); render(); drawTricks(); }
function load(o) { if (o && typeof o === 'object') { S = { ...structuredClone(SAMPLE), ...o }; if (!TABS[S.tab]) S.tab = 'you'; if (!T[S.goal]) S.goal = '540'; } }
try { load(JSON.parse(localStorage.getItem(KEY))); } catch {}
all();
hot = window.claude?.hot; hot?.snapshot?.(() => S); hot?.ready?.(d => { if (d && d.type !== undefined) { load(d); all(); } });
}
