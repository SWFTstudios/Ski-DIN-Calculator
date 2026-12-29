/* What is new: a few slides everybody sees once, on the way into the game. Also a page of the menu (Learn, What's new).
   For the next update, change ID and the slides. A slide with `needs` only shows once that page of the menu is there.
   `keys` is the line for people with a keyboard. Pictures are 800 by 500, in public/art. */
export const ID = '2026-12-29', KEY = 'steez-news';
export const SLIDES = [
  { pic: '/art/news-patrol.webp', title: 'Watch for ski patrol', line: 'When you ride alone, trails marked red on the map are closed. Stay on one and ski patrol comes after you.', tip: 'Lose them, talk your way out or pay the fine. If you can’t pay, you lose your pass.' },
  { pic: '/art/news-roam.webp', title: 'Ride the whole mountain', line: 'Leave the trail anywhere on nine real mountains. Look for paths in the woods and cabins with roofs you can ride.', tip: 'Want deep snow? Fly to Cloudbreak by helicopter.' },
  { pic: '/art/news-people.webp', title: 'People remember you', line: 'Cut somebody off and they stay mad for a while. Stop to help and you make a friend.', tip: 'Do favors and small jobs at the bottom of the mountain to earn cash.' },
  { pic: '/art/news-hands.webp', title: 'One big button', line: 'The big green button always does the most useful thing near you, like stepping out of your skis or getting food.', tip: 'Hold Throw to aim a snowball. Let go to throw it.',
    keys: { title: 'Use your hands', line: 'Step out of your skis with F, then press J to see what your hands can do: wave, high five, throw a snowball.', tip: 'On a phone, one big green button does the most useful thing near you.' } },
  { pic: '/relief/door-story-card.webp', needs: 'saves', title: 'Save your game', line: 'The game saves by itself on each new day and after each part of the story. You can make your own saves too.', tip: 'Go back to any of them in the menu, under Saved games.' }
];
export const unseen = store => { try { return store.getItem(KEY) !== ID; } catch { return false; } };
export const seen = store => { try { store.setItem(KEY, ID); } catch {} };
/* Only on the way into the game itself. Somebody who followed a link to a friend, a lesson or a trick goes there first and sees this next time. */
export const comesFirst = hash => /^(#ride|#start|)$/.test(hash);
export const slidesFor = (has, keys) => SLIDES.filter(s => !s.needs || has(s.needs)).map(s => keys && s.keys ? { ...s, ...s.keys } : s);

export const deck = (list, esc) => `<div class="newsDeck"><header><p>Update</p><h2>Here’s what to look out for</h2></header>
  <div class="newsRow" tabindex="-1">${list.map((s, i) => `<article aria-label="${i + 1} / ${list.length}"><img src="${s.pic}" alt="" width="800" height="500" decoding="async"><h3>${esc(s.title)}</h3><p>${esc(s.line)}</p><p class="newsTip">${esc(s.tip)}</p></article>`).join('')}</div>
  <footer><button data-news="skip">Skip</button><i aria-hidden="true">${list.map(() => '<b></b>').join('')}</i><button data-news="next" class="main">Next</button></footer></div>`;
/* `end` is the word on the last button, `act` what it does if that is more than closing, and then the other button stays. */
export function wire(root, done, { end = 'Got it', act } = {}) {
  const row = root.querySelector('.newsRow'), dots = [...root.querySelectorAll('footer b')], next = root.querySelector('[data-news=next]'), skip = root.querySelector('[data-news=skip]'), last = row.children.length - 1;
  let at = -1;
  const show = i => { if (i === at) return; at = i; dots.forEach((d, n) => d.classList.toggle('on', n === i)); next.textContent = i === last ? end : 'Next'; skip.style.visibility = i === last && !act ? 'hidden' : ''; [...row.children].forEach((a, n) => { a.inert = n !== i; }); };
  const go = i => { const to = Math.max(0, Math.min(last, i)); row.scrollTo({ left: to * row.clientWidth, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); show(to); };
  let settle; row.addEventListener('scroll', () => { clearTimeout(settle); settle = setTimeout(() => show(Math.round(row.scrollLeft / row.clientWidth)), 90); }, { passive: true });
  next.onclick = () => at === last ? (act || done)() : go(at + 1); skip.onclick = done;
  root.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); go(at + d); } };
  show(0); next.focus({ preventScroll: true });
}
