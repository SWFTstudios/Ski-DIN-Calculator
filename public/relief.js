/* How a painted mountain and the real one line up. tools/relief.mjs paints each mountain once, as a picture seen from the air, and keeps the
   camera it used and a rough copy of the ground. With those, any place on the trail map has a spot in the picture, and any spot you tap has a place.
   Places are in the trail map's metres: right, down, and height. No graphics in here. */
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
/* A camera looking the way `face` (0 is up the map, clockwise) and down by `tilt`, from `far` metres off `at`. `f` is how many picture widths a metre is at one metre away. */
export function lens({at,face,tilt,far,f,w,h,tall=1.3,mid=.5}){
  const cf=Math.cos(face), sf=Math.sin(face), ct=Math.cos(tilt), st=Math.sin(tilt), F=f*w;
  const fwd=[sf*ct,-cf*ct,-st], right=[cf,sf,0], up=[sf*st,-cf*st,ct], eye=[at[0]-fwd[0]*far,at[1]-fwd[1]*far,at[2]*tall-fwd[2]*far];
  return {eye,tall,F,
    // Picture x and y, and how far away it is.
    to(x,y,z){const a=x-eye[0], b=y-eye[1], c=z*tall-eye[2], d=a*fwd[0]+b*fwd[1]+c*fwd[2];return [w/2+F*(a*right[0]+b*right[1])/d,h*mid-F*(a*up[0]+b*up[1]+c*up[2])/d,d];},
    // The way out through one spot of the picture.
    ray(px,py){const u=(px-w/2)/F, v=(h*mid-py)/F;return [fwd[0]+u*right[0]+v*up[0],fwd[1]+u*right[1]+v*up[1],fwd[2]+v*up[2]];}};
}
// The rough ground: one 16-bit height per square, as base64.
export function shape({x,y,step,cols,rows,low,unit,data}){
  const raw=atob(data), H=new Float32Array(cols*rows);for(let i=0;i<H.length;i++)H[i]=low+(raw.charCodeAt(i*2)+raw.charCodeAt(i*2+1)*256)*unit;
  return (a,b)=>{const u=clamp((a-x)/step,0,cols-1.001), v=clamp((b-y)/step,0,rows-1.001), i=u|0, j=v|0, p=u-i, q=v-j, k=j*cols+i;return (H[k]*(1-p)+H[k+1]*p)*(1-q)+(H[k+cols]*(1-p)+H[k+cols+1]*p)*q;};
}
/* A painted mountain: `spot` gives a place its picture x and y, `place` gives a spot in the picture its place, or null where there is only sky. */
export function relief(r){
  const cam=lens(r.cam), high=shape(r.ground);
  return {w:r.cam.w,h:r.cam.h,rim:r.rim,high,spot:(x,y)=>cam.to(x,y,high(x,y)),
    place(px,py){
      const d=cam.ray(px,py), at=t=>[cam.eye[0]+d[0]*t,cam.eye[1]+d[1]*t,cam.eye[2]+d[2]*t], over=t=>{const p=at(t);return p[2]-high(p[0],p[1])*cam.tall;}, step=r.cam.far/160;
      for(let t=step*8;t<r.cam.far*3;t+=step)if(over(t)<0){let a=t-step, b=t;for(let i=0;i<14;i++){const m=(a+b)/2;if(over(m)<0)b=m;else a=m;}return at(b).slice(0,2);}
      return null;
    }};
}
