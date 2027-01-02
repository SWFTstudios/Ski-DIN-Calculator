// Going to another mountain together, for a group of friends online. The same rules as public/votes.js has for one screen.
export const RULES = ['all', 'most', 'host'], TIME = 3e4;
export function decide(rule, voters, yes, no, late) {
  if (rule === 'host' || voters < 2) return true;
  const need = rule === 'most' ? Math.floor(voters / 2) + 1 : voters;
  return yes >= need ? true : late || voters - no < need ? false : null;
}
// Who leads: whoever started the group, and while they are away the one who has been there longest. `riders` are in the order they came.
export const leader = riders => (riders.find(a => a.host) || riders.find(a => !a.with) || riders[0])?.n || 0;
// One vote. `a` is {id, n, run, event, of, yes, no, end}, where `of` are the numbers of those who were asked.
export const open = (id, n, goal, of, now) => ({ id, n, ...goal, of, yes: [n], no: [], end: now + TIME });
export const shown = (v, now) => ({ t: 'vote', id: v.id, n: v.n, run: v.run, ...v.event ? { event: v.event } : {}, of: v.of, yes: v.yes, no: v.no, left: Math.max(0, v.end - now) });
export function ballot(v, n, yes) { if (!v.of.includes(n)) return false; v.yes = v.yes.filter(k => k !== n); v.no = v.no.filter(k => k !== n); (yes ? v.yes : v.no).push(n); return true; }
export function without(v, n) { for (const k of ['of', 'yes', 'no']) v[k] = v[k].filter(o => o !== n); }
