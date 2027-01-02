/* The free demo: SWFT Mountain, act one of the story, the lessons, and a list of things to try. How it works: docs/demo.md.
   It is on at the address /demo, and everywhere for whoever may not play the full game (`full`, set by hub.js). No DOM, so tests can run it. */
(function(root){
'use strict';
const HERE=/^\/demo\/?$/.test(root.location?.pathname||'');
const HILL='laps', RUNS=[HILL,'academy'];
// The pages of the pause menu that belong to the demo. Every other one leads to the page about the full game.
const PAGES=['demo','full','story','skills','saves','texts','favors','patrol','people','kit','dares','map','weather','practice','hill','record','film','photo','aid','rider','flag','colors','academy','news','help','privacy',
  'keyboard','controls','controller','phone','rumble','sound','camera','graphics','speed','language','screen','landing'];
/* Things to try. `met(x)` looks at the ride: x is {act, feat, eye, night, watched, sport, look, talk, from}, where from is the sport and look you came with. `page` or `link` is where its button goes. */
const TASKS=[
  {id:'act',title:'Play act one',how:'Ride around, then enter your first competition.',page:'story',met:x=>x.act},
  {id:'rail',title:'Slide a rail or a box',how:'Pop just before it and land on top. The first ones are low and wide.',met:x=>x.feat?.kind==='rail'},
  {id:'eye',title:'Ride through the goggles',how:'Pick POV under Camera, or press the View button.',page:'camera',met:x=>x.eye},
  {id:'night',title:'Ride at night',how:'Pick Night. The floodlights come on down the whole trail.',page:'weather',met:x=>x.night},
  {id:'watch',title:'Watch your run back',how:'Every run films itself. Tap Edit clip at the bottom.',page:'record',met:x=>x.watched},
  {id:'look',title:'Change your outfit',how:'Jackets, pants, hats, gloves. Put on something new.',link:'#wardrobe',met:x=>!!x.from&&x.look!==x.from.look},
  {id:'sport',title:'Swap skis and snowboard',how:'The same mountain feels brand new.',page:'rider',met:x=>!!x.from&&x.sport!==x.from.sport},
  {id:'talk',title:'Talk to somebody',how:'Stop at the bottom, step out of your gear and walk up to them.',met:x=>x.talk}
];
const FULL=[
  ['Seven acts','A new phone, a crew, sponsors and the world final.'],
  ['Every mountain','Nine real resorts, and made-up worlds no resort could build.'],
  ['Ride with friends','Up to eight of you online, or split screen on one TV.'],
  ['Contests','Slopestyle, halfpipe, big air and races.'],
  ['Build your own','Parks and whole mountains, sent to friends as a link.']
];
const clean=o=>({done:o?.done&&typeof o.done==='object'?o.done:{},from:o?.from||null,act:o?.act==='on'||o?.act==='told'?o.act:''});
// Looks at the ride and says what you just tried for the first time.
function look(d,x){
  if(!d.from)d.from={sport:x.sport,look:x.look};
  return TASKS.filter(t=>!d.done[t.id]&&t.met({...x,from:d.from})).map(t=>{d.done[t.id]=1;return t;});
}
const left=d=>TASKS.filter(t=>!d.done[t.id]), next=d=>left(d)[0]||null;
function tryHtml(d,esc){
  const n=TASKS.length-left(d).length, act=!!d.done.act;
  return `<div class="demoTry"><p>${!act?'One mountain, the first act of the story, and a taste of the rest. It’s free.':n===TASKS.length?'You’ve tried it all. The rest of the mountains are waiting.':'That was act one. Look around, there is more to try here.'}</p>
    <h3>${n} of ${TASKS.length} tried</h3><ul class="goals">${TASKS.map(t=>`<li class="${d.done[t.id]?'ok':t===next(d)?'now':''}"><i aria-hidden="true">${d.done[t.id]?'✓':''}</i><span><b>${esc(t.title)}</b><small>${d.done[t.id]?'Done':esc(t.how)}</small></span>${d.done[t.id]?'':t.page?`<button data-page="${t.page}" aria-label="Show me: ${esc(t.title)}">Show me</button>`:t.link?`<a class="btn" href="${t.link}" data-leave aria-label="Show me: ${esc(t.title)}">Show me</a>`:''}</li>`).join('')}</ul>
    <button data-page="full"${act?' class="main"':''}>What’s in the full game</button></div>`;
}
// `owned`: this player may play everything, and only came to look at the demo. Otherwise data-game opens the way to get it.
function fullHtml(owned,esc){
  return `<div class="demoFull"><p>This is the demo. The full game has all of this:</p><dl class="facts">${FULL.map(([a,b])=>`<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
    ${owned?'<a class="btn main" href="/play#ride">Play the full game</a>':'<button class="main" data-game>Get the full game</button>'}<small>Your rider, your tricks and your story come with you on this device.</small></div>`;
}
const DEMO={HERE,HILL,PATH:HERE?'/demo':'/play',full:()=>true,get on(){return HERE||!DEMO.full();},hill:r=>RUNS.includes(r),page:k=>PAGES.includes(k),PAGES,TASKS,clean,look,left,next,tryHtml,fullHtml};
root.DEMO=DEMO;if(typeof module!=='undefined')module.exports=DEMO;
})(globalThis);
