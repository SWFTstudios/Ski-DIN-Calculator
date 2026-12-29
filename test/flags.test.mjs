/* Nations' flags (public/flags.js): every nation is there, can be found, and only reaches people who may see it. */
import test from 'node:test';import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {readFileSync} from 'node:fs';
import {publicLook} from '../src/api.js';import {card,stranger} from '../src/room.js';
const FLAGS=createRequire(import.meta.url)('../public/flags.js');
// The 193 members of the United Nations, and its two observers.
const UN='af al dz ad ao ag ar am au at az bs bh bd bb by be bz bj bt bo ba bw br bn bg bf bi cv kh cm ca cf td cl cn co km cg cd cr ci hr cu cy cz dk dj dm do ec eg sv gq er ee sz et fj fi fr ga gm ge de gh gr gd gt gn gw gy ht hn hu is in id ir iq ie il it jm jp jo kz ke ki kp kr kw kg la lv lb ls lr ly li lt lu mg mw my mv ml mt mh mr mu mx fm md mc mn me ma mz mm na nr np nl nz ni ne ng mk no om pk pw pa pg py pe ph pl pt qa ro ru rw kn lc vc ws sm st sa sn rs sc sl sg sk si sb so za ss es lk sd sr se ch sy tj th tz tl tg to tt tn tr tm tv ug ua ae gb us uy uz vu ve vn ye zm zw va ps'.split(' ');
test('every nation has a flag, a name in each language and a place on the sheet',()=>{
  assert.equal(UN.length,195);for(const c of [...UN,'tw','xk','hk','pr','gl','gb-eng','gb-sct','gb-wls'])assert.ok(FLAGS.has(c),c);
  assert.equal(new Set(FLAGS.CODES).size,FLAGS.CODES.length);
  for(const l of ['en','fr','de','es','ja'])for(const c of FLAGS.CODES)assert.ok(FLAGS.name(c,l).length>1&&FLAGS.name(c,l)!==c.toUpperCase(),`${c} in ${l}`);
  const head=readFileSync(new URL('../public/flags.webp',import.meta.url));assert.equal(head.toString('latin1',8,12),'WEBP');
  const [x,y]=FLAGS.spot(FLAGS.CODES.at(-1));assert.ok(x<FLAGS.COLS&&y<FLAGS.ROWS);
});
test('you find your nation by its name in your language or its own',()=>{
  const first=(t,l='en')=>FLAGS.list(t,l).map(o=>o.c);
  assert.ok(first('sui').includes('ch'));assert.ok(first('日').includes('jp'));assert.ok(first('cote').includes('ci'));assert.ok(first('united').includes('us'));assert.ok(first('Schweiz').includes('ch'));assert.deepEqual(first('zzzz'),[]);assert.equal(first('').length,FLAGS.CODES.length);
});
test('friends see it, strangers don’t, and nothing else gets through',()=>{
  for(const c of FLAGS.CODES)assert.equal(publicLook({flag:c}).flag,c);
  for(const bad of ['<b>','FR','fra','fr" onload','',5,null,['fr']])assert.equal(publicLook({flag:bad}).flag,undefined,String(bad));
  const c=card({name:'Ana',look:{flag:'fr'}});assert.equal(c.look.flag,'fr');assert.equal(stranger(c,'Frosty Marmot 23').look.flag,undefined);
  assert.equal(FLAGS.attr('nope'),'');assert.equal(FLAGS.attr(undefined),'');
});
