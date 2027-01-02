/* Has the KIOSK shop's clothing changed since the wardrobe was last drawn? node tools/kiosk-new.mjs <folder of the onlyatthekiosk-website repo> [--save]
   Prints yes or no. --save remembers what the shop looks like now, in tools/kiosk.seen. Only the pieces and their artwork count, so a new story on the site doesn't redraw anything.
   .github/workflows/kiosk.yml runs it every day. */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { createHash } from 'node:crypto';
const shop = path.resolve(process.argv[2] || '../onlyatthekiosk-website'), seen = path.join(import.meta.dirname, 'kiosk.seen'), read = f => fs.readFileSync(path.join(shop, 'js', f), 'utf8');
const box = { window: {}, console: { log() {}, warn() {}, error() {} } }; vm.runInNewContext(read('kiosk-content.js'), box, { timeout: 5000 });
const pieces = box.window.KIOSK_CONTENT.products.map(({ id, title, store, category, status, mockup, colorways }) => [id, title, store, category, status, mockup, (colorways || []).map(({ name, garment, ink, rib, tag, mockup, status }) => [name, garment, ink, rib, tag, mockup, status])]);
const now = createHash('sha256').update(JSON.stringify(pieces)).update(read('kiosk-mockups.js')).digest('hex');
if (process.argv.includes('--save')) fs.writeFileSync(seen, now + '\n');
console.log(fs.existsSync(seen) && fs.readFileSync(seen, 'utf8').trim() === now ? 'no' : 'yes');
