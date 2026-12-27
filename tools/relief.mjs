/* Paints a mountain for the mountain menu: its card, its map seen from the air, and the numbers that say where everything is in that picture.

       node tools/relief.mjs copper ruka      paints these again
       node tools/relief.mjs                  paints every place in tools/reliefs.json
       node tools/relief.mjs --list           paints nothing, only tells the server which pictures there are

   `size` is the map picture's width and height, for a place that is long and narrow. `photo` in reliefs.json means its card is a photo from the game, taken by tools/shots.mjs.
   How to add one: docs/mountain-menu.md. Needs Python with Pillow and numpy, for saving the pictures. */
import {readFileSync,writeFileSync,mkdirSync,readdirSync,existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {loadMap} from '../public/trailmap.js';
import {RUNS,MOUNTAINS,loadRun,makeCourse,roamOf,mountainOf} from '../public/course.js';
import {lens} from '../public/relief.js';
const at=p=>new URL(p,import.meta.url), PLACES=JSON.parse(readFileSync(at('./reliefs.json'))), out=at('../public/relief/');mkdirSync(out,{recursive:true});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);}, mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t), rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)), rad=Math.PI/180;
const roll=(i,j,k=0)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263)+Math.imul(k,1274126177)|0;h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296;};
const noise=(x,y,k)=>{const i=Math.floor(x), j=Math.floor(y), u=ease(x-i), v=ease(y-j);return (roll(i,j,k)*(1-u)+roll(i+1,j,k)*u)*(1-v)+(roll(i,j+1,k)*(1-u)+roll(i+1,j+1,k)*u)*v;};
const cloud=(x,y,k)=>noise(x,y,k)*.55+noise(x*2.1,y*2.1,k+1)*.28+noise(x*4.3,y*4.3,k+2)*.17;
const LOOKS={
  day:{sky:['#2f78c4','#a9d2f0'],haze:'#cfe2f2',light:'#fffdf6',shade:'#8fb0dc',rock:'#6d6a70',tree:['#3f6a57','#16342f'],sun:[-55,34]},
  morning:{sky:['#4c8fd0','#ffe3c4'],haze:'#f3e2d6',light:'#fff6e6',shade:'#8ea6d6',rock:'#7a6a66',tree:['#58735a','#1d3836'],sun:[-70,22]},
  evening:{sky:['#3d3f8f','#ff9e78'],haze:'#f7cdbd',light:'#ffe3cb',shade:'#7c7fc0',rock:'#6b4f5c',tree:['#5d5a52','#26233f'],sun:[-78,15]},
  dusk:{sky:['#1d2a5e','#e58fb0'],haze:'#cbb4da',light:'#f6cfe0',shade:'#5f6db2',rock:'#514a68',tree:['#4a4f6a','#1c2145'],sun:[-75,17]},
  storm:{sky:['#5d7488','#c9d6de'],haze:'#cdd8df',light:'#f4f8fa',shade:'#9bb0c4',rock:'#5c6068',tree:['#47625c','#1f3436'],sun:[-50,42]},
  night:{sky:['#040a1e','#17406a'],haze:'#1b3a5e',light:'#a9c1ea',shade:'#2f4a80',rock:'#1c2440',tree:['#1f3a4c','#08142a'],sun:[-55,38],stars:true,lit:'#ffe9b8'}
};
// Every height in the place, `step` metres apart, and which squares are trail (1 to 255) and which are under trees (0 to 1).
async function survey(id,place){
  let out=()=>0, rim, dye, toys;const map=await loadMap(id), run=roamOf(id), xs=map.own.flatMap(l=>l.at.map(p=>p[0])), ys=map.own.flatMap(l=>l.at.map(p=>p[1]));
  const box=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)], wide=Math.max(box[2]-box[0],box[3]-box[1]), room=wide*.55, step=Math.max(3,wide/900);
  const x0=box[0]-room, y0=box[1]-room, cols=Math.ceil((box[2]-box[0]+2*room)/step), rows=Math.ceil((box[3]-box[1]+2*room)/step), H=new Float32Array(cols*rows), wood=new Float32Array(cols*rows), way=new Uint8Array(cols*rows);
  if(run){
    await loadRun(run);const c=makeCourse(RUNS[run]), o=c.onMap(0,0), a=c.onMap(1,0), b=c.onMap(0,1), A=[a[0]-o[0],a[1]-o[1]], B=[b[0]-o[0],b[1]-o[1]];
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const p=x0+i*step-o[0], q=y0+j*step-o[1], s=p*A[0]+q*A[1], x=p*B[0]+q*B[1], k=j*cols+i;H[k]=c.ground(s,x);wood[k]=c.woods(s,x);}
    // The toy store and the mall have coloured floors, and their big things show from up here.
    if(c.decor.look==='toys'||c.decor.look==='mall'){const shop=c.decor.look==='mall', {floor}=await import(shop?'../public/mallview.js':'../public/toyview.js'), GAY=['#ff3b4e','#ffc21a','#29b6ff','#28d17c','#ff6fb5','#9b5cff','#ff7a1a'], ONE={tree:'#1fae62',teddy:'#c98a55',bunny:'#ffc4dc',bear:'#d49a62',bigtree:'#1fae62',fountain:'#8fdcf5',burger:'#e2964a',crate:'#c89a6a',plant:'#2aa35c',deadplant:'#94805a',donut:'#ff7fbf',washer:'#eef3ff'};
      dye=(p,q)=>{p-=o[0];q-=o[1];const v=floor(c,p*A[0]+q*A[1],p*B[0]+q*B[1]);return v&&[v.map(n=>255*n**.4545),v.k];};
      toys=c.sights.flatMap(t=>t.kind==='heap'?t.list:t.r&&t.tall?[t]:[]).map((t,i)=>[...c.onMap(t.s,t.x),t.r,t.tall,ONE[t.kind]||GAY[(t.seed||i)%7],/tree|cone|house|rocket/.test(t.kind)]);}
    // Where you can ride: 90 metres inside the survey.
    rim=[[c.span[0],-c.wide+90],[c.span[0],c.wide-90],[c.span[1],c.wide-90],[c.span[1],-c.wide+90]].map(q=>c.onMap(...q).map(Math.round));
    out=(p,q)=>{p-=o[0];q-=o[1];const s=p*A[0]+q*A[1], x=p*B[0]+q*B[1];return Math.max(-s,s-c.length,Math.abs(x)-c.wide);};
  }else{
    // Only height lines to go on: stand on them, and let the ground between settle, coarse squares first.
    const pts=[];for(const [h,d] of map.contours)for(const part of d.split('M').slice(1)){const [m,...l]=part.replace(/z/,'').split('l'), p=m.trim().split(' ').map(Number);let [x,y]=p;const n=(l[0]||'').trim().split(/[ ,]+/).map(Number);pts.push([x,y,h]);
      for(let i=0;i+1<n.length;i+=2){const k=Math.max(1,Math.ceil(Math.hypot(n[i],n[i+1])/step));for(let t=1;t<=k;t++)pts.push([x+n[i]*t/k,y+n[i+1]*t/k,h]);x+=n[i];y+=n[i+1];}}
    const [l,t,r,b]=[Math.min(...pts.map(p=>p[0])),Math.min(...pts.map(p=>p[1])),Math.max(...pts.map(p=>p[0])),Math.max(...pts.map(p=>p[1]))];out=(p,q)=>Math.max(l-p,p-r,t-q,q-b);
    let prev=null;for(let g=64;g>=1;g/=2){
      const C=Math.ceil(cols/g)+1, R=Math.ceil(rows/g)+1, h=new Float32Array(C*R), w=new Float32Array(C*R);for(const [x,y,z] of pts){const i=Math.round((x-x0)/step/g), j=Math.round((y-y0)/step/g);if(i<0||j<0||i>=C||j>=R)continue;h[j*C+i]+=z;w[j*C+i]++;}
      const v=new Float32Array(C*R), mean=pts.reduce((a,p)=>a+p[2],0)/pts.length;for(let j=0;j<R;j++)for(let i=0;i<C;i++){const k=j*C+i;v[k]=w[k]?h[k]/w[k]:prev?prev.at(i/2,j/2):mean;}
      const rounds=g>4?500:g>1?120:40, at=(i,j)=>v[clamp(j,0,R-1)*C+clamp(i,0,C-1)];for(let n=0;n<rounds;n++)for(let j=0;j<R;j++)for(let i=0;i<C;i++){const k=j*C+i, a=(at(i-1,j)+at(i+1,j)+at(i,j-1)+at(i,j+1))/4;v[k]=w[k]?v[k]*.94+(a*.6+h[k]/w[k]*.4)*.06:a;}
      prev={at:(a,b)=>{const i=clamp(a|0,0,C-2), j=clamp(b|0,0,R-2), p=a-i, q=b-j;return (v[j*C+i]*(1-p)+v[j*C+i+1]*p)*(1-q)+(v[(j+1)*C+i]*(1-p)+v[(j+1)*C+i+1]*p)*q;}};
    }
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)H[j*cols+i]=prev.at(i,j);
    for(let k=0;k<wood.length;k++)wood[k]=clamp(((place.treeline||1e9)-H[k])/40,0,1)*(.55+.45*cloud((k%cols)*step/160,(k/cols|0)*step/160,9));
  }
  // The trails, cut through the trees.
  for(const l of map.own){const r=(l.kind==='park'?26:l.kind==='glade'?0:19)*(place.cut||1)/step;if(!r)continue;
    for(let i=1;i<l.at.length;i++){const [a,b]=[l.at[i-1],l.at[i]], n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/step));for(let t=0;t<=n;t++){const x=(a[0]+(b[0]-a[0])*t/n-x0)/step, y=(a[1]+(b[1]-a[1])*t/n-y0)/step;
      for(let q=-Math.ceil(r);q<=r;q++)for(let p=-Math.ceil(r);p<=r;p++){const d=Math.hypot(p,q), i=Math.round(x+p), j=Math.round(y+q);if(d<=r&&i>=0&&j>=0&&i<cols&&j<rows)way[j*cols+i]=Math.max(way[j*cols+i],Math.round(255*ease((r-d)/1.6+.3)));}}}}
  const read=(A,x,y)=>{const u=clamp((x-x0)/step,0,cols-1.001), v=clamp((y-y0)/step,0,rows-1.001), i=u|0, j=v|0, p=u-i, q=v-j, k=j*cols+i;return (A[k]*(1-p)+A[k+1]*p)*(1-q)+(A[k+cols]*(1-p)+A[k+cols+1]*p)*q;};
  return {id,map,dye,toys,box,wide,out,rim,x0,y0,step,cols,rows,H,high:(x,y)=>read(H,x,y),wood:(x,y)=>read(wood,x,y),way:(x,y)=>read(way,x,y)/255};
}
// Which way to look: straight up the way most trails come down, unless the place says otherwise.
function facing(g,o){if(o.face!==undefined)return o.face*rad;let a=0, b=0;for(const l of g.map.own){a+=l.at.at(-1)[0]-l.at[0][0];b+=l.at.at(-1)[1]-l.at[0][1];}return Math.atan2(-a,b);}
// The camera that has every one of these places in the picture, with `edge` of it free all round.
function aim(g,pts,{face,tilt,w,h,f=1.7,edge=.07,mid=.5,tall=1.3}){
  let at=[(g.box[0]+g.box[2])/2,(g.box[1]+g.box[3])/2,0], far=g.wide*2;at[2]=g.high(at[0],at[1]);let cam;
  for(let n=0;n<40;n++){
    cam={at,face,tilt,far,f,w,h,mid,tall};const L=lens(cam), p=pts.map(q=>L.to(q[0],q[1],g.high(q[0],q[1]))), x=p.map(q=>q[0]), y=p.map(q=>q[1]), a=Math.min(...x), b=Math.max(...x), c=Math.min(...y), d=Math.max(...y);
    const k=far/(f*w), dx=((a+b)/2-w/2)*k, dy=((c+d)/2-h/2)*k;at=[at[0]+Math.cos(face)*dx-Math.sin(face)*dy/Math.sin(tilt),at[1]+Math.sin(face)*dx+Math.cos(face)*dy/Math.sin(tilt),at[2]];
    far*=clamp(Math.max((b-a)/w,(d-c)/h)/(1-2*edge),.7,1.4);
  }
  return {at:at.map(v=>+v.toFixed(1)),face:+face.toFixed(4),tilt:+tilt.toFixed(4),far:+far.toFixed(1),f,w,h,tall,mid};
}
function paint(g,cam,o,SS=2){
  const L={...LOOKS[o.look||'day'],...o.colors}, W=cam.w*SS, Hh=cam.h*SS, C=lens({...cam,w:W,h:Hh}), Z=new Float32Array(W*Hh).fill(1e12), GX=new Float32Array(W*Hh), GY=new Float32Array(W*Hh), {cols,rows,step,x0,y0,H}=g;
  // The ground, as triangles, nearest first past the post.
  const V=new Float32Array(cols*rows*3);for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const k=j*cols+i, p=C.to(x0+i*step,y0+j*step,H[k]);V.set(p,k*3);}
  const tri=(a,b,c)=>{
    const A=a*3,B=b*3,D=c*3, za=V[A+2],zb=V[B+2],zc=V[D+2];if(za<30||zb<30||zc<30)return;const ax=V[A],ay=V[A+1],bx=V[B],by=V[B+1],cx=V[D],cy=V[D+1], area=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(Math.abs(area)<1e-9)return;
    const lx=Math.max(0,Math.ceil(Math.min(ax,bx,cx))), hx=Math.min(W-1,Math.floor(Math.max(ax,bx,cx))), ly=Math.max(0,Math.ceil(Math.min(ay,by,cy))), hy=Math.min(Hh-1,Math.floor(Math.max(ay,by,cy)));
    for(let y=ly;y<=hy;y++)for(let x=lx;x<=hx;x++){const u=((bx-x)*(cy-y)-(cx-x)*(by-y))/area, v=((cx-x)*(ay-y)-(ax-x)*(cy-y))/area, w=1-u-v;if(u<0||v<0||w<0)continue;const iz=u/za+v/zb+w/zc, z=1/iz, k=y*W+x;if(z>=Z[k])continue;Z[k]=z;
      GX[k]=(u*(x0+a%cols*step)/za+v*(x0+b%cols*step)/zb+w*(x0+c%cols*step)/zc)*z;GY[k]=(u*(y0+(a/cols|0)*step)/za+v*(y0+(b/cols|0)*step)/zb+w*(y0+(c/cols|0)*step)/zc)*z;}
  };
  for(let j=0;j<rows-1;j++)for(let i=0;i<cols-1;i++){const k=j*cols+i;if(g.out(x0+i*step,y0+j*step)>g.wide*.15)continue;tri(k,k+1,k+cols);tri(k+1,k+cols+1,k+cols);}
  // The sun, over your shoulder to one side. Its shadows are worked out once for the whole ground.
  const sa=cam.face+Math.PI+L.sun[0]*rad, se=L.sun[1]*rad, sun=[Math.sin(sa)*Math.cos(se),-Math.cos(sa)*Math.cos(se),Math.sin(se)], shadow=new Float32Array(cols*rows).fill(1), rise=Math.tan(se), T=cam.tall;
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const k=j*cols+i;let lit=1;for(let d=2;d<170;d*=1.16){const p=i+Math.sin(sa)*d, q=j-Math.cos(sa)*d;if(p<0||q<0||p>=cols-1||q>=rows-1)break;const a=p|0, b=q|0, h=H[b*cols+a]*(1-p+a)+H[b*cols+a+1]*(p-a), over=(h-H[k])*T-d*step*rise;if(over>0){lit=Math.min(lit,1-clamp(over/(6+d*step*.05),0,1));if(!lit)break;}}shadow[k]=lit;}
  const at=(A,x,y)=>{const u=clamp((x-x0)/step,0,cols-1.001), v=clamp((y-y0)/step,0,rows-1.001), i=u|0, j=v|0, p=u-i, q=v-j, k=j*cols+i;return (A[k]*(1-p)+A[k+1]*p)*(1-q)+(A[k+cols]*(1-p)+A[k+cols+1]*p)*q;};
  const light=rgb(L.light), shade=rgb(L.shade), rock=rgb(L.rock), haze=rgb(L.haze), hi=rgb(L.sky[0]), lo=rgb(L.sky[1]), leaf=L.tree.map(rgb), lamp=L.lit&&rgb(L.lit), img=new Float32Array(W*Hh*3);
  const near=cam.far*.72, deep=cam.far*1.75, B=[x0,y0,x0+cols*step,y0+rows*step], rim=Math.min(cols,rows)*step*.2;
  // How much mist hangs here: more with distance, and all of it past the end of the survey, where nobody measured the ground. So the mountain stands in a sea of cloud.
  const mist=(x,y,z)=>{const e=Math.min(x-B[0],y-B[1],B[2]-x,B[3]-y)/rim+(cloud(x/900,y/900,3)-.5)*1.1;const past=g.out(x,y)/g.wide+(cloud(x/g.wide*7,y/g.wide*7,3)-.5)*.16;return Math.max(1-ease((e-.12)/.85),ease((past+.06)/.13),(L.fog??.42)*ease((z-near)/(deep-near)));};
  // A sea of cloud, seen from above: rows of billows that get smaller further away.
  const sea=(x,y)=>{const d=clamp((y/Hh-horizon/Hh)/(1-horizon/Hh+.001),0,1), k=5+26*(1-d)**2, b=cloud(x/W*k*.5+40,y/Hh*k*2.2,50);return mix(mix(haze,light,.35),b>.5?light:shade,Math.abs(b-.5)*(b>.5?2.4:.9)*(.35+.65*d));};
  // Sky, with ranges far off.
  const skyline=Array.from({length:32},(_,i)=>{const x=Math.floor((i+.5)*W/32);let y=0;while(y<Hh&&(Z[y*W+x]>1e11||g.out(GX[y*W+x],GY[y*W+x])>g.wide*.02))y++;return y;}).sort((a,b)=>a-b), horizon=skyline[20];
  const beyond=(x,y)=>{const deep=ease((y-horizon-Hh*.01)/(Hh*.05));if(deep===1)return sea(x,y);const t=clamp(y/Math.max(horizon,1),0,1);let c=mix(hi,lo,t**1.5);
    if(L.stars){const q=roll(x/SS|0,y/SS|0,5);if(q>.9975)c=mix(c,[255,255,255],(q-.9975)*320*(1-t));if(L.aurora===false)return deep?mix(c,sea(x,y),deep):c;const band=Math.exp(-(((y/Hh-.16-.05*Math.sin(x/W*5+1))/.07)**2))*(.35+.65*noise(x/W*22,1,8));c=mix(c,[70,235,170],.55*band);}
    else{const w=ease((cloud(x/W*5,y/W*14,40)-.52)/.3)*.5*t;c=mix(c,mix(haze,[255,255,255],.5),w);}
    for(const [n,up,v] of [[60,.09,.3],[70,.045,.6]]){const top=horizon-Hh*up*(cloud(x/W*(n===60?5:8),0,n)*2.4-.5);if(y>top)c=mix(mix(c,shade,.45),haze,v*ease((y-top)/(Hh*.16)+.2));}
    return deep?mix(c,sea(x,y),deep):c;};
  for(let k=0;k<W*Hh;k++)if(Z[k]>1e11)img.set(beyond(k%W,k/W|0),k*3);
  for(let k=0;k<W*Hh;k++){
    if(Z[k]>1e11)continue;const x=GX[k], y=GY[k], z=Z[k], e=step*1.3, nx=-(at(H,x+e,y)-at(H,x-e,y))/2/e*T, ny=-(at(H,x,y+e)-at(H,x,y-e))/2/e*T, nl=1/Math.hypot(nx,ny,1);
    const lam=clamp((nx*sun[0]+ny*sun[1]+sun[2])*nl,0,1), sh=at(shadow,x,y), wide=step*7, bowl=(at(H,x+wide,y)+at(H,x-wide,y)+at(H,x,y+wide)+at(H,x,y-wide))/4-at(H,x,y), hollow=clamp(bowl/wide*2.6,-.35,.35);
    const steep=Math.acos(nl)/rad, way=g.way(x,y), wood=g.wood(x,y), grain=cloud(x/60,y/60,20)-.5;
    let c=mix(shade,light,clamp(lam*1.22*sh*(1-.25*Math.max(0,hollow))+.12-hollow*.55+grain*.1,0,1));
    const bare=ease((steep-44+grain*26)/9)*(1-way);if(bare>0)c=mix(c,rock.map(v=>v*(.55+.6*lam*sh)),bare*.85);
    c=mix(c,leaf[1],.42*wood*(1-way));if(way)c=mix(c,mix(shade,light,.55+.5*lam*(.35+.65*sh)),.5*way);
    const paper=g.dye?.(x,y);if(paper)c=mix(c,paper[0].map(v=>v*(.62+.5*lam*sh)),paper[1]);
    if(lamp&&way)c=mix(c,lamp,.86*way*(.72+.28*noise(x/70,y/70,31)));
    const m=mist(x,y,z);img.set(mix(c,m>.3?mix(haze,beyond(k%W,k/W|0),ease((m-.3)/.5)):haze,m),k*3);
  }
  // Trees, far ones first. Each is a little cone with snow on the side of the sun.
  const gap=clamp(g.wide/(o.dense||215),13,34), trees=[];
  for(let j=0;j<rows*step/gap;j++)for(let i=0;i<cols*step/gap;i++){const x=x0+(i+roll(i,j,1))*gap, y=y0+(j+roll(i,j,2))*gap, w=g.wood(x,y);if(w<.1||g.out(x,y)>g.wide*.01||roll(i,j,3)>w*1.5||g.way(x,y)>.12)continue;const p=C.to(x,y,g.high(x,y));if(p[2]<60||p[0]<-20||p[0]>W+20||p[1]<-20||p[1]>Hh+60)continue;
    const px=clamp(Math.round(p[0]),0,W-1), py=clamp(Math.round(p[1]),0,Hh-1);if(Z[py*W+px]<p[2]*.985)continue;trees.push([p,x,y,roll(i,j,4)]);}
  trees.sort((a,b)=>b[0][2]-a[0][2]);const left=Math.sin(L.sun[0]*rad)<0?1:-1;
  for(const [p,x,y,q] of trees){
    const tall=gap*(o.trees||1.35)*(.7+.65*q)*C.F/p[2]*Math.cos(cam.tilt*.55), half=tall*.27, sh=.35+.65*at(shadow,x,y), m=mist(x,y,p[2]);if(tall<1||m>.8+.2*q)continue;const warm=lamp?[0,1,2].map(i=>g.way(x+[gap,-gap,0][i],y+[0,gap,-gap][i])).some(v=>v>.4):false;
    for(let r=Math.max(0,Math.ceil(p[1]-tall));r<=Math.min(Hh-1,p[1]);r++){const u=(r-p[1]+tall)/tall, w=half*u*(.75+.35*((u*3.2)%1));
      for(let s=Math.max(0,Math.ceil(p[0]-w));s<=Math.min(W-1,p[0]+w);s++){const k=r*W+s;if(Z[k]<p[2]*.97)continue;const a=(p[0]-s)/half*left;let c=mix(leaf[1],leaf[0],clamp(.5+a*.75,0,1)*sh);if(a>.02&&((u*3.2)%1)<.34+.2*q)c=mix(c,light,.62*sh);if(warm)c=mix(c,lamp,.3*u);img.set(mix(c,haze,m),k*3);}}
  }
  for(const [x,y,r,tall,colour,point] of (g.toys||[]).map(t=>[...t,C.to(t[0],t[1],g.high(t[0],t[1]))]).sort((a,b)=>b[6][2]-a[6][2]).map(t=>[t[6][0],t[6][1],t[2]*C.F/t[6][2]*1.25,t[3]*C.F/t[6][2]*1.2,rgb(t[4]),t[5]]))
    for(let j=Math.max(0,Math.ceil(y-tall));j<=Math.min(Hh-1,y);j++)for(let i=Math.max(0,Math.ceil(x-r));i<=Math.min(W-1,x+r);i++){const u=(j-y+tall)/tall, v=(i-x)/r;if(point&&Math.abs(v)>u)continue;img.set(u<.22&&!point?mix(colour,[255,255,255],.45):colour.map(n=>n*(v*left>-.1?1:.74)),(j*W+i)*3);}
  const px=Buffer.alloc(cam.w*cam.h*3);for(let y=0;y<cam.h;y++)for(let x=0;x<cam.w;x++)for(let c=0;c<3;c++){let v=0;for(let b=0;b<SS;b++)for(let a=0;a<SS;a++)v+=img[((y*SS+b)*W+x*SS+a)*3+c];px[(y*cam.w+x)*3+c]=clamp(Math.round(v/SS/SS),0,255);}
  return px;
}
const save=(px,w,h,file,q)=>{const r=spawnSync('python3',['-c',`import sys;from PIL import Image,ImageFilter;Image.frombytes('RGB',(${w},${h}),sys.stdin.buffer.read()).filter(ImageFilter.UnsharpMask(1.2,60,2)).save(sys.argv[1],quality=${q},method=6)`,file],{input:px,maxBuffer:1e9});if(r.status)throw new Error(String(r.stderr));};
for(const id of process.argv[2]==='--list'?[]:process.argv.length>2?process.argv.slice(2):Object.keys(PLACES)){
  const o=PLACES[id]||{}, g=await survey(id,o), face=facing(g,o), pts=g.map.own.flatMap(l=>l.at), name=f=>new URL(f,out).pathname;
  const cam=aim(g,pts,{face,tilt:(o.tilt||44)*rad,w:o.size?.[0]||1600,h:o.size?.[1]||1400,edge:.08});save(paint(g,cam,o),cam.w,cam.h,name(id+'.webp'),52);
  const card={...aim(g,pts,{face:face+(o.turn||0)*rad,tilt:(o.low||15)*rad,w:540,h:680,f:1.5,edge:.02,tall:o.tall||1.6}),mid:o.mid||.47};card.far*=o.near||.8;if(!o.photo)save(paint(g,card,{...o,colors:{fog:.3,...o.colors}}),card.w,card.h,name(id+'-card.webp'),62);
  // The rough ground, so a tap finds its place.
  const N=120, s=Math.max(g.cols,g.rows)*g.step/N, cols=Math.ceil(g.cols*g.step/s), rows=Math.ceil(g.rows*g.step/s), hs=Array.from({length:cols*rows},(_,k)=>g.high(g.x0+k%cols*s,g.y0+(k/cols|0)*s)), low=Math.min(...hs), unit=(Math.max(...hs)-low)/65535, data=Buffer.alloc(hs.length*2);hs.forEach((h,k)=>data.writeUInt16LE(Math.round((h-low)/unit),k*2));
  const f=v=>+v.toFixed(5);writeFileSync(new URL(id+'.js',out),`// Made by tools/relief.mjs: the camera and rough ground behind ${id}.webp.\nexport default ${JSON.stringify({cam,rim:g.rim,ground:{x:f(g.x0),y:f(g.y0),step:f(s),cols,rows,low:f(low),unit:+unit.toPrecision(8),data:data.toString('base64')}})};\n`);
  console.log(id,'facing',Math.round(face/rad),'done');
}
// The Worker serves what is in the folder.
const ids=readdirSync(out).filter(f=>f.endsWith('-card.webp')).map(f=>f.slice(0,-10)).sort(), v=id=>id.replace(/\W/g,'_');
const maps=ids.filter(id=>existsSync(new URL(id+'.webp',out)));
// What the cards can be sorted by: metres from the highest trail to the foot of the lowest, and the longest trail.
const SIZES={};for(const m of MOUNTAINS){const own=(await loadMap(m.id)).own;SIZES[m.id]=[Math.round(Math.max(...own.map(l=>l.top))-Math.min(...own.map(l=>l.top-l.fall))),Math.max(...own.map(l=>l.length)),...m.made?[own.length]:[]];}
for(const id of Object.keys(RUNS).filter(id=>!RUNS[id].open&&!mountainOf(id))){await loadRun(id);const c=makeCourse(RUNS[id]);SIZES[id]=[Math.round(c.height(0,0)-c.height(c.finish,0)),c.finish];}
writeFileSync(at('../public/painted.js'),`// Made by tools/relief.mjs: the mountains that have a painted map in relief/, and how big each place is: [metres of drop, longest trail]. A made-up world adds how many trails it has.\nexport const PAINTED=${JSON.stringify(maps)};\nexport const SIZES=${JSON.stringify(SIZES)};\n`);
writeFileSync(at('../src/reliefs.js'),`// Made by tools/relief.mjs: the painted mountains of the mountain menu.\n${ids.map(id=>`import ${v(id)}_card from '../public/relief/${id}-card.webp';`+(maps.includes(id)?`\nimport ${v(id)}_map from '../public/relief/${id}.webp';\nimport ${v(id)}_js from '../public/relief/${id}.js';`:'')).join('\n')}\nexport const RELIEFS = { ${ids.map(id=>`'/relief/${id}-card.webp': [${v(id)}_card, 'image/webp']`+(maps.includes(id)?`, '/relief/${id}.webp': [${v(id)}_map, 'image/webp'], '/relief/${id}.js': [${v(id)}_js, 'text/javascript; charset=utf-8']`:'')).join(', ')} };\n`);
