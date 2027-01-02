/* Getting the game onto the device you are holding. Today that is the web game put on the home screen or in the dock, the same one /play runs (manifest.webmanifest).
   When a signed app is ready, put its address in FILES and that device's button downloads it instead. */
const GETAPP=(()=>{
const FILES={mac:'',windows:'',ios:'',android:''};
// Which device, and how its browser lets a page become an app. iPads say they are Macs, but a Mac has no touch screen.
function device(ua,touch=0){
  const os=/iPhone|iPod|iPad/.test(ua)||/Macintosh/.test(ua)&&touch>1?'ios':/Android/.test(ua)?'android':/Macintosh/.test(ua)?'mac':/Windows/.test(ua)?'windows':'other';
  const inside=/Instagram|FBAN|FBAV|musical_ly|TikTok|BytedanceWebview|Snapchat|LinkedInApp|Line\//.test(ua)||/Android.*; wv\)/.test(ua); // opened from another app's own browser, which can't add anything
  const way=inside?'inside':os==='ios'?'share':/Firefox|FxiOS/.test(ua)?os==='android'?'menu':'other':os==='android'?'menu':/Edg\//.test(ua)?'edge':/Chrome|CriOS/.test(ua)?'chrome':os==='mac'&&/Safari/.test(ua)?'dock':'other';
  return {os,way};
}
const STEPS={
  share:['Tap the Share button, the square with an arrow. It may be behind the three dots.','Choose <b>Add to Home Screen</b>.','Leave <b>Open as Web App</b> on if you see it, then tap <b>Add</b>.'],
  menu:['Open the browser’s menu, the three dots.','Choose <b>Add to Home screen</b> or <b>Install app</b>.','Say yes, and look for the icon.'],
  dock:['Open the <b>File</b> menu at the top of the screen.','Choose <b>Add to Dock</b>.','Click <b>Add</b>.'],
  chrome:['Open Chrome’s menu, the three dots at the top right.','Choose <b>Cast, save and share</b>, then <b>Install page as app</b>.','Click <b>Install</b>.'],
  edge:['Open Edge’s menu, the three dots at the top right.','Choose <b>More tools</b>, then <b>Apps</b>, then <b>Install this site as an app</b>.','Click <b>Install</b>.'],
  inside:['Copy the link below.','Open Safari or Chrome and paste it.','Tap <b>Get the app</b> there.'],
  other:['Open this page in Chrome, Edge or Safari.','Press <b>Get the app</b> there.']};
return {FILES,device,STEPS};
})();
if(typeof module!=='undefined')module.exports=GETAPP;
else (()=>{
const $=id=>document.getElementById(id),{FILES,device,STEPS}=GETAPP,me=device(navigator.userAgent,navigator.maxTouchPoints),file=FILES[me.os]||'',hand=me.os==='ios'||me.os==='android';
const count=(name,more)=>{try{window.STATS?.hit?.(name,more);}catch{}}; // who is in these: docs/stats.md
const add=name=>fetch('/api/tally',{method:'POST',body:JSON.stringify({name,device:me.os}),keepalive:true}).catch(()=>{}); // everybody, as sums a day: src/tally.js
let ask=null,done=false;
$('appName').textContent={ios:/iPad|Macintosh/.test(navigator.userAgent)?'On your iPad.':'On your iPhone.',android:'On your phone.',mac:'On your Mac.',windows:'On your PC.'}[me.os]||'On your computer.';
$('appSteps').innerHTML=STEPS[me.way].map(s=>`<li>${s}</li>`).join('');
const state=()=>{$('app').dataset.state=done?'done':file||ask?'ready':'steps';};
if(!hand){const s=document.createElement('script');s.src='/qr.js';s.onload=()=>{$('appCode').innerHTML=QR.svg(location.origin+'/#app');$('appScan').hidden=false;};document.head.append(s);}
if(me.way==='inside'){const b=$('appCopy');b.hidden=false;b.onclick=async()=>{const u=location.origin+'/#app';try{await navigator.clipboard.writeText(u);b.textContent='Link copied';}catch{b.textContent=u;}};}
// The browser says when it can install with one press. Keep that offer for our own button.
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;state();});
addEventListener('appinstalled',()=>{done=true;ask=null;state();count('app_added',{device:me.os});});
document.querySelectorAll('[data-app]').forEach(a=>a.addEventListener('click',async e=>{
  add('press');count('get_app',{device:me.os,way:file?'file':ask?'press':me.way,from:a.dataset.app});
  if(done)return; if(file){e.preventDefault();location.href=file;return;} if(!ask)return;
  e.preventDefault();const p=ask;ask=null;try{p.prompt();await p.userChoice;}catch{}state();
}));
document.querySelectorAll('[data-beta]').forEach(a=>a.addEventListener('click',()=>add('beta')));
state();add('visit');
// The films above take their room late and push this part down, so hold on to it until the page is still or someone scrolls.
const hold=()=>{let left=40;const stop=()=>{left=0;},f=()=>{if(left--<1)return;const y=$('app').getBoundingClientRect().top;if(Math.abs(y)>4)scrollTo({top:scrollY+y,behavior:'instant'});setTimeout(f,60);};for(const n of ['wheel','touchstart','keydown','pointerdown'])addEventListener(n,stop,{once:true,passive:true});f();};
const here=()=>{if(location.hash==='#app')hold();};addEventListener('hashchange',here);addEventListener('load',here);
document.querySelectorAll('[data-app]').forEach(a=>a.addEventListener('click',e=>{if(!e.defaultPrevented)setTimeout(hold);}));
})();
