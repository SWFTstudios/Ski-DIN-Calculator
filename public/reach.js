/* What is in reach right now. Anything in the game can put something on your buttons: a door, a vending machine, a person.
     world.doable.add(p => [{label, icon, run, rank}])   gives back a way to take it off again
   It is asked again and again while you are off your skis or board, so return an empty list when nothing is near, and keep it quick. The highest `rank`
   gets the big button, on the phone, on a paired phone, on Enter and on a controller, and the next two get small ones. Usual ranks:
   what is in your hand 8, a door 6, something to buy 5, somebody to talk to 4, clicking into your skis 3, sitting down 2.5, carrying them 1.5.
   `label` is what happens, in a few words ("Open the door"). `icon` is one of ICONS in footpad.js. `id` keeps a button the same when its words change. */
export const RANK={hand:8,door:6,buy:5,talk:4,gear:3,seat:2.5,carry:1.5};
export const sorted=list=>list.map((o,i)=>[o,i]).sort((a,b)=>(b[0].rank??4)-(a[0].rank??4)||a[1]-b[1]).map(([o])=>o);
export const idOf=o=>'go:'+(o.id||o.label);
export function makeDoable(){
  const from=new Set();
  return {add(f){from.add(f);return ()=>from.delete(f);},
    // One that breaks must not take the others with it.
    list(p){const all=[];for(const f of from){try{for(const o of f(p)||[])if(o?.label&&typeof o.run==='function'&&(!(p?.sled>0)||o.id==='sled')/* on a snowmobile you can only get off */)all.push(o);}catch(e){from.delete(f);console.error(e);}}return sorted(all);}};
}
