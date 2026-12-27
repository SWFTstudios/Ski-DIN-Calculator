/* Who you are playing with, in plain words: solo, sharing this screen, or online. The pause menu shows it at the top and lets you change it,
   and the ride screen says it before you push off (hub.js). No DOM, so tests can run it. */
(function(root){
'use strict';
const ART={solo:'<circle cx="12" cy="8" r="3.6"/><path d="M5 20c.6-4.6 3.2-6.6 7-6.6s6.4 2 7 6.6"/>',
  split:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 5v14"/>',
  online:'<circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.2M12 3.4c5 5.2 5 12 0 17.2M12 3.4c-5 5.2-5 12 0 17.2"/>'};
const NAME={solo:'Solo',split:'Split screen',online:'Online'}, OFFER={solo:'Just you',split:'On this screen',online:'From anywhere'};
/* now: {split, code, lobby, others, joined, lesson, contest, story} -> what is on, and one line about it. */
function modeOf(now){
  const id=now.split?'split':now.code||now.lobby?'online':'solo', n=now.others||0;
  const online=now.lobby?'You are riding with other players on a shared mountain.':!now.joined?'Connecting to your group…':n?`${n+1} of you are riding together online.`:'Your group is open. Nobody else has joined yet.';
  const line=id==='split'?'You are sharing this screen.':id==='online'?online:now.lesson?'You are in a lesson. Only you are playing.':now.contest?'You are in a contest against the computer.':now.story?'You are in the story. Only you are playing.':'You are riding alone. The other riders are the computer.';
  return {id,name:NAME[id],line,live:id==='online'&&!!now.joined};
}
const icon=id=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ART[id]}</svg>`;
// The three ways to play side by side, the one you are in lit. `leaving` asks first, because it ends your place in the group.
function strip(m,{leaving=false,fixed=false}={}){
  if(leaving)return `<p>Leave your group and ride alone?</p><div class="modeAsk"><button data-mode="leave">Leave</button><button data-mode="stay">Stay online</button></div>`;
  return `${fixed?'':`<div class="modeRow" role="group" aria-label="How you are playing">${Object.keys(NAME).map(k=>`<button data-mode="${k}" aria-pressed="${k===m.id}"><b>${icon(k)}${NAME[k]}</b><small>${k===m.id?'Playing now':OFFER[k]}</small></button>`).join('')}</div>`}<p role="status"${m.live?' class="live"':''}>${m.line}</p>`;
}
root.PLAYMODE={modeOf,strip,icon,NAME};if(typeof module!=='undefined')module.exports=root.PLAYMODE;
})(globalThis);
