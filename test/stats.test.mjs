import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync,readdirSync} from 'node:fs';
import stats,{counters,tidy} from '../src/stats.js';
const S=createRequire(import.meta.url)('../public/stats.js'), id='a'.repeat(32), env={POSTHOG_KEY:'phc_'+'x'.repeat(40),GA_ID:'G-ABC1234567',CF_BEACON:'b'.repeat(32)};
const post=(body,origin='https://g.test')=>new Request('https://g.test/api/stats',{method:'POST',headers:{origin},body:JSON.stringify(body)});
test('Only someone of 16 or older can say yes',()=>{
  const now=new Date(2026,11,31);assert.ok(S.oldEnough({month:11,year:2010},now));assert.ok(!S.oldEnough({month:12,year:2010},now));assert.ok(!S.oldEnough({month:1,year:2014},now));
});
test('A page is counted by its name, never by what its link carries',()=>{
  assert.equal(S.pageOf('/','#top'),'home');assert.equal(S.pageOf('/play','#ride'),'play-ride');assert.equal(S.pageOf('/train.html',''),'train');assert.equal(S.pageOf('/play','#lesson-welcome'),'play-lesson');
  for(const h of ['#signin='+'f'.repeat(64),'#ghost-abc123','#world-xyz','#u-elombe','#join-AB12']){assert.equal(S.pageOf('/play',h),'play-other');assert.ok(!S.plain(h),h);}
  assert.ok(S.plain('')&&S.plain('#ride'));
});
test('Unknown events, fields and long or odd values are dropped',()=>{
  const [a,...rest]=tidy({id,events:[{event:'run',place:'copper',points:120,sport:'ski',email:'a@b.c'},{event:'secret',x:1},{event:'menu',page:'a b@c.d'},{event:'constructor'}]});
  assert.deepEqual(a,{event:'run',distinct_id:id,properties:{place:'copper',sport:'ski',points:120,$process_person_profile:false,$geoip_disable:true}});
  assert.equal(rest.length,1);assert.ok(!('page' in rest[0].properties));assert.equal(tidy({id:'me@home',events:[]}),null);
});
test('PostHog gets the counts and not the player’s address, and an empty key means off',async()=>{
  assert.deepEqual(counters({GA_ID:'',CF_BEACON:'nope'}),{cloudflare:'',google:'',posthog:false});
  let sent=0;const send=async(url,o)=>{sent++;assert.equal(url,'https://us.i.posthog.com/batch/');assert.deepEqual(Object.keys(o.headers),['content-type']);assert.equal(JSON.parse(o.body).batch.length,1);return new Response('{}');};
  const body={id,events:[{event:'loaded',seconds:4}]};
  assert.equal((await stats(post(body),{},send)).status,204);assert.equal(sent,0);
  assert.equal((await stats(post(body),env,send)).status,204);assert.equal(sent,1);
  assert.equal((await stats(post(body,'https://else.test'),env,send)).status,403);assert.equal((await stats(post('x'),env,send)).status,400);assert.equal(sent,1);
});
test('Google’s script only ever runs in the empty page, which nobody else may frame',()=>{
  const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8'),page=read('public/count.html'),js=read('public/stats.js');
  assert.ok(!/<(script|a|form|link)\b/.test(page));assert.match(js,/f\.src = '\/count\.html'/);assert.match(js,/w\.document\.head\.append\(s\)/);assert.ok(!js.includes("script('https://www.googletagmanager"));
  assert.match(read('src/worker.js'),/path === '\/count\.html' \|\| path === '\/gear\.html' \? 'SAMEORIGIN' : 'DENY'/);
});
test('A counted button sends its name and its page',()=>{assert.deepEqual(tidy({id,events:[{event:'click',name:'get-mac',page:'home',label:'x y'}]})[0].properties,{name:'get-mac',page:'home',$process_person_profile:false,$geoip_disable:true});});
test('Google’s snippet is on the front page alone, and stays off for someone who said no',()=>{
  const dir=new URL('../public/',import.meta.url),has=readdirSync(dir).filter(f=>f.endsWith('.html')&&readFileSync(new URL(f,dir),'utf8').includes('googletagmanager.com'));
  assert.deepEqual(has,['home.html']);const home=readFileSync(new URL('home.html',dir),'utf8');
  assert.ok(home.indexOf("location.replace('/play'")<home.indexOf('ga-disable-G-PT6RJ1W8XK')&&home.indexOf('ga-disable-G-PT6RJ1W8XK')<home.indexOf('gtm.js?id=GTM-W944ZQVZ'));
});
