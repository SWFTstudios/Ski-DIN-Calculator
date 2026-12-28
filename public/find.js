/* Finding a trick: what each one is made of, and the search, filters and sort orders built on that. No DOM in here.
   Everything is worked out from the motion and name in tricks.js, so a new trick files itself. */
const FIND = (() => {
  const T = typeof module !== 'undefined' ? require('./tricks.js') : TRICKS;
  const TYPES = { grab: 'Grabs', spin: 'Spins', combo: 'Grab + spin', flip: 'Flips & corks', switch: 'Switch', turn: 'Turns', base: 'Basics' };
  const PLACES = { jump: 'Jumps', rail: 'Rails & boxes', pipe: 'Halfpipe', bump: 'Moguls', gate: 'Gates', powder: 'Powder & trees', cliff: 'Cliffs', slope: 'Open slope' };
  const GROUPS = { grab: 'Grabs', spin: 'Spins', combo: 'Grab + spin', flip: 'Flips & corks', rail: 'Rails & boxes', base: 'Basics', turn: 'Turns', other: 'More tricks' };
  const SORTS = { level: 'Easiest first', hard: 'Hardest first', type: 'By trick type', spin: 'Smallest spin first', name: 'Name A–Z' };
  const DIRS = { ski: { left: 'Left', right: 'Right' }, board: { frontside: 'Frontside', backside: 'Backside' } };
  const GRABS = { nose: 'Nose', tail: 'Tail', dubtail: 'Double tail', dubblunt: 'Double blunt', stale: 'Stalefish', liukang: 'Liu Kang', octo: 'Octograb', truck: 'Truck driver' };
  const POSES = ['eagle', 'daffy', 'scratch', 'seaman']; // leg positions the rider plays through "grab", with no hand on a ski
  const grabName = g => GRABS[g] || g[0].toUpperCase() + g.slice(1);
  const EMPTY = { q: '', sort: 'level', type: '', place: '', size: '', grab: '', dir: '', stance: '', level: '', status: '' };

  const place = ({ disc, motion: m }) => m.kind === 'rail' ? 'rail' : m.kind === 'pipe' ? 'pipe' : m.kind === 'drop' ? 'cliff' : m.kind === 'gates' ? 'gate' : m.kind === 'jump' ? 'jump' : disc === 'mogul' ? 'bump' : disc === 'powder' ? 'powder' : 'slope';
  // degrees turned, as riders count them: a misty 540 is a flip plus a 180. Rail tricks count each end past a plain slide.
  const sizes = m => {
    if (m.kind === 'rail') return [...new Set([m.in, m.out].map(Math.abs).filter(a => a > 90))].sort((a, b) => a - b);
    const n = Math.abs(m.spin || 0) + (m.spin || m.dir ? Math.abs(m.flip || 0) : 0); return n ? [n] : [];
  };
  const norm = s => s.toLowerCase().replace(/[’']/g, '').replace(/([a-z])(\d)/g, '$1 $2').replace(/[^a-z0-9]+/g, ' ').trim();
  const facts = new Map(T.all.map(t => {
    const m = t.motion, grab = m.grab && !POSES.includes(m.grab) ? m.grab : '', size = sizes(m), flip = !!(m.flip || m.cork), where = place(t), tags = new Set();
    if (grab) tags.add('grab');
    if (size.length && !flip) tags.add('spin'); // off-axis spins have a chip of their own
    if (grab && size.length) tags.add('combo');
    if (flip) tags.add('flip');
    if (m.sw || /switch/i.test(t.name)) tags.add('switch');
    if (['carve', 'short', 'gates', 'wedge', 'bumps', 'powder'].includes(m.kind) && t.id !== 'wedge') tags.add('turn');
    if (t.disc === 'base') tags.add('base');
    const group = flip ? 'flip' : where === 'rail' ? 'rail' : ['combo', 'grab'].find(k => tags.has(k)) || (t.disc === 'base' ? 'base' : ['spin', 'turn'].find(k => tags.has(k)) || 'other');
    const dir = Object.keys(DIRS[t.sport]).find(d => new RegExp('\\b' + d + '\\b', 'i').test(t.name)) || '';
    const words = norm([t.name, t.aliases, T.DISC[t.disc], T.LEVELS[t.level], PLACES[where], grab && grabName(grab) + ' ' + grab + ' grab', [...tags].map(k => TYPES[k]).join(' '), tags.has('combo') && 'combo', m.kind === 'carve' && 's turns', where === 'rail' && (m.box ? 'box' : 'handrail'), where === 'jump' && 'kicker', dir === 'frontside' && 'fs', dir === 'backside' && 'bs', size.join(' ')].filter(Boolean).join(' ')).split(' ');
    return [t.id, { grab, size, tags, place: where, group, dir, words, stance: tags.has('switch') ? 'switch' : 'regular', parts: !!grab + !!size.length + flip + !!m.sw }];
  }));
  const of = t => facts.get(t.id);

  // every word has to match something, in any order. Numbers match from the front, so 180 leaves 1080 out.
  const tokens = q => norm(q).split(' ').filter(w => w && !['and', 'with', 'a', 'the'].includes(w)).map(w => /^\d/.test(w) ? w.replace(/s$/, '') : w.length > 3 ? w.replace(/xes$/, 'x').replace(/([^s])s$/, '$1') : w);
  const hit = (words, w) => words.some(x => w.length < 3 || /^\d/.test(w) ? x.startsWith(w) : x.includes(w));
  const TEST = {
    type: (t, v) => of(t).tags.has(v), place: (t, v) => of(t).place === v, size: (t, v) => of(t).size.includes(+v), grab: (t, v) => of(t).grab === v,
    dir: (t, v) => of(t).dir === v, stance: (t, v) => of(t).stance === v, level: (t, v) => t.level === +v, status: (t, v, st) => st(t.id) === ['new', 'learning', 'landed'].indexOf(v)
  };
  const filter = (pool, f, st = () => 0) => { const q = tokens(f.q || ''), on = Object.keys(TEST).filter(k => f[k]); return pool.filter(t => on.every(k => TEST[k](t, f[k], st)) && q.every(w => hit(of(t).words, w))); };
  // how many each choice would leave, with every other filter still on
  const counts = (pool, f, key, st) => { const rest = filter(pool, { ...f, [key]: '' }, st), o = { '': rest.length }; for (const k of Object.keys({ type: TYPES, place: PLACES }[key] || options(pool)[key])) o[k] = rest.filter(t => TEST[key](t, k, st)).length; return o; };

  const big = t => Math.max(0, ...of(t).size), order = Object.keys(GROUPS);
  const easy = (a, b) => a.level - b.level || of(a).parts - of(b).parts || big(a) - big(b); // plain ones before combos
  const BY = {
    level: [easy, t => T.LEVELS[t.level]], hard: [(a, b) => easy(b, a), t => T.LEVELS[t.level]],
    type: [(a, b) => order.indexOf(of(a).group) - order.indexOf(of(b).group) || easy(a, b), t => GROUPS[of(t).group]],
    spin: [(a, b) => (big(a) || 1e4) - (big(b) || 1e4) || easy(a, b), t => big(t) ? big(t) + '°' : 'No spin'],
    name: [(a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }), () => '']
  };
  // [[heading, tricks], ...]
  const group = (ts, sort) => { const [cmp, head] = BY[sort] || BY.level, out = []; for (const t of [...ts].sort(cmp)) { const h = head(t); if (out.at(-1)?.[0] !== h) out.push([h, []]); out.at(-1)[1].push(t); } return out; };

  const ONE = { jump: 'Jump', pipe: 'Halfpipe', bump: 'Moguls', gate: 'Gates', powder: 'Powder', cliff: 'Cliff', slope: 'Open slope' };
  const about = t => { const f = of(t), g = f.grab && grabName(f.grab); return [f.place === 'rail' ? (t.motion.box ? 'Box' : 'Rail') : ONE[f.place], g && !norm(t.name).includes(norm(g)) ? g + ' grab' : ''].filter(Boolean).join(' · '); };
  // choices for the filter sheet, only the ones this sport has
  const options = pool => ({
    size: Object.fromEntries([...new Set(pool.flatMap(t => of(t).size))].sort((a, b) => a - b).map(n => ['' + n, n + '°'])),
    grab: Object.fromEntries([...new Set(pool.map(t => of(t).grab).filter(Boolean))].map(g => [g, grabName(g)]).sort((a, b) => a[1].localeCompare(b[1]))),
    dir: DIRS[pool[0].sport], stance: { regular: 'Riding forward', switch: 'Switch' },
    level: Object.fromEntries(T.LEVELS.slice(1).map((l, i) => ['' + (i + 1), l])), status: { new: 'Not yet', learning: 'Learning', landed: 'Landed' }
  });
  return { TYPES, PLACES, GROUPS, SORTS, EMPTY, of, filter, counts, group, about, options };
})();
if (typeof module !== 'undefined') module.exports = FIND;
