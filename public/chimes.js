/* The bright sounds of the made-up worlds: a pom-pom picked up, a ring, a wall coming down, points landing, and something hidden being found.
   Written for SWFT SNOW and made in code like the rest of sound.js, which hands over its three tools: `tone`, `puff` and `bars`.
   They are all in one key, five notes that sound good in any order, so a fast string of poms is always a tune. On real mountains only the finds are heard, and `points`, which has a sound of its own. */
const FIVE = [0, 2, 4, 7, 9], ROOT = 392; // G
export const note = n => { const o = Math.floor(n / 5); return ROOT * 2 ** ((FIVE[n - o * 5] + 12 * o) / 12); };
// Where in the tune the n-th pom of a string is. It climbs two octaves, then goes round the top, so a long run never gets shrill.
export const climb = n => n < 11 ? n : 7 + [3, 1, 2, 0][(n - 11) % 4];
export function makeChimes({ tone, puff, R = Math.random }) {
  // A small wooden key over a metal cup: a round note, a quick bright knock on top, and a breath of felt.
  const key = (t, hz, g, long = .3, pan = 0) => { tone(t, { hz, gain: .3 * g, fall: long, pan }); tone(t, { hz: Math.min(hz * 3.93, 7200), gain: .07 * g, fall: .05, pan }); tone(t, { hz: hz * 2, gain: .06 * g, fall: long * .6, type: 'triangle', pan }); };
  const dust = (t, g, n = 6, over = .5) => { for (let i = 0; i < n; i++) tone(t + over * i / n + .02 * R(), { hz: note(15 + Math.floor(R() * 8)), gain: .045 * g * (1 - i / n), fall: .09, pan: R() * 1.4 - .7 }); };
  return {
    pom(t, k, x) { key(t, note(climb(x?.row || 0)), .62 * k, .22); puff(t, { sound: 'pink', type: 'bandpass', hz: 1300, gain: .16 * k, fall: .04 }); },
    string(t, k) { [5, 7, 9, 12].forEach((n, i) => key(t + .07 + i * .065, note(n), .7 * k, .34)); dust(t + .32, k); },
    ring(t, k, x) { const up = Math.min(5, (x?.n || 1) - 1); key(t, note(5 + up), .8 * k, .3); key(t + .09, note(8 + up), .8 * k, .5); puff(t, { type: 'bandpass', hz: 1400, end: 4200, gain: .22 * k, rise: .05, fall: .2 }); dust(t + .12, .8 * k, 4, .3); },
    boost(t, k) { puff(t, { type: 'bandpass', hz: 420, end: 3600, q: 1.1, gain: .7 * k, rise: .1, fall: .4 }); tone(t, { hz: 98, end: 392, gain: .26 * k, fall: .28, type: 'triangle' }); },
    /* A trick that counted. Nothing like the pom-poms: a soft low knock, like a glove on a drum, and round plucked notes going up from down low. A bigger trick gets more of them. */
    points(t, k, x) {
      const v = x?.n || 150, n = v < 350 ? 2 : v < 900 ? 3 : 4, pluck = (at, hz, g, long) => { tone(at, { hz, gain: .34 * g, fall: long, type: 'triangle' }); tone(at, { hz: hz / 2, gain: .2 * g, fall: long * .7 }); };
      tone(t, { hz: 150, end: 62, gain: .42 * k, fall: .13 }); puff(t, { sound: 'pink', hz: 700, end: 220, gain: .14 * k, fall: .07 });
      for (let i = 0; i < n; i++) pluck(t + .05 + i * .085, note([-5, -2, 0, 3][i]), .8 * k, i === n - 1 ? .5 : .2);
    },
    bank(t, k, x) { for (let i = 0; i < Math.min(5, 2 + (x?.n || 1) / 6 | 0); i++) key(t + i * .05, note(4 + i), .45 * k, .2); },
    // A wall coming down, on top of the breaking glass in sound.js: a push of air, the pieces landing, and a note that says that was good.
    crash(t, k, x) {
      tone(t, { hz: 120, end: 42, gain: .9 * k, fall: .16 }); puff(t, { sound: 'pink', hz: 2200, end: 260, gain: 1.1 * k, fall: .26 });
      if (['paper', 'sale', 'closed'].includes(x?.kind)) for (let i = 0; i < 5; i++) puff(t + i * .035, { type: 'bandpass', hz: 1700 + 900 * R(), q: .8, gain: .42 * k * (1 - i / 6), fall: .05 }); // torn paper and board
      if (['wafer', 'wall'].includes(x?.kind)) for (let i = 0; i < 9; i++) puff(t + .03 + i * .045 * (1 + R()), { sound: 'crackle', type: 'bandpass', hz: 700 + 1200 * R(), gain: .9 * k * (1 - i / 10), fall: .05 }); // it crumbles
      if (['glass', 'solar', 'target'].includes(x?.kind || 'glass')) for (let i = 0; i < 9; i++) tone(t + .05 + .5 * R() ** 1.4, { hz: 2300 + 3400 * R(), gain: .05 * k, fall: .06, pan: R() * 1.6 - .8 });
      [2, 5, 9].forEach((n, i) => key(t + .1 + i * .04, note(n), .6 * k, .5));
    },
    mitten(t, k) { [4, 3, 7].forEach((n, i) => key(t + i * .13, note(n), .75 * k, .5)); },
    gear(t, k) { [2, 5, 7].forEach((n, i) => key(t + i * .12, note(n), .8 * k, .3)); for (const n of [5, 7, 9, 10]) key(t + .42, note(n), .62 * k, 1); dust(t + .5, k, 10, .9); tone(t + .42, { hz: 98, gain: .3 * k, fall: .5 }); },
    // The button of a walkie-talkie: a short crackle and a chirp when somebody talks, a lower one when they let go.
    radio(t, k, x) { const up = x?.on; for (let i = 0; i < 3; i++) key(t + .018 * i, up ? 1900 + 330 * i : 1500 - 280 * i, .05 * k, .03, 0); },
    // Something hidden is close, on this side of you.
    twinkle(t, k, x) { key(t, note(12), .24 * k, .3, x?.pan || 0); key(t + .11, note(14), .2 * k, .4, x?.pan || 0); }
  };
}
