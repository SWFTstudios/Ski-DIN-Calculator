/* The STEEZ! mark on free films: small and see-through in a corner, a new corner at each cut, and a card at the end. */
const MARK = (() => {
  const LETTERS = ['M1 75H33V87Q33 93 41 93T49 86Q49 80 42 77L15 62Q1 54 1 34Q1 0 43 0Q82 0 82 32V39H50V30Q50 23 42 23T34 30Q34 35 41 39L68 54Q82 62 82 81Q82 115 40 115Q1 115 1 85Z', 'M78 2H160V30H137V113H102V30H78Z', 'M163 2H233V29H197V44H229V70H197V86H233V113H163Z', 'M237 2H307V29H271V44H303V70H271V86H307V113H237Z', 'M311 2H389V26L350 86H389V113H310V89L349 29H311Z', 'M393 2H430L425 78H397ZM395 83H426V113H395Z'];
  const W = 461, H = 119, END = 1, STAY = 6; let paths = null;
  /* Where it goes: clear of the speed at the bottom left, the trick at the bottom right, and the buttons and words phone apps lay over the
     top and bottom of a tall film. `turn` counts the cuts and every few seconds. */
  function spot(w, h, turn, busyTop) {
    const u = Math.min(w, h) / 100, wide = 22 * u, high = wide * H / W, top = Math.max(6 * u, h > w * 1.4 ? h * .12 : 0, busyTop ? 20 * u : 0);
    const [x, y] = [[6 * u, Math.min(h * .66, h - 24 * u - high)], [w - 6 * u - wide, top], [6 * u, top]][((turn % 3) + 3) % 3];
    return { x, y, w: wide, h: high };
  }
  function word(g, x, y, wide, color) {
    paths ||= LETTERS.map(d => new Path2D(d)); g.save(); g.translate(x, y); g.scale(wide / W, wide / W); g.translate(29, 2); g.transform(1, 0, Math.tan(-14 * Math.PI / 180), 1, 0, 0); g.fillStyle = color; for (const p of paths) g.fill(p); g.restore();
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
