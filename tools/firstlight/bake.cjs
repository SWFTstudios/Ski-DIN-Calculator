// Run from repository root with @napi-rs/canvas available.
const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('node:fs');
const out='tools/firstlight/',ink='#101c32',paper='#ede8d9',sun='#ff542e',blue='#3068d6';
const ctx=(w,h)=>createCanvas(w,h).getContext('2d');
function save(g,name){
  for(let q=75;q>=35;q-=4){
    const b=g.canvas.toBuffer('image/webp',q);
    if(b.length<(name.endsWith("firstlight")?235000:210000)){fs.writeFileSync(name+'.webp',b);return}
  }
  throw Error(name);
}
function rect(g,c,...a){g.fillStyle=c;g.fillRect(...a)}
function disc(g,c,x,y,r){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
function lines(g,w,h,c){
  g.strokeStyle=c;g.lineWidth=1.6;
  for(let i=-12;i<58;i+=3){
    g.beginPath();
    for(let x=0;x<=w;x+=2){
      let a=x/w*2*Math.PI;
      g.lineTo(x,h*(i/45+.09*Math.sin(2*a+i*.064)+.046*Math.cos(3*a-i*.095)+.015*Math.cos(7*a+i*.18)));
    }
    g.stroke();
  }
}
(async()=>{
 const [sky,bird,fir,prints]=await Promise.all(['dawn','raven','fir','prints'].map(n=>loadImage(n==='prints'?'public/kiosk.webp':out+'source/'+n+'.png')));
 const logo=(g,x,y,w,dark=false)=>g.drawImage(prints,dark?54:1590,dark?2410:2154,148,60,x,y,w,w*60/148);
 const designs=['corvid','daybreak','timber'],grounds=[paper,ink,blue];
 const proof=ctx(1500,1170);
 rect(proof,ink,0,0,1500,1170);proof.drawImage(sky,0,0,1500,500);
 logo(proof,46,32,180);proof.font='bold 33px Helvetica';proof.fillStyle=paper;proof.fillText('FIRST LIGHT',1200,83);
 for(const [i,id] of designs.entries())for(const w of [384,256]){
   const sheet=ctx(w*2.5,2048);
   for(let b=0;b<2;b++){
     const g=ctx(w,2048),color=b?[sun,paper,ink][i]:grounds[i];
     rect(g,color,0,0,w,2048);
     const a=ctx(w,2048);
     if(i===0){
       disc(a,b?paper:sun,w*.48,410,w*.46);
       a.drawImage(bird,-w*.24,114,w*1.46,w*2.19);
       for(let k=0;k<12;k++)rect(a,ink,w*.12,1200+k*29,w*.76,2+k*1.8);
       a.save();a.translate(w,2048);a.rotate(Math.PI);a.drawImage(bird,-w*.15,-180,w*1.3,1.95*w);a.restore();
     }else if(i===1){
       a.drawImage(sky,1450-w*.5,0,w,724,0,0,w,724);
       let fade=a.createLinearGradient(0,560,0,725);fade.addColorStop(0,color+'00');fade.addColorStop(1,color);
       rect(a,fade,0,560,w,166);
       for(let k=0;k<8;k++)rect(a,sun,w*.48+k*4,730,1,605);
       a.save();a.translate(w,2048);a.rotate(Math.PI);a.drawImage(sky,1090,120,w,580,0,0,w,580);a.restore();
       rect(a,sun,0,1458,w,10);
     }else{
       lines(a,w,2048,b?blue:'#78a7ff');disc(a,sun,w*.5,345,w*.43);
       a.drawImage(fir,-w*.18,134,w*1.35,w*4.05);
       a.drawImage(fir,w*.3,1070,w*1.05,w*3.15);
       a.drawImage(fir,-w*.15,1280,w,w*3);
     }
     if(b){
       a.save();a.translate(w*.5,1024);a.rotate(Math.PI/2);
       rect(a,ink,-440,-w*.5,880,w);logo(a,-w*1.02,-w*.415,w*2.04);a.restore();
     }else{
       for(let x of (w===256?[64,192]:[192])){
         disc(a,ink,x,1030,52);logo(a,x-42,1013,84);
         rect(a,sun,x-2,1099,4,64);
       }
     }
     g.drawImage(a.canvas,0,0);sheet.drawImage(g.canvas,b*w,0);
     const mask=ctx(w,2048);rect(mask,'white',0,0,w,2048);mask.globalCompositeOperation='destination-out';mask.drawImage(a.canvas,0,0);
     rect(sheet,'black',2*w,b*1024,w/2,1024);sheet.drawImage(mask.canvas,2*w,b*1024,w/2,1024);
     if(w===384){
       proof.save();proof.translate(54,521+206*i+b*93+83);proof.rotate(-Math.PI/2);proof.drawImage(g.canvas,0,0,83,455);proof.restore();
     }
   }
   save(sheet,'public/art/'+id+(w===384?'-board':'-ski'));
 }
 const park=ctx(2048,2048);
 for(let i=0;i<8;i++){
   const h=i<4?256:96,y=i<4?i*256:1024+(i-4)*96,j=i%4;
   park.save();park.translate(0,y);park.beginPath();park.rect(0,0,2048,h);park.clip();
   rect(park,[blue,ink,sun,paper][j],0,0,2048,h);
   if(j===0||j===3)lines(park,2048,h,j?'#b7c4d1':'#679bff');
   for(let k=0;k<2;k++){
     let x=512+1024*k;
     logo(park,x-h*1.04,h*.08,h*2.08,j===3);
     if(j===1||j===3){disc(park,sun,x-350,h*.5,h*.42);park.drawImage(bird,x-350-h*.58,-h*.38,h*1.16,h*1.74)}
     else for(let m=0;m<4;m++){park.save();park.translate(x-410+m*36,0);park.transform(1,0,-.35,1,0,0);rect(park,paper,0,0,16,h);park.restore()}
   }
   park.restore();
 }
 for(let i=0;i<6;i++){
   park.save();park.translate(i*256,1408);park.beginPath();park.rect(0,0,256,640);park.clip();
   rect(park,[sun,ink,blue,paper,ink,blue][i],0,0,256,640);
   if(i%2){disc(park,sun,128,240,110);park.drawImage(i===5?fir:bird,0,32,256,i===5?730:384);logo(park,20,480,216,i===3)}
   else{lines(park,256,640,'#ffffff55');park.translate(128,320);park.rotate(-Math.PI/2);logo(park,-248,-100,496)}
   park.restore();
 }
 save(park,'public/art/firstlight');
 proof.drawImage(park.canvas,548,521,594,594);
 const shirt=ctx(2048,256);
 for(let i=0;i<4;i++){
   const x=i*512;
   logo( shirt,x+157,20,70,i===1);
   disc(shirt,i===2?blue:sun,x+384,110,90);
   shirt.drawImage(i===2?fir:bird,x+314,3,140,210);
   logo(shirt,x+321,201,126,i===1);
   rect(proof,[ink,paper,'#342e30',blue][i],1172,521+i*150,300,144);
   proof.drawImage(shirt.canvas,x,0,512,256,1172,521+i*150,296,144);
 }
 save(shirt,'public/art/lightprints');fs.writeFileSync('docs/first-light.jpg',proof.canvas.toBuffer('image/jpeg',92));
})();
