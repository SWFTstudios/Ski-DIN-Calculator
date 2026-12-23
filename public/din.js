/* Release-setting maths. No DOM in here, so it can be tested with `node --test`.
   Chart, torques and the under-48 lb limit checked cell by cell against the LOOK 2022/23
   technical manual (p. 69) and the Marker 2020/21 adjustment chart. */
const DIN = (() => {
  // nm = reference torque in Nm, [twist, forward lean]
  // lb = lowest weight for the row; cm = lowest height for the row (codes A-H share the shortest band)
  // z columns follow BANDS; null = the chart gives no value for that pairing
  const _ = null;
  const BANDS = [['230 or less', 230], ['231–250', 250], ['251–270', 270], ['271–290', 290], ['291–310', 310], ['311–330', 330], ['331–350', 350], ['351 or more', 999]];
  const ROWS = [
    { code: 'A', nm: [8, 29], lb: 22,  w: '22–29',   z: [.75, .75, .75, _, _, _, _, _] },
    { code: 'B', nm: [11, 40], lb: 30,  w: '30–38',   z: [1, 1, .75, .75, _, _, _, _] },
    { code: 'C', nm: [14, 52], lb: 39,  w: '39–47',   z: [1.5, 1.25, 1.25, 1, _, _, _, _] },
    { code: 'D', nm: [17, 64], lb: 48,  w: '48–56',   z: [2, 1.75, 1.5, 1.5, 1.25, _, _, _] },
    { code: 'E', nm: [20, 75], lb: 57,  w: '57–66',   z: [2.5, 2.25, 2, 1.75, 1.5, 1.5, _, _] },
    { code: 'F', nm: [23, 87], lb: 67,  w: '67–78',   z: [3, 2.75, 2.5, 2.25, 2, 1.75, 1.75, _] },
    { code: 'G', nm: [27, 102], lb: 79,  w: '79–91',   z: [_, 3.5, 3, 2.75, 2.5, 2.25, 2, _] },
    { code: 'H', nm: [31, 120], lb: 92,  w: '92–107',  cm: 0,   h: '4′10″ or less', z: [_, _, 3.5, 3, 3, 2.75, 2.5, _] },
    { code: 'I', nm: [37, 141], lb: 108, w: '108–125', cm: 149, h: '4′11″–5′1″',    z: [_, _, 4.5, 4, 3.5, 3.5, 3, _] },
    { code: 'J', nm: [43, 165], lb: 126, w: '126–147', cm: 157.4, h: '5′2″–5′5″',     z: [_, _, 5.5, 5, 4.5, 4, 3.5, 3] },
    { code: 'K', nm: [50, 194], lb: 148, w: '148–174', cm: 167, h: '5′6″–5′10″',    z: [_, _, 6.5, 6, 5.5, 5, 4.5, 4] },
    { code: 'L', nm: [58, 229], lb: 175, w: '175–209', cm: 179, h: '5′11″–6′4″',    z: [_, _, 7.5, 7, 6.5, 6, 5.5, 5] },
    { code: 'M', nm: [67, 271], lb: 210, w: '210 or more', cm: 195, h: '6′5″ or more', z: [_, _, _, 8.5, 8, 7, 6.5, 6] },
    { code: 'N', nm: [78, 320], z: [_, _, _, 10, 9.5, 8.5, 8, 7.5] },
    { code: 'O', nm: [91, 380], z: [_, _, _, 11.5, 11, 10, 9.5, 9] }
  ];
  const TYPE_SHIFT = { 1: 0, 2: 1, 3: 2 };
  const last = f => ROWS.reduce((a, r, i) => (f(r) ? i : a), -1);
  const bandOf = mm => BANDS.findIndex(b => mm <= b[1]);

  function calc({ lb, inches, age, type, bsl }) {
    const no = why => ({ ok: false, why });
    if (!(lb > 0)) return no('Add your weight');
    if (!(inches > 0)) return no('Add your height');
    if (lb < 22) return no('Below the chart’s lightest weight');
    if (lb > 500 || inches < 30 || inches > 90) return no('Check weight and height');
    if (!(type in TYPE_SHIFT)) return no('Pick how you ski');
    if (!['kid', 'mid', 'fifty'].includes(age)) return no('Pick your age group');
    const cm = inches * 2.54;
    const byWeight = last(r => r.lb <= Math.round(lb));
    const byHeight = last(r => r.cm !== undefined && r.cm <= cm);
    const base = Math.min(byWeight, byHeight);          // the lower row always wins
    const shift = Math.round(lb) < 48 ? Math.min(1, TYPE_SHIFT[type]) : TYPE_SHIFT[type]; // small kids: one row at most
    const typed = base === 0 ? 0 : base + shift;        // code A is never corrected
    const final = Math.max(0, typed - (age === 'mid' ? 0 : 1));
    const out = { byWeight, byHeight, base, typed, final, code: ROWS[final].code };
    if (!(bsl > 0)) return { ...no('Add your boot sole length'), ...out };
    if (bsl < 180 || bsl > 400) return { ...no('Sole length should be about 200–380 mm'), ...out };
    const band = bandOf(Math.round(bsl)), z = ROWS[final].z[band];
    if (z === null) return { ...no('No chart value for this body and boot. See a shop'), ...out, band };
    return { ok: true, ...out, band, z };
  }

  // behind true centre is negative, the way skiers quote it (tip = 0, tail = 1)
  const mountFromPoints = (tip, tail, mid, lengthCm) => {
    const dx = tail.x - tip.x, dy = tail.y - tip.y, d = dx * dx + dy * dy;
    if (!d || !(lengthCm > 0)) return null;
    const t = ((mid.x - tip.x) * dx + (mid.y - tip.y) * dy) / d;
    return Math.round((0.5 - t) * lengthCm * 2) / 2;
  };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const widthFromCard = (c1, c2, a, b) => dist(c1, c2) ? Math.round(dist(a, b) / dist(c1, c2) * 85.6) : null;

  return { BANDS, ROWS, calc, bandOf, mountFromPoints, widthFromCard };
})();
if (typeof module !== 'undefined') module.exports = DIN;
