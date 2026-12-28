/* The player's pocket: in-game cash, energy and things they own. Kept on this device, never real money.
   The story and side challenges earn, the lodge sells and feeds, and riding tires you. No DOM and no imports, so tests can use it. */
const KEY='steez-wallet', FULL=100, MOST=1e6;
const mem={}, box=()=>{try{return globalThis.localStorage||null;}catch{return null;}};
const whole=(n,top)=>Number.isFinite(+n)?Math.max(0,Math.min(top,+n)):0;
function read(){
  let d;try{d=JSON.parse(box()?.getItem(KEY)??mem[KEY]??'{}');}catch{}
  if(!d||typeof d!=='object')d={};
  return {cash:Math.floor(whole(d.cash,MOST)),energy:d.energy===undefined?FULL:whole(d.energy,FULL),own:Array.isArray(d.own)?d.own.filter(x=>typeof x==='string'):[],meals:Math.floor(whole(d.meals,99)),log:Array.isArray(d.log)?d.log.slice(-20):[]};
}
function write(d){const t=JSON.stringify(d);mem[KEY]=t;try{box()?.setItem(KEY,t);}catch{}hear.forEach(f=>f(d));return d;}
const hear=new Set();
// Called with {cash, energy, own, log} after every change. Returns a way to stop listening.
export const onChange=f=>{hear.add(f);return ()=>hear.delete(f);};
export const cash=()=>read().cash;
export function earn(n,why=''){n=Math.floor(whole(n,MOST));const d=read();if(!n)return d.cash;d.cash=Math.min(MOST,d.cash+n);d.log=[...d.log,{n,why,at:Date.now()}].slice(-20);return write(d).cash;}
// False, and nothing changes, when there isn't enough or the price makes no sense.
export function spend(n,why=''){if(!Number.isFinite(+n)||+n<0)return false;n=Math.ceil(+n);const d=read();if(d.cash<n)return false;d.cash-=n;d.log=[...d.log,{n:-n,why,at:Date.now()}].slice(-20);write(d);return true;}
export const energy=()=>read().energy;
export const eat=n=>{const d=read();d.energy=Math.min(FULL,d.energy+whole(n,FULL));return write(d).energy;};
export const tire=n=>{const d=read();d.energy=Math.max(0,d.energy-whole(n,FULL));return write(d).energy;};
// Food somebody else pays for, for the next time you stand at a counter.
export const meals=()=>read().meals;
export const treat=(n=1)=>{const d=read();d.meals=Math.min(99,d.meals+n);return write(d).meals;};
export const treated=()=>{const d=read();if(!d.meals)return false;d.meals--;write(d);return true;};
export const owns=id=>read().own.includes(id);
export const own=id=>{const d=read();if(!d.own.includes(id)){d.own.push(id);write(d);}};
export const lose=id=>{const d=read();if(d.own.includes(id)){d.own=d.own.filter(x=>x!==id);write(d);}};
// The last twenty things earned (n above 0) and spent (below 0): {n, why, at}.
export const history=()=>read().log;
// Everything that is yours, as ids: `phone:<model>`, `gear:<id>` and, for a lost mitten picked up on the hill, `found:<where>`.
export const mine=()=>read().own;
