/* Who you are playing with, in plain words: solo, sharing this screen, or online. The pause menu says it, with a switch between the menu for one and the menu for more,
   and the ride screen says it before you push off (hub.js). No DOM, so tests can run it. */
(function(root){
'use strict';
const ART={solo:'<circle cx="12" cy="8" r="3.6"/><path d="M5 20c.6-4.6 3.2-6.6 7-6.6s6.4 2 7 6.6"/>',
  split:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 5v14"/>',
  online:'<circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.2M12 3.4c5 5.2 5 12 0 17.2M12 3.4c-5 5.2-5 12 0 17.2"/>'};
const NAME={solo:'Solo',split:'Split screen',online:'Online'};
/* now: {split, code, lobby, others, joined, lesson, contest, story} -> what is on, and one line about it. */
function modeOf(now){
  const id=now.split?'split':now.code||now.lobby?'online':'solo', n=now.others||0;
  const online=now.lobby?'You are riding with other players on a shared mountain.':!now.joined?'Connecting to your group…':n?`${n+1} of you are riding together online.`:'Your group is open. Nobody else has joined yet.';
  const line=id==='split'?'You are sharing this screen.':id==='online'?online:now.lesson?'You are in a lesson. Only you are playing.':now.contest?'You are in a contest against the computer.':now.story?'You are in the story. Only you are playing.':'You are riding alone. The other riders are the computer.';
  return {id,name:NAME[id],line,live:id==='online'&&!!now.joined};
}
const icon=id=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ART[id]}</svg>`;
/* The switch at the top of the pause menu: which menu you look at. Looking changes nothing about the ride. */
const SIDES={solo:'Single player',multi:'Multiplayer'}, FACE={solo:ART.solo,multi:'<circle cx="8.5" cy="8.5" r="3.2"/><path d="M2.5 19.5c.5-4 2.7-5.8 6-5.8s5.5 1.8 6 5.8M15 5.6a3.2 3.2 0 0 1 0 5.9M17.3 14.2c2.4.6 3.8 2.4 4.2 5.3"/>'};
const sideOf=m=>m.id==='solo'?'solo':'multi';
const sides=on=>Object.keys(SIDES).map(k=>`<button data-side="${k}" aria-pressed="${k===on}"><svg viewBox="0 0 24 24" aria-hidden="true">${FACE[k]}</svg><span>${SIDES[k]}</span></button>`).join('');
// Who you are riding with right now, and the way out of a group or a split screen. `leaving` asks first, because it ends your place in the group.
function status(m,{leaving=false,fixed=false}={}){
  if(leaving)return `<p>Leave your group and ride alone?</p><div class="modeAsk"><button data-mode="leave">Leave</button><button data-mode="stay">Stay online</button></div>`;
  return `<p role="status"${m.live?' class="live"':''}>${m.line}</p>${m.id==='solo'||fixed?'':`<button class="modeOut" data-mode="solo">${m.id==='split'?'End split screen':'Leave group'}</button>`}`;
}
root.PLAYMODE={modeOf,sides,sideOf,status,icon,NAME};if(typeof module!=='undefined')module.exports=root.PLAYMODE;
})(globalThis);
