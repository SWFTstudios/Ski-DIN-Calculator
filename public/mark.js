/* The SWFT SNOW mark on free films: small and see-through in a corner, a new corner at each cut, and a card at the end. */
const MARK = (() => {
  const LETTERS = ["M10,0 54,0 54,16 19,16 19,26 44,26 54,36 54,62 44,72 0,72 0,56 35,56 35,46 10,46 0,36 0,10Z","M58,0 76,0 79,43 88,0 104,0 112,43 116,0 134,0 124,72 103,72 96,38 89,72 68,72Z","M138,0 186,0 186,17 158,17 158,29 182,29 182,46 158,46 158,72 138,72Z","M190,0 244,0 244,18 227,18 227,72 207,72 207,18 190,18Z","M276,0 320,0 320,16 285,16 285,26 310,26 320,36 320,62 310,72 266,72 266,56 301,56 301,46 276,46 266,36 266,10Z","M325,0 345,0 364,37 364,0 382,0 382,72 363,72 343,35 343,72 325,72Z","M397,0 434,0 444,10 444,62 434,72 397,72 387,62 387,10ZM407,17 407,55 424,55 424,17Z","M448,0 466,0 469,43 478,0 494,0 502,43 506,0 524,0 514,72 493,72 486,38 479,72 458,72Z"];
  const W = 540, H = 72, END = 1, STAY = 6; let paths = null;
  /* Where it goes: clear of the speed at the bottom left, the trick at the bottom right, and the buttons and words phone apps lay over the
     top and bottom of a tall film. `turn` counts the cuts and every few seconds. */
  function spot(w, h, turn, busyTop) {
    const u = Math.min(w, h) / 100, wide = 22 * u, high = wide * H / W, top = Math.max(6 * u, h > w * 1.4 ? h * .12 : 0, busyTop ? 20 * u : 0);
    const [x, y] = [[6 * u, Math.min(h * (h > w * 1.4 ? .55 : .66), h - 24 * u - high)], [w - 6 * u - wide, top], [6 * u, top]][((turn % 3) + 3) % 3];
    return { x, y, w: wide, h: high };
  }
  function word(g, x, y, wide, color) {
    paths ||= LETTERS.map(d => new Path2D(d)); g.save(); g.translate(x, y); g.scale(wide / W, wide / W); g.translate(16, 0); g.transform(1, 0, Math.tan(-12 * Math.PI / 180), 1, 0, 0); g.fillStyle = color; for (const p of paths) g.fill(p); g.restore();
  }
  function draw(g, w, h, { clip = 0, t = 0, look } = {}) {
    const s = spot(w, h, clip + Math.floor(t / STAY), look === 'vhs' || look === 'night');
    g.save(); g.globalAlpha = .62; g.shadowColor = '#0b1830b0'; g.shadowBlur = s.h * .35; word(g, s.x, s.y, s.w, '#fff'); g.restore();
  }
  function card(g, w, h, where = '') {
    const u = Math.min(w, h) / 100, wide = 62 * u, high = wide * H / W;
    g.save(); g.globalAlpha = 1; g.shadowColor = 'transparent'; g.fillStyle = '#14181b'; g.fillRect(0, 0, w, h); word(g, (w - wide) / 2, h / 2 - high * .9, wide, '#fff');
    g.fillStyle = '#c3cbce'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; let size = 4.6 * u; const font = n => `600 ${n}px Archivo, system-ui, sans-serif`; g.font = font(size);
    const long = g.measureText(where).width; if (long > w * .84) g.font = font(size * w * .84 / long); g.fillText(where, w / 2, h / 2 + high * .9); g.restore();
  }
  return { END, spot, draw, card };
})();
if (typeof module !== 'undefined') module.exports = MARK;
