/* Snowboard flips. Which one it is comes down to where the board points while you go over:
     along the way you are riding   over the nose is a tamedog, back over the tail a wildcat. Seen from the front it is a cartwheel.
     turned across it               over the toes is a front flip, over the heels a backflip, chest or back first, and the board comes straight again to land.
   To turn it across, hold the grab thumb in the middle (the shifty) as you go over. Chest down the hill, unless the stick leans to a side: the
   board's nose goes that way. It is laid over the flight: how far you have spun, where you land and the flip itself are all left alone.
     square     how far the board is turned across, -1 to 1, + to the left
     squareTo   the side it is being turned to, 0 for none
     squared    the side it was on while you went over, for the name
     flipNow    what it would be called if you landed it now, for the screen */
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), pi=Math.PI;
export const SIDEFLIP={square:0,squareV:0,squareTo:0,squared:0,flipNow:''};
export const startFlip=p=>{p.square=p.squareV=p.squareTo=p.squared=0;p.flipNow='';};
const switched=p=>Math.cos(p.startYaw-p.turn)<0?-1:1, chest=p=>(p.goofy?-1:1)*switched(p); // turned this way, the chest looks down the hill
const straight=p=>Math.abs(Math.sin(p.yaw-p.turn))<.35&&Math.abs(p.axis)<.25;
export function sideFlip(p,dt){
  if(p.board&&!p.slip&&Math.abs(p.pitch)>1.7)p.flipNow=flipName(p,Math.sign(p.pitch));
  if(!p.board||p.slip||p.fromRail&&!p.squareTo&&p.left<.5)return;
  const asks=p.held&&!p.carry&&(p.sector===null||p.sector==='rest'), over=Math.abs(p.flip)>2.6, round=Math.abs(p.pitch)>4.4&&Math.abs(p.flip)<3.5, back=p.left<.36||round;
  if(!p.squareTo){if(asks&&over&&!back&&straight(p))p.squareTo=Math.abs(p.move)>.2?Math.sign(p.move):chest(p);}
  else if(back||!asks&&p.airTime>.3)p.squareTo=0;
  else if(Math.abs(p.move)>.2&&Math.abs(p.pitch)<1.6)p.squareTo=Math.sign(p.move); // still time to pick the other side
  if(p.squareTo)p.trace=null;
  // A quick, damped swing of the hips there, and in good time back.
  const w=p.squareTo?14:back&&!round?15:9;p.squareV+=(w*w*(p.squareTo-p.square)-1.9*w*p.squareV)*dt;p.square+=p.squareV*dt;
  if(Math.abs(p.square)>.7&&over)p.squared=Math.sign(p.square);
}
// While it is across the stick has already said where you go, so it doesn't spin you as well.
export const turnedAcross=p=>!!p.board&&(!!p.squareTo||Math.abs(p.square)>.05);
export const squareYaw=p=>p.square*pi/2;
export const many=n=>['','','Double ','Triple ','Quad '][n]??n+'x ';
/* `flips` counts forward, the way you are travelling, as +. */
export function flipName(p,flips){
  const n=Math.abs(flips);if(!n)return '';
  const toes=flips*p.squared*chest(p)>0, name=p.squared?toes?'front flip':'backflip':flips>0?'tamedog':'wildcat', lots=many(n);
  return (switched(p)<0?'Switch ':'')+lots+(lots?name:name[0].toUpperCase()+name.slice(1));
}
