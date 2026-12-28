/* The score sheet of a park, as you see it: in the builder, on a park somebody sent you, in the gallery and on the game's own parks. The numbers come
   from parkflow.js and docs/park-flow.md says what they mean. */
import {flow,stops} from './parkflow.js';
const LEAST=3, kept=new Map();
// The sheet for a course, or null when there is too little on it to call it a park. Remembered by the name of the run.
export function scoreOf(course,key=''){
  if(key&&kept.has(key))return kept.get(key);
  const f=stops(course).length<LEAST?null:flow(course);if(key){if(kept.size>40)kept.clear();kept.set(key,f);}return f;
}
export const word=n=>n>=85?'Flows all the way':n>=70?'Flows well':n>=50?'Flows in places':'Stop and start';
/* `f` from scoreOf, `speed(m/s)` writes a speed the way the player likes it. `parts` false leaves out what the flow score is made of. */
export function sheetHtml(f,speed,parts=true){
  const fact=(name,value,note)=>`<div><dt>${name}</dt><dd>${value}<small>${note}</small></dd></div>`;
  return `<div class="scoreSheet"><p class="flowScore"><b>${f.score}</b><span>Flow<small>${word(f.score)}</small></span></p><dl>${fact('Technical',f.technical,'How exact you have to be')}${fact('Difficulty',f.level,`${f.difficulty} of 100`)}${fact('Top speed',speed(f.top),'Best line, no stops')}${fact('Drop',Math.round(f.drop)+' m','Top to bottom')}</dl>${parts?`<ul class="flowParts">${f.parts.map(p=>`<li><span>${p.name}</span><i style="--p:${p.score/100}"></i><b>${p.score}</b></li>`).join('')}</ul>`:''}</div>`;
}
