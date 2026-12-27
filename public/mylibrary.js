/* Your library: worlds and courses other players built that you want to keep. Each is a run whose name holds the whole layout, so a saved one opens without
   a signal and stays yours to ride even if it leaves the gallery. Kept on this device. The ones you build yourself are in builder.js and realmbuilder.js. */
import {decode as world,lendRealms} from './realm.js';
import {decode as park,lendParks} from './parks.js';
const KEPT='steez-library', FULL=200, TITLE=n=>String(n||'').replace(/[\p{C}\p{Zl}\p{Zp}]/gu,'').replace(/\s+/g,' ').trim().slice(0,24);
let list=[];
const opens=run=>typeof run==='string'&&!!(run.startsWith('own2')?world(run):park(run)), names=()=>{lendRealms(list);lendParks(list);};
export function loadLibrary(){try{list=(JSON.parse(localStorage.getItem(KEPT))||[]).filter(o=>o&&opens(o.run)).map(o=>({run:o.run,name:TITLE(o.name)||'A world',maker:TITLE(o.maker),id:/^[0-9a-f-]{36}$/.test(o.id)?o.id:'',at:+o.at||0}));}catch{list=[];}names();return list;}
const store=()=>{names();try{localStorage.setItem(KEPT,JSON.stringify(list));return true;}catch{return false;}};
export const library=()=>list, saved=run=>list.find(o=>o.run===run);
// Gives back '' or why it couldn't be kept.
export function save(o){if(saved(o.run))return '';if(list.length>=FULL)return 'Your library is full. Take something out first.';if(!opens(o.run))return 'That one can’t be opened.';
  list=[{run:o.run,name:TITLE(o.name)||'A world',maker:TITLE(o.maker),id:o.id||'',at:Date.now()},...list];if(store())return '';list=list.slice(1);store();return 'This device is out of room.';}
export function forget(run){list=list.filter(o=>o.run!==run);store();}
