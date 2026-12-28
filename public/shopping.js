/* Shopping by hand in Second Chair: what is in reach on the shelves, taking a closer look, trying it on, buying it or putting it back. No graphics in
   here. inside.js says where everything hangs, shopview.js draws it, and `shelf` (hub.js) knows the prices, your cash and what you wear.
   It is all the game's own cash. The KIOSK rail is free to wear and has no prices. */
const wrap=a=>a-Math.round(a/(2*Math.PI))*2*Math.PI, REACH={phone:2.1,ktop:2.3,gtop:2,gdeck:2.1,geyes:1.9,ghat:1.9}, KEEN={gtop:'jackets',gdeck:'graphics',geyes:'goggles',ghat:'hats'};
// What Sal says when you pick a thing up. Sal never oversells.
export const PITCH={
  glacier:'That one breathes. Good on a long climb, good on a cold chair.', leopard:'Warm, that one. You will not lose anybody in a crowd either.', dawn:'Sun coming up over the back bowls. I ride first chair to see it for real.',
  aurora:'Saw those lights once, up north. Whoever stitched this did too.', gold:'Loud. You had better land something in it.', berry:'Clean lens, no scratches. Best one for flat light.', deepice:'Good for a bright day. Clean.',
  goldlens:'Bright sun, wet snow, that is the one you want.', sunset:'Wool. The pom does nothing, and everybody wants the pom.', goldlid:'A lid is a lid. This one shines. Wear one either way.',
  ridge:'Fresh graphic. I press them on in the back while you wait.', swell:'A friend at the coast drew that. Clean lines.', tiger:'Nobody will take yours by mistake.',
  mirrorvisor:'Clips to your lid and comes down past your nose. Good in wet snow.', boom:'You look out of the two Os. Clean fun.', superstar:'Two people wore those in a contest once. Both won something.', sweetheart:'Everything is a bit pinker in those.', slats:'You see between the slats. Mostly.',
  matinee:'From the old movie house. One red eye, one blue.', paperbag:'My lunch came in it. Five dollars, holes included.', moto:'Covers your chin too. The racers like it.'
};
const ON=['Clean.','That fits you.','Turn round. Yep. Clean.','Looks like it was waiting for you.'], SOLD=['Yours. Go get it dirty.','Good pick. No bag, wear it out.','Sold. Come tell me how it rides.'], SHORT='No rush. It will hang here. Ride a few runs and come back.';
export function makeShopping({P,room,shelf,phones=()=>null,buyPhone=()=>false,rand=Math.random}){
  const any=l=>l[rand()*l.length|0];let open=null, k=0, kiosk=0, tried=false, inside=null;
  const spot=(r,w)=>r.outof(w.at[0],w.at[2]), far=(r,w)=>{const [s,x]=spot(r,w);return Math.hypot(s-P.s,x-P.x);}, on=w=>w.slot==='phone'?!!phones()?.length:!!shelf(), of=w=>shelf()?.look(w.slot,w.id);
  const name=w=>w.slot==='phone'?'the phones':w.slot==='ktop'?'the KIOSK rail':of(w)?.name;
  function show(w){open={w,worn:false,line:'',at:k=0,pick:null};if(w.slot==='ktop')rack();else if(w.slot==='phone')open.line='Plenty of cracked ones came through this week. These all work.';else open.line=PITCH[w.id]||'Have a good look.';}
  const rack=()=>{const l=shelf().rack, o=l[kiosk=(kiosk+l.length)%l.length];open.line=`${o.name}, ${o.way}`;open.piece=o;};
  function near(){
    const r=room();if(!r?.store||open||P.hang||P.haul)return [];const face=P.turn+(P.base||0);let best=null, least=1e9;
    for(const w of r.wares){const d=far(r,w);if(d>REACH[w.slot]||!on(w))continue;const [s,x]=spot(r,w), off=Math.abs(wrap(Math.atan2(x-P.x,s-P.s)-face)), n=d+off*.7;if(n<least){least=n;best=w;}}
    return best?[{label:`Look at ${name(best)}`,run:()=>show(best)}]:[];
  }
  // The answers on the card, each with what it does. The words are the card's, so what you read is what happens.
  function list(){
    const {w}=open, sh=shelf(), away=['Put it back',close];
    if(w.slot==='phone'){
      const all=phones()||[];if(open.pick){const o=all.find(o=>o.id===open.pick);if(o&&!o.mine)return [[`Buy it for $${o.price}`,()=>{if(buyPhone(o.id)){open.line=any(SOLD);open.pick=null;}else open.line=SHORT;}],['See the others',()=>{open.pick=null;open.line='Take your time.';}]];}
      return [...all.map(o=>[o.mine?`${o.name}, yours`:`${o.name}, $${o.price}`,()=>{open.pick=o.id;open.line=o.note||o.name;}]),['Done looking',close]];
    }
    if(w.slot==='ktop'){const l=[[open.worn?'Next piece':'Try it on',()=>{if(open.worn)kiosk+=sh.colors(open.piece.id)-open.piece.at;open.worn=true;rack();sh.wear('ktop',open.piece.v);}]];
      if(!open.worn)l.push(['Next piece',()=>{kiosk+=sh.colors(open.piece.id)-open.piece.at;rack();}]);
      if(sh.colors(open.piece.id)>1)l.push(['Another color',()=>{const n=sh.colors(open.piece.id);kiosk+=open.piece.at+1<n?1:1-n;rack();if(open.worn)sh.wear('ktop',open.piece.v);}]);
      return [...l,open.worn?['Take it off',()=>{open.worn=false;sh.wear('ktop','');}]:null,[open.worn?'Keep it on':'Put it back',close]].filter(Boolean);}
    const o=of(w), deck=w.slot==='gdeck', more=()=>['Next one',()=>{const l=room().wares.filter(o=>KEEN[o.slot]&&(o.slot===w.slot||room().pieces[w.piece].kind==='island'&&o.piece===w.piece));show(l[(l.indexOf(w)+1)%l.length]);}];
    if(o.mine)return [o.worn?['Take it off',()=>{sh.wear(w.slot,'');open.worn=false;}]:[deck?'Put it on yours':'Put it on',()=>{sh.wear(w.slot,w.id);open.worn=!deck;open.line=any(ON);}],more(),open.worn?['Done',close]:away];
    const buy=[o.short?`Buy it: $${o.price}, you need $${o.short} more`:`Buy it for $${o.price}`,()=>{if(o.short||!sh.buy(w.slot,w.id))open.line=SHORT;else{open.line=any(SOLD);open.worn=!deck;}}];
    if(open.worn)return [buy,['Take it off',()=>{sh.back(w.slot);open.worn=false;open.line='No harm done.';}],['Keep it on, look round',close]];
    return [...deck?[]:[['Try it on',()=>{sh.wear(w.slot,w.id);tried=true;open.worn=true;open.line=any(ON);}]],buy,more(),away];
  }
  function close(){open=null;}
  return {
    offers:near, close, get open(){return !!open;}, get ware(){return open&&!open.worn?open.w:null;},
    answer(i){if(!open)return false;const a=list()[i];if(!a)return false;a[1]();return true;},
    get card(){
      if(!open)return null;const {w}=open, cash=shelf()?.cash??0, o=w.slot==='phone'||w.slot==='ktop'?null:of(w);
      return {name:w.slot==='phone'?'Phones':w.slot==='ktop'?'KIOSK':o.name,level:-1,line:open.line,answers:list().map(a=>a[0]),bye:'Close',pic:w.slot==='ktop'?open.piece.pic:null,note:w.slot==='ktop'?'Free to wear':w.slot==='phone'?`You have $${cash}`:o.worn&&o.mine?'Yours, and on':o.mine?'Yours':`$${o.price}. You have $${cash}`};
    },
    /* Every frame. `push` is how hard you push the stick: walking off puts the thing back. What you tried on and did not buy stays when you leave. */
    step(dt,push=0){
      const r=room(), store=r?.store?r:null;if(inside&&!store&&tried&&shelf()){tried=false;const n=shelf().back();if(n){P.msg=`${n===1?'What':'The things'} you tried on went back on the shelf`;P.ttl=2.4;}}inside=store;
      if(open&&(!store||push>.5&&(k+=dt)>.15||!on(open.w)))close();if(push<=.5)k=0;
      if(!open)return;P.v=0;open.at+=dt;
      if(!open.worn){const [s,x]=spot(store,open.w);P.turn+=wrap(Math.atan2(x-P.x,s-P.s)-(P.base||0)-P.turn)*(1-Math.exp(-5*dt));}
      else{const [a,z]=store.into(P.s,P.x), way=stand(store,a,z)[2]+store.p.way-(store.turned?.(P.s)||0);P.turn+=wrap(way-(P.base||0)-P.turn)*(1-Math.exp(-4*dt));}
      P.yaw=P.turn;
    },
    /* Where the camera looks from while you shop, in the measures of the room: {at,eye,me}. `me` is whether you are in the picture. */
    shot(tall=1.75,narrow=false){
      if(!open)return null;const r=room();if(!r?.store)return null;const far=narrow?1.4:1;
      if(open.worn){const [a,z]=r.into(P.s,P.x), [ex,ez]=stand(r,a,z), F=r.S.floor, head=['geyes','ghat'].includes(open.w.slot), d=head?.45:1;return {at:[a,F+tall*(head?.8:.5),z],eye:[a+(ex-a)*d,F+tall*(head?.95:.86),z+(ez-z)*d],me:true};}
      const {at,way,slot}=open.w, d={gtop:2.1,ktop:2.4,gdeck:2.2,phone:1.15}[slot]||.95, n=Math.sin(way), c=Math.cos(way), D=d*far, side=D*.28, up=slot==='phone'?.55:D*.12;
      return {at:[at[0],at[1]-D*.13,at[2]],eye:[at[0]+n*D+c*side,Math.min(at[1]+up,r.S.high-.4),at[2]+c*D-n*side],me:false};
    }
  };
}
/* The clearest way to look at you in the room: from where to stand the camera, [x, z, the way you should face]. The middle of the room comes first. */
export function stand(r,a,z,D=2.7){
  const mid=Math.atan2(-a,.4-z), hit=(x,q)=>Math.abs(x)>r.S.X-.35||Math.abs(q)>r.S.Z-.35||r.walls.some(w=>{const u=q-w.s, v=x-w.x, c=Math.cos(w.way), n=Math.sin(w.way);return Math.abs(v*c-u*n)<w.w/2+.15&&Math.abs(u*c+v*n)<w.d/2+.15;});let best=[a,z,mid], most=-1;
  for(let i=0;i<16;i++){const t=mid+(i%2?1:-1)*Math.ceil(i/2)*Math.PI/8;let d=0;while(d<D&&!hit(a+Math.sin(t)*(d+.1),z+Math.cos(t)*(d+.1)))d+=.1;const n=d-Math.ceil(i/2)*.06;if(n>most+1e-6){most=n;best=[a+Math.sin(t)*d,z+Math.cos(t)*d,t];}}
  return best;
}
/* What Sal has to say at the till when the story has nothing for you. Sal rides first chair every morning and leaves the seat beside it free. */
export const SAL=(cash=0,board=false)=>({line:cash<40?'Light pockets? Everybody has them the first winter. Touch whatever you like.':cash>250?'Somebody has been landing things. Have a look round.':`Come in, warm up. Take your time in here. The ${board?'board':'skis'} can wait outside.`,answers:[
  ['What is with the old chair?','Came off the lift out there when they put the new one in. Two seats. I ride up on one and I leave one free. You never know who needs a lift.'],
  ['What would you get first?',cash<40?'Nothing. Go ride. Finish a few runs, there is cash in that, and then we talk.':'Goggles. If you cannot see it, you cannot ride it. The berry ones, forty dollars, clean lens.'],
  ['How do I earn some cash?','Finish your runs. Ride a contest and land in the top three. Nobody ever paid me to stand still either.'],
  ['Just looking','Look all day. Looking is free.']]});
