/* The gates of a race on the snow: two flags at each, and a banner over the finish. The start has none: you stand right behind it, so it would fill the view. race.js says where they stand. Nothing here is solid. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
const INK={start:'#c8ff2e',gate:'#ff5a1f',finish:'#ffffff'};
function words(text,back,ink){
  const c=document.createElement('canvas');c.width=1024;c.height=128;const g=c.getContext('2d');g.fillStyle=back;g.fillRect(0,0,1024,128);
  if(back==='#ffffff')for(let i=0;i<64;i++)for(const y of [0,1,6,7]){g.fillStyle=(i+y)%2?'#0b0e0f':'#fff';g.fillRect(i*16,y*16,16,16);}
  g.fillStyle=ink;g.font='italic 900 74px "Barlow Condensed",system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(text,512,68);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
export function makeGates(gates,course){
  const root=new THREE.Group(), stuff=[], keep=o=>(stuff.push(o),o);
  const pole=keep(new THREE.CylinderGeometry(.11,.11,1,8).translate(0,.5,0)), cloth=keep(new THREE.PlaneGeometry(1.7,2.3)), dark=keep(new THREE.MeshStandardMaterial({color:0x15191b,roughness:.6}));
  for(const g of gates){
    const tall=g.kind==='gate'?4.4:9, paint=keep(new THREE.MeshStandardMaterial({color:INK[g.kind],emissive:INK[g.kind],emissiveIntensity:.25,roughness:.8,side:THREE.DoubleSide})), half=g.kind==='gate'?Math.min(g.half,14):Math.min(g.half,18), ends=[];
    for(const k of [-1,1]){
      const s=g.s-k*half*Math.sin(g.way), x=g.x+k*half*Math.cos(g.way), y=course.height(s,x), one=new THREE.Group();
      const stick=new THREE.Mesh(pole,dark), flag=new THREE.Mesh(cloth,paint);stick.scale.y=tall+.6;stick.position.y=-.6;flag.position.set(-k*.95,tall-1.2,0);one.add(stick,flag);one.position.set(course.centre(s)+x,y,s);one.rotation.y=g.way;root.add(one);ends.push([one.position,y+tall]);
    }
    if(g.kind==='finish'){
      const [[a,p],[b,q]]=ends, wide=Math.hypot(a.x-b.x,a.z-b.z), top=(p+q)/2, map=keep(words('FINISH',INK[g.kind],'#0b0e0f')), m=keep(new THREE.MeshBasicMaterial({map})), sheet=keep(new THREE.PlaneGeometry(wide,wide/8));
      for(const turn of [0,Math.PI]){const board=new THREE.Mesh(sheet,m);board.position.set((a.x+b.x)/2,top-wide/16,(a.z+b.z)/2);board.rotation.y=g.way+turn;board.rotation.z=(turn?-1:1)*Math.atan2(q-p,wide);root.add(board);}
    }
  }
  return {root,dispose(){root.removeFromParent();stuff.forEach(o=>o.dispose());}};
}
