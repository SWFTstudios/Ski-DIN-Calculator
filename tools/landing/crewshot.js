// node crewshot.js <n> <w> <h> <part>/<parts> : four friends coming down the hill, for the landing page's crew film
const [,,n,w,h,part]=process.argv,[p,q]=part.split('/').map(Number),frames=[];
for(let i=0;i<+n;i++){if(i%q!==p)continue;const u=i/(n-1);frames.push({n:'c'+String(i).padStart(3,'0'),t:3+2.5*u,grade:'film',cam:{az:198-34*u,el:4,r:8.4-1.6*u,fov:48,up:1.1,dx:2.2,low:.6}});}
console.log(JSON.stringify({run:'laps',w:+w,h:+h,quality:6,friends:[{"kit": "staten", "ds": -3, "x": -2.6, "board": true, "pace": 15}, {"kit": "retro", "ds": -5, "x": 2.2, "pace": 15}, {"kit": "cream", "ds": -8, "x": -0.5, "pace": 15}],v:10,pace:13,bag:[],start:30,ride:12,frames}));
