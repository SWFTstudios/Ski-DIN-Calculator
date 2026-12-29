/* The story's cutscenes: black and white newspaper drawings, made in code from lines, with no image files. ink('hat') gives the svg of one panel.
   Every panel is drawn three times with a slightly different hand, and showing them in turn is what makes the lines live. ink.css has all movement.
   No DOM in here. To add a panel, add a line to PANELS. How it fits the story, and how to put colour or a 3D scene in its place: docs/story.md. */
export const W=800, H=600;
const pi=Math.PI, BLACK='#14130f', PAPER='#fbfaf5';
let R=()=>.5, out=[], WOB=1.5;
const rng=seed=>()=>{seed=seed*16807%2147483647;return seed/2147483647;};
const j=(a=WOB)=>(R()-.5)*2*a, n=v=>Math.round(v*10)/10, put=s=>{out.push(s);};
/* ---------- the pen ---------- */
// A line through points. `fill` closes it. soft: a curve instead of corners. `on` is a class: d draws itself, q comes up after the lines.
const path=(p,soft,close)=>{
  p=p.map(([x,y])=>[n(x+j()),n(y+j())]);
  if(!soft)return 'M'+p.map(q=>q.join(' ')).join('L')+(close?'Z':'');
  const at=i=>close?p[(i+p.length)%p.length]:p[Math.max(0,Math.min(p.length-1,i))];let s='M'+p[0].join(' ');
  for(let i=0;i<(close?p.length:p.length-1);i++){const a=at(i-1), b=at(i), c=at(i+1), d=at(i+2);s+=`C${n(b[0]+(c[0]-a[0])/6)} ${n(b[1]+(c[1]-a[1])/6)} ${n(c[0]-(d[0]-b[0])/6)} ${n(c[1]-(d[1]-b[1])/6)} ${c.join(' ')}`;}
  return s+(close?'Z':'');
};
const line=(p,{w=4,c=BLACK,fill='none',soft=false,close=false,on=''}={})=>put(`<path ${on?`class="${on}" `:''}${on==='d'?'pathLength="1" ':''}d="${path(p,soft,close)}" fill="${fill}" stroke="${c}" stroke-width="${w}"/>`);
const curve=(p,o={})=>line(p,{...o,soft:true}), shape=(p,fill=PAPER,o={})=>line(p,{fill,close:true,...o}), blob=(p,fill=PAPER,o={})=>line(p,{fill,close:true,soft:true,...o});
const oval=(x,y,a,b=a,fill=PAPER,o={})=>{const was=WOB;WOB=Math.min(was,Math.min(a,b)*.045);blob(Array.from({length:10},(_,i)=>[x+a*Math.cos(i*pi/5),y+b*Math.sin(i*pi/5)]),fill,o);WOB=was;};
const box=(x,y,w,h,fill=PAPER,o={})=>shape([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill,o);
const solid=(x,y,w,h,c=BLACK)=>put(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`);
// Loose parallel strokes, for shade.
function shade(x,y,w,h,{gap=11,lean=.6,c=BLACK,t=2.2}={}){let s='';for(let a=-h*lean;a<w;a+=gap){const x0=Math.max(0,a), y0=a<0?-a/lean:0, x1=Math.min(w,a+h*lean), y1=(x1-a)/lean;if(y1-y0>4)s+=`M${n(x+x0+j(2))} ${n(y+y0+j(2))}L${n(x+x1+j(3))} ${n(y+Math.min(h,y1)+j(3))}`;}put(`<path d="${s}" fill="none" stroke="${c}" stroke-width="${t}"/>`);}
const words=(t,x,y,size=40,{c=BLACK,turn=0,mid=true,hand=false}={})=>put(`<text x="${x}" y="${y}" style="font-size:${size}px" fill="${c}" stroke="none" class="${hand?'hand':'type'}" ${mid?'text-anchor="middle"':''} transform="rotate(${turn} ${x} ${y})">${t}</text>`);
// Everything drawn inside moves together: see ink.css for the ways.
const group=(cls,f,tf='')=>{put(`<g${tf?` transform="${tf}"`:''}><g class="${cls}">`);f();put('</g></g>');};
const place=(x,y,s,f,turn=0)=>{put(`<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">`);f();put('</g>');};
/* ---------- places ---------- */
let dark=false; // on black, people get a white edge
const night=()=>{dark=true;solid(0,0,W,H);}, white=(p,o)=>shape(p,PAPER,o);
const dots=(k=40,c=PAPER,low=H)=>{let s='';for(let i=0;i<k;i++)s+=`<circle cx="${n(R()*W)}" cy="${n(R()*low)}" r="${n(1.5+R()*3)}"/>`;put(`<g fill="${c}">${s}</g>`);};
const snow=(c=BLACK)=>{for(const k of ['fallA','fallB'])group(k,()=>{dots(22,c);put(`<g transform="translate(0 -${H})">`);dots(22,c);put('</g>');});};
function peaks(y=230,h=130,c=BLACK){const p=[[-20,y]];for(let i=0;i<9;i++)p.push([i*100+j(18),y-(i%2?h*(.65+R()*.35):h*.25)]);p.push([W+20,y]);line(p,{w:3,c,on:'d'});for(let i=1;i<9;i+=2){const [x,t]=p[i+1];line([[x,t],[x+14,t+34],[x+4,t+58],[x+22,t+92]],{w:2.2,c});shade(x+16,t+38,34,52,{gap:9,c,t:1.8});}}
const tree=(x,y,h=120,fill=BLACK)=>{const p=[[x,y-h]];for(let i=1;i<=4;i++){const q=y-h+h*.23*i, r=h*.075*i+4;p.push([x+r,q],[x+r*.5,q-3]);}p.push([x+4,y-h*.08],[x+4,y],[x-4,y],[x-4,y-h*.08]);for(let i=4;i;i--){const q=y-h+h*.23*i, r=h*.075*i+4;p.push([x-r*.5,q-3],[x-r,q]);}shape(p,fill,{w:2.5});};
const trees=(x0,x1,y,k=6,h=110)=>{for(let i=0;i<k;i++)tree(x0+(x1-x0)*(i+.5)/k+j(12),y+j(8),h*(.7+R()*.5));};
const slope=(a,b,{c=BLACK}={})=>{shape([[-20,a],[W+20,b],[W+20,H+20],[-20,H+20]],PAPER,{w:4,c});for(let i=1;i<5;i++)curve([[-10+i*60,a+i*42],[260+i*30,a+(b-a)*.35+i*44],[520+i*50,a+(b-a)*.66+i*40]],{w:1.8});};
const moon=(x=640,y=110)=>oval(x,y,46,46,PAPER);
const lamp=(x,y,h=250)=>{line([[x,y],[x,y-h],[x+44,y-h]],{w:13,c:PAPER});line([[x,y],[x,y-h],[x+44,y-h]],{w:6});shape([[x+44,y-h-8],[x+92,y-h-2],[x+44,y-h+14]],PAPER);};
const beam=(x,y,a,b,low)=>put(`<path class="glow" d="M${x} ${y}L${a} ${low}L${b} ${low}Z" fill="${PAPER}" opacity=".9"/>`);
const lines=(x,y,r0,r1,k=14,c=BLACK,w=4)=>{for(let i=0;i<k;i++){const a=i*2*pi/k+j(.08), r=r1*(.8+R()*.3);line([[x+r0*Math.cos(a),y+r0*Math.sin(a)],[x+r*Math.cos(a),y+r*Math.sin(a)]],{w,c});}};
function lodge(x,y,s=1,dark=false){place(x,y,s,()=>{shape([[0,0],[0,-120],[150,-210],[300,-120],[300,0]],dark?BLACK:PAPER,{c:dark?PAPER:BLACK});white([[-24,-112],[150,-228],[324,-112],[300,-112],[150,-204],[0,-112]],{c:dark?PAPER:BLACK});for(const k of [40,120,200])box(k,-90,56,52,PAPER,{c:BLACK});for(const k of [40,120,200])line([[k+28,-90],[k+28,-38]],{w:2.5});});}
const fence=(x0,x1,y,h=46)=>{const f=(c,a)=>{for(let x=x0;x<=x1;x+=70)line([[x,y],[x,y-h]],{w:6+a,c});for(const k of [.35,.7,1])line([[x0,y-h*k],[x1,y-h*k]],{w:3+a,c});};if(dark)f(PAPER,5);f(BLACK,0);};
// A row of heads with hats, for a crowd.
function crowd(x0,x1,y,k=12,s=1,up=false){for(let i=0;i<k;i++){const x=x0+(x1-x0)*(i+.5)/k+j(6), t=y+j(9), r=17*s, dark=i%3===1;
  if(up&&i%2)for(const q of [-1,1])line([[x+q*r,t+r*1.6],[x+q*r*1.7,t-r*1.7]],{w:8*s});
  blob([[x-r*1.7,t+r*3.4],[x-r*1.4,t+r*1.3],[x,t+r*.8],[x+r*1.4,t+r*1.3],[x+r*1.7,t+r*3.4]],dark?BLACK:PAPER,{w:3});oval(x,t,r,r*1.08,PAPER,{w:3});blob([[x-r,t-2],[x-r*.8,t-r],[x,t-r*1.35],[x+r*.8,t-r],[x+r,t-2]],i%2?BLACK:PAPER,{w:3});if(i%4===0)oval(x,t-r*1.6,r*.4,r*.4,PAPER,{w:3});
  if(up)oval(x,t+r*.5,r*.22,r*.3,BLACK,{w:1});}}
/* ---------- people ----------
   Everybody is drawn from the hip up and down, facing right unless f is -1. A limb is a thick black line with a thinner one inside.
   A pose is where the shoulders, head, hands and feet are, in the person's own measure: about 190 tall. */
const LOOK={
  you:{top:PAPER,legs:'url(#dark)',hat:'phones'}, me:{top:PAPER,legs:'url(#dark)',hat:'fold'}, // without the headphones, once they are left on the crate
  pip:{top:'url(#dots)',legs:BLACK,hat:'pom',small:.9}, rook:{top:BLACK,legs:PAPER,hat:'helmet'},
  tuck:{top:'url(#lines)',legs:BLACK,hat:'cap'}, juno:{top:PAPER,legs:BLACK,hat:'hair',band:true}, moss:{top:'url(#check)',legs:'url(#dark)',hat:'beanie',wide:1.16},
  dot:{top:BLACK,legs:'url(#lines)',hat:'brim'}, sal:{top:PAPER,legs:BLACK,hat:'bun',apron:true}, hollis:{top:'url(#grey)',legs:BLACK,hat:'grey',coat:true}, kid:{top:'url(#lines)',legs:PAPER,hat:'pom',small:.74}, them:{top:'url(#lines)',legs:BLACK,hat:'helmet'}
};
const POSE={
  stand:{sh:[2,-74],hd:[6,-112],a:[[-16,-44],[-10,-12]],b:[[24,-46],[30,-14]],l:[[-8,42],[-12,84]],r:[[12,42],[14,84]]},
  ski:{sh:[24,-58],hd:[42,-92],a:[[0,-30],[34,-14]],b:[[52,-36],[74,-22]],l:[[30,22],[2,62]],r:[[38,24],[14,66]]},
  tuck:{sh:[44,-34],hd:[72,-54],a:[[50,-6],[78,-16]],b:[[62,-4],[90,-18]],l:[[36,18],[6,58]],r:[[42,20],[14,62]]},
  air:{sh:[26,-52],hd:[48,-82],a:[[-6,-72],[-46,-94]],b:[[48,-14],[34,28]],l:[[44,-2],[30,44]],r:[[50,4],[40,50]]},
  up:{sh:[2,-74],hd:[4,-112],a:[[-34,-98],[-46,-142]],b:[[38,-98],[52,-142]],l:[[-14,40],[-16,82]],r:[[18,40],[20,82]]},
  sit:{sh:[-4,-72],hd:[6,-108],a:[[8,-36],[36,-18]],b:[[20,-40],[48,-22]],l:[[46,2],[44,56]],r:[[56,4],[56,58]]},
  slump:{sh:[12,-64],hd:[36,-92],a:[[22,-26],[46,-10]],b:[[30,-26],[56,-8]],l:[[46,2],[44,56]],r:[[56,4],[56,58]]},
  walk:{sh:[8,-74],hd:[14,-112],a:[[-14,-48],[-26,-18]],b:[[30,-48],[44,-22]],l:[[-10,40],[-36,78]],r:[[24,38],[34,82]]},
  lean:{sh:[30,-62],hd:[54,-94],a:[[54,-40],[84,-44]],b:[[60,-36],[92,-36]],l:[[0,42],[-14,84]],r:[[16,40],[10,84]]},
  point:{sh:[2,-74],hd:[8,-112],a:[[-16,-44],[-8,-12]],b:[[42,-72],[84,-84]],l:[[-8,42],[-12,84]],r:[[12,42],[14,84]]},
  hold:{sh:[4,-74],hd:[12,-110],a:[[22,-44],[50,-56]],b:[[30,-42],[56,-50]],l:[[-8,42],[-12,84]],r:[[12,42],[14,84]]},
  shout:{sh:[14,-70],hd:[32,-104],a:[[22,-62],[58,-98]],b:[[40,-60],[64,-88]],l:[[-6,42],[-14,84]],r:[[14,42],[14,84]]},
  laugh:{sh:[-12,-70],hd:[-20,-106],a:[[2,-34],[18,-40]],b:[[8,-36],[22,-30]],l:[[-4,42],[-10,84]],r:[[16,40],[16,84]]},
  splat:{sh:[60,-14],hd:[96,-10],a:[[84,-44],[118,-60]],b:[[80,14],[112,28]],l:[[-40,-24],[-72,-52]],r:[[-42,16],[-84,18]]}
};
const limb=(p,w,fill)=>{const d=path(p,false);put(`<path d="${d}" fill="none" stroke="${BLACK}" stroke-width="${w+7}"/><path d="${d}" fill="none" stroke="${fill===BLACK?'#2b2924':fill}" stroke-width="${w}"/>`);if(typeof fill==='string'&&fill.startsWith('url'))put(`<path d="${d}" fill="none" stroke="${PAPER}" stroke-width="${w}" style="mix-blend-mode:darken"/>`);};
function head(x,y,r,k,{mouth='flat',eyes='open',goggles=null}={}){
  const c=LOOK[k], g=goggles??(c.hat==='helmet');
  if(c.hat==='hair')blob([[x-r*.6,y-r*.9],[x-r*1.5,y],[x-r*1.7,y+r*1.6],[x-r*1.1,y+r*2.5],[x-r*.7,y+r*1.2],[x+r*.1,y]],BLACK,{w:2});
  oval(x,y,r,r*1.06,PAPER,{w:4});curve([[x+r*.92,y-r*.1],[x+r*1.22,y+r*.18],[x+r*.88,y+r*.34]],{w:3.4,fill:PAPER});
  if(g){shape([[x-r*.1,y-r*.5],[x+r*1.08,y-r*.42],[x+r*1.04,y+r*.14],[x+r*.04,y+r*.12]],BLACK,{w:3});line([[x+r*.3,y-r*.28],[x+r*.62,y-r*.3]],{w:3,c:PAPER});line([[x-r*.1,y-r*.2],[x-r,y-r*.1]],{w:6});}
  else if(eyes==='shut')for(const e of [.24,.68])curve([[x+r*(e-.13),y-r*.06],[x+r*e,y+r*.05],[x+r*(e+.13),y-r*.06]],{w:3});
  else for(const e of [.26,.7])oval(x+r*e,y-r*.08,r*.09,r*.15,BLACK,{w:1});
  if(!g&&eyes==='cross')line([[x+r*.08,y-r*.42],[x+r*.8,y-r*.26]],{w:3.4});
  const m=[x+r*.52,y+r*.52];
  if(mouth==='open')oval(m[0],m[1]+2,r*.24,r*.28,BLACK,{w:2});else if(mouth==='grin')blob([[m[0]-r*.34,m[1]-r*.1],[m[0]+r*.32,m[1]-r*.14],[m[0]+r*.04,m[1]+r*.28]],PAPER,{w:3});else curve([[m[0]-r*.22,m[1]+(mouth==='smile'?-r*.05:mouth==='sad'?r*.1:0)],[m[0],m[1]+(mouth==='smile'?r*.12:mouth==='sad'?-r*.02:0)],[m[0]+r*.26,m[1]+(mouth==='smile'?-r*.1:mouth==='sad'?r*.1:0)]],{w:3.2});
  const cap=(h,fill)=>blob([[x-r*1.06,y-r*.16],[x-r*1.02,y-r*.8],[x-r*.3,y-r*h],[x+r*.6,y-r*(h-.12)],[x+r*1.02,y-r*.42],[x,y-r*.42]],fill,{w:4});
  if(c.hat==='phones'){cap(1.3,BLACK);{const band=[[x-r*.2,y],[x-r*.3,y-r*.8],[x-r*.1,y-r*1.3],[x+r*.16,y-r*1.36]];curve(band,{w:12});curve(band,{w:5.5,c:PAPER});}oval(x-r*.2,y+r*.12,r*.34,r*.46,PAPER,{w:4});oval(x-r*.2,y+r*.12,r*.14,r*.22,BLACK,{w:2});}
  else if(c.hat==='fold'){cap(1.34,BLACK);curve([[x-r*1.04,y-r*.34],[x-r*.2,y-r*.5],[x+r,y-r*.62]],{w:9,c:PAPER});curve([[x-r*1.04,y-r*.18],[x-r*.1,y-r*.36],[x+r,y-r*.46]],{w:3});}
  else if(c.hat==='pom'){cap(1.42,PAPER);line([[x-r,y-r*.44],[x+r*.98,y-r*.66]],{w:3});group('bob',()=>oval(x-r*.1,y-r*1.75,r*.46,r*.44,BLACK,{w:3}));}
  else if(c.hat==='helmet'){blob([[x-r*1.14,y+r*.34],[x-r*1.2,y-r*.6],[x-r*.3,y-r*1.34],[x+r*.7,y-r*1.14],[x+r*1.12,y-r*.46],[x-r*.1,y-r*.5],[x-r*.36,y+r*.42]],BLACK,{w:4});curve([[x-r*.7,y-r*.75],[x-r*.2,y-r*1.1],[x+r*.3,y-r*1.06]],{w:3,c:PAPER});}
  else if(c.hat==='cap'){cap(1.24,BLACK);blob([[x+r*.6,y-r*.6],[x+r*1.75,y-r*.42],[x+r*1.7,y-r*.24],[x+r*.5,y-r*.36]],BLACK,{w:3});}
  else if(c.hat==='beanie'){cap(1.5,'url(#lines)');blob([[x-r*.2,y+r*.4],[x+r*.5,y+r*.78],[x+r*.98,y+r*.42],[x+r*.8,y+r*1.12],[x,y+r*1.14]],BLACK,{w:3});}
  else if(c.hat==='brim'){cap(1.36,PAPER);blob([[x-r*1.9,y-r*.36],[x-r*.4,y-r*.7],[x+r*1.9,y-r*.5],[x+r*.4,y-r*.26]],PAPER,{w:4});}
  else if(c.hat==='bun'){cap(1.18,BLACK);oval(x-r*.75,y-r*1.15,r*.5,r*.46,BLACK,{w:3});line([[x-r*.2,y-r*.12],[x+r,y-r*.12]],{w:2.4});for(const e of [.26,.76])oval(x+r*e,y-r*.06,r*.22,r*.22,'none',{w:2.6});}
  else if(c.hat==='grey'){cap(1.2,'url(#grey)');curve([[x-r,y+r*.7],[x,y+r*1.12],[x+r*.8,y+r*.86]],{w:13});curve([[x-r*.9,y+r*.7],[x,y+r*1.06],[x+r*.7,y+r*.84]],{w:6,c:PAPER});}
  else if(c.hat==='hair'){cap(1.2,BLACK);if(c.band)line([[x-r*1.02,y-r*.3],[x+r*1.02,y-r*.56]],{w:8,c:PAPER});}
}
const gear=(x,y,f,board)=>board?curve([[x-62,y-4],[x-46,y+7],[x+46,y+7],[x+66,y-6]],{w:9}):curve([[x-58,y+8],[x+48,y+8],[x+78,y-8]],{w:7});
// who, where the hip is, how big, and {pose, f, on:'ski'|'board', turn, mouth, eyes, goggles, hold(hand a, hand b)}
function person(k,x,y,s=1,{pose='stand',f=1,on='',turn=0,cls='',hold=null,...face}={}){
  const from=out.length, c=LOOK[k], P=typeof pose==='string'?POSE[pose]:pose, w=c.wide||1, t=s*(c.small||1), arm=c.coat?22:20;
  put(`<g class="q" transform="translate(${n(x)} ${n(y)}) rotate(${turn}) scale(${n(t*f*100)/100} ${n(t*100)/100})"><g class="${cls}">`);
  limb([P.sh,...P.a],arm*w,c.top);oval(...P.a[1],10,10,BLACK,{w:2});
  if(on==='ski')gear(P.l[1][0]+4,P.l[1][1]+6,f);
  limb([[-4,-2],...P.l],25*w,c.legs);limb([[6,0],...P.r],25*w,c.legs);
  for(const q of [P.l[1],P.r[1]])blob([[q[0]-13,q[1]-10],[q[0]+8,q[1]-11],[q[0]+27,q[1]+4],[q[0]+26,q[1]+11],[q[0]-13,q[1]+11]],BLACK,{w:3});
  if(on)gear((on==='board'?(P.l[1][0]+P.r[1][0])/2:P.r[1][0])+4,P.r[1][1]+8,f,on==='board');
  // the body: shoulders to hips, and the coat below them
  const [sx,sy]=P.sh, a=Math.atan2(sy,sx), u=[-Math.sin(a),Math.cos(a)], b=26*w, h=21*w, low=c.coat?46:8;
  const body=[[sx-u[0]*b,sy-u[1]*b],[sx-Math.cos(-a)*4,sy-10],[sx+u[0]*b,sy+u[1]*b],[h+3,low],[-h-1,low]].map(q=>q);
  const trunk=c.top===BLACK?BLACK:PAPER;blob(body,trunk,{w:4});if(c.top.startsWith?.('url'))put(`<path d="${path(body,true,true)}" fill="${c.top}" stroke="none"/>`);
  if(trunk===PAPER&&!c.top.startsWith?.('url'))line([[sx+4,sy+8],[4,2]],{w:2.6});if(c.apron)shape([[-12,-44],[18,-46],[24,34],[-14,34]],PAPER,{w:3});
  head(P.hd[0],P.hd[1],27,k,face);
  hold?.(P.a[1],P.b[1]);
  limb([P.sh,...P.b],arm*w,c.top);oval(...P.b[1],11,11,k==='rook'||k==='dot'?PAPER:BLACK,{w:3});
  put('</g></g>');
  if(dark){const edge=out.slice(from).join('').replace(/stroke="(?!none)[^"]*"/g,`stroke="${PAPER}"`).replace(/fill="(?!none)[^"]*"/g,`fill="${PAPER}"`).replace(/stroke-width="([\d.]+)"/g,(m,w)=>`stroke-width="${+w+9}"`).replace(/ class="(bob|blink)"/g,'');out.splice(from,0,edge);}
}
/* ---------- things ---------- */
function phone(x,y,s,{say='',crack=false,off=false,turn=0,ring=false,inside=null}={}){place(x,y,s,()=>{
  if(ring)group('pulse',()=>{for(const q of [-1,1])for(const k of [0,1])curve([[q*(92+k*26),-70],[q*(108+k*30),-30],[q*(92+k*26),10]],{w:6});});
  box(-70,-130,140,170,PAPER,{w:6});box(-54,-114,108,132,off?BLACK:PAPER,{w:4});box(-66,46,132,130,PAPER,{w:6});for(let r=0;r<4;r++)for(let c=0;c<3;c++)oval(-38+c*38,68+r*28,12,8,PAPER,{w:3});
  inside?.();
  if(crack)for(const p of [[[-54,-60],[-20,-48],[6,-80],[54,-96]],[[-20,-48],[-8,0],[-30,18]],[[6,-80],[14,-30],[54,-14]],[[6,-80],[-10,-114]]])line(p,{w:4.5,c:off?PAPER:BLACK});
  if(say){if(crack)solid(-52,-66,104,34,PAPER);words(say,0,crack?-40:-42,say.length>5?26:34);}
},turn);}
const glove=(x,y,s=1,f=1)=>place(x,y,1,()=>{put(`<g transform="scale(${s*f} ${s})">`);limb([[-120,90],[-20,12]],46,PAPER);shape([[-52,8],[-14,-24],[10,14],[-26,48]],PAPER);blob([[-22,-22],[14,-44],[48,-34],[56,-6],[50,26],[18,36],[-10,20]],BLACK);curve([[14,-20],[44,-16]],{w:3,c:PAPER});curve([[14,0],[46,2]],{w:3,c:PAPER});put('</g>');});
const bill=(x,y,turn,t='20',s=1)=>place(x,y,s,()=>{box(-78,-38,156,76,PAPER,{w:4});box(-68,-28,136,56,'none',{w:2});oval(0,0,22,24,PAPER,{w:3});words(t,-48,10,28);words(t,48,10,28);},turn);
const burger=(x,y,s=1)=>place(x,y,s,()=>{oval(0,58,150,26,PAPER);oval(0,54,104,14,PAPER,{w:2.5});blob([[-86,40],[86,40],[78,58],[-78,58]],PAPER);curve([[-96,34],[-60,24],[-30,38],[0,24],[34,38],[62,24],[96,34]],{w:10});box(-84,2,168,22,BLACK);blob([[-90,0],[-78,-44],[0,-70],[78,-44],[90,0]],PAPER);for(const p of [[-40,-34],[-6,-50],[32,-36],[56,-22],[6,-26]])oval(p[0],p[1],5,3,BLACK,{w:1});});
const steam=(x,y)=>group('rise',()=>{for(const k of [-40,0,40])curve([[x+k,y],[x+k+12,y-24],[x+k-8,y-48],[x+k+8,y-76]],{w:4});});
const crate=(x,y,w=130,h=78)=>{box(x,y,w,h,PAPER);for(const k of [.33,.66])line([[x,y+h*k],[x+w,y+h*k]],{w:3});line([[x+16,y],[x+16,y+h]],{w:3});line([[x+w-16,y],[x+w-16,y+h]],{w:3});};
const cans=(x,y,s=1,turn=0)=>place(x,y,s,()=>{curve([[-62,24],[-58,-50],[0,-84],[58,-50],[62,24]],{w:17});curve([[-62,24],[-58,-50],[0,-84],[58,-50],[62,24]],{w:8,c:PAPER});for(const q of [-1,1]){oval(q*62,34,24,38,PAPER,{w:5});oval(q*56,34,11,22,BLACK,{w:2});}},turn);
const notes=(x,y,c=BLACK)=>group('rise',()=>{for(const [a,b] of [[0,0],[48,-34],[-40,-46]]){oval(x+a,y+b,10,7,c,{c,w:2});line([[x+a+9,y+b],[x+a+9,y+b-36],[x+a+24,y+b-28]],{w:4,c});}});
const hat=(x,y,s=1)=>place(x,y,s,()=>{for(const [a,b,t,k] of [[-52,-66,-24,'5'],[34,-76,16,'1'],[-8,-92,-4,'5'],[64,-52,38,'1']])bill(a,b,t,k,.62);blob([[-100,-34],[-92,34],[-50,66],[50,66],[92,34],[100,-34],[50,-20],[-50,-20]],'url(#lines)');blob([[-108,-46],[0,-26],[108,-46],[104,-10],[0,8],[-104,-10]],PAPER);for(let k=-90;k<100;k+=20)line([[k,-30],[k,-4]],{w:2.5});});
const van=(x,y,s=1)=>place(x,y,s,()=>{for(const k of [0,1,2])curve([[-10+k*40,-172],[190+k*40,-172],[214+k*40,-182]],{w:7});line([[20,-164],[20,-150]],{w:7});line([[210,-164],[210,-150]],{w:7});blob([[-30,0],[-34,-90],[-22,-146],[60,-152],[236,-152],[276,-92],[330,-76],[338,0]],PAPER,{w:5});shape([[226,-136],[262,-92],[204,-92],[204,-136]],BLACK);for(const k of [0,72,138])box(k,-134,54,44,BLACK,{w:3});line([[-32,-66],[334,-66]],{w:3});shade(-26,-58,350,44,{gap:15});for(const k of [48,258]){oval(k,2,34,34,BLACK);oval(k,2,14,14,PAPER);}oval(326,-48,9,11,PAPER);});
const chair=(x,y,f)=>{line([[x,y-190],[x,y-60]],{w:6});line([[x-92,y-60],[x+92,y-60]],{w:6});line([[x-92,y-60],[x-92,y+8]],{w:6});line([[x+92,y-60],[x+92,y+8]],{w:6});f();box(x-104,y+4,208,14,BLACK);};
const film=(x,y,w,h,f)=>{box(x,y,w,h,BLACK);for(let k=x+14;k<x+w-10;k+=34)for(const q of [y+9,y+h-23])solid(k,q,18,13,PAPER);f();};
const cam=(x,y,s=1,f=1)=>{put(`<g transform="translate(${x} ${y}) scale(${s*f} ${s})">`);box(-30,-22,60,40,BLACK,{w:3});oval(40,-2,15,15,PAPER,{w:4});oval(40,-2,6,6,BLACK,{w:2});box(-24,-38,34,14,PAPER,{w:3});put(`<circle class="blink" cx="-16" cy="-10" r="5" fill="${PAPER}"/></g>`);};
const speed=(x0,x1,y0,y1,k=14,c=BLACK)=>{for(let i=0;i<k;i++){const y=y0+(y1-y0)*(i+R())/k, x=x0+R()*(x1-x0)*.5;line([[x,y],[x+(x1-x0)*(.2+R()*.4),y]],{w:1.5+R()*3,c});}};
const burst=(x,y,r,fill=PAPER)=>{const p=[];for(let i=0;i<22;i++){const a=i*pi/11, q=i%2?r*.7:r*(.95+R()*.2);p.push([x+q*Math.cos(a),y+q*Math.sin(a)]);}shape(p,fill,{w:5});};
const call=(x,y,w,h,tx,ty,f)=>{blob([[x,y+h/2],[x+w*.12,y+h*.1],[x+w/2,y],[x+w*.88,y+h*.1],[x+w,y+h/2],[x+w*.88,y+h*.92],[x+w/2,y+h],[x+w*.12,y+h*.92]],PAPER);shape([[x+w*.4,y+h-6],[tx,ty],[x+w*.58,y+h-4]],PAPER);put(`<path d="M${x+w*.41} ${y+h-9}L${x+w*.58} ${y+h-9}" stroke="${PAPER}" stroke-width="9"/>`);f?.();};
const room=()=>{solid(0,0,W,H);white([[0,470],[W,470],[W,H],[0,H]],{});for(let k=0;k<9;k++)line([[k*110-60,H],[k*95+20,470]],{w:2.5});};
const crew=(x,y,s,gap=118,who=['moss','pip','juno','tuck'])=>who.forEach((k,i)=>person(k,x+i*gap,y,s,{pose:['stand','laugh','hold','stand'][i%4],mouth:'grin',f:i>1?-1:1}));

/* ---------- the panels ---------- */
export const PANELS={
  // act one
  hands(){peaks(170,110);slope(330,300);line([[60,250],[60,H]],{w:16});line([[740,250],[740,H]],{w:16});group('shake',()=>{line([[60,330],[740,318]],{w:18});line([[60,330],[740,318]],{w:8,c:PAPER});glove(270,322,1.5);glove(530,322,1.5,-1);});},
  view(){peaks(150,110);trees(0,230,250,5,120);trees(570,800,250,5,120);white([[330,150],[470,150],[760,H],[40,H]],{});for(const k of [0,1,2])curve([[382+k*18,170],[360+k*40,330],[300+k*100,H]],{w:2});shape([[330,300],[470,296],[500,342],[300,346]],'url(#grey)');shape([[270,420],[540,414],[590,492],[220,498]],'url(#grey)');line([[352,232],[372,268]],{w:7});fence(560,800,470);crowd(560,800,400,7,.9);fence(0,210,500);crowd(0,170,430,4,.9);person('hollis',220,410,.72,{f:1});},
  drop(){peaks(200,140);slope(230,560);speed(40,380,150,420,12);group('dash',()=>person('you',400,320,1.5,{pose:'tuck',on:'ski',turn:22,goggles:true}));},
  leap(){night();dots(30);group('float',()=>person('you',380,300,1.75,{pose:'air',on:'ski',turn:-14,goggles:true}));line([[0,560],[260,560],[330,520]],{w:6,c:PAPER});},
  bus(){box(0,0,W,H,PAPER);box(250,60,600,330,PAPER,{w:8});put('<svg x="254" y="64" width="546" height="322" viewBox="0 0 546 322"><g class="pass">');for(let k=0;k<2;k++)place(k*546,0,1,()=>{line([[0,150],[90,60],[180,140],[290,40],[420,150],[546,150]],{w:3});for(let i=0;i<7;i++)tree(30+i*78,270+j(8),120);line([[0,276],[546,276]]);});put('</g></svg>');shade(0,0,240,H,{gap:16});blob([[60,H],[70,420],[150,380],[250,430],[270,H]],'url(#dark)');place(262,300,2.6,()=>person('you',-22,112,1,{pose:'slump',eyes:'shut'}));},
  clip(){night();group('bob',()=>phone(400,330,2.1,{inside(){solid(-52,-112,104,128);line([[-54,-4],[54,10]],{w:4,c:PAPER});line([[-36,0],[-36,-92],[-20,-92]],{w:4,c:PAPER});put(`<path class="glow" d="M-20 -92L-34 6L30 12Z" fill="${PAPER}" opacity=".45"/>`);group('loop',()=>person('you',4,-52,.27,{pose:'air',on:'ski'}));}}));},
  home(){box(0,0,W,H,PAPER);shade(0,0,W,H,{gap:26,t:1.6});phone(400,310,1.75,{say:'HOME',ring:true});limb([[60,H],[250,470]],70,PAPER);blob([[230,430],[290,400],[330,440],[320,520],[250,540]],BLACK);},
  money(){box(0,0,W,H,PAPER);shade(0,0,W,H,{gap:30,t:1.4});for(let i=0;i<5;i++)bill(250+i*74,330-Math.abs(i-2)*-14-40,-26+i*13,'20',1.35);glove(400,500,1.9);},
  poster(){box(0,0,W,H,PAPER);for(let k=0;k<7;k++)line([[0,k*100+20],[W,k*100+20]],{w:2.5});group('sway',()=>{box(230,60,340,440,PAPER,{w:6});words('OPEN JAM',400,150,60);words('SATURDAY',400,214,48);person('them',385,350,.95,{pose:'air',on:'ski',turn:-20});line([[250,440],[550,440]],{w:3});words('Hollis is coming',400,478,34,{hand:true,turn:-4});oval(400,76,8,8,BLACK);});},
  burger(){box(0,0,W,H,PAPER);shade(0,0,W,250,{gap:22,t:1.6});line([[0,430],[W,430]],{w:5});steam(400,210);burger(400,360,1.6);group('sway',()=>{shape([[600,400],[720,380],[740,450],[620,474]],PAPER);words('$30',670,440,42,{turn:-9});});},
  window(){night();box(90,50,620,430,PAPER,{w:9});put('<svg x="96" y="56" width="608" height="418" viewBox="96 56 608 418">');peaks(210,110);slope(330,300);group('laugh',()=>{person('moss',200,320,1.05,{pose:'laugh',mouth:'grin',eyes:'shut'});person('juno',330,322,1.05,{pose:'laugh',mouth:'grin',eyes:'shut'});person('tuck',590,322,1.05,{pose:'laugh',f:-1,mouth:'grin',eyes:'shut'});});group('bob',()=>person('pip',440,380,1.1,{pose:'sit',mouth:'open',eyes:'shut'}));put('</svg>');line([[400,54],[400,480]],{w:9});line([[90,265],[710,265]],{w:9});blob([[250,H],[264,520],[330,480],[400,520],[420,H]],BLACK,{c:PAPER});},
  practice(){peaks(190,130);trees(520,800,300,6,110);slope(330,330);shape([[330,460],[560,330],[600,330],[610,470]],'url(#grey)');group('puff',()=>{for(const p of [[210,430,26],[180,400,16],[240,390,12],[160,440,20]])oval(p[0],p[1],p[2],p[2],PAPER);});person('you',320,330,1.25,{pose:{...POSE.stand,sh:[-14,-70],hd:[-12,-106]},on:'ski',goggles:true,mouth:'sad'});},
  lift(){peaks(260,150);trees(0,800,H,9,150);line([[-10,60],[W+10,20]],{w:6});group('sway',()=>chair(400,240,()=>{person('pip',352,238,1.05,{pose:{...POSE.sit,b:[[40,-70],[78,-60]]},mouth:'grin'});person('juno',446,236,1.05,{pose:'sit',mouth:'smile'});}));},
  headsup(){peaks(170,110);slope(250,330);speed(20,780,120,300,16);person('you',400,430,2.7,{pose:'ski',goggles:true});},
  cutoff(){peaks(150,100);slope(230,420);group('flash',()=>{speed(300,800,190,320,24);person('rook',600,250,1.1,{pose:'tuck',on:'ski',turn:16});});person('you',240,400,2,{pose:'tuck',on:'ski',turn:14,goggles:true});},
  rook(){box(0,0,W,H,PAPER);shade(0,0,W,H,{gap:15});place(430,430,3.1,()=>person('rook',-20,96,1,{f:-1,mouth:'open'}));group('puff',()=>{for(const p of [[180,390,24],[140,360,16],[110,390,10]])oval(p[0],p[1],p[2],p[2],PAPER,{w:3});});},
  tuck(){peaks(230,150);trees(420,800,330,7,130);slope(480,300);person('tuck',470,300,1.5,{pose:'hold',f:-1,hold:(a,b)=>cam(b[0]+6,b[1]-8,.9)});words('REC',690,90,44);put(`<circle class="blink" cx="632" cy="74" r="13" fill="${BLACK}"/>`);},
  blanket(){night();white([[60,430],[740,400],[W,H],[0,H]],{});for(let k=0;k<6;k++)curve([[60+k*120,440],[90+k*120,520],[60+k*130,H]],{w:2.5});for(const [a,b,t] of [[210,470,-14],[330,500,6],[450,470,-4],[570,500,12]])bill(a,b,t,'1',.85);place(400,250,1.7,()=>person('you',0,96,1,{pose:'slump',mouth:'flat'}));moon(660,110);},
  dream(){night();dots(40);shape([[600,H],[600,240],[660,170],[720,240],[720,H]],PAPER,{c:PAPER});group('close',()=>shape([[612,H],[612,250],[660,190],[660,H]],BLACK,{c:PAPER}));oval(180,180,90,90,PAPER);oval(110,100,36,36,PAPER);oval(250,100,36,36,PAPER);for(const e of [150,210])oval(e,170,9,12,BLACK);oval(180,206,16,11,BLACK);blob([[80,420],[100,300],[180,260],[260,300],[280,420]],PAPER);group('dash',()=>{for(const [k,x,s] of [['them',440,.75],['them',520,.7],['them',560,.62]])person(k,x,430-x*.05,s,{pose:'walk'});person('you',290,440,1.3,{pose:{...POSE.walk,b:[[44,-70],[84,-80]]},mouth:'open'});});},
  race1(){peaks(150,100);slope(180,460);crowd(0,300,470,6,1);speed(20,420,180,380,18);group('dash',()=>{person('rook',480,290,1.4,{pose:'tuck',on:'ski',turn:19});person('you',300,300,1.6,{pose:'air',on:'ski',turn:4,goggles:true});});},
  board(){peaks(140,90);box(170,70,460,420,BLACK,{w:8});['1  ROOK','2  CADE','3  YOU'].forEach((t,i)=>{box(200,104+i*122,400,104,PAPER);words(t,228,178+i*122,64,{mid:false});});group('pulse',()=>oval(400,400,226,70,'none',{w:8}));line([[230,490],[230,H]],{w:16});line([[570,490],[570,H]],{w:16});},
  third(){peaks(150,100);crowd(0,800,250,12,1.1);crowd(420,800,330,5,1.25);group('shake',()=>person('pip',300,400,2.3,{pose:'shout',mouth:'open'}));fence(0,800,520,120);lines(470,150,40,130,9);},
  coat(){peaks(150,100);crowd(0,300,300,5,1.1);crowd(500,800,300,5,1.1);slope(400,400);person('hollis',400,360,2,{pose:'hold',hold:(a,b)=>{box(b[0]-34,b[1]-26,58,40,PAPER,{w:4});for(const k of [-14,-4])line([[b[0]-26,b[1]+k],[b[0]+14,b[1]+k]],{w:2});}});},
  won(){lines(400,270,170,520,30);crowd(0,800,470,12,1.35,true);group('float',()=>person('you',395,270,1.7,{pose:'up',on:'ski',mouth:'open',goggles:true}));},
  tumble(){slope(150,430);speed(0,500,100,300,14);group('roll',()=>person('you',400,300,1.5,{pose:'splat',goggles:true,mouth:'open'}));group('puff',()=>{for(const p of [[250,350,48],[320,400,38],[520,390,52],[180,310,26],[600,330,24]])oval(p[0],p[1],p[2],p[2]*.8,PAPER);});for(const [a,b,t] of [[620,170,30],[180,180,-50]])place(a,b,1,()=>curve([[-90,0],[60,0],[92,-16]],{w:10}),t);},
  crack(){box(0,0,W,H,PAPER);group('hit',()=>burst(400,290,280,BLACK));phone(400,240,1.2,{crack:true,turn:14});words('CRACK',400,566,96,{turn:-3});},
  cans(){box(0,0,W,H,PAPER);curve([[0,330],[200,300],[420,340],[620,310],[W,340]]);notes(410,210);cans(400,380,1.6,-24);blob([[230,470],[320,430],[420,450],[540,430],[600,480],[560,520],[260,520]],PAPER);for(let k=0;k<7;k++)curve([[60+k*100,430+k%3*40],[110+k*100,440+k%3*40]],{w:2.5});},
  slap(){crowd(0,800,270,11,1.2);fence(0,800,440,70);slope(470,470);for(let i=0;i<5;i++)group(i%2?'slapA':'slapB',()=>place(90+i*155,420,1,()=>{limb([[0,60],[10,-40]],20,i%2?PAPER:BLACK);curve([[-20,-130],[8,-40],[26,60],[20,84]],{w:13});oval(10,-40,14,14,BLACK);}));for(let i=0;i<5;i++)lines(105+i*155,512,16,46,7,BLACK,3);},
  leaves(){peaks(190,130);trees(0,800,300,9,100);slope(330,330);blob([[470,440],[480,380],[540,370],[580,320],[700,320],[740,372],[790,380],[796,440]],PAPER);shape([[590,334],[690,334],[716,372],[570,372]],BLACK);for(const k of [540,730])oval(k,442,28,28,BLACK);group('go',()=>person('hollis',290,360,1.35,{pose:'walk'}));snow();},
  fourth(){box(0,0,W,H,PAPER);group('hit',()=>{lines(400,290,230,470,36,BLACK,5);words('4',370,430,430);words('TH',560,250,110);});},
  crates(){night();shape([[300,470],[300,60],[820,20],[820,470]],PAPER,{});for(let k=1;k<7;k++)line([[300,60+k*62],[W,26+k*66]],{w:2.5});box(560,130,150,130,PAPER,{w:7});put(`<rect class="glow" x="566" y="136" width="138" height="118" fill="url(#dots)"/>`);line([[635,130],[635,260]],{w:5});white([[0,470],[W,470],[W,H],[0,H]],{});crate(330,430,150,84);person('you',400,420,1.45,{pose:'slump',mouth:'sad'});notes(730,130);snow(PAPER);},
  didyou(){night();beam(400,0,120,700,H);phone(400,330,2,{say:'Did you',crack:true});glove(250,520,1.9);},
  dead(){night();phone(400,330,2,{crack:true,off:true});glove(250,520,1.9);},
  plate(){night();white([[0,420],[W,420],[W,H],[0,H]],{});crate(300,430,220,120);for(const k of [590,680]){limb([[k,-20],[k-6,330]],64,'url(#dots)');blob([[k-46,330],[k+30,326],[k+40,410],[k-90,414],[k-96,380],[k-46,366]],PAPER,{w:6});}group('down',()=>{burger(410,370,1.05);});},
  two(){night();shape([[-20,440],[-20,60],[820,40],[820,440]],PAPER);for(let k=1;k<6;k++)line([[0,60+k*64],[W,42+k*66]],{w:2.5});white([[0,440],[W,440],[W,H],[0,H]],{});crate(170,410,150,88);crate(480,410,150,88);person('you',240,400,1.5,{pose:'slump'});person('pip',552,404,1.5,{pose:'sit',f:-1,mouth:'open'});snow();},
  hat(){night();white([[0,400],[W,400],[W,H],[0,H]],{});crate(210,400,380,170);group('down',()=>hat(400,330,1.7));},
  gotup(){peaks(150,100);crowd(0,800,240,12,1.1);fence(0,800,350,60);slope(400,400);person('you',390,400,1.8,{pose:{...POSE.lean,a:[[40,-30],[52,8]],b:[[50,-28],[62,10]]},mouth:'flat',goggles:true});curve([[180,540],[340,540]],{w:8});},
  door(){night();shape([[280,H],[280,90],[540,90],[540,H]],PAPER);put(`<path class="glow" d="M280 600L540 600L760 600L540 90L280 90L60 600Z" fill="${PAPER}" opacity=".25"/>`);person('juno',340,360,1.1,{mouth:'smile'});person('moss',410,350,1.15,{mouth:'grin'});person('tuck',486,362,1.1,{f:-1,mouth:'smile'});shape([[540,90],[660,50],[660,H],[540,H]],'url(#lines)');person('pip',300,470,1.35,{pose:'point',f:-1,mouth:'grin'});},
  left(){night();white([[0,430],[W,430],[W,H],[0,H]],{});beam(700,-20,250,620,420);crate(270,380,260,150);cans(400,330,1.3);snow(PAPER);},
  title(){night();dots(60);group('hit',()=>words('STEEZ!',400,360,210,{c:PAPER,turn:-6}));curve([[90,430],[330,404],[720,350]],{w:14,c:PAPER});},
  // the crew, and home hill
  dot(){peaks(180,110);slope(420,400);for(let k=0;k<12;k++)line([[40+k*62,470],[20+k*66,H]],{w:2});person('dot',420,370,1.8,{pose:'hold',mouth:'flat',hold:(a,b)=>{line([[b[0]+4,b[1]-90],[b[0]-6,128]],{w:8});line([[b[0]-46,130],[b[0]+36,130]],{w:9});for(let k=-44;k<40;k+=14)line([[b[0]+k,130],[b[0]+k,146]],{w:4});}});},
  crew(){peaks(180,120);trees(0,800,300,9,90);slope(430,430);crew(180,380,1.45,150);},
  camera(){peaks(200,130);slope(400,300);person('tuck',210,390,1.7,{pose:'hold',mouth:'smile',hold:(a,b)=>cam(b[0]+8,b[1]-10,.9)});group('float',()=>person('me',590,220,1.05,{pose:'air',on:'ski',turn:-18}));speed(420,560,250,330,6);},
  pipe(){night();dots(24);white([[-20,200],[120,210],[230,470],[560,470],[680,190],[820,180],[820,620],[-20,620]],{});for(const k of [0,1,2,3])curve([[130+k*18,250+k*56],[230+k*20,500],[560-k*18,500],[670-k*20,240+k*56]],{w:2});group('float',()=>person('moss',190,150,1,{pose:'air',on:'board',turn:-60}));lamp(740,190,150);},
  shop(){box(0,0,W,H,PAPER);for(let i=0;i<8;i++)curve([[60+i*52,40],[56+i*52,150],[62+i*52,330]],{w:13});line([[30,120],[470,120]],{w:7});box(486,24,280,84,BLACK);words('SECOND CHAIR',626,78,32,{c:PAPER});person('sal',610,400,1.6,{pose:'stand',f:-1,mouth:'smile'});box(0,420,W,200,PAPER,{w:6});shade(0,440,W,160,{gap:20});},
  sal(){box(0,0,W,H,PAPER);shade(0,0,W,H,{gap:24,t:1.6});person('sal',400,440,2.6,{pose:{...POSE.stand,b:[[34,-70],[24,-104]]},mouth:'grin',hold:(a,b)=>limb([[b[0]-8,b[1]-20],[b[0]-2,b[1]+14]],9,BLACK)});},
  bib(){peaks(170,110);slope(430,430);crowd(500,800,300,5);person('me',400,370,1.9,{pose:'stand',mouth:'flat'});box(366,250,86,84,PAPER,{w:5});words('27',408,312,56);person('juno',190,380,1.6,{mouth:'flat'});},
  // the tour
  van(){peaks(230,150);group('pass2',()=>{trees(-20,1600,330,18,120);});shape([[-20,400],[W+20,400],[W+20,H],[-20,H]],PAPER);for(let k=0;k<6;k++)line([[k*160+20,520],[k*160+90,520]],{w:8});group('bob',()=>van(230,440,1.15));speed(20,190,330,430,7);},
  inside(){night();box(40,40,720,230,PAPER,{w:8});put('<svg x="46" y="46" width="708" height="218" viewBox="46 46 708 218">');group('pass2',()=>trees(-20,1600,250,18,130));line([[0,250],[W,250]]);put('</svg>');line([[400,40],[400,270]],{w:9});group('bob',()=>{person('tuck',170,420,1.5,{pose:{...POSE.sit,b:[[40,-70],[74,-90]]},mouth:'open'});person('pip',330,430,1.5,{pose:'sit',mouth:'grin'});person('juno',500,424,1.5,{pose:'sit',f:-1,mouth:'smile'});person('moss',660,420,1.5,{pose:'sit',f:-1,mouth:'smile'});});box(0,470,W,130,'url(#lines)',{w:6});},
  rookwin(){night();box(400,60,340,330,PAPER,{w:9});put('<svg x="405" y="65" width="330" height="320" viewBox="405 65 330 320">');peaks(260,130);group('pass2',()=>trees(-20,1600,370,18,120));put('</svg>');person('rook',320,450,2.4,{pose:'sit',mouth:'flat',goggles:false,eyes:'open'});},
  jackets(){peaks(160,110);box(430,150,360,190,PAPER,{w:6});for(let k=0;k<4;k++)box(452+k*84,176,66,56,BLACK,{w:3});for(const k of [510,710])oval(k,344,34,34,BLACK);slope(430,430);for(let i=0;i<4;i++)person('them',420+i*105,390,1.25,{f:-1,mouth:'flat'});group('bob',()=>person('pip',160,390,1.5,{pose:'point',mouth:'open'}));},
  faceoff(){box(0,0,W,H,PAPER);shade(0,0,400,H,{gap:14});place(180,400,2.6,()=>person('rook',0,90,1,{mouth:'open',goggles:false,eyes:'cross'}));place(620,400,2.6,()=>person('me',0,90,1,{f:-1,mouth:'flat',eyes:'cross'}));line([[420,0],[380,H]],{w:8});},
  race(){peaks(150,100);trees(0,800,240,9,90);slope(200,470);fence(40,220,250,50);speed(20,420,180,400,20);group('dash',()=>{person('them',560,350,1.2,{pose:'tuck',on:'ski',turn:20});person('rook',420,290,1.35,{pose:'tuck',on:'ski',turn:20});person('me',290,330,1.6,{pose:'tuck',on:'ski',turn:20,goggles:true});});},
  stickers(){box(0,0,W,H,PAPER);shade(0,0,W,H,{gap:34,t:1.4});for(let i=0;i<7;i++)group(i%2?'sway':'bob',()=>place(130+i%4*180,170+(i>3?230:0)+(i>3?90*0:0),1,()=>{burst(0,0,96,i%2?BLACK:PAPER);words('STEEZ',0,14,42,{c:i%2?PAPER:BLACK,turn:-8});},-14+i*6));},
  sofa(){night();dots(20);beam(400,20,200,600,H);person('me',390,410,2,{pose:'sit',mouth:'smile',eyes:'shut',hold:null});phone(520,300,.42,{say:'HOME'});},
  kitchen(){box(0,0,W,H,PAPER);box(480,60,250,220,BLACK,{w:8});moon(660,120);line([[605,60],[605,280]],{w:7,c:PAPER});line([[0,420],[W,420]],{w:6});box(70,250,90,170,PAPER);curve([[160,300],[230,420],[330,330],[380,250]],{w:4});blob([[330,H],[340,330],[420,260],[520,310],[560,H]],'url(#check)');oval(420,210,58,64,PAPER,{w:5});blob([[352,230],[350,150],[420,126],[486,160],[480,220],[440,176]],BLACK);limb([[380,240],[368,190]],18,PAPER);steam(660,390);box(630,370,60,50,PAPER);},
  twoam(){night();dots(40);moon();white([[0,450],[W,450],[W,H],[0,H]],{});van(150,450,1.35);put(`<rect class="glow" x="430" y="278" width="66" height="54" fill="${PAPER}"/>`);},
  talk(){night();dots(18,PAPER,200);beam(400,0,220,580,H);person('rook',250,410,1.9,{pose:'slump',goggles:false,mouth:'open'});person('me',560,410,1.9,{pose:'slump',f:-1,mouth:'flat'});box(0,480,W,120,'url(#lines)',{w:6});},
  aurora(){night();group('wave',()=>{for(let k=0;k<26;k++)line([[20+k*31,40+Math.sin(k*.5)*34],[26+k*31,190+Math.sin(k*.5+1)*46]],{w:9,c:PAPER});});dots(26,PAPER,300);peaks(360,90,PAPER);slope(440,420);lamp(90,470,250);lamp(620,460,250);crew(200,400,1.05,120);},
  swap(){night();lamp(60,520,330);beam(140,190,60,760,470);white([[-20,470],[W,440],[W,H],[-20,H]],{});person('rook',270,380,1.65,{pose:'point',goggles:false,mouth:'smile'});person('me',540,376,1.65,{pose:'up',f:-1,mouth:'grin'});},
  offer(){peaks(150,100);slope(430,430);person('hollis',520,370,2.1,{pose:{...POSE.stand,b:[[44,-52],[78,-46]]},f:-1,hold:(a,b)=>box(b[0]-8,b[1]-22,44,32,PAPER,{w:4})});person('me',220,390,1.9,{mouth:'flat'});snow();},
  quiet(){box(0,0,W,H,PAPER);slope(460,460);crew(150,390,1.5,165);for(let k=0;k<3;k++)group('fallA',()=>dots(12,BLACK));},
  // two dreams
  gym(){box(0,0,W,H,PAPER);for(let k=0;k<5;k++)line([[0,k*90+40],[W,k*90+40]],{w:2});box(520,60,220,200,BLACK);words('DAY 9',630,176,58,{c:PAPER});shape([[60,520],[740,520],[740,560],[60,560]],BLACK);group('hop',()=>person('me',330,360,1.6,{pose:'up',mouth:'flat'}));person('hollis',620,410,1.4,{f:-1,pose:'hold',hold:(a,b)=>oval(b[0]+4,b[1]-6,15,15,PAPER,{w:4})});},
  screen(){night();box(120,50,560,350,PAPER,{w:12});place(400,350,2.2,()=>person('me',0,80,1,{mouth:'flat'}));solid(0,406,W,200);box(120,50,560,350,'none',{w:12,c:PAPER});crowd(0,800,500,13,1.2);person('me',400,560,.8,{f:-1});},
  weeks(){box(0,0,W,H,PAPER);box(80,50,640,500,PAPER,{w:7});box(80,50,640,80,BLACK);words('FEBRUARY',400,112,60,{c:PAPER});for(let k=1;k<7;k++)line([[80+k*91.4,130],[80+k*91.4,550]],{w:3});for(let k=1;k<4;k++)line([[80,130+k*105],[720,130+k*105]],{w:3});group('pulse',()=>oval(583,395,62,60,'none',{w:9}));words('FINAL',583,384,27,{hand:true});words('ENDER',583,418,27,{hand:true});for(const [a,b] of [[0,0],[1,0],[2,0],[3,0],[4,0],[5,0],[6,0],[0,1],[1,1]])line([[100+a*91,150+b*105],[150+a*91,216+b*105]],{w:4});},
  split(){night();box(20,30,370,540,PAPER);box(410,30,370,540,PAPER);person('me',190,360,1.7,{pose:'tuck',on:'ski',goggles:true});words('YOU',206,110,72);person('pip',510,390,1.1,{mouth:'grin'});person('moss',596,384,1.1,{mouth:'grin'});person('rook',684,386,1.1,{f:-1,goggles:false,mouth:'smile'});words('US',596,110,72);},
  plane(){night();dots(40);moon(140,110);blob([[180,330],[230,290],[560,270],[640,190],[690,190],[670,290],[660,330],[560,350],[260,360]],PAPER);shape([[360,310],[300,440],[360,440],[480,312]],PAPER);for(let k=0;k<7;k++)oval(290+k*40,312,8,10,BLACK);speed(20,180,280,380,8,PAPER);},
  shootA(){peaks(200,130);trees(0,800,330,9,120);slope(430,400);crew(330,390,1.2,118,['tuck','pip','juno','moss']);group('blink',()=>{put(`<path d="${path([[92,300],[150,300],[176,420],[172,490],[72,490],[66,420]],true,true)}" fill="none" stroke="${BLACK}" stroke-width="4" stroke-dasharray="12 12"/>`);});words('?',122,420,100);},
  photo(){night();group('sway',()=>{box(130,50,540,500,PAPER,{w:5});box(160,80,480,360,PAPER,{w:4});put('<svg x="162" y="82" width="476" height="356" viewBox="162 82 476 356">');peaks(230,90);slope(400,400);crew(230,350,1.05,88,['moss','pip','juno','tuck','rook']);put('</svg>');words('Moss’s last night',400,508,44,{hand:true,turn:-2});});},
  loft(){box(0,0,W,H,PAPER);for(let i=0;i<9;i++)curve([[50+i*44,60],[46+i*44,180],[54+i*44,400]],{w:12});box(520,120,210,350,PAPER,{w:6});put(`<rect class="glow" x="528" y="128" width="194" height="334" fill="url(#dots)"/>`);line([[0,470],[W,470]],{w:6});person('me',420,400,1.3,{mouth:'sad'});},
  footage(){night();const f=(x,k,t)=>film(x,170,230,240,()=>{box(x+14,204,202,172,PAPER,{w:3});});group('reel',()=>{for(let k=0;k<5;k++){f(-60+k*240,k);person(k%2?'me':'rook',20+k*240,300,.72,{pose:'air',on:'ski',turn:-10,goggles:true});person(k%2?'rook':'me',98+k*240,330,.46,{pose:'tuck',on:'ski',goggles:true});}});words('REW',70,100,42,{c:PAPER});shape([[176,64],[176,104],[146,84]],PAPER);shape([[208,64],[208,104],[178,84]],PAPER);},
  twenties(){night();beam(400,0,160,640,H);for(const [x,t] of [[290,-12],[510,10]])place(x,320,1.6,()=>{box(-52,-40,104,80,PAPER,{w:4});line([[0,-40],[0,40]],{w:3});line([[-52,0],[52,0]],{w:3});words('20',-26,-10,28);shade(4,4,44,32,{gap:9});},t);},
  shovel(){peaks(190,120);lodge(470,350,.9);slope(370,370);blob([[60,540],[110,450],[220,430],[300,540]],PAPER);group('dig',()=>person('me',360,400,1.6,{pose:{...POSE.lean,a:[[54,-34],[74,-10]],b:[[66,-46],[96,-60]]},f:-1,mouth:'flat',hold:(a,b)=>{line([[120,-84],[40,46]],{w:9});blob([[50,36],[24,24],[4,66],[34,82]],PAPER);}}));},
  push(){peaks(180,130);slope(170,470);speed(0,300,170,420,14);group('dash',()=>{person('rook',300,250,1.55,{pose:'air',on:'ski',turn:-10});person('me',540,330,1.55,{pose:'air',on:'ski',turn:-14,goggles:true});});},
  // the ender
  finalgate(){night();dots(30);lamp(60,430,330);lamp(640,430,330);white([[-20,430],[W,430],[W,H],[-20,H]],{});for(const [w,c] of [[22,PAPER],[13,BLACK]]){for(const k of [220,600])line([[k,470],[k,230]],{w,c});line([[220,350],[600,342]],{w,c});}person('me',390,380,1.6,{pose:'ski',on:'ski',mouth:'flat'});cans(600,262,.62);},
  drove(){night();crowd(0,800,220,12,1.05);crew(190,380,1.5,140,['pip','moss','juno','tuck','rook']);fence(0,800,520,110);group('sway',()=>{box(250,60,300,80,PAPER,{w:5});words('US!',400,122,68);});},
  black(){night();group('float',()=>person('me',400,290,1.5,{pose:'air',on:'ski',turn:-14,goggles:true}));},
  lastpeak(){group('glow',()=>oval(560,200,80,80,PAPER,{w:4}));lines(560,200,96,170,20,BLACK,3);line([[-20,420],[180,240],[330,330],[460,210],[640,360],[820,250]],{w:4,on:'d'});white([[-20,520],[330,330],[420,320],[820,540],[820,620],[-20,620]],{});crew(300,300,.8,70,['pip','moss','me','rook','juno']);},
  ender(){lines(400,300,150,560,32,BLACK,4);group('float',()=>{person('rook',290,280,1.5,{pose:'air',on:'ski',turn:-16});person('me',540,300,1.5,{pose:'air',f:-1,on:'ski',turn:16,goggles:true});});film(0,540,W,60,()=>{});film(0,0,W,60,()=>{});},
  premiere(){night();box(150,40,500,290,PAPER,{w:8});place(400,200,.8,()=>{person('rook',-80,0,1,{pose:'air',on:'ski',turn:-16});person('me',90,10,1,{pose:'air',f:-1,on:'ski',turn:16});});put(`<path class="glow" d="M400 600L150 330L650 330Z" fill="${PAPER}" opacity=".18"/>`);crowd(0,800,440,11,1.35);crowd(-40,840,520,9,1.6,true);},
  kid(){night();shape([[300,470],[300,60],[820,20],[820,470]],PAPER);for(let k=1;k<7;k++)line([[300,60+k*62],[W,26+k*66]],{w:2.5});white([[0,470],[W,470],[W,H],[0,H]],{});crate(350,420,150,90);person('kid',420,420,1.6,{pose:'slump',mouth:'sad'});for(const k of [0,1,2])oval(520+k*26,498+k%2*10,10,7,PAPER);snow(PAPER);},
  yours(){night();shape([[-20,440],[-20,60],[820,40],[820,440]],PAPER);for(let k=1;k<6;k++)line([[0,60+k*64],[W,42+k*66]],{w:2.5});white([[0,440],[W,440],[W,H],[0,H]],{});crate(170,410,150,88);crate(480,410,150,88);person('kid',240,408,1.5,{pose:'slump',mouth:'open'});person('me',552,400,1.5,{pose:'sit',f:-1,mouth:'smile'});group('down',()=>hat(396,440,.62));snow();},
  yourcrew(){peaks(170,120);slope(430,430);crew(90,390,1.3,122,['pip','moss','me','rook','juno']);group('blink',()=>{put(`<path d="${path([[672,216],[722,210],[752,240],[762,330],[744,500],[664,500],[646,330]],true,true)}" fill="none" stroke="${BLACK}" stroke-width="5" stroke-dasharray="14 12"/>`);});words('YOU?',704,180,54,{hand:true});}
};
const DEFS=`<defs><pattern id="lines" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(18)"><rect width="11" height="11" fill="${PAPER}"/><rect width="11" height="4.4" fill="${BLACK}"/></pattern><pattern id="grey" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-52)"><rect width="6" height="6" fill="${PAPER}"/><rect width="6" height="1.9" fill="${BLACK}"/></pattern><pattern id="dark" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><rect width="6" height="6" fill="${BLACK}"/><rect width="6" height="1.6" fill="${PAPER}"/></pattern><pattern id="dots" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><rect width="11" height="11" fill="${PAPER}"/><circle cx="5" cy="5" r="2.7" fill="${BLACK}"/></pattern><pattern id="check" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(12)"><rect width="18" height="18" fill="${PAPER}"/><rect width="18" height="4.5" fill="${BLACK}"/><rect width="4.5" height="18" fill="${BLACK}"/></pattern></defs>`;
const seedOf=s=>[...s].reduce((a,c)=>(a*31+c.charCodeAt(0))%2147483647,7)+1;
/* One panel as svg. `takes` is how many hands draw it: 3 lives, 1 stands still. The big things stay where they are between takes: only the pen wobbles. */
export function ink(name,takes=3){
  if(!PANELS[name])return '';let s='';
  for(let k=0;k<takes;k++){out=[];dark=false;const base=rng(seedOf(name)), wob=rng(seedOf(name)+977*(k+1));R=base;const keep=R;R=()=>{const v=keep();return clampy(v+(wob()-.5)*.16);};PANELS[name]();s+=`<g class="take t${k}">${out.join('')}</g>`;}
  return `<svg class="ink" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">${DEFS}<rect width="${W}" height="${H}" fill="${PAPER}"/><g class="cam">${s}</g></svg>`;
}
const clampy=v=>v<0?0:v>1?1:v;
