// Gathers what the landing page says about tricks and hills straight from the game.
//   node tools/landing/data.mjs > public/homedata.js
import {createRequire} from 'node:module';
import {RUNS,loadRun,makeCourse} from '../../public/course.js';
const need=createRequire(import.meta.url), study=need('../../public/lessons.js'), T=need('../../public/tricks.js');
// id, first and last moment filmed (the same as the pictures in site/media), and the step shown first
const PICK=[['360safety',5,21,3],['270on',4,21.5,2],['cork7',5,21,2],['b-indy',5,21,2],['b-method',5,21,2],['b-board',4,21.5,4]];
// The page has no orbit control, so tips about it stay in the game.
const here=s=>s.split(/(?<=[.?!]) /).filter(x=>!/orbit/i.test(x)).join(' ');
const tricks=PICK.map(([id,lo,hi,show])=>{const t=T.byId[id];return {id,sport:t.sport,name:t.name,lo,hi,show,fix:t.fix,steps:study(t,t.sport==='board').map(({lo,hi,title,thought,eyes,body,feet})=>({lo,hi,title,thought,eyes:here(eyes),body:here(body),feet:here(feet)}))};});
const NAMES={tremtopnansen:'Nansen, Tremblant',payday:'PayDay, Park City',dreammaker:'Dream Maker, Killington',rukalong:'Ahonlaita, Ruka',freeway:'Freeway, Breckenridge'}, hills=[];
for(const id in NAMES){
  await loadRun(id);const c=makeCourse(RUNS[id]), end=c.finish, top=c.base(0), n=60;let steep=0;
  for(let s=0;s+20<end;s+=5)steep=Math.max(steep,Math.atan((c.base(s)-c.base(s+20))/20)*180/Math.PI);
  hills.push({name:NAMES[id],long:Math.round(end),drop:Math.round(top-c.base(end)),steep:Math.round(steep),d:'M'+Array.from({length:n+1},(_,i)=>`${Math.round(end*i/n)} ${Math.round(top-c.base(end*i/n))}`).join('L')});
}
// When each cut of the hero film starts, and what the game called the trick.
const film=[[0,'Left 540 safety'],[3.6,'Railslide'],[6.6,'Switch 540 safety']];
console.log('/* Made by tools/landing/data.mjs from the game\'s trick library and terrain. Don\'t edit by hand. */\nconst HOMEDATA='+JSON.stringify({film,tricks,hills})+';');
