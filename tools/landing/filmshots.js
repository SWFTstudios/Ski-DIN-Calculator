// node shots.js <shot> <n> <w> <h> <part>/<parts>
const [,,k,n,w,h,part]=process.argv,[p,q]=part.split('/').map(Number);
const mix=(a,b,u)=>a+(b-a)*u,S={ // cam at the start and at the end
 follow:{run:'laps',a:{az:8,el:8,r:6.5,fov:52,up:1},b:{az:-22,el:5,r:5,fov:52,up:.9}},
 long:{run:'laps',a:{az:158,el:5,r:42,fov:11,up:.8},b:{az:166,el:4,r:34,fov:11,up:.8}},
 vhs:{run:'laps',look:'vhs',words:1,a:{az:128,el:-2,r:9,fov:40,up:1},b:{az:74,el:-1,r:6.5,fov:40,up:1}},
 fisheye:{run:'laps',look:'fisheye',a:{az:-150,el:-8,r:4.2,fov:78,up:.8},b:{az:-60,el:-4,r:2.3,fov:78,up:.9}},
 super8:{run:'laps',look:'super8',words:1,a:{az:-172,el:6,r:15,fov:34,up:1},b:{az:-160,el:3,r:8,fov:34,up:1}},
 night:{run:'rukapark',look:'night',words:1,a:{az:-60,el:3,r:8,fov:46,up:1},b:{az:-130,el:1,r:5,fov:46,up:1}}}[k];
const [t0,t1]=S.run==='laps'?[12.45,14.75]:[13.35,15.65],frames=[];
for(let i=0;i<+n;i++){if(i%q!==p)continue;const u=i/(n-1),cam={low:.6};for(const c of ['az','el','r','fov','up'])cam[c]=mix(S.a[c],S.b[c],u);frames.push({n:k+String(i).padStart(3,'0'),t:mix(t0,t1,u),grade:'film',look:S.look,words:S.words,lt:4+i/20,cam});}
console.log(JSON.stringify({run:S.run,w:+w,h:+h,quality:6,frames}));
