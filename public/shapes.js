/* The skis or board someone really rides, as plain numbers: how long and wide it is, its outline, and its camber. No drawing and no page in here.
   `t` runs along it from the tail (-1) through the middle (0) to the nose (1). Lengths are in metres unless a name says otherwise.
   Without a setup everything comes out as the plain twin the game always had, and rides the same (see `feel`). */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const num = v => typeof v === 'number' && Number.isFinite(v);

/* Camber. `arch` lifts the part between two points off the snow until you stand on it. `dip` is a middle that hangs lower than the feet, for a rocker between them.
   `early` is where each end starts to rise for good, [tail, nose], and `rise` how high that brings it by the time the real tip starts.
   `ride` compares it with ordinary camber, which is 1. How much each one counts was chosen for the game; the direction comes from the makers' own guides (docs/setups.md). */
const flatEnds = [1, 1];
export const PROFILES = {
  board: {
    camber: { name: 'Camber', note: 'Arched under your feet. The most pop and grip.', arch: [-.76, .76, .008], early: flatEnds, ride: {} },
    hybridcamber: { name: 'Camber, rocker tips', note: 'Arched under your feet, tips lifted early. Pop without the catching.', arch: [-.56, .56, .006], early: [.56, .56], rise: .011, ride: { pop: .98, hold: .97, butters: 1.05, landing: 1.05, rails: 1.04, quick: 1.04, float: 1.12 } },
    hybridrocker: { name: 'Rocker, camber feet', note: 'Rocker between your feet, camber under them. Loose and playful.', arch: [.2, .76, .004], twice: true, dip: .005, early: [.7, .7], rise: .004, ride: { pop: .95, hold: .94, butters: 1.1, landing: 1.06, rails: 1.05, quick: 1.05, float: 1.14 } },
    flatrocker: { name: 'Flat, rocker tips', note: 'Flat between your feet, tips lifted. Steady on rails.', early: [.48, .48], rise: .012, ride: { pop: .94, hold: .94, butters: 1.08, landing: 1.08, rails: 1.08, quick: 1.04, float: 1.14 } },
    flat: { name: 'Flat', note: 'Flat from end to end. Easy to lock onto a rail.', early: flatEnds, ride: { pop: .94, hold: .96, butters: 1.05, landing: 1.04, rails: 1.06, quick: 1.02, float: 1.04 } },
    rocker: { name: 'Rocker', note: 'Curved up like a banana. Presses easily, floats, grips least.', dip: .006, early: [.22, .22], rise: .02, ride: { pop: .88, hold: .87, butters: 1.15, landing: 1.08, rails: 1.05, quick: 1.08, float: 1.22 } } },
  ski: {
    rockercamber: { name: 'Rocker, camber, rocker', note: 'Camber under your boots, both ends lifted. The usual park and all-mountain ski.', arch: [-.6, .56, .005], early: [.64, .6], rise: .012, ride: { hold: .98, landing: 1.03, quick: 1.03, float: 1.06 } },
    camber: { name: 'Camber', note: 'Arched from end to end. The most grip and snap.', arch: [-.8, .8, .008], early: flatEnds, ride: { pop: 1.03, hold: 1.05, butters: .96, landing: .97, float: .95 } },
    tiprocker: { name: 'Rocker tip, camber', note: 'Only the front lifts early. Easy to start a turn, strong tail.', arch: [-.8, .54, .006], early: [1, .58], rise: .012, ride: { pop: 1.01, hold: 1.01, landing: .99, quick: 1.03, float: 1.03 } },
    flatrocker: { name: 'Flat, rocker ends', note: 'Flat under your boots, both ends lifted. Smears and butters.', early: [.44, .44], rise: .02, ride: { pop: .96, hold: .93, butters: 1.07, landing: 1.05, rails: 1.03, quick: 1.06, float: 1.12 } },
    flat: { name: 'Flat', note: 'Flat from end to end.', early: flatEnds, ride: { pop: .95, hold: .97, butters: 1.03, landing: 1.02, rails: 1.03, quick: 1.02 } },
    rocker: { name: 'Full rocker', note: 'Curved up all the way. Made for deep snow and slashing.', early: [.16, .16], rise: .034, ride: { pop: .9, hold: .86, butters: 1.12, landing: 1.05, quick: 1.1, float: 1.22 } } } };
/* Outlines. `at` is the widest point of each end [tail, nose], `from` where that end starts to round off, `round` how: 2 is a circle, more is blunter, less more pointed.
   `narrow` is how much of its width an end has lost by `from`, `shift` how far the waist sits behind the middle, `kick` how high each end turns up,
   `notch` how deep a swallowtail is cut. `taper` is how many millimetres narrower the tail is when nobody typed it in. */
export const SHAPES = {
  board: {
    twin: { name: 'True twin', note: 'The same both ways. Made for park and switch.' },
    directionaltwin: { name: 'Directional twin', note: 'Twin outline, feet set back a little.', setback: 1 },
    directional: { name: 'Directional', note: 'Longer nose, narrower tail. Likes going forward.', from: [.76, .7], shift: .04, kick: [.055, .085], taper: 5, setback: 2 },
    tapered: { name: 'Tapered', note: 'Big nose, small tail that sinks. For powder and carving.', at: [.68, .66], from: [.8, .62], round: [2, 1.8], shift: .07, kick: [.04, .1], taper: 18, setback: 3 },
    fish: { name: 'Swallowtail', note: 'Short, fat and split at the back. Floats like a surfboard.', at: [.6, .62], from: [.9, .58], round: [3, 1.8], shift: .08, kick: [.02, .11], notch: .13, taper: 20, setback: 4 },
    asym: { name: 'Asymmetric twin', note: 'A deeper curve on your heel edge, because heels turn harder than toes.', asym: .004 },
    race: { name: 'Race and carve', note: 'Narrow and nearly square at the back, so the whole edge bites. Stiff boots, both feet forward.', at: [.93, .84], from: [.95, .85], round: [4, 2], kick: [.018, .06], setback: 1 },
    blunt: { name: 'Blunt twin', note: 'Square ends, so a short board still has a long edge.', from: [.84, .84], round: [3.2, 3.2], kick: [.06, .06] } },
  ski: {
    twin: { name: 'Twin tip', note: 'Both ends turn up. Ride and land backwards.' },
    semitwin: { name: 'Half twin', note: 'A tail turned up a little. Lets go of a turn easily.', from: [.9, .86], round: [2.6, 2], kick: [.045, .115] },
    flattail: { name: 'Flat tail', note: 'A straight tail that holds on to the end of a turn.', at: [.95, .84], from: [.965, .86], round: [4, 2], kick: [.012, .115] },
    taperedtips: { name: 'Tapered tips', note: 'Widest points moved in, so soft snow can’t hook the ends.', at: [.68, .66], from: [.8, .78], round: [1.8, 1.8], narrow: [.14, .16] },
    swallow: { name: 'Swallowtail', note: 'A split tail that sinks, so the tips float.', at: [.7, .7], from: [.94, .8], round: [3, 1.8], narrow: [.06, .12], kick: [.03, .13], notch: .1, taper: 10 },
    pintail: { name: 'Pintail', note: 'Wide nose, thin tail that sinks. For powder.', at: [.62, .7], from: [.86, .8], round: [1.9, 1.8], narrow: [.24, .1], kick: [.05, .125], taper: 14 },
    mono: { name: 'Mono board', note: 'One wide board with both boots side by side, facing forward.', at: [.88, .82], from: [.93, .82], round: [3.4, 1.9], kick: [.03, .12], rare: true } } };
/* The mono board, the rare one. Its sizes are fixed (they are those of a real one), its flex is yours to set. */
export const MONO = { profile: 'flatrocker', shape: 'mono', len: 182, nose: 235, waist: 188, tail: 195, radius: 24, stiff: 6, mount: -6 }, MONO_ID = 'mono', APART = .078; // m from the middle of the board to each boot
/* Somewhere to start: what people ride for each kind of day. Widths, lengths and sidecuts are those of real ones (docs/setups.md). `by` is how much longer than usual. */
export const STYLES = {
  ski: { park: { name: 'Park', profile: 'rockercamber', shape: 'twin', nose: 116, waist: 88, tail: 110, stiff: 4, mount: -1, by: 0 }, carve: { name: 'Carving', profile: 'camber', shape: 'flattail', nose: 124, waist: 72, tail: 106, radius: 14, stiff: 7, mount: -10, by: -2 },
    slalom: { name: 'Slalom', profile: 'camber', shape: 'flattail', nose: 118, waist: 66, tail: 104, radius: 13, stiff: 9, mount: -11, len: 165 }, giant: { name: 'Giant slalom', profile: 'camber', shape: 'flattail', nose: 100, waist: 65, tail: 84, radius: 30, stiff: 10, mount: -12, len: 193 },
    touring: { name: 'Backcountry', profile: 'rockercamber', shape: 'semitwin', nose: 132, waist: 104, tail: 122, radius: 20, stiff: 6, mount: -8, by: 4 }, powder: { name: 'Deep powder', profile: 'rocker', shape: 'taperedtips', nose: 146, waist: 122, tail: 134, radius: 24, stiff: 5, mount: -6, by: 8 } },
  board: { park: { name: 'Park', profile: 'hybridcamber', shape: 'twin', nose: 293, waist: 250, tail: 293, stiff: 4, front: 15, back: -15, by: -2 }, carve: { name: 'Carving', profile: 'camber', shape: 'directional', nose: 300, waist: 256, tail: 296, radius: 9, stiff: 7, front: 27, back: 9, by: 4 },
    slalom: { name: 'Slalom', profile: 'camber', shape: 'race', nose: 235, waist: 195, tail: 230, radius: 10, stiff: 9, front: 60, back: 57, len: 163 }, giant: { name: 'Giant slalom', profile: 'camber', shape: 'race', nose: 232, waist: 190, tail: 224, radius: 14, stiff: 10, front: 62, back: 59, len: 180 },
    touring: { name: 'Backcountry', profile: 'hybridcamber', shape: 'directional', nose: 305, waist: 258, tail: 295, stiff: 6, front: 18, back: -6, by: 5 }, surf: { name: 'Long surf board', profile: 'hybridcamber', shape: 'tapered', nose: 325, waist: 266, tail: 295, radius: 10, stiff: 6, front: 21, back: 3, setback: 5, by: 26 } } };
/* How people set their bindings for where and how they ride: angles, feet apart against the usual (cm), and set back. Sources: docs/setup-sources.md. */
export const STANCES = {
  first: { name: 'First days', front: 15, back: 0, wider: 0, note: 'Front foot open, back foot straight across. Easy on the knees while you learn.' },
  park: { name: 'Park', front: 15, back: -15, wider: 2, note: 'Duck. Both feet turned out the same, so riding switch feels the same. A little wider, for landings.' },
  all: { name: 'All over', front: 18, back: -6, wider: 0, note: 'A little forward, a little duck. For a day with a bit of everything.' },
  powder: { name: 'Powder', front: 21, back: 3, wider: -2, setback: 2.5, note: 'Both feet a little forward, closer together and set back, so the nose floats.' },
  carve: { name: 'Carving', front: 27, back: 9, wider: -1, note: 'Both feet forward. Your knees and hips face down the hill, and you can lean far into a turn.' },
  race: { name: 'Racing', front: 60, back: 57, wider: -5, note: 'Both feet almost along the board, in hard boots on a narrow board.' } };
// `tall` in metres. Someone of 1.75 m stands about 52 cm wide.
export function stanced(id, tall = 1.75) { const { name, note, wider, ...o } = STANCES[id]; return { ...o, setback: o.setback || 0, stance: clamp(Math.round(tall * 29.7 + wider), ...LIMITS.board.stance) }; }
export const stanceOf = o => Object.keys(STANCES).find(k => STANCES[k].front === (o?.front ?? DEFAULT.board.front) && STANCES[k].back === (o?.back ?? DEFAULT.board.back)) || '';
export function styled(kind, id, usual) { const { name, by, ...o } = STYLES[kind][id]; return { len: Math.round(usual + (by || 0)), ...o }; }
export const DEFAULT = { board: { profile: 'camber', shape: 'twin', nose: 295, waist: 252, tail: 295, stiff: 5, front: 10, back: -10 }, ski: { profile: 'rockercamber', shape: 'twin', nose: 116, waist: 88, tail: 110, stiff: 5, mount: -2 } };
// What someone may type, [least, most], in the units the makers print.
export const LIMITS = { board: { len: [90, 200], nose: [180, 360], waist: [170, 300], tail: [170, 350], radius: [3, 14], stiff: [1, 10], stance: [35, 68], setback: [-2, 10], front: [-9, 70], back: [-27, 66] },
  ski: { len: [70, 220], nose: [60, 200], waist: [50, 150], tail: [55, 190], radius: [6, 50], stiff: [1, 10], mount: [-20, 8] } };

// Only what makes sense, or nothing at all. `profile` is what turns a set of sizes into a setup the ride listens to.
export function clean(o, board) {
  if (!o || typeof o !== 'object') return null; const k = board ? 'board' : 'ski', out = {}; if (!board && o.shape === 'mono') return { ...MONO, stiff: num(o.stiff) ? clamp(o.stiff, ...LIMITS.ski.stiff) : MONO.stiff };
  if (Object.hasOwn(PROFILES[k], o.profile)) out.profile = o.profile; if (Object.hasOwn(SHAPES[k], o.shape)) out.shape = o.shape;
  for (const [n, [a, b]] of Object.entries(LIMITS[k])) if (num(o[n])) out[n] = clamp(o[n], a, b);
  return Object.keys(out).length ? out : null;
}
/* What friends get to see: only the kind of board or ski, as in "twin-camber", never its length, because that gives away how tall someone is. */
export const tagOf = o => o?.shape && o?.profile ? o.shape + '-' + o.profile : '';
export function fromTag(tag, board) { const [shape, profile] = String(tag || '').split('-'); return clean({ shape, profile }, board); }

/* Everything the picture and the ride need. `o` is what someone entered and may be missing any of it, `len` the length to use when it is, in metres.
   `plain` is true when there is no setup, and then the numbers are exactly the ones the game had before setups. */
export function build(o, board, len) {
  if (o) o = Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)); // emptied on the page is the same as never typed
  const kind = board ? 'board' : 'ski', d = DEFAULT[kind], plain = !o?.profile, s = { ...d, ...o };
  const p = PROFILES[kind][s.profile], shape = SHAPES[kind][s.shape]; if (!num(o?.tail) && shape.taper) s.tail = s.nose - shape.taper;
  const mm = v => v / 1000, L = num(o?.len) ? o.len / 100 : len, half = L / 2, scale = Math.min(1, L / 1.5);
  const at = shape.at || (board ? [.72, .72] : [.84, .84]), from = shape.from || (board ? [.74, .74] : [.86, .86]), round = shape.round || [2, 2], narrow = shape.narrow || [0, 0], shift = shape.shift || 0;
  const kick = shape.kick || (board ? [.075, .075] : [.1, .115]), turn = board ? .76 : .8, early = plain ? flatEnds : p.early, rise = plain ? 0 : (p.rise || 0) * L / (board ? 1.55 : 1.75), high = .004;
  const nose = mm(s.nose), waist = mm(s.waist), tail = mm(s.tail);
  const wide = t => { const e = t > 0 ? 1 : 0, u = t + shift, a = u > 0 ? u / (1 + shift) : -u / (1 - shift), b = Math.abs(t), k = clamp((b - at[e]) / (1 - at[e])); // from the waist out to the widest point, then the rounding off
    return mix(waist, e ? nose : tail, ease(a / at[e])) * (1 - narrow[e] * k) * (b > from[e] ? Math.max(high, 1 - ((b - from[e]) / (1 - from[e])) ** round[e]) ** (1 / round[e]) : 1); };
  const lift = t => { const e = t > 0 ? 1 : 0, a = Math.abs(t), h = kick[e], k = clamp((a - turn) / (1 - turn)), w = early[e] < 1 ? clamp((a - early[e]) / (1 - early[e])) : 0, r = early[e] < 1 ? clamp((turn - early[e]) / (1 - early[e]), .1) : 1;
    return h * k * k * (1.6 - .6 * k) * scale + rise * (w / r) ** 2 / (1 + .6 * Math.max(0, w / r - 1)); };
  const stand = board ? clamp((num(o?.stance) ? o.stance : 52) / 100 / L, .2, .5) : 0; // how far each foot is from the middle, as a share of half the length
  const hump = t => { if (plain || !p.arch) return 0; let [a, b, h] = p.arch, v = 0; for (const s of p.twice ? [1, -1] : [1]) { const u = clamp((t * s - a) / (b - a)); v = Math.max(v, 4 * u * (1 - u) * h); } return v; };
  const dip = t => !plain && p.dip && Math.abs(t) < stand ? -p.dip * Math.cos(t / stand * Math.PI / 2) ** 2 : 0, held = hump(stand || 0);
  /* How much higher or lower each point hangs than with weight on it. Under the feet it is 0, so camber shows as ends that hang down in the air. */
  const slack = t => { const ends = clamp(1 - (Math.abs(t) - turn) / (1 - turn) * .5, .5, 1); return plain ? 0 : (hump(t) - held) * (hump(t) < held ? ends : 1) + dip(t); };
  // A swallowtail: how far each point is pulled forward, `x` from -1 to 1 across.
  const notch = (t, x) => shape.notch && t < -.7 ? shape.notch * ease((-t - .7) / .3) * (1 - Math.abs(x)) ** 1.2 : 0;
  // How much of the length really holds the snow. The makers call it the effective edge.
  const [back, front] = [0, 1].map(e => Math.min(board ? .78 : .84, from[e] + (board ? .04 : 0), early[e] < 1 ? mix(early[e], turn, .75) : 1)), edge = half * (back + front);
  const deep = Math.max(.002, (nose + tail) / 4 - waist / 2), sweep = edge * edge / (8 * deep), radius = num(o?.radius) ? o.radius : clamp(sweep, ...LIMITS[kind].radius);
  const ahead = board ? (num(o?.setback) ? o.setback : plain ? 0 : shape.setback || 0) / 100 : clamp(-(num(o?.mount) ? o.mount : d.mount), -LIMITS.ski.mount[1], -LIMITS.ski.mount[0]) / 100; // the feet sit this far behind the middle
  const soft = clamp(1 + (5 - s.stiff) * .09, .55, 1.45);
  return { board, plain, mono: s.shape === 'mono', kind, L, half, wide, lift, slack, notch, nose, waist, tail, radius, edge, ahead, stiff: s.stiff, profile: s.profile, shape: s.shape, stance: num(o?.stance) ? o.stance / 200 : 0, turned: board ? [s.front, s.back].map(a => a * Math.PI / 180) : null,
    give: plain ? { nose: 1, tail: 1, mid: 1 } : { nose: soft * (p.ride.butters || 1), tail: soft * (p.ride.butters || 1), mid: soft }, rests: { nose: front, tail: back }, heel: board && shape.asym ? shape.asym : 0 };
}
/* How it rides, where 1 is the ride as it always was, and the standard sizes come out as 1. The first eight are what the setup page shows.
   Off the snow and on it these are the skills freeride.js has: pop, hold (edge grip), butters (how fast you turn on a press), spin, landing, rails (balance), quick (edge to edge
   and round), float. The rest say how the ride itself changes:
   nose, tail: how easily each end bends under you. Below about .5 you can hardly press it. back: how much a landing backwards forgives.
   pair: how easily both skis fit on a thin rail. fat: how much wider than usual they are. deep: how well it comes round in deep snow. sink: how it is slowed there.
   carve: 0 to 1, how much of a carver it is. trim: -1 to 1, tips that dive to tips that stay up by themselves, 0 is the standard.
   `body` is how tall the rider is in metres: a 170 is a long ski for one person and a short one for another. */
export function feel(b, body = 1.75) {
  if (b.plain) return null;
  const B = b.board, r = PROFILES[b.kind][b.profile].ride, S = SHAPES[b.kind][b.shape], std = DEFAULT[b.kind], usual = body * (B ? .88 : .95), long = b.L / usual, stiff = b.stiff - 5, tip = b.edge / b.L / (B ? .77 : .82);
  const R = (B ? 8 : 18) / b.radius, wide = b.waist * 1000 / std.waist, fair = (v, a, z) => +clamp(v, a, z).toFixed(3);
  const back = (b.ahead * 100 + (B ? 0 : std.mount)) * (B ? 2 : 1), off = Math.max(0, Math.abs(b.ahead * 100) - (B ? 0 : 2)) * (B ? 2 : 1); // cm the feet sit behind the usual spot, and off the middle. On a board a centimetre counts double
  const both = Math.max(0, (b.nose - b.tail) * 1000 - (B ? 2 : 9)) / (B ? 20 : 25), bend = (r.butters || 1) * Math.exp(-.165 * stiff) * long ** -.3 * wide ** -.15;
  const one = b.mono, heavy = Math.max(1, wide), forward = B ? clamp((b.turned[0] + b.turned[1]) / 2 / .9, 0, 1) : 0; // both feet pointing down the board, as racers have them
  const hold = (r.hold || 1) * (1 + .018 * stiff) * (long * tip) ** .35 * wide ** (one ? 0 : -.3) * (1 + .05 * forward) * (one ? .95 : 1), float = (r.float || 1) * long ** .8 * wide ** (one ? .7 : 1.15) * (1 + .1 * both) * (S.notch ? 1.06 : 1);
  const trim = clamp(back / 14 + ((r.float || 1) - 1) * 1.6 + both * .15 + (S.notch ? .15 : 0) - Math.max(0, 1 - wide) * .8, -1, 1), leaves = { flattail: .82, pintail: .75, swallow: .75, mono: .85, race: .6, directional: .92, tapered: .78, fish: .6 }[b.shape] || 1;
  return { pop: fair((r.pop || 1) * (1 + .03 * stiff) * long ** .15 * heavy ** -.1, .75, 1.25), hold: fair(hold, .72, 1.3), butters: fair((r.butters || 1) * (1 - .05 * stiff) * long ** -.5 * heavy ** -.2, .6, 1.4),
    spin: fair(long ** -.7 * (1 - .006 * off) * heavy ** (one ? -.1 : -.22), .7, 1.15), landing: fair((r.landing || 1) * (1 + .006 * stiff) * long ** .35 * heavy ** .1, .8, 1.2),
    rails: fair((r.rails || 1) * (1 - .02 * stiff) * (1 - .009 * off) * heavy ** (one ? -.15 : -.45) * (1 - .15 * forward), .65, 1.2), quick: fair((r.quick || 1) * R ** .24 * long ** -.45 * wide ** (one ? -.25 : B ? -.8 : -.45) * (1 - .008 * clamp(back, 0, 20)), .65, 1.35), float: fair(float, .5, 1.8),
    nose: fair(bend * Math.exp(-.035 * back), .15, 2), tail: fair(bend * Math.exp(.012 * back) * (leaves < .9 && !one ? .9 : 1), .15, 2), back: fair(leaves * (1 - .02 * Math.max(0, off)), .45, 1),
    pair: fair(wide ** -1.9, .35, 1.25), fat: fair(one ? 1 : wide, .7, 1.6), deep: fair(float ** .75 * (1 + .18 * trim), .5, 1.4), carve: fair(Math.max((hold - 1.05) / .15, forward) * (one ? .4 : 1), 0, 1), trim: fair(trim, -1, 1) };
}
// The bars on the setup page, from 0 to 100.
export const BARS = { pop: 'Pop', hold: 'Edge grip', quick: 'Quick turns', butters: 'Butters', rails: 'Rail balance', spin: 'Spins', landing: 'Forgiving', float: 'Powder float' };
export const bar = (k, f) => Math.round(clamp(k === 'float' ? .5 + Math.log2(f[k]) * .6 : k === 'butters' ? .5 + Math.log2(f[k] * Math.sqrt(f.nose * f.tail)) * .28 : .5 + (f[k] - 1) * (k === 'landing' || k === 'spin' ? 2.2 : 1.5), .05, 1) * 100);
/* What someone will notice, in whole sentences, the strongest first. Nothing about the standard ones. */
export function notes(b, f) {
  if (!f) return []; const it = b.board || b.mono, them = it ? 'It' : 'They', s = it ? 's' : '', out = [], say = (much, text) => { if (much > .12) out.push([much, text]); };
  if (b.mono) say(2, 'You can’t skate, make a wedge or move one foot by itself. You turn by swinging both knees together.');
  say(1.15 - Math.min(f.nose, f.tail) - .5, `${them} barely bend${s} under you, so a butter takes a long, full push.`); say((Math.max(f.nose, f.tail) - 1.2) / 2, `${them} bend${s} easily: butters come fast and rails feel calm, with less pop.`);
  if (f.nose > .3 && f.tail / f.nose > 1.5) say(.4, 'Your feet are far back. The tail presses easily, and the nose is hard to reach.'); if (f.nose / f.tail > 1.2) say(.3, 'Your feet are far forward. The nose presses easily, and the tips dive in deep snow.');
  if (f.back < .85) say(1 - f.back, 'Landing backwards forgives less.'); say((f.float - 1.1) * 1.2, `${them} float${s} on powder and come${s} round easily there.`); say((.9 - f.float) * 2, `${them} dig${s} deep into powder, where every turn takes longer.`);
  if (!it) say((.9 - f.pair) * 1.4, 'Getting both skis onto a thin rail is hard. One ski is easy, just a bit clumsy.'); say(f.carve * .8, 'Lay it over and it holds: you lean further and keep your speed through a turn.'); if (f.rails < .9) say(1 - f.rails, 'Rails wobble more.');
  return out.sort((a, c) => c[0] - a[0]).slice(0, 4).map(o => o[1]);
}
