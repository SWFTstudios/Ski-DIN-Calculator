// The land around the resorts (wilds.js): one piece of ground shared by neighbours, real summits, crossing from map to map, and getting up there.
import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCourse,RUNS} from '../public/course.js';
import {across,NEXT} from '../public/wilds.js';
import {spawn,advance,skin,bindings} from '../public/freeride.js';
import {inView,onTop,tall} from '../public/summits.js';
import './fixtures/load-runs.mjs';
const A=makeCourse(RUNS.copproam), B=makeCourse(RUNS.brecroam), K=makeCourse(RUNS.keysroam), wild=(c,s,x)=>c.land.inside(s,x)===0;
const between=(from,to,n,each)=>{let done=0;for(let i=0;done<n&&i<n*40;i++){const k=(i*.618034)%1, j=(i*.414214)%1, r=to.land.me, q=from.land.me, e=q.e+(r.e-q.e)*k+(j-.5)*3000, h=q.n+(r.n-q.n)*k+(j-.5)*9000, a=from.fromEarth(e,h), b=to.fromEarth(e,h);if(wild(from,...a)&&wild(to,...b)){each(a,b,e,h);done++;}}assert.equal(done,n);};
test('Neighbours agree on the ground and the trees between them',()=>{
  for(const [from,to] of [[A,B],[B,K],[K,A]])between(from,to,300,([s,x],[u,v])=>{
    assert.ok(Math.abs(from.ground(s,x)+from.land.me.top-to.ground(u,v)-to.land.me.top)<1e-6);assert.ok(Math.abs(from.woods(s,x)-to.woods(u,v))<1e-6);
  });
  let trees=0;between(A,B,25,([s,x],[u,v])=>{const key=(c,t)=>c.onEarth(t.s,t.x).map(n=>n.toFixed(1)).join(), there=new Set(B.around(u,v,45).map(t=>key(B,t)));for(const t of A.around(s,x,25)){trees++;assert.ok(there.has(key(A,t)),'a tree is missing on the other map');}});assert.ok(trees>40,trees+' trees');
});
test('Crossing onto the next map keeps the place, the speed and the way you are going',()=>{
  const k=across(A.land,B.land), e=B.land.me.e-NEXT+10, n=B.land.me.n+300, [s,x]=A.fromEarth(e,n);
  const p=Object.assign(spawn(A,s,x),{base:.4,turn:.2,v:12}), way=p.base+p.turn, ahead=A.onEarth(s+Math.cos(way),x+Math.sin(way));
  k.move(p);assert.ok(Math.hypot(...B.onEarth(p.s,p.x).map((v,i)=>v-[e,n][i]))<1e-6);assert.ok(Math.abs(p.y-B.height(p.s,p.x))<.01);
  const w=p.base+p.turn, now=B.onEarth(p.s+Math.cos(w),p.x+Math.sin(w));assert.ok(Math.hypot(now[0]-ahead[0],now[1]-ahead[1])<1e-6);assert.equal(p.v,12);
  assert.equal(A.land.coming(s,x).run,'brecroam');assert.ok(A.land.coming(s,x).far<NEXT&&A.land.gone(s,x)>1000);
});
test('The summits are where and as high as they really are',()=>{
  const near=(c,name,m)=>{const k=c.peaks.find(o=>o.name===name);assert.ok(k,name);const h=c.ground(k.s,k.x)+c.land.me.top;assert.ok(Math.abs(h-m)<30,`${name} ${h.toFixed(0)} m`);return k;};
  const q=near(A,'Quandary Peak',4350);near(B,'Quandary Peak',4350);near(A,'Jacque Peak',4026);
  assert.ok(A.peaks.length>60);assert.equal(onTop(A,q).name,'Quandary Peak');assert.equal(onTop(A,{s:q.s+80,x:q.x}),null);
  const list=inView(A,q);assert.ok(list.length>=5);assert.ok(!list.some(o=>o.peak===q)); // from the highest top around you see plenty of others, never the one you stand on
  assert.equal(tall(4350),'4,350 m');assert.equal(tall(4350,true),'14,272 ft');
});
test('Skins climb what skis alone cannot, hold on the way up, and boots get there too',()=>{
  const spot=g=>{for(let i=0;i<4e5;i++){const s=800+i*7.3%3000, x=-2600-i*3.1%900;if(A.woods(s,x)>.02)continue;const a=(A.height(s+6,x)-A.height(s-6,x))/12, b=(A.height(s,x+6)-A.height(s,x-6))/12;if(Math.abs(Math.hypot(a,b)-g)<.01)return {s,x,up:Math.atan2(b,a)};}};
  const climb=(g,how)=>{const o=spot(g), p=Object.assign(spawn(A,o.s,o.x),{own:true,base:o.up,going:true});A.at(p);if(how==='skins'){assert.ok(skin(p));assert.equal(p.skins,1);}if(how==='foot'){bindings(p);p.haul=p.jog=true;}const y=p.y;for(let i=0;i<600;i++){p.gas=1;p.move=0;advance(p,A,1/120,false,true);}const up=p.y-y;if(how==='skins'){for(let i=0;i<600;i++){p.gas=0;advance(p,A,1/120,false,true);}assert.ok(p.y-y>up-.3,'slid back');}return up;};
  for(const g of [.35,.5,.6])assert.ok(climb(g,'skins')>3.5,`skins at ${g}: ${climb(g,'skins')}`);
  assert.ok(climb(.6,'skins')>climb(.6,'skis')*1.5);assert.ok(climb(.6,'foot')>3);
  const b=spawn(A,2000,-3000);b.board=true;assert.equal(skin(b),false);
});
