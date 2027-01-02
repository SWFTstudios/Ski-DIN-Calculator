/* The small things people do with their bodies all day on a mountain: settling the goggles at the top, shaking the hands loose before a jump, a fist after the
   landing, a different way to stand on a long cat track, a different walk when the boots are heavy. They play by themselves, on foot and on the snow, and the
   moment you ask for something the body is back with you. Nothing in here changes a line, a speed or where you look in first person.
   Designed by hand, from what skiers and snowboarders do: none of it is a recording.

   A rider does one with `idle` (its number in IDLES, handling.js) and `idleT` (0 to 1 through it), plain numbers that replays and friends' screens already have.
   Recordings keep the number, so ADD NEW ONES AT THE END.

   One line each: id, name, when, seconds, what to look for, do(t, T), and what it needs.
   when    s standing on foot, w walking, q waiting on your skis or board, r riding along, d a jump is coming, l just landed one, m after a fall or a bad landing
   do      the body `t` seconds in, all of it on top of how you stand or ride anyway:
           a, b     the busy hand and the other one: [out, up, ahead] from the middle of the shoulders, in body heights. The goggles are about [.05,.07,.12],
                    the hip [.1,-.235,.05], hanging down [.15,-.29,.04]. wa, wb: how much of it, 0 to 1
           ka, kb   that hand lies on its own knee, ba, bb on its own boot, 0 to 1
           sa, sb   moves a hand from wherever it is, same measures
           crouch (0 to 1), lean (ahead), nod (down), hip [side, back], and to the side of the busy hand: tilt, twist, look, hip side
           fa, fb   that foot: [up, ahead, toes up]. On a snowboard both feet are on the board, so only the knees work
   needs   sport 'ski' or 'board', poles true or false, hands 0, 1 or 2 free ones, long: a way to stand or walk, not something you do */
import {follow} from './fluid.js';
const S=Math.sin, pi=Math.PI, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), ease=x=>{x=clamp(x);return x*x*x*(x*(6*x-15)+10);}, up=x=>Math.max(0,x);
const on=(t,a,b,by=.35)=>ease((t-a)/by+.0)*(1-ease((t-b)/by)); // there between two moments
const mx=(p,q,k)=>p.map((v,i)=>v+(q[i]-v)*k);
const go=(t,...keys)=>{let at=keys[0][1];for(let i=1;i<keys.length;i++)at=mx(at,keys[i][1],ease((t-keys[i-1][0])/(keys[i][0]-keys[i-1][0])));return at;}; // from place to place, never in a straight stop
const add=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z], beat=(t,a,b,f,by=.2)=>S((t-a)*f)*on(t,a,b,by);
const DOWN=[.15,-.29,.04], GOG=[.05,.075,.125], STRAP=[.03,-.005,.095], TOP=[.045,.215,.03], EAR=[.085,.09,.02], NAPE=[.035,.03,-.075], MOUTH=[.015,.025,.14], HIP=[.115,-.225,.03], ZIP=[.0,-.05,.125], BELLY=[.015,-.16,.125], MEET=[.012,-.1,.16], FAR=[-.09,-.03,.125], SKY=[.13,.27,.02], FRONT=[.1,-.08,.25];

export const HABITS=[
/* ---------- a hand and the gear ---------- */
['goggles-set','Seating the goggles','sqrm',2.4,'Two fingers on the frame, a small push, a wiggle of the head.',t=>({a:go(t,[.1,DOWN],[.7,add(GOG,0,0,.03)],[1.1,GOG],[1.7,GOG],[2.3,DOWN]),nod:.1*on(t,.5,1.5),look:.05*beat(t,.9,1.6,17)}),{hands:1}],
['goggles-wipe','Wiping the lens','sqr',2.8,'The thumb of the glove across the lens, one side to the other.',t=>({a:go(t,[.1,DOWN],[.7,add(GOG,.03,0,.02)],[1.3,add(GOG,-.07,.005,.02)],[1.8,add(GOG,.03,-.005,.02)],[2.7,DOWN]),nod:.08*on(t,.5,1.8),look:-.06*beat(t,.7,1.9,5.2)}),{hands:1}],
['goggles-up','Goggles up for a look','sq',4.2,'Pushed up on the helmet, a proper look at the hill, and down again.',t=>({a:go(t,[.1,DOWN],[.7,GOG],[1.2,add(TOP,0,-.05,.08)],[1.8,DOWN],[2.5,DOWN],[3,add(TOP,0,-.05,.08)],[3.5,GOG],[4.1,DOWN]),nod:.1*on(t,.5,1)-.1*on(t,1.3,2.7),look:.3*S((t-1.3)*3)*on(t,1.4,2.6)}),{hands:1}],
['chin-strap','Checking the chin strap','sqd',2.2,'Two fingers under the chin and a tug.',t=>({a:go(t,[.1,DOWN],[.7,STRAP],[1.1,add(STRAP,0,-.012,.01)],[1.4,STRAP],[2.1,DOWN]),nod:-.16*on(t,.5,1.3),tilt:.02}),{hands:1}],
['helmet-tap','Two taps on the helmet','sqdl',2.1,'Knuckles on the lid, twice. Ready.',t=>({a:go(t,[.05,DOWN],[.8,add(TOP,.02,.0,.02)],[.98,add(TOP,.04,.03,.02)],[1.16,add(TOP,.02,0,.02)],[1.32,add(TOP,.05,.03,.02)],[2.05,DOWN]),nod:.07*on(t,.7,1.25,.2)}),{hands:1}],
['helmet-shift','Shifting the helmet','sq',2.6,'Both hands on the shell, a little left and right until it sits.',t=>({a:go(t,[.1,DOWN],[.75,EAR],[1.8,EAR],[2.5,DOWN]),b:go(t,[.1,DOWN],[.75,EAR],[1.8,EAR],[2.5,DOWN]),look:.09*beat(t,.8,1.8,10),nod:.04}),{hands:2}],
['glove-tug','Pulling a glove on','sqrd',2.3,'One hand pulls the other cuff tight, the fingers stretch.',t=>({a:go(t,[.1,DOWN],[.6,add(MEET,.01,.015,.03)],[1.1,add(MEET,.055,-.01,.01)],[1.5,add(MEET,.01,.015,.03)],[2.2,DOWN]),b:go(t,[.1,DOWN],[.6,add(MEET,.012,-.02,0)],[1.1,add(MEET,.005,-.015,.02)],[2.2,DOWN]),nod:.18*on(t,.4,1.4)}),{hands:2}],
['cuffs','Snow out of the cuffs','sqm',3,'Shakes one sleeve out, then the other.',t=>({a:go(t,[.1,DOWN],[.6,[.14,-.14,.2]],[1.5,[.14,-.14,.2]],[2.1,MEET],[2.9,DOWN]),b:go(t,[.1,DOWN],[.6,MEET],[1.5,[.12,-.16,.19]],[2.3,[.14,-.14,.2]],[2.9,DOWN]),sa:[0,.018*beat(t,.7,1.3,38),0],sb:[0,.018*beat(t,1.6,2.3,38),0],nod:.2*on(t,.4,2.2)}),{hands:2}],
['collar-up','Collar up','sqrw',2.2,'The zip goes the last bit, the chin goes in.',t=>({a:go(t,[.1,DOWN],[.6,add(ZIP,.01,-.05,.02)],[1.2,add(ZIP,.01,.045,.015)],[2.1,DOWN]),nod:.1*on(t,.4,.9)-.1*on(t,1,1.3,.2)+.13*on(t,1.4,1.9),lean:.03}),{hands:1}],
['vent-open','Opening a vent','sqr',2.6,'Arm up a little, the zip under it goes down.',t=>({a:go(t,[.1,DOWN],[.7,[-.07,-.07,.14]],[1.4,[-.07,-.17,.13]],[2.5,DOWN]),b:[.27,-.12,.02],wb:on(t,.3,1.6),look:-.35*on(t,.4,1.5),nod:.15*on(t,.4,1.5),tilt:-.05*on(t,.4,1.5)}),{hands:2}],
['hem-down','Jacket pulled down','sqwrl',1.9,'Both hands at the hem, one short pull.',t=>({a:go(t,[.1,DOWN],[.55,add(HIP,0,.02,.05)],[.95,add(HIP,0,-.035,.05)],[1.8,DOWN]),b:go(t,[.1,DOWN],[.55,add(HIP,0,.02,.05)],[.95,add(HIP,0,-.035,.05)],[1.8,DOWN]),lean:-.03*on(t,.5,1),crouch:.05*on(t,.7,1.1,.2)}),{hands:2}],
['pants-up','Pants hitched up','sqwm',1.9,'Hands to the waist, a pull and a little hop of the hips.',t=>({a:go(t,[.1,DOWN],[.55,add(HIP,-.01,-.02,.03)],[.95,add(HIP,-.01,.04,.03)],[1.8,DOWN]),b:go(t,[.1,DOWN],[.55,add(HIP,-.01,-.02,.03)],[.95,add(HIP,-.01,.04,.03)],[1.8,DOWN]),hip:[.02*beat(t,.6,1.2,14),0],crouch:.1*on(t,.5,.8,.2)}),{hands:2}],
['shoulder-brush','Snow off the shoulder','sqrlm',2.2,'Three light flicks across the far shoulder.',t=>({a:add(go(t,[.1,DOWN],[.6,FAR],[1.5,FAR],[2.1,DOWN]),.03*beat(t,.6,1.5,15),0,.01*beat(t,.6,1.5,15)),look:-.4*on(t,.3,1.4),nod:.1*on(t,.3,1.4)}),{hands:1}],
['chest-brush','Brushing the front off','sqm',2.6,'Both hands down the jacket.',t=>({a:go(t,[.1,DOWN],[.6,add(ZIP,.03,.02,0)],[1.1,add(BELLY,.04,-.02,0)],[1.5,add(ZIP,.03,0,0)],[1.9,add(BELLY,.05,-.04,0)],[2.5,DOWN]),b:go(t,[.1,DOWN],[.75,add(ZIP,.03,.01,0)],[1.25,add(BELLY,.04,-.03,0)],[1.65,add(ZIP,.03,-.01,0)],[2.05,add(BELLY,.05,-.04,0)],[2.5,DOWN]),nod:.24*on(t,.4,1.9),lean:.04}),{hands:2}],
['seat-brush','Snow off the seat','sqm',2.1,'A few slaps behind, half turned to look.',t=>({a:add(go(t,[.1,DOWN],[.6,[.1,-.28,-.09]],[1.4,[.1,-.28,-.09]],[2,DOWN]),0,.01*beat(t,.6,1.4,18),.02*beat(t,.6,1.4,18)),look:.55*on(t,.3,1.3),twist:.2*on(t,.3,1.3),nod:.12*on(t,.3,1.3)}),{hands:1}],
['pole-strap','Hands through the straps','qd',2.5,'One strap, then the other, pulled snug.',t=>({a:go(t,[.1,DOWN],[.7,add(MEET,.02,-.02,.02)],[1.2,add(MEET,.05,-.05,0)],[2.4,DOWN]),b:go(t,[.1,DOWN],[.7,add(MEET,.02,.0,0)],[1.4,add(MEET,.03,0,.02)],[2.4,DOWN]),nod:.22*on(t,.4,1.7)}),{sport:'ski',poles:true,hands:2}],
['phone-check','A look at the phone','s',5,'Out of the chest pocket, one thumb, a small smile, back in.',t=>({a:go(t,[.1,DOWN],[.7,add(ZIP,.03,0,0)],[1.4,[.03,-.07,.19]],[3.6,[.03,-.07,.19]],[4.3,add(ZIP,.03,0,0)],[4.9,DOWN]),sa:[0,.004*beat(t,1.6,3.4,9),0],nod:.34*on(t,1,3.5),look:.08*on(t,1,3.5)}),{hands:1}],
['phone-photo','A photo of the view','s',5,'Arms out, hold it still, check it.',t=>({a:go(t,[.1,DOWN],[.8,add(ZIP,.02,0,0)],[1.5,[.035,.05,.25]],[3,[.035,.05,.25]],[3.5,[.03,-.06,.19]],[4.2,[.03,-.06,.19]],[4.9,DOWN]),b:go(t,[.5,DOWN],[1.5,[.035,.05,.25]],[3,[.035,.05,.25]],[3.6,DOWN]),wb:on(t,.5,3.1),twist:.1*S(t)*on(t,1.5,2.9),nod:.3*on(t,3.2,4.1),lean:-.04*on(t,1.3,2.8)}),{hands:2}],
['lip-balm','Lip balm','sq',3.2,'Out, round once, back in the pocket.',t=>({a:add(go(t,[.1,DOWN],[.6,add(ZIP,.04,-.02,0)],[1.2,MOUTH],[2.1,MOUTH],[2.6,add(ZIP,.04,-.02,0)],[3.1,DOWN]),.014*beat(t,1.2,2.1,9),0,0),nod:-.04*on(t,1,2)}),{hands:1}],
['nose-wipe','The back of a glove','sqrw',1.5,'Everybody does it. Nobody says so.',t=>({a:go(t,[.05,DOWN],[.55,add(MOUTH,.03,.02,-.005)],[.9,add(MOUTH,-.03,.025,-.005)],[1.45,DOWN]),look:-.1*on(t,.4,.9),nod:.06*on(t,.3,.9)}),{hands:1}],
['watch-peek','How long till last chair','swq',2.2,'The sleeve goes back with a finger.',t=>({a:go(t,[.1,DOWN],[.6,[-.01,-.1,.205]],[1.5,[-.01,-.1,.205]],[2.1,DOWN]),b:go(t,[.1,DOWN],[.6,[.02,-.14,.18]],[.9,[.06,-.15,.17]],[2.1,DOWN]),nod:.3*on(t,.4,1.4)}),{hands:2}],
/* ---------- keeping loose ---------- */
['hand-shake-out','Shaking the hands loose','sqrd',2,'Both hands hang and rattle from the wrist.',t=>({a:[.17,-.27,.06],b:[.17,-.27,.06],sa:[.012*beat(t,.2,1.5,30),.014*beat(t,.2,1.5,34),0],sb:[.012*beat(t,.2,1.5,33),.014*beat(t,.2,1.5,29),0],tilt:.02*S(t*6),crouch:.06}),{hands:2}],
['shoulder-roll','Rolling the shoulders','sqrdw',2.6,'Up, back and down, twice, and a long breath.',t=>({sa:[.012*S(t*4.9),.028*up(S(t*4.9)),-.03*S(t*4.9+1)],sb:[.012*S(t*4.9),.028*up(S(t*4.9)),-.03*S(t*4.9+1)],lean:-.06*S(t*4.9+.6)*on(t,.1,2.2),nod:-.05*on(t,.4,2)}),{hands:0}],
['neck-roll','Rolling the neck','sqd',3.2,'Ear to shoulder, chin down, the other side.',t=>({look:.1*S(t*2.2),nod:.2*up(S(t*2.2+.9)),tilt:.07*S(t*2.2),sa:[0,-.008,0],sb:[0,-.008,0]}),{hands:0}],
['deep-breath','One deep breath','sqdl',3,'Chest up and out, then everything drops a little.',t=>{const k=ease(t/1.2)*(1-ease((t-1.4)/.8)), d=on(t,1.9,2.5);return {lean:-.1*k+.05*d,nod:-.08*k+.06*d,crouch:.08*d,sa:[.02*k,.02*k,0],sb:[.02*k,.02*k,0]};},{hands:0}],
['arm-across','Arm across the chest','sq',4.2,'The other forearm pulls it in. Hold, then let go.',t=>({a:go(t,[.1,DOWN],[.9,[-.12,-.03,.16]],[3.2,[-.14,-.03,.15]],[4.1,DOWN]),b:go(t,[.3,DOWN],[1,[-.03,-.055,.215]],[3.1,[-.01,-.055,.205]],[4,DOWN]),twist:-.16*on(t,.7,3),look:.2*on(t,.8,3)}),{hands:2}],
['elbow-behind','Elbow behind the head','sq',4.5,'A hand on the elbow, and the side goes long.',t=>({a:go(t,[.1,DOWN],[.9,[.085,.2,-.07]],[3,[.075,.19,-.08]],[4.35,DOWN]),b:go(t,[.3,DOWN],[1.1,[-.03,.37,-.03]],[3,[-.02,.37,-.04]],[4.35,DOWN]),sb:[0,0,.17*(on(t,.25,.6,.35)+on(t,3.05,3.6,.5))],tilt:-.13*on(t,1,2.9),nod:.12*on(t,.8,2.9)}),{hands:2}],
['back-arch','Hands on the small of the back','sq',3.4,'Leans back over them. Long day.',t=>({a:go(t,[.1,DOWN],[.7,[.055,-.22,-.1]],[2.6,[.055,-.22,-.1]],[3.3,DOWN]),b:go(t,[.1,DOWN],[.7,[.055,-.22,-.1]],[2.6,[.055,-.22,-.1]],[3.3,DOWN]),lean:-.2*on(t,.7,2.3,.6),nod:-.16*on(t,.8,2.3,.5)}),{hands:2}],
['twist-loose','Twisting the back loose','sqd',3,'Shoulders one way, hips the other, and round again.',t=>({a:[.12,-.14,.13],b:[.12,-.14,.13],twist:.42*S(t*4.2)*on(t,.1,2.5),look:-.2*S(t*4.2)*on(t,.1,2.5),hip:[.01*S(t*4.2),0]}),{hands:2}],
['arm-circles','Big arm circles','s',3.2,'Both arms, all the way round.',t=>{const c=i=>[.18+.02*S(t*3.93+i),.27*S(t*3.93+i),.25*Math.cos(t*3.93+i)];return {a:c(-1.57),b:c(-1.57),lean:.02*S(t*3.93),twist:.06*S(t*3.93)};},{hands:2}],
['hang-down','Hanging down','s',4.6,'Rolls down to the boots, hangs there, comes up one bone at a time.',t=>{const k=on(t,.1,3,1.1);return {lean:1.15*k,nod:.35*k-.1*on(t,3.6,4.1),crouch:.22*k,hip:[0,.09*k],ba:.8*k,bb:.8*k,tilt:.05*S(t*1.8)*k};},{hands:2}],
['knee-bounce','Small bounces','sqd',2.4,'Ankles and knees, waking the legs up.',t=>({crouch:.17+.15*S(t*10.5),lean:.03+.02*S(t*10.5),sa:[0,.012*S(t*10.5-1),0],sb:[0,.012*S(t*10.5-1.3),0],nod:.02*S(t*10.5-1.4)}),{hands:0}],
['deep-squat','One deep squat','sqd',3,'All the way down, hands ahead, and up slowly.',t=>{const k=on(t,.1,1.6,.9);return {crouch:.95*k,lean:.14*k,hip:[0,.03*k],a:mx(DOWN,[.06,-.09,.24],k),b:mx(DOWN,[.06,-.09,.24],k),nod:-.1*k};},{hands:2}],
['side-lunge','Side to side','sq',4.2,'Weight over one knee, long, then the other.',t=>{const k=S(t*1.5);return {hip:[.085*k,.01],crouch:.34*Math.abs(k),lean:.1*Math.abs(k),tilt:-.05*k,ka:.8*up(k),kb:.8*up(-k)};},{hands:2}],
['quad-pull','Heel to the seat','s',4.2,'Stands on one leg, the other boot up behind.',t=>{const k=on(t,.3,3.1,.8);return {fb:[.13*k,-.13*k,-.9*k],hip:[.035*k,0],lean:.08*k,a:mx(DOWN,[.22,-.1,.06],k),tilt:.04*k,bb:k,crouch:.05*k};},{hands:2}],
['calf-rise','Up on the toes','s',2.4,'Up, hold, and down with a thump.',t=>{const k=on(t,.2,1.5,.4);return {fa:[.035*k,0,-.45*k],fb:[.035*k,0,-.45*k],rise:.03*k,sa:[.02*k,.015*k,0],sb:[.02*k,.015*k,0],crouch:.12*on(t,1.85,2.1,.14)};},{hands:0}],
['ankle-roll','Rolling an ankle','s',2.8,'A toe in the snow and the heel goes round.',t=>{const k=on(t,.2,2.2,.4);return {fb:[.02*k+.006*S(t*8)*k,-.02+.02*S(t*8+1.5)*k,-.5*k],hip:[.025*k,0],nod:.12*k,look:-.12*k};},{hands:0}],
/* ---------- waiting about on foot ---------- */
['weight-shift','Onto the other leg','sw',3.4,'One knee goes soft, the hip drops, and back.',t=>{const k=on(t,.1,2.3,.8);return {hip:[.045*k,0],tilt:-.05*k,fb:[0,.02*k,0],crouch:.04*k,look:-.1*k};},{hands:0}],
['toe-draw','Drawing in the snow','s',4.4,'A toe draws a line, a curve, and rubs it out.',t=>{const k=on(t,.2,3.7,.5);return {fa:[.012*k+.008*up(S(t*6)),.07*k+.05*S(t*2.4)*k,-.18*k],hip:[-.035*k,0],nod:.34*k,look:.1*S(t*2.4)*k};},{hands:0}],
['snow-kick','Kicking a lump of snow','s',2,'A small swing of the boot. Gone.',t=>({fa:[.05*on(t,.3,1.1,.25),.16*on(t,.62,.95,.14)-.1*on(t,.25,.5,.2),.3*on(t,.6,1,.15)],hip:[-.035*on(t,.2,1.4),0],lean:-.05*on(t,.6,1,.15),nod:.25*on(t,.1,1.1),sb:[.02,.02*on(t,.6,1,.2),.06*on(t,.6,1,.2)]}),{hands:0}],
['boot-knock','Knocking the boots clean','s',2.2,'One boot against the other, twice.',t=>{const v=up(S((t-.3)*9.5))*on(t,.3,1.5,.15);return {fa:[.05*on(t,.25,1.5,.25),.0,.1*v],hip:[-.04*on(t,.2,1.6),0],sa:[.03*v,.02*v,0],sb:[.03,.01*v,0],nod:.3*on(t,.1,1.5)};},{hands:0}],
['heel-dig','Digging the heels in','s',2.2,'Toes up, heels in, a small seat in the snow.',t=>({fa:[.01,.03*on(t,.2,1,.25),.45*on(t,.2,1,.25)],fb:[.01,.03*on(t,1,1.8,.25),.45*on(t,1,1.8,.25)],lean:-.05*on(t,.2,1.8),hip:[.02*S(t*4),0],nod:.12}),{hands:0}],
['hands-hips','Hands on the hips','sq',5.4,'Just taking it in.',t=>({a:HIP,b:HIP,lean:-.05,look:.4*S(t*1.1),hip:[.02*S(t*.8),0]}),{hands:2,long:1}],
['one-hip','One hand on the hip','sq',5,'The other arm hangs, the weight is on one leg.',t=>({a:HIP,hip:[.035,0],tilt:-.045,look:-.3*S(t*.9+.4),nod:.02*S(t*1.3)}),{hands:1,long:1}],
['arms-fold','Arms folded','sq',6,'Warm, and in no hurry.',t=>({a:[-.04,-.15,.135],b:[-.045,-.09,.18],lean:-.035,hip:[.02*S(t*.7),0],look:.34*S(t*.8+1),nod:.03*S(t*.6)}),{hands:2,long:1}],
['hug-self','Arms round yourself','sq',4,'Rubs both upper arms. Should have brought the thicker layer.',t=>({a:[-.06,-.17+.02*S(t*12)*on(t,.5,3.3),.145],b:[-.06,-.05-.02*S(t*12)*on(t,.5,3.3),.2],lean:.09,nod:.14,crouch:.08+.02*S(t*6)}),{hands:2,cold:1}],
['breath-hands','Breath in the gloves','sq',3.4,'Cups them at the mouth, twice.',t=>{const k=on(t,.2,2.7,.5), h=on(t,.8,1.3)+on(t,1.8,2.4);return {a:mx(DOWN,[.018,.01,.15],k),b:mx(DOWN,[.018,.005,.15],k),nod:.12*k+.06*h,lean:.05*k+.02*h,sa:[0,.02*h,0],sb:[0,.02*h,0]};},{hands:2,cold:1}],
['hop-warm','Hopping to keep warm','s',2.8,'Foot to foot, fists closed.',t=>{const s=S(t*8.5);return {fa:[.05*up(s),.01,-.2*up(s)],fb:[.05*up(-s),.01,-.2*up(-s)],hip:[-.03*s,0],a:[.1,-.13+.02*s,.13],b:[.1,-.13-.02*s,.13],crouch:.1,lean:.05};},{hands:2,cold:1}],
['shiver','A shiver','sqw',1.6,'From the neck down, and it’s gone.',t=>{const k=on(t,.1,1,.25);return {twist:.03*S(t*42)*k,sa:[-.02*k,.015*k,.02*k],sb:[-.02*k,.015*k,.02*k],nod:.1*k,lean:.04*k,crouch:.07*k};},{hands:0,cold:1}],
['sun-shade','Shading the eyes','sq',3.6,'A flat hand over the goggles, looking far down the hill.',t=>({a:add(go(t,[.1,DOWN],[.7,[.045,.13,.15]],[2.8,[.045,.13,.15]],[3.5,DOWN]),0,0,0),look:.45*S((t-.7)*1.7)*on(t,.6,2.7),lean:.05*on(t,.5,2.7),nod:.03}),{hands:1}],
['point-line','Pointing out the line','sq',4,'That one, left of the trees, then down. The hand draws it.',t=>({a:go(t,[.1,DOWN],[.8,[.1,.02,.27]],[1.5,[.17,-.01,.25]],[2.2,[.06,-.06,.27]],[2.9,[.13,-.11,.25]],[3.9,DOWN]),look:.2*S((t-.5)*2.6)*on(t,.4,2.9),lean:.05*on(t,.5,2.8),twist:.12*on(t,.5,2.8)}),{hands:1}],
['hand-ride','Riding it with the hands','sq',5.2,'The run in the head: both hands are the skis, turn, turn, pop, spin.',t=>{const k=on(t,.3,4.3,.5), w=S(t*3.6), j=on(t,3,3.7,.3);return {a:mx(DOWN,[.06+.05*w,-.12+.17*j,.19],k),b:mx(DOWN,[.05-.05*w,-.12+.17*j,.18],k),twist:.1*w*k,crouch:.15*on(t,2.4,3,.3),nod:.2*k,tilt:.05*w*k};},{hands:2}],
['count-in','Talking yourself into it','qd',2.6,'Small nods. Three, two, one.',t=>({nod:.12*up(S(t*7.5))*on(t,.1,2,.2),crouch:.1+.05*up(S(t*7.5)),sa:[0,.01*S(t*7.5),.01],sb:[0,.01*S(t*7.5),.01],lean:.03}),{hands:0}],
['look-up-hill','Looking back up the hill','sqrl',2.8,'Over the shoulder, where the others should be.',t=>({look:1.05*on(t,.1,1.9,.5),twist:.3*on(t,.2,1.8,.6),hip:[.015,0],nod:-.06*on(t,.3,1.8)}),{hands:0}],
['wave-down','Waving a friend down','sq',3,'Big arm, come on, come on.',t=>{const k=.5+.5*S(t*7);return {a:go(t,[.05,DOWN],[.8,SKY],[2.2,SKY],[2.95,DOWN]),sa:[.06*(k-.5)*on(t,.5,2.3),-.07*k*on(t,.5,2.3),.06*k*on(t,.5,2.3)],nod:-.1,look:.25*on(t,.1,2.3),tilt:-.05};},{hands:1}],
['listen-snow','Feeling the snow','s',3.4,'Goes down, takes a handful, squeezes it, lets it fall.',t=>{const k=on(t,.1,1.2,.6);return {crouch:.75*k,lean:.55*k,ba:k*on(t,.2,1.1,.5),a:go(t,[1.3,DOWN],[2,[.05,-.08,.2]],[2.7,[.06,-.07,.2]],[3.3,DOWN]),wa:on(t,1.5,2.7,.3),nod:.3*on(t,.3,2.6)};},{hands:1}],
['crouch-rest','Down on the haunches','s',6,'Forearms on the knees, watching the others drop.',t=>{const k=on(t,.1,4.9,.9);return {crouch:1.05*k,lean:.32*k,ka:k,kb:k,nod:-.16*k,look:.35*S(t*1.05)*k,hip:[0,.02*k]};},{hands:2,long:1}],
['head-bob','A song in the head','sqwr',4.6,'The chin keeps the beat and one knee joins in.',t=>({nod:.09*up(S(t*9.6)),crouch:.04+.05*up(S(t*9.6)),tilt:.03*S(t*4.8),sa:[0,.012*S(t*9.6),.01],look:.12*S(t*1.2)}),{hands:0}],
['air-drums','Air drums','s',3.4,'Only the good bit.',t=>({a:[.07,-.12+.05*up(S(t*14)),.2],b:[.07,-.12+.05*up(-S(t*14)),.2],nod:.12*up(S(t*7)),crouch:.1,lean:.06}),{hands:2}],
['yawn-hand','A yawn behind the glove','s',2.8,'First chair was early.',t=>({a:go(t,[.1,DOWN],[.7,add(MOUTH,.01,.01,.01)],[1.9,add(MOUTH,.01,.01,.01)],[2.7,DOWN]),nod:-.16*on(t,.5,1.7,.5),lean:-.05*on(t,.5,1.7,.5)}),{hands:1}],
['helmet-hair','Back of the neck','s',2.6,'A hand under the helmet where it itches.',t=>({a:add(go(t,[.1,DOWN],[.7,NAPE],[1.8,NAPE],[2.5,DOWN]),0,.01*beat(t,.7,1.8,17),0),nod:.18*on(t,.5,1.7),look:-.15*on(t,.5,1.7)}),{hands:1}],
/* ---------- ways to walk ---------- */
['walk-heavy','Heavy boots','w',6,'Every step lands. Shoulders roll from side to side.',(t,T,q)=>({hip:[.018*S(q),0],tilt:-.05*S(q),crouch:.05,lean:.04,sa:[.02,0,0],sb:[.02,0,0]}),{hands:0,long:1}],
['walk-strut','A bit of a strut','w',6,'Chest up, an easy swing, shoulders in on it.',(t,T,q)=>({lean:-.07,twist:.09*S(q),nod:-.05,sa:[.02,.01,0],sb:[.02,.01,0],tilt:.03*S(q)}),{hands:0,long:1}],
['walk-tired','Done for the day','w',6,'Head down, arms just hang, the back does the work.',(t,T,q)=>({lean:.14,nod:.2,crouch:.08,sa:[0,-.01,.03],sb:[0,-.01,.03],tilt:-.03*S(q)}),{hands:0,long:1,tired:1}],
['walk-cold','Hunched in the cold','w',6,'Elbows in, chin in the collar, short and quick.',(t,T,q)=>({lean:.1,nod:.16,a:[.085,-.14,.13],b:[.085,-.14,.13],twist:.03*S(q),crouch:.05}),{hands:2,long:1,cold:1}],
['walk-stoked','A spring in it','w',5,'Up on every step, hands loose, looking round for the others.',(t,T,q)=>({rise:.012*Math.abs(S(q)),lean:-.03,nod:-.06,look:.35*S(t*1.3),sa:[.02,.02*S(q),0],sb:[.02,-.02*S(q),0]}),{hands:0,long:1}],
['walk-careful','Ice underfoot','w',5,'Arms out a little, knees soft, eyes on the next step.',(t,T,q)=>({crouch:.13,lean:.05,nod:.26,sa:[.07,.06,.02],sb:[.07,.06,.02],tilt:.02*S(q)}),{hands:0,long:1}],
['walk-collar','A thumb in the collar','w',5,'One hand on the jacket, the other one swings.',(t,T,q)=>({a:[.05,-.045,.11],twist:.03*S(q),look:.15*S(t)}),{hands:1,long:1}],
['walk-behind','Hands behind the back','w',6,'Out for a stroll in the village.',(t,T,q)=>({a:[.02,-.24,-.12],b:[.02,-.25,-.135],lean:.02,look:.35*S(t*.9),tilt:.02*S(q)}),{hands:2,long:1}],
['walk-sway','Loose in the hips','w',5,'Snowboard boots: soft ankles, rolling hips.',(t,T,q)=>({hip:[.022*S(q),.01],tilt:-.04*S(q),twist:.07*S(q),crouch:.07}),{hands:0,long:1,sport:'board'}],
['walk-clomp','Ski boots, heel first','w',5,'The shins can’t bend, so the chest rocks.',(t,T,q)=>({lean:.03+.035*S(q*2),hip:[.014*S(q),0],nod:.05,sa:[.015,0,.01],sb:[.015,0,.01]}),{hands:0,long:1,sport:'ski'}],
['walk-look','Looking about','w',3.6,'Lift, trees, the run you just did.',t=>({look:.75*S(t*1.75)*on(t,.1,3.1,.4),twist:.1*S(t*1.75),nod:-.08*on(t,.5,2.6)}),{hands:0}],
['walk-back-look','A look over the shoulder','w',2.4,'Still coming?',t=>({look:1*on(t,.1,1.5,.45),twist:.22*on(t,.1,1.5,.5)}),{hands:0}],
['walk-wave','Hey over there','w',2.3,'A hand goes up without stopping.',t=>({a:go(t,[.05,DOWN],[.6,[.16,.17,.06]],[1.6,[.16,.17,.06]],[2.25,DOWN]),sa:[.035*beat(t,.5,1.6,13),0,0],look:.45*on(t,.1,1.6),nod:-.06}),{hands:1}],
['walk-stretch','Stretching as you go','w',3.2,'Both arms up and out, and down with a sigh.',t=>{const k=on(t,.2,2.1,.7);return {a:mx(DOWN,[.15,.24,-.01],k),b:mx(DOWN,[.15,.24,-.01],k),lean:-.1*k,nod:-.14*k};},{hands:2}],
['walk-clap','Clapping the gloves','w',2,'Snow flies off them.',t=>{const c=up(S(t*12.5))*on(t,.3,1.5,.2), k=on(t,.1,1.4,.35);return {a:mx(DOWN,[.04+.07*c,-.09,.2],k),b:mx(DOWN,[.04+.07*c,-.09,.2],k),nod:.1*k};},{hands:2}],
['walk-thigh-drum','Drumming on the thighs','w',2.8,'With whatever song it is.',t=>({a:[.1,-.27+.025*up(S(t*15)),.09],b:[.1,-.27+.025*up(-S(t*15)),.09],nod:.07*up(S(t*7.5)),crouch:.03}),{hands:2}],
/* ---------- waiting on your skis or board ---------- */
['ski-slide','Sliding the skis','q',3,'One ahead, one back, to keep them from freezing on.',t=>({fa:[0,.11*S(t*5.2)*on(t,.1,2.5),0],fb:[0,-.11*S(t*5.2)*on(t,.1,2.5),0],hip:[.012*S(t*5.2),0],nod:.1,sa:[0,0,-.02*S(t*5.2)],sb:[0,0,.02*S(t*5.2)]}),{sport:'ski',hands:0}],
['ski-lift','Lifting a ski','q',2.4,'Up it comes, tip first, and down with a slap.',t=>{const k=on(t,.2,1.3,.35);return {fa:[.085*k,0,.16*k],hip:[-.05*k,0],tilt:-.03*k,crouch:.07*on(t,1.5,1.8,.15),nod:.18*k};},{sport:'ski',hands:0}],
['ski-knock','Knocking snow off a ski','q',2.6,'Lifts one and shakes it.',t=>{const k=on(t,.2,1.7,.3);return {fa:[.07*k+.02*beat(t,.5,1.6,24),0,-.1*k],hip:[-.05*k,0],nod:.25*k,look:.15*k,sa:[.03*k,.02*k,0],sb:[.04*k,.03*k,0]};},{sport:'ski',hands:0}],
['tip-tap','Tapping the tips','q',2.4,'Left, right, left, right.',t=>({fa:[.02*up(S(t*9)),0,.1*up(S(t*9))],fb:[.02*up(-S(t*9)),0,.1*up(-S(t*9))],hip:[-.018*S(t*9),0],nod:.16,crouch:.05}),{sport:'ski',hands:0}],
['shins-forward','Into the front of the boots','qd',2.6,'Knees over the toes, three slow presses.',t=>({crouch:.22+.16*S(t*5.5-1),lean:.07,hip:[0,-.03],nod:.05}),{hands:0}],
['pole-lean','Leaning on the poles','q',6,'Both hands on the grips, weight off the legs.',t=>({a:[.1,-.13,.2],b:[.1,-.13,.2],lean:.3+.01*S(t*2),hip:[.01*S(t*.8),.05],nod:-.18,look:.35*S(t*.9)}),{sport:'ski',poles:true,hands:2,long:1}],
['pole-click','Clicking the poles','qdrl',1.8,'Twice in front of you, for luck.',t=>{const c=beat(t,.35,1.1,17,.15), k=on(t,.1,1.1,.3);return {a:mx([.16,-.2,.16],[.085-.02*c,-.1,.21],k),b:mx([.16,-.2,.16],[.085-.02*c,-.1,.21],k),nod:.05*k};},{sport:'ski',poles:true,hands:2}],
['board-rock','Rocking nose to tail','q',3,'Weight over one boot, then the other.',t=>({hip:[.055*S(t*4.4)*on(t,.1,2.5),0],tilt:-.05*S(t*4.4)*on(t,.1,2.5),crouch:.14,a:[.19,-.17,.05],b:[.19,-.17,.05]}),{sport:'board',hands:2}],
['strap-check','Checking a strap','qd',3,'Down to the boot, one more click, and up.',t=>{const k=on(t,.1,1.9,.6);return {crouch:.8*k,lean:.55*k,ba:k,kb:.9*k,nod:.25*k,sa:[0,.01*beat(t,.8,1.8,20),0]};},{sport:'board',hands:2}],
['buckle-check','Checking a buckle','q',3,'Down to the boot, one more notch, and up.',t=>{const k=on(t,.1,1.9,.6);return {crouch:.55*k,lean:.38*k,ba:k,kb:.9*k,nod:.2*k,sa:[0,.01*beat(t,.8,1.8,20),0]};},{sport:'ski',poles:false,hands:2}],
['knees-hands','Hands on the knees','qm',5,'Bent over, getting the breath back before the next one.',t=>({crouch:.36+.02*S(t*4),lean:.55+.03*S(t*4),ka:1,kb:1,nod:-.12-.03*S(t*4)}),{hands:2,poles:false,long:1}],
['thigh-slap','Slapping the legs awake','sqd',1.7,'Both hands on the thighs, twice.',t=>{const c=up(S((t-.25)*10))*on(t,.25,1.1,.15);return {a:[.1,-.25+.07*c,.1],b:[.1,-.25+.07*c,.1],crouch:.16,lean:.09,nod:.04};},{hands:2}],
['fist-palm','Fist in the palm','sqd',1.9,'Let’s go.',t=>{const c=up(S((t-.3)*9))*on(t,.3,1.2,.15), k=on(t,.05,1.2,.35);return {a:mx(DOWN,[.02+.07*c,-.11,.17],k),b:mx(DOWN,[.03,-.115,.16],k),crouch:.05*k,nod:.06*(1-c)*k};},{hands:2}],
/* ---------- riding along ---------- */
['ride-tall','Standing tall','r',6,'Legs long, hips over the boots, nothing held tight.',t=>({crouch:-.14,lean:-.06,tilt:.03*S(t*1.1),sa:[.01,-.015,0],sb:[.01,-.015,0]}),{hands:0,long:1}],
['ride-low','Sitting into it','r',5,'Knees and ankles deep, the chest quiet above them.',t=>({crouch:.2+.02*S(t*2.3),lean:.05,hip:[.01*S(t*1.2),0]}),{hands:0,long:1}],
['ride-slouch','Rounded and easy','r',6,'Shoulders forward, hips under, chin level.',t=>({lean:.1,nod:-.05,crouch:.08,hip:[.012*S(t*.9),.02],sa:[0,-.01,.02],sb:[0,-.01,.02]}),{hands:0,long:1}],
['ride-sway','Rocking with the snow','r',5.6,'Hips one way, shoulders the other, slow.',t=>({hip:[.03*S(t*2.2),0],tilt:-.07*S(t*2.2),crouch:.05+.04*S(t*4.4),twist:.05*S(t*2.2+.8)}),{hands:0,long:1}],
['ride-open','One shoulder open','r',5.6,'The chest looks across the hill, the eyes stay ahead.',t=>({twist:.24,look:-.24,sa:[.01,.01,-.04],sb:[0,0,.03],hip:[.012,0]}),{hands:0,long:1}],
['ride-trail-hand','A hand trailing','r',5,'One arm out behind, palm to the wind.',t=>({a:[.2+.012*S(t*3),-.17+.025*S(t*2.1),-.06],twist:.09,hip:[-.01,0],crouch:.04}),{hands:1,long:1}],
['ride-hip-hand','A hand on the hip','r',5,'Cat track manners.',t=>({a:HIP,tilt:-.03,hip:[.018,0],crouch:-.06,look:.12*S(t*1.2)}),{hands:1,long:1}],
['ride-behind-one','One hand behind the back','r',5.6,'Old-school. The other arm does the steering.',t=>({a:[.03,-.23,-.115],twist:.06,crouch:-.05,tilt:.02*S(t*1.4)}),{hands:1,long:1}],
['ride-fold-arms','Arms folded, rolling','r',5,'Nothing to do until the next wall.',t=>({a:[-.04,-.15,.135],b:[-.045,-.09,.18],crouch:-.06,lean:-.03,tilt:.03*S(t*1.6)}),{hands:2,long:1,slow:1}],
['ride-pump-legs','Working the bumps','r',3.6,'Legs long, legs short, the head stays level.',t=>({crouch:.13+.13*S(t*5.2),lean:.03+.03*S(t*5.2),sa:[.01,.012*S(t*5.2-.8),0],sb:[.01,.012*S(t*5.2-1.1),0]}),{hands:0}],
['ride-slash-look','Checking the next hit','r',2.6,'A long look ahead, up on the toes to see over the edge.',t=>({crouch:-.16*on(t,.1,1.9,.45),nod:-.08*on(t,.2,1.8),look:.3*S(t*2.6)*on(t,.2,1.9),sa:[.02,.01,0],sb:[.02,.01,0]}),{hands:0}],
['ride-finger-wind','Hand in the wind','r',4,'The hand planes up and down like out of a car window.',t=>({a:[.24,-.07+.055*S(t*3.1),.06+.01*S(t*3.1+1)],look:.16*on(t,.4,2.6),tilt:-.02}),{hands:1}],
['ride-snow-touch','Fingertips to the snow','r',2.8,'Right down, two fingers draw a line, and up.',t=>{const k=on(t,.1,1.8,.6);return {crouch:.6*k,lean:.18*k,tilt:.16*k,ba:.75*k,b:[.24,-.03,.02],wb:k,nod:.08*k,hip:[-.03*k,0]};},{hands:2}],
['ride-knee-touch','Tapping a knee','r',2,'A hand drops to one knee and away.',t=>{const k=on(t,.1,1.1,.4);return {ka:k,crouch:.24*k,lean:.15*k};},{hands:1}],
['ride-shimmy','A little shimmy','r',2.4,'Hips left and right because the snow is that good.',t=>({hip:[.035*S(t*9)*on(t,.1,1.9),0],twist:-.09*S(t*9)*on(t,.1,1.9),crouch:.12,sa:[.02,.02*S(t*9),0],sb:[.02,-.02*S(t*9),0]}),{hands:0}],
['ride-friend-point','Pointing ahead','r',2.2,'That side. Follow me.',t=>({a:go(t,[.05,DOWN],[.6,[.13,.0,.26]],[1.4,[.13,.0,.26]],[2.15,DOWN]),look:.3*on(t,.1,.7)-.1*on(t,1,1.5),twist:-.1*on(t,.3,1.4)}),{hands:1}],
['ride-wave-off','Waving someone through','r',2,'Go on, you first.',t=>({a:go(t,[.05,DOWN],[.5,[.2,-.08,.0]],[1,[.17,-.06,.2]],[1.3,[.2,-.1,.02]],[1.95,DOWN]),look:.5*on(t,.1,1)}),{hands:1}],
['ski-shuffle','Scissoring the skis','r',3,'One ahead, the other ahead, under quiet hips.',t=>({fa:[0,.09*S(t*4.6)*on(t,.1,2.5),0],fb:[0,-.09*S(t*4.6)*on(t,.1,2.5),0],crouch:.06,twist:-.05*S(t*4.6)}),{sport:'ski',hands:0}],
['ski-one-up','On one ski','r',2.6,'The other one just off the snow, tip up.',t=>{const k=on(t,.2,1.9,.4);return {fa:[.06*k,.02*k,.09*k],hip:[-.045*k,0],tilt:-.03*k,sa:[.05*k,.05*k,0],sb:[.06*k,.05*k,0],crouch:.08*k};},{sport:'ski',hands:0}],
['pole-twirl','Poles tucked under the arms','r',4.4,'Grips at the chest, tips out behind, hands resting.',t=>({a:[.085,-.1,.15],b:[.085,-.1,.15],crouch:.16,lean:.16,nod:-.1}),{sport:'ski',poles:true,hands:2,long:1}],
['pole-drag','Dragging the poles','r',4,'Hands low and wide, the baskets skip along behind.',t=>({a:[.19,-.25,-.02],b:[.19,-.25,-.02],crouch:-.04,tilt:.03*S(t*1.9)}),{sport:'ski',poles:true,hands:2,long:1}],
['board-back-hand','Back hand down','r',4.6,'The front arm points, the back one drags low. Surf.',t=>({a:[.2,-.13+.02*S(t*1.8),.05],b:[.17,-.26,-.03],crouch:.18,lean:.08,tilt:.05}),{sport:'board',hands:2,long:1}],
['board-knees','Knees together and apart','r',3,'Steering the board with the legs, for fun.',t=>({crouch:.16+.08*S(t*5),hip:[.03*S(t*2.5),0],tilt:-.03*S(t*2.5)}),{sport:'board',hands:0}],
/* ---------- a jump is coming ---------- */
['drop-hands','Hands set','dr',1.9,'Both come up in front and stay there. Quiet now.',t=>({a:[.13,-.15,.17],b:[.13,-.15,.17],crouch:.13*ease(t/.6),lean:.05,nod:-.03}),{hands:2}],
['drop-shrug','Shoulders down','d',1.5,'Up to the ears, and let go.',t=>{const k=on(t,.1,.6,.3);return {sa:[0,.03*k,0],sb:[0,.03*k,0],nod:.05*k,crouch:.07*on(t,.8,1.2,.2)};},{hands:0}],
['drop-glove-clap','One clap','d',1.4,'Gloves together, once, loud.',t=>{const k=on(t,.05,.75,.3), c=on(t,.5,.62,.1);return {a:mx(DOWN,[.11-.095*c,-.08,.19],k),b:mx(DOWN,[.11-.095*c,-.08,.19],k),nod:.07*c,crouch:.05*c};},{hands:2}],
['drop-trick-think','Going through the trick','d',2.4,'The shoulders try the spin, small, before the real one.',t=>({twist:.24*S(t*4)*on(t,.1,1.9),look:-.1*S(t*4),sa:[0,.02*S(t*4),.02],sb:[0,-.02*S(t*4),.02],crouch:.08}),{hands:0}],
['drop-sink','Testing the legs','d',1.7,'One slow bend and back up before the lip.',t=>({crouch:.32*on(t,.1,.8,.5),lean:.06*on(t,.1,.8,.5),sa:[.02,-.01,-.02],sb:[.02,-.01,-.02]}),{hands:0}],
/* ---------- landed it ---------- */
['claim-fist','Fist by the hip','l',1.7,'Small and private. You know.',t=>{const c=on(t,.45,.9,.14);return {a:go(t,[.05,DOWN],[.45,[.13,-.07,.15]],[.62,[.13,-.19,.1]],[1,[.13,-.19,.1]],[1.65,DOWN]),crouch:.1*c,nod:.1*c,twist:-.1*c};},{hands:1}],
['claim-one','One arm up','l',2.2,'Straight up, two fingers, still looking ahead.',t=>({a:go(t,[.05,DOWN],[.8,SKY],[1.4,add(SKY,.015,.01,0)],[2.15,DOWN]),tilt:-.05*on(t,.3,1.4),nod:-.07}),{hands:1}],
['claim-both','Both arms up','l',2.3,'All of it. The whole park saw.',t=>{const k=on(t,.1,1.4,.65);return {a:mx(DOWN,[.17,.24,.02],k),b:mx(DOWN,[.17,.24,.02],k),lean:-.1*k,nod:-.17*k,sa:[0,.015*S(t*12)*k,0],sb:[0,.015*S(t*12)*k,0]};},{hands:2}],
['claim-pump','Two pumps of the fist','l',1.9,'Down, down.',t=>{const c=up(S((t-.3)*11))*on(t,.3,1.2,.15), k=on(t,.05,1.2,.35);return {a:mx(DOWN,[.13,.1-.09*c,.14],k),nod:.09*c,crouch:.07*c};},{hands:1}],
['claim-head','Hands to the helmet','l',2.3,'No way that worked.',t=>{const k=on(t,.1,1.4,.65);return {a:mx(DOWN,[.085,.16,.01],k),b:mx(DOWN,[.085,.16,.01],k),lean:-.06*k,look:.16*S(t*5)*k,nod:-.05*k};},{hands:2}],
['claim-laugh','Laughing about it','l',2.6,'Shoulders shake, head goes back, then down.',t=>({lean:.1*on(t,.9,2)-.07*on(t,.1,.8),nod:-.16*on(t,.1,.8)+.14*on(t,1,2),sa:[0,.012*beat(t,.2,2,22),0],sb:[0,.012*beat(t,.2,2,22),0],crouch:.08+.02*beat(t,.2,2,22)}),{hands:0}],
['claim-point-back','Pointing back at it','l',2.2,'Arm behind, look back at the jump. That one.',t=>({a:go(t,[.05,DOWN],[.75,[.34,.0,-.16]],[1.35,[.34,.0,-.16]],[2.15,DOWN]),look:.95*on(t,.2,1.3,.4),twist:.32*on(t,.1,1.3,.4)}),{hands:1}],
['claim-heart','Hand on the chest','l',2,'Heart still going.',t=>({a:go(t,[.05,DOWN],[.55,[-.02,-.06,.14]],[1.3,[-.02,-.06,.14]],[1.95,DOWN]),sa:[0,0,.008*beat(t,.5,1.3,13)],nod:.08*on(t,.3,1.3),lean:.03}),{hands:1}],
['claim-calm','Nothing happened','l',2.6,'Stands up tall, hands drop. Every day.',t=>({crouch:-.14*on(t,.2,2,.5),lean:-.05*on(t,.2,2,.5),nod:.05,a:mx([.18,-.22,.05],DOWN,ease(t/1.2)),b:mx([.18,-.22,.05],DOWN,ease(t/1.3))}),{hands:2}],
['claim-dust','Dusting the hands','l',1.9,'That’s that one done.',t=>{const k=on(t,.1,1.2,.35), q=.022*beat(t,.3,1.3,15);return {a:mx(DOWN,[.036,-.09+q,.19],k),b:mx(DOWN,[.036,-.09-q,.2],k),nod:.13*k};},{hands:2,poles:false}],
['claim-thigh','Slapping the thigh','l',1.5,'Yes.',t=>({a:go(t,[.05,DOWN],[.4,[.17,-.12,.13]],[.58,[.1,-.245,.1]],[.8,[.15,-.2,.1]],[1.45,DOWN]),crouch:.16*on(t,.3,.8,.2),lean:.07*on(t,.3,.8,.2),nod:.06}),{hands:1}],
['claim-wave','Thanks to the lift line','l',2.2,'A hand to whoever is cheering.',t=>({a:go(t,[.05,DOWN],[.55,[.2,.16,.04]],[1.5,[.2,.16,.04]],[2.15,DOWN]),sa:[.04*beat(t,.5,1.5,12),0,0],look:.45*on(t,.2,1.4)}),{hands:1}],
/* ---------- that one hurt ---------- */
['hurt-wrist','Shaking out a wrist','sqrm',2.4,'Holds it, shakes it, tries the fingers.',t=>({a:add(go(t,[.1,DOWN],[.6,[.06,-.12,.17]],[1.7,[.06,-.12,.17]],[2.3,DOWN]),.012*beat(t,.7,1.5,31),.012*beat(t,.7,1.5,27),0),b:go(t,[.1,DOWN],[.6,[.02,-.145,.165]],[1,[.02,-.145,.165]],[1.6,DOWN]),nod:.25*on(t,.3,1.6)}),{hands:2}],
['hurt-hip','A hand on the sore hip','sqrm',3,'Rubs it, and leans off it.',t=>({a:add([.12,-.25,-.015],0,.014*S(t*9),0),tilt:.06,hip:[-.03,0],look:.2*on(t,.3,1.4),nod:.13*on(t,.3,1.4)}),{hands:1}],
['hurt-shoulder','Rolling the sore shoulder','sqrm',2.8,'The other hand holds it while it goes round.',t=>({a:[-.075,-.045,.135],sb:[.01*S(t*4.5),.02*S(t*4.5),.03*S(t*4.5+1.5)],tilt:.03*S(t*4.5),look:-.3*on(t,.2,1.6),nod:.06}),{hands:2}],
['hurt-head-shake','Shaking the head','sqrm',1.9,'Snow out of the goggles, sense back in.',t=>({look:.2*beat(t,.1,1.3,15,.25),nod:.1,lean:.04,sa:[.02,0,0],sb:[.02,0,0]}),{hands:0}],
['hurt-look-back','What was that','sqrm',2.8,'Looks back at the spot, arms out a bit. Really?',t=>({look:1*on(t,.1,1.8,.4),twist:.28*on(t,.1,1.8,.4),a:[.21,-.16,.07],b:[.19,-.18,.09],wa:on(t,.7,1.9),wb:on(t,.7,1.9)}),{hands:2}],
['hurt-legs','Trying both legs','sqm',3,'One knee, the other knee. All still there.',t=>({hip:[.04*S(t*4),0],crouch:.15+.1*Math.abs(S(t*4)),nod:.26*on(t,.1,2.2),ka:.7*up(S(t*4)),kb:.7*up(-S(t*4))}),{hands:2}],
['hurt-breath','Wind knocked out','sqm',3.4,'A hand on the belly, three short breaths and a long one.',t=>({a:[.015,-.15,.145],b:[.1,-.25,.1],lean:.22-.05*on(t,2,2.8,.4)+.015*S(t*9)*on(t,.2,1.9),crouch:.2,nod:.14-.16*on(t,2,2.8,.4)}),{hands:2}],
['hurt-helmet-knock','Is the helmet fine','sqm',2.2,'Two knocks with the knuckles and a nod.',t=>({a:add(go(t,[.1,DOWN],[.75,add(EAR,.01,.07,0)],[1.3,add(EAR,.01,.07,0)],[2.1,DOWN]),.025*up(beat(t,.65,1.3,16,.1)),0,0),nod:.09*on(t,1.3,1.6,.2),look:-.1*on(t,.4,1.2)}),{hands:1}]
].map(([id,name,when,time,note,do_,o])=>({id,name,when,time:time*(o?.long?1:1.2),pace:o?.long?1:1/1.2,note,do:do_,hands:0,...o}));

/* One moment of a habit, faded in and out at its ends. `q` is where the stride is, for the walks. */
export function habitAt(h,u,q=0){const t=u*h.time, by=h.long?.9:.3, o=h.do(t*h.pace,h.time*h.pace,q);return {...o,w:ease(Math.min(t/by,(h.time-t)/by))};}
export const fits=(h,when,{board,poles,hands,cold,tired,slow})=>h.when.includes(when)&&(!h.sport||(h.sport==='board')===!!board)&&(h.poles===undefined||h.poles===!!poles)&&h.hands<=hands&&(!h.cold||cold)&&(!h.tired||tired)&&(!h.slow||slow);
// From where and when you are, so a run plays back the same.
export const chance=(p,i=0)=>{const v=Math.sin((p.sway+i*3.1)*91.7+p.s*7.13)*43758.5453;return v-Math.floor(v);};
// A pick that doesn't come round again until others have had a turn. `lately` is the rider's own short list.
export function choose(list,p,lately,i=0){if(!list.length)return -1;const fresh=list.filter(n=>!lately.includes(n)), from=fresh.length?fresh:list, n=from[Math.floor(chance(p,i)*from.length)%from.length];lately.push(n);if(lately.length>12)lately.shift();return n;}

/* ---------- putting one on the body ---------- */
// From the middle of the shoulders to a place, as the body stands: what is near the face goes by the head, which stays upright, and what lies on the jacket or the hips goes with the back. A hanging hand points at the ground.
export function place(at,s,lean,twist,out=[0,0,0]){
  const x=at[0]*s, k=clamp(-at[1]/.2)*(1-clamp((at[0]-.12)/.03)), c=Math.cos(lean*k), n=S(lean*k), y=at[1]*c-at[2]*n, z=at[1]*n+at[2]*c, C=Math.cos(twist), N=S(twist);
  out[0]=x*C+z*N;out[1]=y;out[2]=z*C-x*N;return out;
}
/* On foot: changes the pose `b` of onfoot.js, in metres. `i` is the busy hand, `pull(i, at, w)` moves a hand to a place, `mid(b)` is the middle of the shoulders and `can(i)` says whether that hand is free. */
export function habitOnFoot(h,b,p,u,i,H,{pull,mid,can}){
  const o=habitAt(h,u,p.stride||0), w=o.w, s=i?-1:1, eyes=p.eyed?0:1, q=v=>(v||0)*w, low=q(o.crouch), other=1-i;if(!(w>0))return;
  const fa=o.fa||[0,0,0], fb=o.fb||[0,0,0];
  b.hip[0]+=s*q(o.hip?.[0])*H;b.hip[1]+=(q(o.rise)-.17*low-.06*low*low)*H;b.hip[2]-=(q(o.hip?.[1])+.05*low)*H;
  b.lean+=(q(o.lean)+.12*low)*(eyes||.3);b.tilt-=s*q(o.tilt)*(eyes||.3);b.twist+=s*q(o.twist)*(eyes||.3);b.look+=s*q(o.look)*eyes;b.nod+=q(o.nod)*eyes;
  for(const [j,f] of [[i,fa],[other,fb]]){b.feet[j].y+=f[0]*w*H;b.feet[j].z+=f[1]*w*H;b.feet[j].tip-=f[2]*w;}
  const m=mid(b), C=Math.cos(b.twist), N=S(b.twist);
  for(const [j,at,k,knee,boot,off] of [[i,o.a,o.wa,o.ka,o.ba,o.sa],[other,o.b,o.wb,o.kb,o.bb,o.sb]]){
    const r=j?-1:1, f=b.feet[j];if(!can(j))continue;
    if(at){const v=place(at,r,b.lean,b.twist);pull(j,m.map((n,a)=>n+v[a]*H),w*(k??1));}
    if(knee)pull(j,[(f.x+b.hip[0]+r*.05*H)/2+r*.01,(f.y+.09+b.hip[1])/2+.035*H,(f.z+b.hip[2])/2+.095*H],w*knee);
    if(boot)pull(j,[f.x+r*.045,f.y+.2,f.z+.07],w*boot);
    if(off){const x=off[0]*r*H*w, z=off[2]*H*w;b.hands[j]=[b.hands[j][0]+x*C+z*N,b.hands[j][1]+off[1]*H*w,b.hands[j][2]+z*C-x*N];}
  }
}
const PARTS=['crouch','lean','tilt','twist','look','nod','side','back','fa0','fa1','fa2','fb0','fb1','fb2'], HANDS=['x','y','z','w','knee','boot','sx','sy','sz'];
/* On the snow: lays it over the finished pose. Every part follows like a limb does, so a habit that is cut short melts back into the ride. `w` is how much room the ride leaves for it. `all` is IDLES. */
export function habitOnSnow(p,pose,all,w,board,kept,dt){
  const n=p.surface==='snow'&&!p.foot?p.idle||0:0, h=n?all[Math.abs(n)]?.habit:null;
  if(!h&&!kept.on)return;
  const o=h?habitAt(h,p.idleT):{w:0}, i=n<0?0:1, s=i?-1:1, eyes=p.eyed?0:1, k=h?o.w*w:0, to={}, q=v=>(v||0)*k, f=kept.f||={}, hold=(name,v,quick=14)=>follow(f[name]||={on:1,x:0,m:0,v:0},v,quick,dt);
  let any=0;const side=h?(kept.i=i,s):(kept.i?-1:1);
  for(const name of PARTS)to[name]=0;
  if(h){to.crouch=q(o.crouch);to.lean=q(o.lean)*(eyes||.3);to.tilt=-side*q(o.tilt)*(eyes||.3);to.twist=side*q(o.twist)*(eyes||.3);to.look=side*q(o.look)*eyes;to.nod=q(o.nod)*eyes;to.side=side*q(o.hip?.[0]);to.back=q(o.hip?.[1]);
    (o.fa||[]).forEach((v,j)=>{to[(i?'fb':'fa')+j]=q(v);});(o.fb||[]).forEach((v,j)=>{to[(i?'fa':'fb')+j]=q(v);});} // fa is the left foot from here on
  for(const name of PARTS){to[name]=hold(name,to[name],name==='look'?10:name==='lean'||name==='twist'?12:16);any=Math.max(any,Math.abs(to[name]));}
  pose.crouch=Math.max(0,pose.crouch+to.crouch);pose.lean+=to.lean;pose.tilt=(pose.tilt||0)+to.tilt;pose.twist=(pose.twist||0)+to.twist;pose.look=clamp((pose.look||0)+to.look,-1.35,1.35);pose.nod=(pose.nod||0)+to.nod;pose.hipX=(pose.hipX||0)+to.side;pose.shift=(pose.shift||0)-to.back;
  if(!board)[['fa',0],['fb',1]].forEach(([c,j])=>{pose.lift[j]+=Math.max(0,to[c+0])*1.75;pose.footZ[j]+=to[c+1]*1.75;pose.pitch[j]-=to[c+2];});
  pose.habit=[0,1].map(j=>{
    const busy=j===i, at=h&&(busy?o.a:o.b), off=h&&(busy?o.sa:o.sb), v={x:0,y:0,z:0,w:at?k*((busy?o.wa:o.wb)??1):0,knee:q(h&&(busy?o.ka:o.kb)),boot:q(h&&(busy?o.ba:o.bb)),sx:q(off?.[0]),sy:q(off?.[1]),sz:q(off?.[2])};
    const from=f['w'+j]?.x>.003, out={};if(at)[v.x,v.y,v.z]=at;
    for(const c of HANDS){const name=c+j;if(c==='x'||c==='y'||c==='z'){if(!at){out[c]=f[name]?.x||0;continue;}if(!from)delete f[name];out[c]=from||f[name]?hold(name,v[c],24):(f[name]={on:1,x:v[c],m:v[c],v:0}).x;}else out[c]=hold(name,v[c],c==='w'?16:c[0]==='s'?26:16);}
    any=Math.max(any,out.w,out.knee,out.boot,Math.abs(out.sx),Math.abs(out.sy),Math.abs(out.sz));return out;});
  kept.on=!!h||any>.002;if(!kept.on){kept.f={};pose.habit=null;}
}

/* ---------- when ---------- */
export const HABIT={idle:0,idleT:0,habitAt:0,eyed:0,iced:0};
/* Called every step on the snow. Nothing starts while you ask for something, and it stops the moment you do. `next(s, x)` is how many seconds off the next jump is. */
export function habits(p,all,dt,next,poles){
  const m=p.habitual||={lately:[],long:false,was:'',air:0,after:null,wait:0,look:0}, air=p.surface==='air';
  if(p.foot){m.was='foot';m.after=null;return;} // handling.js has you from here
  if(m.was==='foot'){p.idle=p.idleT=0;p.habitAt=5+4*chance(p);m.was='snow';}
  if(!(p.habitAt>0)&&!m.up){m.up=1;p.habitAt=9+5*chance(p);}
  if(p.tumble||p.down>.2||p.stum>.2)m.after={why:'m',in:1.3,for:7};
  else if(air)m.air=p.airTime;
  else if(m.was==='air'&&m.air>.75&&m.after?.why!=='m'&&chance(p,5)<.35+.3*m.air)m.after={why:'l',in:.75,for:3.2};
  if(!air)m.air=0;m.was=p.surface;
  const pushing=p.gas>.06&&p.v<7, free=!(p.iced>.2)&&p.surface==='snow'&&!p.rail&&!p.tumble&&!p.fix&&!p.held&&!p.low&&!p.windup&&!(p.down>.02)&&!(p.wallHold>.02)&&!(p.stum>.05)&&!p.pumpT&&!p.pipe&&!pushing&&!(p.wade>.02)
    &&Math.abs(p.press||0)<.08&&Math.abs(p.slash||0)<.12&&Math.abs(p.plow||0)<.12&&Math.abs(p.edge||0)<.3&&Math.abs(p.move||0)<.45&&!(p.gas<-.1&&p.v>.5)&&!(p.gas>.35&&p.v>6)&&!(p.crouch>.3)&&!(p.absorb>.25)&&(p.lipIn===null||p.lipIn>1.25)&&!(p.sink>.12);
  if(p.idle){
    const h=all[Math.abs(p.idle)]?.habit;if(!free||!h||p.v>.6&&!/[rdlm]/.test(h.when)){p.idle=p.idleT=0;p.habitAt=2.5+3*chance(p);return;}
    p.idleT+=dt/h.time;if(p.idleT>=1){p.idle=p.idleT=0;m.long=!!h.long;p.habitAt=h.long?1+2*chance(p):p.v<.4?2.5+4*chance(p):3+5*chance(p);}
    return;
  }
  if(m.after){m.after.in-=dt;m.after.for-=dt;if(m.after.for<0)m.after=null;}
  if(p.habitAt>90)return; // somebody else picks them: the movement library
  if(!free){p.habitAt=Math.max(p.habitAt,1.2);return;}
  p.habitAt-=dt;let when=null, room=9;
  if(m.after&&m.after.in<0){when=m.after.why;m.after=null;}
  else if((m.look-=dt)<0&&p.v>4){m.look=.5;const n=next();room=n;if(n>2.9&&n<5.2&&!m.readied){m.readied=1;if(chance(p,2)<.7)when='d';}else if(n>7)m.readied=0;}
  if(!when){if(p.habitAt>0)return;when=p.v<.4?'q':p.v>4?'r':null;if(!when)return;room=p.v>4?next():9;if(room<4)return;}
  const have={board:p.board,poles:poles&&!p.board,hands:p.pole||p.boom||p.cell||p.spade||p.clasp>.02?0:2,cold:p.chilly,slow:p.v<9}, list=[];
  for(let i=0;i<all.length;i++){const h=all[i]?.habit;if(h&&fits(h,when,have)&&h.time<room-1.3&&(when!=='r'||!!h.long!==m.long||chance(p,3)<.3)&&!(when==='r'&&p.v>14&&h.hands===2))list.push(i);}
  const n=choose(list,p,m.lately);if(n<0){p.habitAt=2;return;}p.idle=chance(p,1)<.5?-n:n;p.idleT=1e-4;
}
