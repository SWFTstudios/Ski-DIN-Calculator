import test from 'node:test';
import assert from 'node:assert/strict';
import {EVERY,FIRST,REST,TEXTS,makeContacts} from '../public/contacts.js';
import {GIVES,LOW,NEEDS,makeNeeds} from '../public/needs.js';
import {asksFor,dice,makeFriends,whoIs} from '../public/smalltalk.js';
const box=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v))};};
const setUp=()=>{let t=1e12;const store=box(), now=()=>t, friends=makeFriends(store), needs=makeNeeds(store,now), who=whoIs('SUMMIT LODGE',4), rand=dice(7);
  return {store,friends,needs,who,later:ms=>{t+=ms;},open:()=>makeContacts({friends,needs,store,now,rand})};};

test('you swap numbers with somebody who likes you, not with a stranger or somebody at work',()=>{
  const {friends,who,open}=setUp(), c=open();assert.equal(c.can(who),false);
  friends.add(who,3);assert.equal(c.can(who),false,'met is not enough');friends.add(who,0,{sw:true});assert.equal(c.can(who),true,'sweet talk they liked');
  const other=whoIs('SUMMIT LODGE',9);friends.add(other,8);assert.equal(c.can(other),true,'a friend');assert.equal(c.can({...other,staff:true}),false);
  assert.ok(asksFor(other,friends,{number:true}).some(a=>a[0]==='number'));assert.equal(c.add(other),true);assert.equal(c.can(other),false);assert.equal(c.add(other),false);
});
test('they write to you now and then, and never again before you have answered',()=>{
  const {store,friends,who,later,open}=setUp(), c=open();friends.add(who,8);c.add(who);assert.equal(c.due(),null,'not at once');
  later(FIRST+1);const hi=c.due();assert.ok(hi.text.includes(who.name));assert.equal(c.unread(),1);later(REST*3);assert.equal(c.due(),null);
  const was=friends.get(who.id).p;assert.ok(c.reply(who.id,0));assert.equal(c.unread(),0);assert.equal(friends.get(who.id).p,was+1);assert.equal(c.reply(who.id,1),'','only once');
  const about=()=>({near:true,trail:'Long Way Home',night:false}), seen=new Set(['hi']);
  for(let i=0;i<60;i++){later(Math.max(REST,EVERY)+1);const m=c.due(about);if(!m)continue;const l=c.lines(who.id).at(-1);assert.ok(!/[{}]/.test(m.text),m.text);assert.equal(l.replies.length,3);seen.add(l.text);c.reply(who.id,i%3);}
  assert.ok(seen.size>8,'plenty to say');assert.deepEqual(open().rooms(),c.rooms(),'it is all still there after a restart');assert.ok(JSON.parse(store.getItem('steez-contacts')).list[who.id].log.length<=14);
});
test('say you are coming, and they look out for you for a while',()=>{
  const {friends,who,later,open}=setUp(), c=open();friends.add(who,8);c.add(who);later(FIRST+1);c.due();c.reply(who.id,0);let met=false;
  for(let i=0;i<60&&!met;i++){later(REST+1);if(!c.due(()=>({near:true})))continue;const k=TEXTS.find(t=>c.lines(who.id).at(-1).replies[0]===t[3][0][0]), n=k[3].findIndex(r=>r[3]==='meet');c.reply(who.id,Math.max(0,n));met=n>=0;}
  assert.ok(met);assert.equal(c.waiting,who.id);later(41*6e4);assert.equal(c.waiting,null);
  c.remove(who.id);assert.equal(c.size,0);assert.equal(c.can(who),true,'you can swap again');
});
test('every message is whole sentences with three answers, and no two are the same',()=>{
  assert.equal(new Set(TEXTS.map(t=>t[0])).size,TEXTS.length);
  for(const [id,,text,answers] of TEXTS){assert.match(text,/[.!?]$/,id);assert.equal(answers.length,3,id);for(const [say,back,plus,what] of answers){assert.ok(say.length<48,say);assert.match(back,/[.!?]$/,back);assert.ok(plus>=0&&plus<=2);assert.ok(!what||what==='meet'||GIVES[what],what);}}
});
test('needs go up and down by themselves, and what you do for somebody fills them for a while',()=>{
  const {needs,later,store}=setUp(), id='SUMMIT LODGE#2', by={food:'eat',warm:'sit',fun:'dance',company:'talk'};let low=0, just=0;
  for(let i=0;i<200;i++){for(const n of needs.of(id))assert.ok(n.v>=0&&n.v<=1);const w=needs.want(id);if(w){low++;assert.ok(needs.fits(id,by[w.k]));const v=needs.of(id).find(n=>n.k===w.k).v;assert.ok(v<LOW);if(needs.give(id,by[w.k]))just++;assert.ok(needs.of(id).find(n=>n.k===w.k).v>v);}later(9*6e4);}
  assert.ok(low>15&&low<190,'sometimes they want something: '+low);assert.equal(just,low);assert.equal(needs.give(id,'nothing'),false);assert.deepEqual(Object.keys(NEEDS),Object.keys(by));
  const again=makeNeeds(store,()=>1e12);assert.equal(again.of(id).length,4);needs.forget();assert.equal(store.getItem('steez-needs'),'{}');
});
