/* Prints every drawing in the story (public/ink.js) on one page, to look at.
       node tools/inksheet.mjs out.png          all of them
       node tools/inksheet.mjs out.png hat van  only these. Needs Playwright. */
import {createRequire} from 'node:module';import {readFile} from 'node:fs/promises';import {PANELS,ink} from '../public/ink.js';
const {chromium}=createRequire(import.meta.url)('playwright'), [out='ink.png',...only]=process.argv.slice(2), css=await readFile(new URL('../public/ink.css',import.meta.url),'utf8');
const b=await chromium.launch(), p=await b.newPage({viewport:{width:1640,height:900}});
await p.setContent(`<style>body{margin:0;display:grid;grid-template-columns:repeat(4,400px);gap:6px;font:12px sans-serif}${css}.ink *{animation:none!important}.ink .t0{visibility:visible}figure{margin:0}.ink{height:300px}</style>`+(only.length?only:Object.keys(PANELS)).map(k=>`<figure>${ink(k,1)}<figcaption>${k}</figcaption></figure>`).join(''));
await p.screenshot({path:out,fullPage:true});await b.close();
