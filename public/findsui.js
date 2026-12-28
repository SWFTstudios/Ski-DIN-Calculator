/* What finds.js says on screen: how many pom-poms you have, a word when you break through something, a card when you find something hidden,
   and the list of what is hidden where, in the pause menu. The pictures come from the lodge sheet. */
import { TRUNKS, RARE, PAIRS, LONE, mittens, pairs } from './finds.js';
const svg = (body, name = '') => `<svg viewBox="0 0 24 24" ${name ? `role="img" aria-label="${name}"` : 'aria-hidden="true"'}>${body}</svg>`;
// Drawn for the game by the thread that makes its artwork. One place, so they are easy to swap.
export const ICON = {
  pom: svg('<g fill="currentColor"><circle cx="12" cy="12" r="8"/><circle cx="19.6" cy="12" r="2.9"/><circle cx="18.39" cy="16.11" r="2.9"/><circle cx="15.16" cy="18.91" r="2.9"/><circle cx="10.92" cy="19.52" r="2.9"/><circle cx="7.02" cy="17.74" r="2.9"/><circle cx="4.71" cy="14.14" r="2.9"/><circle cx="4.71" cy="9.86" r="2.9"/><circle cx="7.02" cy="6.26" r="2.9"/><circle cx="10.92" cy="4.48" r="2.9"/><circle cx="15.16" cy="5.09" r="2.9"/><circle cx="18.39" cy="7.89" r="2.9"/></g><g fill="none" stroke="#0b0e0f" stroke-width="1.5" stroke-linecap="round"><path d="M7.6 10.2c.6-1.6 1.6-2.5 3-2.9M12.8 12.6c1.1.2 2 .8 2.5 1.7M8.9 15.2c.7.9 1.5 1.3 2.5 1.4"/></g>'),
  mitten: svg('<g fill="currentColor"><path d="M7 16.2C5.2 15 4.3 13.2 4.3 11V7.2a5.2 5.2 0 0 1 10.4 0v2.1l1.3-1.5a2.3 2.3 0 0 1 3.5 3l-3.7 5.4z"/><rect x="6" y="17.6" width="10.6" height="4.4" rx="1.4"/></g>'),
  mittens: svg('<g fill="currentColor"><path d="M3.7 16.5C2.4 15.6 1.6 14.2 1.6 12.5V9.6a3.7 3.7 0 0 1 7.4 0v1.3l.6-.7a1.5 1.5 0 0 1 2.2 2L9.3 16.5z"/><rect x="3" y="17.7" width="6.8" height="3.7" rx="1.1"/><path d="M20.3 13C21.6 12.1 22.4 10.7 22.4 9V6.1a3.7 3.7 0 0 0-7.4 0v1.3l-.6-.7a1.5 1.5 0 0 0-2.2 2l2.5 4.3z"/><rect x="14.2" y="14.2" width="6.8" height="3.7" rx="1.1"/></g>'),
  trunk: svg('<path fill="currentColor" d="M2 10.2V8.5A4.5 4.5 0 0 1 6.5 4h11A4.5 4.5 0 0 1 22 8.5v1.7h-7.2V9.4a.9.9 0 0 0-.9-.9h-3.8a.9.9 0 0 0-.9.9v.8zM2 12h7.2v1.9a2.8 2.8 0 0 0 5.6 0V12H22v6.2a1.8 1.8 0 0 1-1.8 1.8H3.8A1.8 1.8 0 0 1 2 18.2z"/><rect fill="currentColor" x="11" y="10.2" width="2" height="4.4" rx="1"/>')
};
const WORD = { glass: 'Smash!', solar: 'Smash!', target: 'Bullseye!', wafer: 'Crunch!', wall: 'Straight through!', paper: 'Unwrapped!', sale: 'Sold!', closed: 'Not closed!' };
export function makeFindsUI({ host, esc, LODGE, owns, wear, worn }) {
  const el = (tag, id, role) => { const e = document.createElement(tag); e.id = id; e.hidden = true; if (role) e.setAttribute('role', role); host.append(e); return e; };
  const line = el('div', 'pomCount'), word = el('div', 'bigWord'), card = el('div', 'foundCard', 'status'); line.setAttribute('aria-hidden', 'true'); word.setAttribute('aria-hidden', 'true');
  const IDS = Object.keys(LODGE.items), rows = Math.ceil(IDS.length / 8), pic = id => { const i = IDS.indexOf(id); return `<i class="findPic" style="background-image:url(lodge.webp);background-position:${i % 8 / 7 * 100}% ${Math.floor(i / 8) / (rows - 1) * 100}%"></i>`; };
  const slotOf = id => Object.keys(LODGE.SLOTS).find(k => LODGE.SLOTS[k] === LODGE.items[id].slot), timers = {};
  const show = (e, html, ms, cls = '') => { e.className = cls; e.innerHTML = html; e.hidden = false; void e.offsetWidth; e.classList.add('in'); clearTimeout(timers[e.id]); timers[e.id] = setTimeout(() => { e.hidden = true; }, ms); };
  const queue = []; let until = 0;
  function found(f) {
    const g = f.item && LODGE.items[f.item], n = performance.now(); queue.push([`${g ? pic(f.item) : `<i class="findIcon">${f.kind === 'gear' ? ICON.trunk : ICON.mitten}</i>`}<span><b>${esc(g?.name || f.title)}</b>${esc(f.note)}</span>`, g ? 5200 : 3400]);
    const next = () => { const q = queue.shift(); if (!q) return; until = performance.now() + q[1]; show(card, q[0], q[1]); if (queue.length) setTimeout(next, q[1] + 150); }; if (queue.length === 1) setTimeout(next, Math.max(0, until - n));
  }
  return {
    // Called with what happened since the last picture, and how many poms you have this run.
    cheer(list, total) {
      let popped = false;
      for (const e of list) {
        if (e.kind === 'pom' || e.kind === 'string') popped = true;
        if (e.kind === 'string') show(word, 'Full string!', 900, 'small'); else if (e.kind === 'smash') show(word, WORD[e.o.kind] || 'Smash!', 1000); else if (e.kind === 'ring') show(word, e.n > 1 ? `Ring ×${e.n}` : 'Ring!', 800, 'small');
        else if (e.kind === 'found') found(e.f);
      }
      if (popped) { if (line.hidden) show(line, ICON.pom + '<b></b>', 3500); else { clearTimeout(timers.pomCount); timers.pomCount = setTimeout(() => { line.hidden = true; }, 3500); line.classList.remove('hit'); void line.offsetWidth; line.classList.add('hit'); } line.lastChild.textContent = total; }
    },
    clear() { line.hidden = word.hidden = card.hidden = true; queue.length = 0; until = 0; },
    menu: {
      title: 'Hidden things', note: () => { const n = Object.values(TRUNKS).filter(id => owns('gear:' + id)).length; const r = Object.values(RARE).filter(id => owns('gear:' + id)).length; return n || r || mittens() ? `${n} of ${Object.keys(TRUNKS).length} trunks, ${r} of ${Object.keys(RARE).length} golden ones` : 'Mittens and gear to find'; },
      html() {
        const gear = Object.keys(LODGE.items).filter(id => Object.values(TRUNKS).concat('flannel', 'northern').includes(id)), rare = Object.keys(LODGE.items).filter(id => LODGE.items[id].rare), n = mittens(), done = pairs();
        const tile = (id, say) => { const g = LODGE.items[id], mine = owns('gear:' + id), on = worn(slotOf(id)) === id; return `<li class="${mine ? 'mine' : ''}">${mine ? pic(id) : `<i class="findIcon">${say ? ICON.mittens : ICON.trunk}</i>`}<span><b>${mine ? esc(g.name) : say ? 'A pair of mittens' : LODGE.items[id].rare ? 'A golden trunk' : 'A gear trunk'}</b>${esc(mine ? say ? 'You found both' : g.how.replace('Hidden', 'Found') : say || g.how)}</span>${mine ? `<button data-wear="${id}" aria-pressed="${on}">${on ? 'Wearing' : 'Wear'}</button>` : ''}</li>`; };
        return `<p>There is one trunk of gear on each mountain and lost mittens beside the trails. None of it is for sale. Look for a glint, and listen for two soft notes as you ride past. They come from the side it is on, and you hear them again when it is right beside you.</p>
          <h3>Gear trunks</h3><ul class="finds">${gear.map(id => tile(id)).join('')}</ul><h3>Rare finds</h3><p>Fourteen mountains also hide one golden trunk, further from the trails. Each clue names the trail to search from.</p><ul class="finds">${rare.map(id => tile(id)).join('')}<li class="${owns(LONE.id) ? 'mine' : ''}"><i class="findIcon">${ICON.trunk}</i><span><b>${owns(LONE.id) ? LONE.name : 'A golden trunk'}</b>${owns(LONE.id) ? 'It’s yours. Put it on under Gear, My skis' : 'A second one at Breckenridge. What is in it won’t fit in a wardrobe'}</span></li></ul><h3>Lost mittens</h3><p>You have found ${n}. ${done < PAIRS.length ? n % 2 ? 'One more makes a pair.' : 'Every two make a pair to keep.' : 'You have every pair. Each one you bring back now earns $5.'}</p><ul class="finds">${PAIRS.map((id, i) => tile(id, `Find ${(i + 1) * 2} mittens in all`)).join('')}</ul>`;
      },
      wire(box) { box.querySelectorAll('[data-wear]').forEach(b => { b.onclick = () => { const id = b.dataset.wear, slot = slotOf(id), on = worn(slot) === id; wear(slot, on ? '' : id); box.querySelectorAll('[data-wear]').forEach(x => { const y = worn(slotOf(x.dataset.wear)) === x.dataset.wear; x.textContent = y ? 'Wearing' : 'Wear'; x.setAttribute('aria-pressed', y); }); }; }); }
    }
  };
}
