// node tools/lookbook/build.mjs <folder>   Gathers the lookbook into one folder that runs anywhere. The clothes travel inside a script.
import { cpSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
const here = new URL('.', import.meta.url), pub = new URL('../../public/', here), out = process.argv[2]; mkdirSync(out + '/vendor', { recursive: true });
for (const f of ['rider.js', 'body.js', 'kit.js', 'gloves.js', 'wear.js', 'flow.js', 'tailor.js', 'steez.js', 'stuff.js', 'face.js', 'shape.js', 'anatomy.js', 'scanned.js', 'kioskprint.js', 'vendor/three-0.170.0.module.min.js']) cpSync(new URL(f, pub), out + '/' + f);
cpSync(new URL('lookbook.js', here), out + '/lookbook.js');
writeFileSync(out + '/index.html', readFileSync(new URL('index.html', here), 'utf8').replace('<script type="module"', '<script src="cloth.js"></script>\n<script type="module"'));
const files = readdirSync(new URL('cloth/', pub)).map(n => `"${n}":"${readFileSync(new URL('cloth/' + n, pub)).toString('base64')}"`);
writeFileSync(out + '/cloth.js', `const CLOTH={${files}},real=fetch;globalThis.fetch=(u,o)=>{const n=String(u).split('/').pop();return CLOTH[n]?Promise.resolve(new Response(Uint8Array.from(atob(CLOTH[n]),c=>c.charCodeAt(0)))):real(u,o);};\n`);
