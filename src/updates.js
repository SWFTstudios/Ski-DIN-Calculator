// The list of every version (public/updates.json, newest first), as the game is told about it. The number of a version is its place in the list, so nobody types one.
// Something put live without a line of its own still counts: it gets a number between two versions. How to add a line: docs/updates.md.
export function versions(text, sw, live) {
  const list = JSON.parse(text), n = list.length, all = list.map((e, i) => ({ v: n - i, ...e })), top = all[0];
  const num = s => Number(/laps-(\d+)/.exec(s || '')?.[1]) || 0, cache = num(sw), at = Date.parse(live) > 0 ? new Date(live).toISOString() : '';
  if (cache !== num(top.cache)) return [{ v: Number(`${n}.${Math.min(9, Math.abs(cache - num(top.cache)))}`), at: at || top.at, title: 'Small fixes and improvements' }, ...all];
  // The newest line was written a while before it went live, and Cloudflare knows when that was.
  const late = Date.parse(at) - Date.parse(top.at); if (late > 0 && late < 3 * 864e5) top.at = at;
  return all;
}
/* What open games ask every two minutes. Only what is newer than the version they run, so the answer is nearly always tiny. */
export function live(list, v) {
  const mine = Number(v) || Infinity;
  return Response.json({ v: list[0].v, updates: list.filter(e => e.v > mine).slice(0, 12) }, { headers: { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
}
