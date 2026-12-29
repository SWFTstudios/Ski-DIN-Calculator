/* Deep snow. How thick it lies on the hill, the trench you cut through it, and the clouds that come off it.
   The ride itself (course.js, freeride.js) runs on the firm snow underneath. The deep snow is laid on top of that when it is drawn, so
   your legs really are in it. Snow softer than about a third (course.snow) counts as deep. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import {COVER,depthOf} from './freeride.js';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t, ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const hash=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n);};
const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=ease(x-i),v=ease(y-j);return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v);};
export const DEEP=.45; // from here on you leave a trench, not a pair of lines
// How much snow lies on top of the firm hill at a spot, in metres. Untouched snow settles into soft pillows.
export function cover(soft,s,x){
  const d=depthOf(soft);
  if(!d)return 0;
  // Wind rounds off the lee sides of long drifts. Keep the existing +/-5 cm
  // envelope so tips, trees, tracks and boot prints all meet the same surface.
  const across=.8*x+.6*s, along=.8*s-.6*x;
  const drift=noise(across/5.7,along/10.2);
  const cap=noise(across/1.85+drift,along/3.8);
  return d*(COVER-.05+.1*(.38*drift+.62*ease(cap)));
}

/* ---------- the trench ----------
   One strip of snow that follows you: walls, a floor, and the snow pushed up along both sides. It lies below the surface, so the surface
   has to have a hole in it. An invisible lid across the top does that. It is drawn after everything else and before the hill, so the hill
   stays hidden behind it and the trench, with your legs in it, shows. That is why the hill's snow is drawn last (`renderOrder` 2). */
const N=300, STEP=.3, U=[-1.95,-1.5,-1.18,-1,-.84,-.62,-.34,0,.34,.62,.84,1,1.18,1.5,1.95], W=U.length, L=3, R=W-4;
export function makeTrench(scene,material,ground,sun){
  const pos=new Float32Array(N*W*3), nor=new Float32Array(N*W*3), col=new Float32Array(N*W*3).fill(1), uv=new Float32Array(N*W*2), soft=new Float32Array(N*W).fill(1);
  const walls=[], lid=[], quad=(to,i,a,b)=>{const p=i*W, q=(i+1)%N*W;to.push(p+a,q+a,p+b,p+b,q+a,q+b);};
  for(let i=0;i<N;i++){for(let j=1;j<W;j++)quad(walls,i,j-1,j);quad(lid,i,L,R);}
  const at={position:new THREE.BufferAttribute(pos,3),normal:new THREE.BufferAttribute(nor,3),color:new THREE.BufferAttribute(col,3),uv:new THREE.BufferAttribute(uv,2),soft:new THREE.BufferAttribute(soft,1)};
  const shape=(index,m,order)=>{const g=new THREE.BufferGeometry();for(const k in at)g.setAttribute(k,at[k]);g.setIndex(index);const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.renderOrder=order;scene.add(o);return o;};
  const cut=shape(walls,material,0), top=shape(lid,new THREE.MeshBasicMaterial({colorWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),1);cut.receiveShadow=true;
  top.material.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y+=.07;');}; // the hill can bulge a little between the two rims, and would show through as shards of snow in the hole
  let i=0, count=0, trail=[], last=null, dirty=false, whole=true, tint=null;
  const point=(i,x,y,z)=>{for(let j=0;j<W;j++){const k=(i*W+j)*3;pos[k]=x;pos[k+1]=y;pos[k+2]=z;nor[k]=nor[k+2]=0;nor[k+1]=1;}};
  // One slice across. `c` and `e` point to the left of the way you are going, `w` is half as wide as the trench, `d` how deep.
  function slice(i,o){
    const {x,z,c,e,w,d,left,right}=o, yl=ground(x+c*w*1.5,z+e*w*1.5), ym=ground(x,z), yr=ground(x-c*w*1.5,z-e*w*1.5), light=tint?.(z,x), n=o.n;
    for(let j=0;j<W;j++){
      const u=U[j], a=Math.abs(u), side=u>0?left:right, k=i*W+j, rough=hash(n,j)-.5, slow=noise(x*1.9+j*.6,z*1.9+j*3)-.5, deep=a<1.3?1:0, b=side*(1+1.1*slow+.7*(hash(n,j+20)-.5));
      const off=u*w*(1+.16*slow)+rough*.075*(a>.4&&a<1.9?1:.4), px=x+c*off, pz=z+e*off, v=clamp(off/(w*1.5),-1,1), base=v>0?mix(ym,yl,v):mix(ym,yr,-v);
      // From the outside in: tucked under the hill's snow, the pile, the rim, the wall, and a floor with a low ridge between the two skis.
      const h=a>1.9?-.05:a>1.4?b*.52:a>1.1?b:a>.95?b*.64:a>.8?-d*.29:a>.6?-d*.76:a>.3?-d:-d*o.floor;
      // The base packs flat. Most of the broken snow is on the two banks.
      const wall=ease((a-.34)/.62);
      const y=base+h+(deep?rough*Math.min(.075,d*.2)*mix(.16,1,wall)+slow*Math.min(.1,d*.3)*mix(.35,1,wall):0), q=k*3;pos[q]=px;pos[q+1]=y;pos[q+2]=pz;uv[k*2]=px/2.4;uv[k*2+1]=pz/2.4;
      // How much sun gets over the rim to here, and how much of the sky it sees. The deeper, the bluer.
      const toSun=(c*sun.x+e*sun.z)/sun.y, rim=(1-u*Math.sign(toSun))*w, rise=Math.abs(toSun)>.05?rim/Math.abs(toSun):9, under=(toSun>0?left:right)-h, lit=a<1?ease((rise-under)/.12+.5):1, sky=1-.24*clamp(-h/Math.max(.2,d))*clamp(d/.3);
      const m=mix(.7,1,lit)*sky*(.985-.055*(1-wall)*clamp(d/.28)), t=light||[1,1,1];col[q]=m*mix(.86,1,sky*lit)*t[0];col[q+1]=m*mix(.94,1,sky*lit)*t[1];col[q+2]=Math.min(1,m*1.03)*t[2];
    }
  }
  const normals=i=>{const a=(i+N-1)%N, b=(i+1)%N;for(let j=0;j<W;j++){
    const l=(i*W+Math.min(W-1,j+1))*3, r=(i*W+Math.max(0,j-1))*3, f=(b*W+j)*3, g=(a*W+j)*3, k=(i*W+j)*3;
    const ax=pos[l]-pos[r], ay=pos[l+1]-pos[r+1], az=pos[l+2]-pos[r+2], bx=pos[f]-pos[g], by=pos[f+1]-pos[g+1], bz=pos[f+2]-pos[g+2];
    let x=by*az-bz*ay, y=bz*ax-bx*az, z=bx*ay-by*ax;const l_=Math.hypot(x,y,z), n=l_||1, s=y<0?-1:1;nor[k]=x/n*s;nor[k+1]=l_<1e-9?1:y/n*s; /* standing still there is no slope yet: straight up, or the hole is black */nor[k+2]=z/n*s;}};
  const cap=(i,o,ahead)=>{const x=o.x+o.fx*ahead, z=o.z+o.fz*ahead;point(i,x,ground(x,z)+.02,z);};
  // Only the slices that changed go to the graphics chip: the last few behind you and the ones just ahead.
  const send=()=>{const a=i-8, b=i+5;if(a<0||b>=N||at.position.updateRanges.length>12)whole=true;
    for(const k in at)if(k!=='soft'){const t=at[k];if(whole)t.clearUpdateRanges();else t.addUpdateRange(a*W*t.itemSize,(b-a)*W*t.itemSize);t.needsUpdate=true;}};
  cut.onAfterRender=()=>{whole=false;}; // sent and drawn. Until then nothing is taken off the list, or slices from pictures that were skipped would be lost
  return {
    /* You are at x,z in the world, with your feet `d` metres below the surface. Call it for every picture; null when you leave the snow. */
    cut(o){
      if(!o){last=null;return;}
      if(last&&Math.hypot(o.x-last.x,o.z-last.z)>3)last=null;
      let fx=0, fz=1;
      if(last){fx=o.x-last.x;fz=o.z-last.z;const l=Math.hypot(fx,fz);if(l<.02)return;if(l<.12){fx=last.fx;fz=last.fz;}else{fx/=l;fz/=l;}}
      else{const l=Math.hypot(o.vx,o.vz)||1;fx=o.vx/l;fz=o.vz/l;}
      Object.assign(o,{fx,fz,c:fz,e:-fx});
      if(last){const far=.02+.45*Math.hypot(o.x-last.x,o.z-last.z);o.w=clamp(o.w,last.w-far,last.w+far);} // it widens and closes over a stride, or the edges fold into shards
      if(!last){ // start with a slope down into it
        i=(i+1)%N;point(i,pos[i*W*3],pos[i*W*3+1],pos[i*W*3+2]);i=(i+1)%N;cap(i,o,-.5);i=(i+1)%N;last=o;trail=[];count++;
      }else if(Math.hypot(o.x-last.x,o.z-last.z)>=STEP){i=(i+1)%N;last=o;
        // Once you are past, snow slides back in off the walls and dust settles on it.
        const done=trail.at(-1);if(done)slice(done.i,done.o); // the pile stands up just behind you
        const old=trail.length>3&&trail.shift();if(old){slice(old.i,{...old.o,d:old.o.d*.74,w:old.o.w*1.06,floor:old.o.floor<1?.84:1,left:old.o.left*.74,right:old.o.right*.74});normals((old.i+N-1)%N);}
        count++;}
      // The slice you are in moves with you. In front of it the snow closes again, and the oldest slice beyond that folds away.
      const nose=(i+1)%N, next=(i+2)%N, after=(i+3)%N;const now={...o,n:count*7.13,x:o.x+fx*.16,z:o.z+fz*.16};slice(i,{...now,left:.02+o.left*.45,right:.02+o.right*.45});if(trail.at(-1)?.i===i)trail.at(-1).o=now;else trail.push({i,o:now});slice(nose,{...now,n:count*7.13+7.13,x:o.x+fx*.36,z:o.z+fz*.36,w:o.w*.74,d:o.d*.6,floor:1,left:.03,right:.03});cap(next,o,.6);point(after,pos[next*W*3],pos[next*W*3+1],pos[next*W*3+2]);
      point((i+4)%N,...pos.subarray(((i+4)%N*W+7)*3,((i+4)%N*W+7)*3+3));
      normals((i+N-1)%N);normals(i);normals(nose);dirty=true;
    },
    send(){if(dirty)send();dirty=false;},
    clear(){pos.fill(0);last=null;trail=[];dirty=whole=true;this.send();}, light(f){tint=f;}, show(on){cut.visible=top.visible=on;},
    dispose(){for(const o of [cut,top]){o.removeFromParent();o.geometry.dispose();}top.material.dispose();}
  };
}

/* ---------- clouds ----------
   Powder in the air: soft lumps, white where the sun is on them and blue grey underneath. They swell, slow down and hang behind you. */
const P=640;
function lumps(){ // four little clouds in one picture, lit from above
  const S=128, o=new Uint8Array(S*S*16);
  // Three mist tiles and one spray of ice clumps share the same texture and draw.
  for(let n=0;n<3;n++){
    const balls=Array.from({length:11},(_,i)=>{const a=hash(n,i)*6.283, r=.3*Math.sqrt(hash(n+9,i)), k=.13+.13*hash(n+5,i);return [.5+Math.cos(a)*r*1.1,.52+Math.sin(a)*r*.9,k];});
    for(let y=0;y<S;y++)for(let x=0;x<S;x++){
      const u=x/S+(noise(x/9+n*40,y/9)-.5)*.13, v=y/S+(noise(x/9,y/9+n*40)-.5)*.13;let a=0, top=0;
      for(const [bx,by,k] of balls){const q=Math.hypot(u-bx,v-by)/k;if(q<1.7){const w=Math.exp(-q*q*1.5);a+=w;top+=w*clamp(.6-(v-by)/k*.55);}}
      const edge=ease((.5-Math.hypot(x/S-.5,y/S-.5))/.16), grain=.8+.4*noise(x/3.2,y/3.2+n*9), k=4*((y+(n>>1)*S)*S*2+x+(n&1)*S), t=a?clamp(top/a*(1.15-.35*v/.8)+.12):1;
      o[k]=mix(150,255,t);o[k+1]=mix(174,254,t);o[k+2]=mix(214,252,t);o[k+3]=255*clamp((1-Math.exp(-a*1.25))*edge*grain);
    }
  }
  for(let i=0;i<68;i++){
    const a=hash(i,37)*Math.PI*2, r=Math.sqrt(hash(i,41))*52;
    const cx=64+Math.cos(a)*r, cy=64+Math.sin(a)*r, radius=.95+4.8*hash(i,73)**4;
    for(let y=Math.floor(cy-radius);y<=cy+radius;y++)for(let x=Math.floor(cx-radius);x<=cx+radius;x++){
      const dx=(x-cx)/radius,dy=(y-cy)/radius,alpha=ease((1-dx*dx-dy*dy)*1.7);
      const k=4*((S+y)*S*2+S+x);
      if(alpha*255<=o[k+3])continue;
      o[k]=226-28*dy;o[k+1]=238-16*dy;o[k+2]=254;o[k+3]=255*alpha;
    }
  }
  const t=new THREE.DataTexture(o,S*2,S*2);t.colorSpace=THREE.SRGBColorSpace;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
export function makeClouds(scene){
  const pos=new Float32Array(P*3).fill(-99), look=new Float32Array(P*4), v=Array.from({length:P},()=>[0,0,0,0,1,0,0,2.3]), g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('look',new THREE.BufferAttribute(look,4));
  const m=new THREE.PointsMaterial({map:lumps(),size:1,transparent:true,depthWrite:false});
  m.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 look;varying vec3 vLook;').replace('gl_PointSize = size;','gl_PointSize = size*look.x;')
      .replace('#include <fog_vertex>','#include <fog_vertex>\nvLook=vec3(look.y*smoothstep(.35,1.7,-mvPosition.z),look.z,look.w);'); // right in front of the lens they thin out
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vLook;')
      .replace('#include <map_particle_fragment>','vec4 puff=texture2D(map,(gl_PointCoord+vec2(mod(vLook.z,2.),floor(vLook.z/2.)))*.5);diffuseColor*=vec4(mix(vec3(.80,.87,.97),vec3(1.),vLook.y)*puff.rgb,puff.a*vLook.x);');
  };
  const cloud=new THREE.Points(g,m);cloud.frustumCulled=false;cloud.renderOrder=3;scene.add(cloud);let n=0;
  const CHIP_DRAG=.85;
  const put=(x,y,z,vx,vy,vz,size,grow,life,thick,drag=2.3,chip=false)=>{n=(n+1)%P;pos[n*3]=x;pos[n*3+1]=y;pos[n*3+2]=z;look[n*4]=size;look[n*4+1]=0;look[n*4+2]=.55+.45*Math.random();look[n*4+3]=chip?3:Math.random()*3|0;
    const q=v[n];q[0]=vx;q[1]=vy;q[2]=vz;q[3]=q[4]=life;q[5]=grow;q[6]=thick;q[7]=drag;};
  const r=k=>(Math.random()-.5)*2*k;
  let owed=0, loose=0, tipSide=1, distant=0, peerBudget=3;
  return {
    /* The wind under a rotor: loose snow rolls out along the ground in a ring, curls up at the edge and hangs there. `w` is how strong, 0 to 1. */
    blow(x,y,z,a,w){const u=Math.random(), c=Math.cos(a), s=Math.sin(a), out=(5+7*u)*(.4+.6*w);put(x,y+.2,z,c*out-s*2*u,1+5*(1-u)*w,s*out+c*2*u,.5+.6*u,1.7,.9+.9*u,.4+.25*w,1.4);},
    /* What a rider throws up in a 60th of a second. `side` is the outside of the turn (world x,z), `half` how far the trench reaches to each
       side, `burst` a sudden drop into the snow, 0 to 1. Everything comes off the surface at y. */
    ride({x,y,z,vx,vz,v,deep,edge,side,half,burst=0,few=false,wall=0,vy=0,frames=1}){
      const down=Math.min(0,vy), fall=down/(v||1); // on a steep hill what you throw up is falling away down it as fast as you are
      const fast=clamp(v/11), k=deep*(few?.35:1), fx=vx/(v||1), fz=vz/(v||1);
      // Keep other riders' fractional emissions separate from the player's.
      const total=(few?distant:owed)+clamp(frames,0,3)*k*(fast*(.9+4.6*edge)+burst*8+wall*10);
      if(few)distant=total%1;else owed=total%1;
      const amount=few?Math.floor(Math.min(peerBudget,total)):Math.floor(total);
      if(few)peerBudget-=amount;
      for(let count=amount;count>0;count--){
        const turn=Math.random()<edge*1.15, u=Math.random();
        // A fast dense front breaks away from the slow airborne mist. Spend
        // part of the existing particle budget on it, including on landings.
        if((turn||burst>.2)&&Math.random()<.21){
          const fling=(1.8+3.6*u)*(.4+edge)*fast, sign=turn?1:Math.sign(r(1));
          const h=half*sign;
          put(x+side[0]*h,y+.08,z+side[1]*h,
            vx*.74+side[0]*fling*sign,down+1.6+2.6*u+burst,
            vz*.74+side[1]*fling*sign,.14+.14*u,1.35,.38+.27*u,.98,CHIP_DRAG,true);
          continue;
        }
        // Going in to the hips, a wall of it goes up in front of you and you ride through it.
        if(wall&&Math.random()<.8){const a=r(1), f=.5+2*Math.random(), up=.3+.3*u;put(x+fx*f+side[0]*a*.8,y+up+fall*f,z+fz*f+side[1]*a*.8,vx+side[0]*a*.8,down+(1.7+2.6*u)*(.5+.6*wall),vz+side[1]*a*.8,up,1.5,.6+.7*u,.9,1.15);}
        else if(burst&&Math.random()<.6){const a=r(1);put(x+fx*.35+side[0]*a*half,y+.1,z+fz*.35+side[1]*a*half,vx*.75+side[0]*a*2,down+1.8+3.2*u*burst,vz*.75+side[1]*a*2,.3+.3*u,1.7,.55+.5*u,.75);}
        // The wall of snow off the outside of a turn. It leaves low and fast, climbs, and hangs in the air behind you.
        else if(turn){const out=(1.4+2.6*u)*(.5+edge)*(.45+fast), back=Math.random();put(x+side[0]*half*.9-fx*back*.7+r(.12),y+.04,z+side[1]*half*.9-fz*back*.7+r(.12),vx*(.62+.16*r(1))+side[0]*out,down+(1.3+3.5*u*edge)*(.4+.75*fast),vz*(.62+.16*r(1))+side[1]*out,.18+.26*u,1.2+.9*u,.8+.95*u,.82);}
        // Running straight it pours past your shins on both sides and lies down again behind your tails.
        else{const s=Math.random()<.5?-1:1;put(x+side[0]*s*half*.85+fx*.25+r(.08),y+.02,z+side[1]*s*half*.85+fz*.25+r(.08),vx*.6+side[0]*s*(.5+u),down+.5+.9*u*fast,vz*.6+side[1]*s*(.5+u),.16+.2*u,.85,.45+.5*u,.5);}
      }
    },
    /* Where the tips of the skis or the nose of the board break the surface, a little snow curls off them and drifts back past you. `k` is how much, 0 to 1. */
    tips({x,y,z,vx,vz,down=0,half,k,board=false}){
      const speed=Math.hypot(vx,vz);
      if(speed<.1||k<=0)return;
      loose+=k*1.3;
      for(;loose>=1;loose--){
        const u=Math.random(), side=board?r(1):(tipSide*=-1);
        const dx=vz/speed,dz=-vx/speed, offset=half*side, push=side*(.48+u*k);
        const chips=Math.random()<.28;
        put(x+dx*offset,y+.04,z+dz*offset,vx*(.72+.12*u)+dx*push,
          down+.48+1.12*u*k,vz*(.72+.12*u)+dz*push,
          (board?.16:.105)+.09*u,.86,.32+.34*u,chips?.92:.53,chips?CHIP_DRAG:2.3,chips);
      }
    },
    step(dt){
      // Limit the entire crowd to 150 puffs per second, even in a tight pack.
      peerBudget=Math.min(6,peerBudget+150*dt);
      for(let i=0;i<P;i++){const q=v[i];if(q[3]<=0)continue;q[3]=Math.max(0,q[3]-dt);const drag=Math.exp(-q[7]*dt);q[0]*=drag;q[2]*=drag;q[1]=q[1]*Math.exp(-Math.min(1.7,q[7])*dt)-(look[i*4+3]===3?9.81:2.6)*dt;
        const age=1-q[3]/q[4];look[i*4]+=q[5]*dt*(1.25-age);look[i*4+1]=q[6]*Math.min(1,age*9)*(1-age)**1.25;
        pos[i*3]+=q[0]*dt;pos[i*3+1]+=q[1]*dt;pos[i*3+2]+=q[2]*dt;if(q[3]<=0)pos[i*3+1]=-99;}
      g.attributes.position.needsUpdate=g.attributes.look.needsUpdate=true;
    },
    clear(){for(const q of v)q[3]=0;pos.fill(-99);look.fill(0);owed=loose=distant=0;tipSide=1;peerBudget=3;g.attributes.position.needsUpdate=g.attributes.look.needsUpdate=true;}, colour(c){m.color.set(c);}, points:cloud
  };
}
