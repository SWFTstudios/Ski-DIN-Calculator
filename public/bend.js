/* Steel you bend yourself. No graphics in here.
   A bent rail is a list of one to eight sections, [metres long, metres above the snow at its end, degrees it turns to the left on the way].
   It starts HEAD metres up, on its ramp. In a park's name every section takes a letter of its own and four digits, so what a digit means may never change. */
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), rad=Math.PI/180, tidy=(v,step)=>Math.round(Math.round(v/step)*step*100)/100;
export const HEAD=.4, BENDS=8, LONGEST=36;
const M=[1,8,.5], H=[.3,3,.1], T=[-30,30,5], STEEP=.4, TIGHT=8, AWAY=45; // least, most and step of each, how steep, degrees a metre and degrees off straight
export const FIRST=[[4,.4,0],[4,.8,15],[4,.4,-15]];
// The nearest shape that can be built and ridden. What comes first wins: a later section gives way to it.
export function settle(list){
  let h=HEAD, way=0, long=0;const out=[];
  for(const [m0,h0,t0] of list.slice(0,BENDS)){
    let m=tidy(clamp(m0,M[0],M[1]),M[2]);m=Math.min(m,LONGEST-long);if(m<M[0])break;
    // Rounded towards what is allowed, never past it.
    const up=Math.floor(STEEP*m*10+1e-6)/10, end=tidy(clamp(tidy(h0,H[2]),Math.max(H[0],h-up),Math.min(H[1],h+up)),H[2]), most=Math.min(T[1],Math.floor(TIGHT*m/5)*5), turn=clamp(clamp(tidy(t0,T[2]),-most,most),-AWAY-way,AWAY-way)||0;
    out.push([m,end,turn]);h=end;way+=turn;long+=m;
  }
  return out.length?out:[[M[0],HEAD,0]];
}
export const same=(a,b)=>a.length===b.length&&a.every((p,i)=>p.every((v,j)=>v===b[i][j]));
// What course.js builds from: the height along it, and how it turns.
export const pathOf=list=>{let d=0;return [[0,HEAD],...list.map(([m,h])=>[d+=m,h])];};
export const curveOf=list=>list.some(p=>p[2])?list.map(([m,,t])=>[m,t]):undefined;
// Where each section ends: metres along, metres to the left, and which way it points there.
export function joints(list){
  let d=0, x=0, way=0;return list.map(([m,,t])=>{const n=Math.ceil(m/.25);for(let i=0;i<n;i++)x+=Math.tan((way+t*(i+.5)/n)*rad)*m/n;d+=m;way+=t;return {d,x,way};});
}
// Take the end of section i and pull it `ds` metres down the hill and `dx` to the left. The rest hangs on behind it.
export function pull(list,i,ds,dx){
  const at=joints(list), a=at[i-1]||{d:0,x:0,way:0}, m=clamp(at[i].d+ds-a.d,M[0],M[1]), to=Math.atan2(at[i].x+dx-a.x,m)/rad;
  return settle(list.map((p,j)=>j===i?[m,p[1],2*(to-a.way)]:p));
}
/* One button press on section i: 'long', 'high' or 'turn', one step up or down. */
export const press=(list,i,what,by)=>{const k={long:0,high:1,turn:2}[what];return settle(list.map((p,j)=>j===i?p.map((v,n)=>n===k?v+by*[M,H,T][k][2]*(k===1?2:1):v):p));};
export const more=(list,i)=>settle([...list.slice(0,i+1),[3,list[i][1],0],...list.slice(i+1)]);
export const fewer=(list,i)=>list.length<2?list:settle(list.filter((_,j)=>j!==i));
/* ---------- in a park's name ---------- */
const N=[15,28,13]; // how many values each has
export const pack=([m,h,t])=>Math.round((m-M[0])/M[2])+N[0]*(Math.round((h-H[0])/H[2])+N[1]*Math.round((t-T[0])/T[2]));
export function unpack(n){
  if(!(n>=0&&n<N[0]*N[1]*N[2]))return null;
  return [tidy(M[0]+n%N[0]*M[2],M[2]),tidy(H[0]+Math.floor(n/N[0])%N[1]*H[2],H[2]),T[0]+Math.floor(n/N[0]/N[1])*T[2]];
}
