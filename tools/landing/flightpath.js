// node path.js <seq> <w> <h> <count> <part>/<parts> > job.json : camera keys to frames
const S={
 night:{run:'rukapark',keys:[ // u,t,az,el,r,fov,up,dx,dz
  [0,12.7,30,24,120,50,4,0,0],[.2,13.2,22,17,62,50,3,0,0],[.38,13.9,-10,6,17,52,1,0,0],[.5,14.42,-50,2,6.4,50,.9,0,0],
  [.56,14.47,-75,0,5.2,48,.9,0,0],[.68,14.48,-190,6,4.6,48,.9,0,0],[.8,14.49,-300,-6,4.3,46,.95,0,.1],[.91,14.5,-476,-3,2.2,44,1.25,0,.35],[1,14.5,-484,-2,.62,42,1.4,0,.45]]},
 day:{run:'laps',keys:[
  [0,12.5,30,27,130,50,6,0,0],[.36,12.95,16,17,46,52,3,0,0],[.62,13.35,-14,8,14,52,1,0,0],[.85,13.62,-58,1,5.6,50,.9,0,0],[1,13.68,-82,-2,4.4,48,.9,0,0]]}};
const [,,name,w,h,n,part]=process.argv,s=S[name],[p,q]=part.split('/').map(Number),K=s.keys;
const f=(u,c)=>{let i=0;while(i<K.length-2&&u>K[i+1][0])i++;const m=j=>{if(j<=0||j>=K.length-1)return 0;const a=(K[j][c]-K[j-1][c])/(K[j][0]-K[j-1][0]),b=(K[j+1][c]-K[j][c])/(K[j+1][0]-K[j][0]);return a*b<=0?0:2*a*b/(a+b)};
 const a=K[i],b=K[i+1],d=b[0]-a[0],x=(u-a[0])/d;return (2*x**3-3*x*x+1)*g(a,c)+(x**3-2*x*x+x)*d*m(i)+(-2*x**3+3*x*x)*g(b,c)+(x**3-x*x)*d*m(i+1)};const g=(a,c)=>a[c];
// distance moves in even steps of scale, not metres
for(const k of K)k[4]=Math.log(k[4]);
const frames=[];for(let i=0;i<+n;i++){if(i%q!==p)continue;const u=i/(n-1);frames.push({n:name+String(i).padStart(3,'0'),t:f(u,1),grade:'film',cam:{az:f(u,2),el:f(u,3),r:Math.exp(f(u,4)),fov:f(u,5),up:f(u,6),dx:f(u,7),dz:f(u,8),low:.5}})}
console.log(JSON.stringify({run:s.run,w:+w,h:+h,quality:6,frames}));
