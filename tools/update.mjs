// Adds a version to public/updates.json, which is what players see as "New update", and gives public/sw.js its cache name.
//   node tools/update.mjs "Title" "What changed, in a sentence or two" [--cache laps-291] [--pic /art/news-x.webp]
//   node tools/update.mjs --now        the newest version again, with the time it is now
// Then add the French, German, Spanish and Japanese words by hand: "fr":["Title","Line"] and so on. More: docs/updates.md.
import { readFileSync, writeFileSync } from 'node:fs';
const at = f => new URL('../public/' + f, import.meta.url), list = JSON.parse(readFileSync(at('updates.json'), 'utf8')), sw = readFileSync(at('sw.js'), 'utf8'), now = new Date().toISOString().slice(0, 16) + 'Z';
const args = process.argv.slice(2), opt = n => { const i = args.indexOf('--' + n); return i < 0 ? '' : args.splice(i, 2)[1]; }, again = args.includes('--now') && args.splice(args.indexOf('--now'), 1), pic = opt('pic'), asked = opt('cache'), [title, line] = args;
if (again) list[0].at = now;
else {
  if (!title) { console.error('Say what is new: node tools/update.mjs "Title" "What changed"'); process.exit(1); }
  const had = sw.match(/'(laps-\d+)'/)[1], cache = asked || (had === list[0].cache ? 'laps-' + (+had.slice(5) + 1) : had);
  list.unshift({ at: now, cache, title, ...line && { line }, ...pic && { pic } }); writeFileSync(at('sw.js'), sw.replace(/'laps-\d+'/, `'${cache}'`));
}
writeFileSync(at('updates.json'), '[\n' + list.map(e => JSON.stringify(e)).join(',\n') + '\n]\n');
console.log(`Version ${list.length}, ${list[0].cache}: ${list[0].title}`);
