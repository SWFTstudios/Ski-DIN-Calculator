// node tools/lookbook/build.mjs <folder>   Gathers the lookbook into one folder that runs anywhere. The clothes travel inside a script.
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const here = new URL('.', import.meta.url), pub = new URL('../../public/', here), out = process.argv[2]; mkdirSync(out + '/vendor', { recursive: true });
for (const f of ['rider.js', 'body.js', 'kit.js', 'wear.js', 'flow.js', 'tailor.js', 'steez.js', 'vendor/three-0.170.0.module.min.js']) cpSync(new URL(f, pub), out + '/' + f);
cpSync(new URL('lookbook.js', here), out + '/lookbook.js');
writeFileSync(out + '/index.html', readFileSync(new URL('index.html', here), 'utf8').replace('<script type="module"', '<script src="cloth.js"></script>\n<script type="module"'));
writeFileSync(out + '/cloth.js', 'globalThis.CLOTH={' + ['baggy', 'wide', 'shell', 'hoodie'].map(n => `${n}:"${readFileSync(new URL('cloth/' + n + '.cloth', pub)).toString('base64')}"`).join(',') + '};\nfor(const k in CLOTH)CLOTH[k]=Uint8Array.from(atob(CLOTH[k]),c=>c.charCodeAt(0)).buffer;\n');
