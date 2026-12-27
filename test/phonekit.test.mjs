// The phones: every screen can be read, whatever was saved is safe, and the rings are tunes you can hear.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CASES,CHARMS,PHONES,charm,colorOf,inHand,kit,lookOf,paint} from '../public/phonekit.js';
import {TUNES,length,makePhoneSound,score} from '../public/phonesound.js';
import '../public/cell.js';

const lum=h=>{const [r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b;}, apart=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05);};
test('Every chat style can be read, on every phone',()=>{
  for(const [m,p] of Object.entries(PHONES)){assert.ok(Object.keys(p.colors).length>=4&&Object.keys(p.looks).length>=3,m);
    for(const l of Object.values(p.looks))for(const [a,b] of [[l.bg,l.fg],[l.a,l.af],[l.b,l.bf]])assert.ok(apart(a,b)>=4.5,`${m} ${l.name}: ${apart(a,b).toFixed(1)}`);}
  for(const c of Object.values(CASES).filter(c=>c.art==='kiosk'))assert.ok(apart(c.skin,c.ink)>=3,c.name);
});
test('A phone starts as itself, and nonsense in the save changes nothing',()=>{
  for(const bad of [undefined,null,7,'x',{color:{flip:'__proto__',nope:'x'},look:7,case:'constructor',charm:4,ring:'toString',loud:'max'}])assert.deepEqual(kit(bad),{color:{},look:{},case:'',charm:'',ring:'',loud:'ring'});
  const k=kit({color:{flip:'pink'},look:{smart:'dark'},case:'k1',charm:'bell',ring:'brick',loud:'buzz'});assert.deepEqual(kit(JSON.parse(JSON.stringify(k))),k);
  assert.equal(colorOf(k,'flip'),'pink');assert.equal(lookOf(k,'flip'),'sky');assert.match(paint(k,'flip'),/--shell:#e879a6.*--skin:#121214/);
  const h=CELL.clean({on:true,model:'flip',...inHand(k,'flip')});assert.equal(h.shell,'#e879a6');assert.equal(h.skin,'#121214');assert.equal('shell' in CELL.clean({shell:'red;}'}),false);
  for(const id in CHARMS)assert.match(charm(id),/^<svg/);assert.equal(charm('nope'),'');
});
test('The drawing knows every phone and every case',()=>{
  const css=readFileSync(new URL('../public/phonekit.css',import.meta.url),'utf8');
  for(const m in PHONES)assert.ok(css.includes(`.cell.is-${m}`)||css.includes(`.is-${m},`),m);for(const c of Object.values(CASES))assert.ok(css.includes('art-'+c.art),c.art);
});
test('Each phone rings its own way, and leaves a pause before it rings again',()=>{
  const seen=new Set();for(const m in PHONES){for(const what of ['ring','text']){const s=score(m,what);assert.ok(s.every(n=>n.at>=0&&n.len>0&&n.hz>60&&n.hz<4000),m);seen.add(JSON.stringify(s));}assert.ok(length(m)<TUNES[m].every,m);assert.ok(length(m,'text')<1.6,m);}
  assert.equal(seen.size,Object.keys(PHONES).length*2);
});
test('With no sound to be had nothing breaks, and a call nobody takes is missed',(t,done)=>{
  const s=makePhoneSound({Ctx:null,mode:()=>'off'});for(const f of ['wake','hush','jingle','pick','bye','quiet'])s[f]();s.text('flip');s.key('brick');s.pop('smart');s.sent('slide');s.open('flip',true);s.murmur('pip','Hello? Hi.');s.try('smart');
  s.ring('smart',done,0);
});
