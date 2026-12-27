/* Body language: greetings, talking, shy looks, moods and dances. Only numbers in here, so recordings and friends' screens show the same thing.
   A rider does one with `gest` (its number: the place in ACTS plus FIRST) and `gestT` (0 to 1 through it). lounge.js puts it on the body, on top of standing or sitting.
   Add one at the END of its list, because recordings keep the number.

   `do(t, T)` gives the body `t` seconds in, `T` seconds being all of it. Everything is optional and counts from standing still:
   a, b     the busy hand and the other one: [out, up, ahead] from that shoulder, in body heights. Straight down is about [.03,-.3,.05], the hips [0,-.24,.06],
            the mouth [-.085,.02,.13], the top of the head [-.07,.17,.05], and an arm reaches .33.
   fa, fb   how much those fingers close, 0 to 1; pa, pb how far those palms turn up
   crouch, lean, nod, up (off the ground), hip [side, back]; to the side of the busy hand: tilt, twist, look, cock (the head on its side)
   feet     [[out, up, ahead, heel up, toe out], the same for the other foot], in body heights and radians
   `mood` is the face that goes with it, `talk` how much the mouth moves. */
const S=Math.sin, C=Math.cos, pi=Math.PI, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), ease=x=>{x=clamp(x);return x*x*(3-2*x);}, up=S_=>Math.max(0,S_);
const on=(t,from,to,by=.25)=>ease((t-from)/by)*(1-ease((t-to)/by)); // 1 between two moments
const mixed=(p,q,k)=>p.map((v,i)=>v+(q[i]-v)*k);
const HIP=[.015,-.215,.05], DOWN=[.045,-.27,.07], CHIN=[-.085,-.03,.14], BELLY=[-.085,-.15,.13], HEART=[-.075,-.055,.115], BROW=[-.045,.1,.125];
const say=(t,k=1)=>[.02*S(t*3.1)*k,.03*S(t*4.3+1)*k,.03*S(t*2.7+2)*k]; // hands that keep the beat of what is said
const plus=(p,q)=>p.map((v,i)=>v+q[i]);

export const ACTS=[
  /* ---------- saying hello ---------- */
  {id:'big-wave',name:'Big wave',group:'hello',note:'The whole arm, so they see you across the hill.',secs:2.2,mood:'happy',do:t=>({a:[.1+.1*S(t*8.5),.25,.04],tilt:-.07+.05*S(t*8.5),twist:.08,nod:-.08})},
  {id:'small-wave',name:'Small wave',group:'hello',note:'A hand by the hip and a smile.',secs:1.8,mood:'happy',do:t=>({a:[.07+.025*S(t*13),-.07,.17],cock:.1,nod:.04})},
  {id:'nod',name:'What’s up',group:'hello',note:'Chin up, that’s all.',secs:1.3,mood:'smug',do:t=>({nod:-.32*on(t,.15,.5,.2),b:HIP,look:.05,lean:-.04})},
  {id:'fist-bump',name:'Fist bump',group:'hello',note:'Fist out, bump, and back.',secs:1.7,mood:'happy',do:t=>{const k=on(t,.25,.7,.16), hit=on(t,.42,.5,.08);return {a:mixed([.0,-.12,.13],[-.045,-.06,.205-.02*hit],k),fa:1,lean:.05*k,twist:-.16*k};}},
  {id:'handshake',name:'Handshake',group:'hello',note:'Two shakes, eyes up.',secs:2.2,mood:'happy',do:(t,T)=>({a:[-.06,-.15+.022*S((t-.4)*11)*on(t,.4,T-.7,.15),.15],lean:.09,nod:.1*S(t*5)*on(t,.4,1,.2),twist:-.1})},
  {id:'both-hands',name:'High ten',group:'hello',note:'Both hands up to meet theirs.',secs:1.6,mood:'stoked',do:t=>{const k=on(t,.3,.75,.14);return {a:mixed([.03,.02,.14],[0,.17,.235],k),b:mixed([.03,.02,.14],[0,.17,.235],k),up:.02*k,nod:-.1};}},
  {id:'salute',name:'Salute',group:'hello',note:'Two fingers off the brow.',secs:1.6,mood:'smug',do:t=>{const k=ease((t-.75)/.2);return {a:mixed(BROW,[.04,.16,.21],k),nod:.05-.12*k,look:.06};}},
  {id:'bow',name:'Bow',group:'hello',note:'A hand on the belly and right down. Thank you, thank you.',secs:2.4,mood:'proud',do:t=>{const k=on(t,.35,1.45,.45);return {a:mixed([.12,-.1,.12],BELLY,ease(t/.5)),b:[.06,-.2,-.07*k],lean:.78*k,nod:.25*k,crouch:.1*k,feet:[[0,0,0,0,0],[0,0,-.03*k,0,0]]};}},
  {id:'come-here',name:'Come over',group:'hello',note:'A big scoop of the arm, twice.',secs:2.2,mood:'happy',do:t=>{const c=.5-.5*C(t*7.5);return {pa:.8,a:mixed([.1,-.02,.25],[-.03,.02,.11],c),twist:.12-.12*c,cock:.1,nod:-.08*c};}},
  {id:'over-there',name:'Look over there',group:'hello',note:'Eyes first, then the arm, then back to you.',secs:2.6,mood:'surprised',do:t=>{const k=on(t,.35,1.7,.25);return {a:mixed(HIP,[.19,.05,.23],k),fa:.75*k,look:.75*on(t,.1,1.35,.2),twist:.3*k,lean:.05*k};}},
  {id:'goodbye',name:'See you later',group:'hello',note:'A wave while the body already turns away.',secs:2.4,mood:'happy',do:t=>({a:[.13+.05*S(t*10),.18,.06],twist:-.3*ease(t),look:.35*ease(t),tilt:-.05})},

  /* ---------- talking ---------- */
  {id:'explaining',name:'Explaining',group:'talk',note:'Open hands that keep the beat of the words.',secs:5.6,talk:1,mood:'happy',do:t=>{const k=.5+.5*S(t*2.1), q=.5+.5*S(t*1.7+2);return {pa:.8,pb:.8,a:plus(mixed([.03,-.14,.17],[.1,-.05,.21],k),say(t)),b:plus(mixed([.02,-.17,.14],[.08,-.1,.19],q),say(t+4)),twist:.08*S(t*1.3),tilt:.03*S(t*1.1),lean:.04,look:.08*S(t*.9)};}},
  {id:'big-story',name:'Telling a big story',group:'talk',note:'And then the landing was THIS big.',secs:6,talk:1,mood:'hyped',do:t=>{const w=on(t,.9,2,.2), o=on(t,2.6,3.6,.3), z=on(t,4.1,5.2,.2), fly=ease((t-2.7)/.7);
    let a=plus([.05,-.09,.18],say(t,1.4)), b=plus([.05,-.09,.18],say(t+2,1.4));a=mixed(a,[.23,.05,.12],w);b=mixed(b,[.23,.05,.12],w);a=mixed(a,[-.12+.26*fly,-.02+.2*S(fly*pi*.8),.24],o);a=mixed(a,[.04,-.13,.19],z);b=mixed(b,[-.09,-.08+.05*up(S(t*14)),.16],z);
    return {a,b,pa:.5,pb:.5,crouch:.14+.16*o*(1-fly)+.1*w,lean:.05+.14*z,twist:-.2*o+.35*o*fly,look:.15*S(t*1.2)*(1-o),nod:-.1*w};}},
  {id:'shrug',name:'No idea',group:'talk',note:'Shoulders up, palms out, brows high.',secs:1.9,mood:'confused',do:t=>{const k=on(t,.15,1.1,.22);return {pa:1,pb:1,a:[.09,-.1+.04*k,.16],b:[.09,-.1+.04*k,.16],cock:.24*k,nod:-.04,lean:-.05*k};}},
  {id:'so-so',name:'So-so',group:'talk',note:'The hand tips one way and the other.',secs:2,talk:.5,mood:'doubtful',do:t=>({a:[.04+.035*S(t*9),-.07+.018*C(t*9),.21],cock:.13*S(t*4.5),b:HIP})},
  {id:'secret',name:'Telling a secret',group:'talk',note:'Leaning in behind a hand, after a look round.',secs:3.6,talk:.6,mood:'smug',do:t=>{const k=ease((t-.9)/.4);return {a:mixed([.03,-.16,.12],[-.045,.03,.17],k),look:.55*S(t*6)*on(t,.05,.8,.15)-.12*k,lean:.2*k,twist:-.18*k,tilt:.08*k};}},
  {id:'listening',name:'Listening',group:'talk',note:'Head on one side, small nods.',secs:4,mood:'calm',do:t=>({a:[-.1,-.13,.13],b:[-.1,-.16,.12],cock:.14+.03*S(t),nod:.05+.07*up(S(t*5.2))*(S(t*1.1)>-.2?1:0),lean:.05})},
  {id:'laughing',name:'Laughing hard',group:'talk',note:'Folds over with a hand on the belly, then comes up for air.',secs:4,mood:'laughing',do:t=>{const h=.5+.5*S(t*20), k=on(t,.3,2,.45), v=on(t,2.5,3.6,.3);return {a:plus(BELLY,[0,.008*h,0]),b:mixed([.04,-.2,.1],[.0,-.3,.12],k),lean:.42*k-.12*v+.03*h,crouch:.22*k+.03*h,nod:.12*k-.28*v,cock:.08*S(t*2),tilt:.05*S(t*2.3)};}},
  {id:'yes',name:'Yes!',group:'talk',note:'Big nods.',secs:1.8,talk:.4,mood:'happy',do:t=>({nod:.17*S(t*11)*on(t,.1,1.4,.2),a:[.05,-.12,.17],fa:.6})},
  {id:'no',name:'No way',group:'talk',note:'Shakes the head and waves it off.',secs:2,talk:.4,mood:'doubtful',do:t=>({look:.34*S(t*10)*on(t,.1,1.5,.2),a:[.05+.09*S(t*10),-.08,.21],b:[.05,-.16,.15]})},
  {id:'thinking',name:'Thinking it over',group:'talk',note:'A hand on the chin, eyes up in the corner.',secs:4,mood:'confused',do:t=>({a:plus(CHIN,[0,.004*S(t*3),0]),fa:.6,b:[-.11,-.15,.13],nod:.04,look:.2+.08*S(t*.9),cock:.1,hip:[.015,0]})},
  {id:'mind-blown',name:'Mind blown',group:'talk',note:'Both hands to the head.',secs:2.6,mood:'surprised',do:t=>{const k=ease((t-.1)/.25);return {a:[-.0,.15*k-.03,-.01],b:[-.0,.15*k-.03,-.01],lean:-.08*k,crouch:.12*k,look:.12*S(t*3),nod:-.1};}},
  {id:'arguing',name:'Arguing',group:'talk',note:'Chopping each point into the air.',secs:4,talk:1,mood:'annoyed',do:t=>{const c=up(S(t*6.5));return {a:[.02,-.04-.12*c,.23],b:HIP,lean:.12,nod:.06*c,look:.1*S(t*2.1),twist:-.1};}},

  /* ---------- a crush, kept innocent: smiles, looks and compliments, never touching ---------- */
  {id:'shy-look',name:'Shy look',group:'shy',note:'Eyes down, a toe in the snow, one quick look up.',secs:5,mood:'shy',do:t=>({a:[-.075,-.235,-.06],b:[-.075,-.235,-.06],look:-.18*(1-on(t,2,3.6,.4)),cock:.12,twist:.1*S(t*1.6),feet:[[0,0,0,0,0],[.0,.012,.03+.015*S(t*3),.35,.25*S(t*3)]]})},
  {id:'wink',name:'Wink',group:'shy',note:'A smile, one eye, and a tip of the head.',secs:3.4,mood:'flirty',from:1,do:t=>({b:HIP,cock:.12*on(t,.5,2,.3),look:.1,hip:[.02,0],lean:-.03})},
  {id:'look-away',name:'Caught looking',group:'shy',note:'Looks over, gets caught, looks away smiling.',secs:4.4,mood:'shy',do:t=>{const c=on(t,1.1,2.9,.18);return {look:.35*on(t,.1,.9,.25)-.7*c,nod:.12*c,a:mixed([.02,-.22,.09],[.0,.1,-.02],on(t,1.4,2.8,.3)),tilt:-.04*c};}},
  {id:'neck-rub',name:'Hand behind the neck',group:'shy',note:'Not sure how to say it.',secs:3.8,talk:.5,mood:'shy',do:t=>({a:[-.055,.07+.012*S(t*7),-.05],b:[.02,-.23,.06],cock:.14,nod:.12,look:.16*S(t*1.4),twist:.05*S(t*1.2)})},
  {id:'compliment',name:'You were great out there',group:'shy',note:'An open hand to them, then on the heart.',secs:3.6,talk:.8,mood:'touched',do:t=>({pa:1-ease((t-1.5)/.4),a:mixed([.02,-.09,.25],HEART,ease((t-1.5)/.4)),b:[.03,-.21,.08],lean:.07,cock:.1,nod:.05*S(t*3)})},
  {id:'big-smile',name:'Hi there',group:'shy',note:'A little wave with the head on one side.',secs:2.6,mood:'flirty',do:t=>({a:[.0+.018*S(t*14),.0,.17],fa:.35*(.5+.5*S(t*14)),cock:.18,hip:[.02,0],tilt:.04})},

  /* ---------- moods in the whole body ---------- */
  {id:'proud-stance',name:'Proud',group:'moods',note:'Hands on the hips, chest up.',secs:4,mood:'proud',do:t=>({a:HIP,b:HIP,fa:.5,fb:.5,lean:-.1-.015*S(t*2),nod:-.09,look:.14*S(t*.8),feet:[[.025,0,0,0,.15],[.025,0,0,0,.15]]})},
  {id:'celebrate',name:'Stomped it',group:'moods',note:'Jumping, both fists up.',secs:2.6,mood:'stoked',do:t=>{const j=up(S(t*8.2)), l=up(-S(t*8.2));return {a:[.07,.24-.06*l,.05],b:[.07,.24-.06*l,.05],fa:1,fb:1,up:.075*j,crouch:.32*l,nod:-.16,feet:[[.02,0,0,.5*j,0],[.02,0,0,.5*j,0]]};}},
  {id:'clapping',name:'Clapping',group:'moods',note:'For whoever just landed that.',secs:2.6,mood:'happy',do:t=>{const c=up(S(t*19));return {a:[-.088+.05*c,-.03+.008*c,.2],b:[-.088+.05*c,-.03-.008*c,.2],nod:-.05,tilt:.02*S(t*4)};}},
  {id:'slump',name:'Sad',group:'moods',note:'Shoulders gone, head down, a foot scuffs the snow.',secs:5,mood:'sad',do:t=>({a:[.0,-.29,.09],b:[.0,-.29,.09],lean:.2,crouch:.08,nod:.34,look:.1*S(t*.7),feet:[[0,0,0,0,0],[0,.008,.02*S(t*2.2),.15,0]]})},
  {id:'wiping-tears',name:'Wiping away tears',group:'moods',note:'The back of a glove, then the other eye.',secs:4.2,mood:'crying',do:t=>{const w=S(t*2.6);return {a:mixed([-.03,-.05,.14],[-.075+.02*S(t*9),.055,.135],up(w)),b:mixed([-.03,-.05,.14],[-.075+.02*S(t*9),.055,.135],up(-w)),fa:.7,fb:.7,lean:.16,nod:.24};}},
  {id:'shivering',name:'Freezing',group:'moods',note:'Arms round yourself, bouncing on your toes.',secs:4,mood:'cold',do:t=>({a:[-.155,-.075+.006*S(t*50),.1],b:[-.155,-.11-.006*S(t*50),.115],fa:.4,fb:.4,lean:.12,crouch:.1+.03*S(t*11),nod:.12,twist:.012*S(t*57),feet:[[-.02,0,0,.18+.12*S(t*11),0],[-.02,0,0,.18-.12*S(t*11),0]]})},
  {id:'blow-hands',name:'Warming your hands',group:'moods',note:'Blows into them and rubs.',secs:4,mood:'cold',do:t=>{const r=on(t,1.8,3.5,.3), q=.02*S(t*22)*r;return {a:[-.095,mixed([.0],[-.1],r)[0]+q,.15],b:[-.095,mixed([-.005],[-.1],r)[0]-q,.15],nod:.12*(1-r),lean:.08,crouch:.06};}},
  {id:'nervous',name:'Nervous',group:'moods',note:'Weight from foot to foot, hands that won’t keep still.',secs:4.4,mood:'nervous',do:t=>({a:[-.09,-.13+.014*S(t*9),.14],b:[-.09,-.135-.014*S(t*9),.13],fa:.5,fb:.5,hip:[.028*S(t*3.2),0],look:.3*S(t*2.1)*up(S(t*.9)),lean:.07,feet:[[0,0,0,.25*up(S(t*3.2)),0],[0,0,0,.25*up(-S(t*3.2)),0]]})},
  {id:'arms-crossed',name:'Arms crossed',group:'moods',note:'Not impressed.',secs:4,mood:'annoyed',do:t=>({a:[-.15,-.12,.115],b:[-.14,-.095,.14],fa:.5,fb:.5,lean:-.05,cock:.08,look:.06*S(t),hip:[.022,0],feet:[[0,0,0,0,0],[.02,.012*up(S(t*9)),.03,-.2*up(S(t*9)),.2]]})},
  {id:'angry-stomp',name:'Furious',group:'moods',note:'Fists down and a stamp.',secs:2.8,mood:'angry',do:t=>{const k=on(t,.35,.6,.13), hit=on(t,.78,1.3,.07);return {a:[.045,-.25+.05*k,.03],b:[.045,-.25+.05*k,.03],fa:1,fb:1,lean:.1+.08*hit,crouch:.12*hit,nod:.1,look:.12*S(t*7)*on(t,1.2,2.4,.2),feet:[[0,0,0,0,0],[0,.09*k,.03,.2*k,0]]};}},
  {id:'worn-out',name:'Out of breath',group:'moods',note:'Hands on the knees, back going up and down.',secs:4.4,mood:'tired',do:t=>{const h=S(t*5);return {a:[.0,-.265,.09],b:[.0,-.265,.09],lean:.75+.045*h,crouch:.3+.03*h,nod:-.12-.05*h,feet:[[.025,0,0,0,.1],[.025,0,0,0,.1]]};}},
  {id:'big-yawn',name:'Yawning',group:'moods',note:'Arms up, back long, then everything drops.',secs:4,mood:'sleepy',do:t=>{const k=on(t,.4,2.3,.6);return {a:mixed([.03,-.25,.06],[.05,.26,-.01],k),b:mixed([.03,-.25,.06],[-.05,.045,.125],k),fa:.8*k,lean:-.13*k,nod:-.1*k,tilt:-.08*k,feet:[[0,0,0,.3*k,0],[0,0,0,.3*k,0]]};}},
  {id:'facepalm',name:'Oh no',group:'moods',note:'Face into the hand, slow shake.',secs:3,mood:'hurt',do:t=>{const k=ease((t-.1)/.3);return {a:[-.082,-.02+.06*k,.115+.01*(1-k)],b:[-.1,-.13,.13],nod:.3*k,look:.12*S(t*4)*on(t,.7,2.4,.2),lean:.12*k};}},
  {id:'scared',name:'Scared',group:'moods',note:'Hands up, and backing off.',secs:3,mood:'scared',do:t=>({a:[-.0,.0,.17],b:[.0,-.03,.18],lean:-.13+.01*S(t*40),crouch:.3,look:-.18,twist:-.2,nod:.08,tilt:-.05,feet:[[.01,0,.0,0,0],[.01,0,-.05*ease(t/.3),.2,0]]})},
  {id:'relief',name:'That was close',group:'moods',note:'Wipes the brow and lets it all out.',secs:3.2,mood:'relieved',do:t=>{const k=ease((t-.5)/.5), d=ease((t-1.4)/.5);return {a:mixed(mixed([-.09,.1,.13],[.02,.11,.13],k),[.05,-.2,.1],d),lean:.03+.12*d,crouch:.1*d,nod:.1*d,b:[.03,-.24,.06]};}},
  {id:'stretching',name:'Stretching',group:'moods',note:'Arm over the top, long down one side, then the other.',secs:4.8,mood:'calm',do:t=>{const k=S(t*1.31*1.0);return {a:mixed(HIP,[-.09,.25,.02],ease(k*3)),b:mixed(HIP,[-.09,.25,.02],ease(-k*3)),tilt:-.36*k,cock:-.1*k,hip:[-.03*k,0],feet:[[.03,0,0,0,.1],[.03,0,0,0,.1]]};}},
  {id:'check-the-time',name:'Waiting',group:'moods',note:'Looks at the wrist, looks round, taps a foot.',secs:4.4,mood:'bored',do:t=>{const k=on(t,.3,1.6,.25);return {a:mixed([.03,-.24,.07],[-.07,-.07,.17],k),b:mixed([.03,-.25,.06],HIP,1-k),fa:.7*k,nod:.32*k,look:-.12*k+.6*S((t-1.9)*1.7)*on(t,2,3.9,.25),hip:[.02,0],feet:[[0,0,0,0,0],[.01,0,.02,-.22*up(S(t*12)),.1]]};}},
  {id:'selfie',name:'Selfie pose',group:'moods',note:'One arm out, chin down, hold it.',secs:3.2,mood:'silly',do:t=>({a:[.03,.11,.28],fa:.6,b:[.06,.03,.15],fb:.7,cock:-.16,nod:-.1,tilt:-.08,look:.14,crouch:.08,hip:[-.015,0]})}
];
export const FIRST=4; // 1 to 3 are the wave, the high five and the cheer in lounge.js

/* ---------- dances, by the beat of the music ----------
   The same numbers, from the beat `b` and `k`, a bounce on every beat. Everything here is an everyday party step that belongs to nobody. */
const half=b=>S(b*pi), quarter=b=>S(b*pi/2), pulse=b=>Math.abs(S(b*pi)), snap=(x,n=5)=>clamp(x*n,-1,1);
export const STEPS=[
  {name:'Twist',note:'Hips one way, shoulders the other, down and up again.',do:b=>{const t=half(b), low=.5+.5*S(b*pi/4);return {a:[.03,-.12+.05*t,.17],b:[.03,-.12-.05*t,.17],fa:.8,fb:.8,twist:.5*t,crouch:.18+.4*low,lean:.06,look:-.35*t,feet:[[0,0,0,.35,.55*t],[0,0,0,.35,-.55*t]]};}},
  {name:'Robot',note:'Every joint stops dead before the next one goes.',do:b=>{const n=Math.floor(b)%4, k=ease((b%1)/.22), A=[[[.03,-.1,.2],[.04,-.28,.05]],[[.1,.08,.16],[.04,-.28,.05]],[[.1,.08,.16],[.03,-.1,.2]],[[.03,-.1,.2],[.1,.08,.16]]], p=A[(n+3)%4], q=A[n], T=[.3,.3,-.3,-.3];return {a:mixed(p[0],q[0],k),b:mixed(p[1],q[1],k),fa:.2,fb:.2,twist:T[(n+3)%4]+(T[n]-T[(n+3)%4])*k,look:[0,.5,.5,-.5][(n+3)%4]+([0,.5,.5,-.5][n]-[0,.5,.5,-.5][(n+3)%4])*k,crouch:.08+.1*(1-k)*pulse(b),lean:-.02};}},
  {name:'Running man',note:'Knees up in front, feet slide back underneath.',do:b=>{const f=i=>{const u=((b+i)%2)/2, l=u<.4;return l?[0,.13*S(u/.4*pi),-.09+.2*(u/.4),.5*(1-u/.4),0]:[0,0,.11-.2*(u-.4)/.6,.25*(u-.4)/.6,0];}, t=half(b);return {a:[.03,-.09+.09*t,.15],b:[.03,-.09-.09*t,.15],fa:1,fb:1,crouch:.24+.12*pulse(b),lean:.12,twist:.12*t,nod:.06*pulse(b),feet:[f(0),f(1)]};}},
  {name:'Arm wave',note:'A wave in at one hand and out at the other.',do:b=>{const w=o=>S(b*pi*.75-o);return {a:[.225,-.02+.09*w(0),.05],b:[.225,-.02+.09*w(3.4),.05],fa:.1,fb:.1,tilt:.1*w(1.7),hip:[.022*w(2.4),0],crouch:.12+.05*w(2.5),look:.45*S(b*pi*.5),cock:.06*w(1.6)};}},
  {name:'Headbang',note:'Hair everywhere.',do:b=>{const k=pulse(b/1);return {a:[.03,-.02,.14],b:[.03,-.02,.14],fa:1,fb:1,lean:.2+.25*k,nod:.1+.42*k,crouch:.26+.08*k,feet:[[.04,0,.03,0,.1],[.04,0,-.04,.2,.1]]};}},
  {name:'Moonwalk',note:'One flat foot slides back while the other is on its toes.',do:b=>{const u=(b%2)/2, s=u<.5?1:-1, k=ease((u%.5)*2);return {a:[.03,-.2+.04*s*(2*k-1),.09],b:[.03,-.2-.04*s*(2*k-1),.09],lean:.1,crouch:.2,nod:.05,feet:s>0?[[0,0,.08-.16*k,.0,0],[0,0,-.08+.16*k,.75*S(k*pi*.5+pi/2)+.35,0]]:[[0,0,-.08+.16*k,.75*S(k*pi*.5+pi/2)+.35,0],[0,0,.08-.16*k,0,0]]};}},
  {name:'Disco point',note:'Up to the lights, down to the snow.',do:b=>{const k=.5+.5*snap(half(b/1),2.5);return {a:mixed([-.17,-.18,.17],[.13,.24,.06],k),fa:.75,b:HIP,fb:.5,hip:[.035*(2*k-1),0],tilt:-.1*(2*k-1),look:.3*k,nod:-.14*k+.08*(1-k),twist:.2*(2*k-1),crouch:.14+.08*(1-k),feet:[[.03,0,0,.0,.1],[.03,0,0,.4*k,.2]]};}},
  {name:'Shuffle',note:'Toes in, toes out, kick.',do:b=>{const t=half(b), k=up(quarter(b)), j=up(-quarter(b));return {a:[.08,-.13+.06*t,.13],b:[.08,-.13-.06*t,.13],fa:.6,fb:.6,crouch:.2+.08*pulse(b),up:.012*pulse(b),lean:.07-.04*(k+j),twist:.14*t,feet:[[.02,.07*k*pulse(b),.13*k*pulse(b),.25*(1-k),.4*t],[.02,.07*j*pulse(b),.13*j*pulse(b),.25*(1-j),.4*t]]};}},
  {name:'Body roll',note:'Chest, belly, hips, one after the other.',do:b=>{const a=b*pi/2, w=o=>S(a-o);return {a:[.03,-.17+.03*w(0),.13],b:[.03,-.17+.03*w(0),.13],lean:.06+.2*w(0),nod:-.16*w(-.9),hip:[0,-.045*w(1.2)],crouch:.2+.12*w(2.1),feet:[[.02,0,0,0,.1],[.02,0,0,0,.1]]};}},
  {name:'Step and clap',note:'Side, together, clap.',do:b=>{const t=quarter(b), c=on(b%1,.42,.52,.12);return {a:mixed([.08,-.12,.15],[-.09,.02,.18],c),b:mixed([.08,-.12,.15],[-.09,.02,.18],c),hip:[.06*t,0],tilt:.09*t,crouch:.1+.14*pulse(b),look:.25*t,feet:[[.03+.04*up(t),.035*up(half(b))*(t>0),0,0,.1],[.03+.04*up(-t),.035*up(half(b))*(t<0),0,0,.1]]};}},
  {name:'Jump up',note:'Everyone, on the drop.',do:b=>{const j=up(S(b*2*pi)), l=up(-S(b*2*pi));return {a:[.05,.24-.04*l,.07],b:[.08,-.1+.06*j,.14],fb:.9,up:.07*j,crouch:.1+.2*l,nod:.1*l-.1*j,look:.25*S(b*pi/4),feet:[[0,0,0,.6*j,0],[0,0,0,.6*j,0]]};}},
  {name:'Shoulder shimmy',note:'Only the shoulders. The rest stays cool.',do:b=>({a:[.05,-.16,.13],b:[.05,-.16,.13],twist:.2*S(b*pi*4),lean:.05+.14*(.5+.5*S(b*pi/4)),nod:-.05,crouch:.14+.05*pulse(b),cock:.1*S(b*pi/2),hip:[.012*S(b*pi),0]})},
  {name:'Swing dance',note:'Rock back, step in, and hold on to your partner if you have one.',do:b=>{const t=half(b/2), k=pulse(b), side=half(b);return {a:[-.0,-.235+.02*k,.17-.03*t],b:[.0,-.235+.02*k,.17-.03*t],fa:.35,fb:.35,crouch:.12+.1*k,lean:.05-.03*t,twist:.12*side,tilt:.05*side,hip:[.03*side,-.03*t],look:-.1*side,nod:-.03+.05*k,feet:[[.02,.035*up(side),.05*t,.3*up(side),.1],[.02,.035*up(-side),.05*t,.3*up(-side),.1]]};}}
];

const byId=new Map(ACTS.map((a,i)=>[a.id,i+FIRST]));
export const gestOf=id=>byId.get(id)||0, actOf=g=>ACTS[g-FIRST];
export const secsOf=g=>actOf(g)?.secs||1.15; // how long one takes from start to end
/* The body `at` (0 to 1) through a gesture, with `w` how far it has taken over from standing still. */
export function acting(g,at){const m=actOf(g);if(!m||!(at>0))return null;const t=at*m.secs;return {...m.do(t,m.secs),w:ease(Math.min(t/.32,(m.secs-t)/.38))};}
