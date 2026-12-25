// Side-view digitizing. Only normalized motion parameters survive the session.
// Timing estimated from the reference at 16.75, 16.95 and 17.35 seconds.
// The amplitudes are rig tuning, not measured joint forces.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
export const standard={peak:.2,end:.60,depth:.38,fold:.19};
// Footage of real jumps: up again about half a second after a small landing, nearly 0.9 s after a big one.
export const recovery=force=>.5+.35*clamp(force/1.25,0,1);
export function valid(x){
  return x&&x.peak>=.055&&x.peak<=.6&&x.end>=x.peak+.06&&x.end<=1.8&&
    x.depth>=.15&&x.depth<=.55&&x.fold>=-.12&&x.fold<=.38&&
    Object.keys(standard).every(k=>Number.isFinite(x[k]));
}
export function measure(points){
  const [ankle,knee,hip,shoulder]=points;
  const angle=(a,b)=>Math.atan2(a.x-b.x,b.y-a.y);
  const length=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  if(points.length!==4||points.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y))||
    Math.min(length(ankle,knee),length(knee,hip),length(hip,shoulder))<4||hip.y>=ankle.y||shoulder.y>=hip.y)
    throw Error('Mark one visible leg and the shoulder above it.');
  const delta=angle(knee,ankle)-angle(hip,knee);
  return {bend:Math.acos(clamp(Math.cos(delta),-1,1)),lean:Math.abs(angle(shoulder,hip))};
}
export function calibrate([a,b,c]){
  const peak=b.t-a.t,end=c.t-a.t;
  if(b.bend<=Math.max(a.bend,c.bend)+.04)throw Error('The middle frame needs a deeper knee bend. Try again from the side.');
  const profile={peak,end,depth:clamp((b.bend-a.bend)*.56,.15,.55),
    fold:clamp(b.lean-(a.lean+c.lean)/2,-.12,.38)};
  if(!valid(profile))throw Error('Pick compression 0.06–0.60 s after contact and recovery within 1.8 s.');
  return profile;
}
// Run during simulation. The tape records the resulting values, so changing
// a local capture cannot change an old take or a different rider.
export function moveBody(p,dt){
  const air=p.surface==='air', on=p.rail, quiet=p.foot||p.fix||p.down>0;
  const approach=air&&!p.float?ease((.26-p.left)/.22)*ease(p.airTime/.15):0;
  const k=1-Math.exp(-dt*13);
  const balance=quiet?0:on?clamp(p.tip*.55+p.tipV*.19,-1,1):
    air?clamp(p.spin*.075,-.75,.75)*(1-approach):clamp(p.rate*.22-p.edge*.56,-.65,.65);
  // Run at the physics clock. Record the whole chain so cuts, remote
  // playback and slow motion see the same weight transfer.
  const relax=(from,to,hz)=>from+(to-from)*(1-Math.exp(-hz*dt));
  const across=Math.sin(p.yaw);
  const load=quiet||air?0:on?
    (p.board?Math.cos(p.yaw)*(p.goofy?-1:1):-across)*.52:
    p.edge*Math.cos(p.yaw-p.turn);
  p.hipLoad=relax(p.hipLoad||0,load,air?14:12);
  p.chestLoad=relax(p.chestLoad||0,p.hipLoad,air?12:7);
  p.armTrail=relax(p.armTrail||0,p.chestLoad,6);
  p.railSettle=relax(p.railSettle||0,on&&!quiet?1:0,on?16:18);
  p.flight=relax(p.flight||0,air&&!quiet?ease(p.airTime/.24)*ease(p.left/.24):0,19);
  p.balanceArm+=(balance-p.balanceArm)*k;
  p.prepare+=(approach-p.prepare)*k;
  if(air||quiet){p.touchAge=2;p.absorb=p.fold=0;return;}
  p.touchAge=Math.min(2,p.touchAge+dt);
  const c=p.capture||standard,t=p.touchAge;
  const strength=p.touchForce*(on ? .58 : 1), end=p.capture?c.end:recovery(strength); // your own marked timing is kept as it is
  const wave=(u)=>u<c.peak?ease(u/c.peak):1-ease((u-c.peak)/(end-c.peak));
  p.absorb=wave(t)*strength*c.depth;
  p.fold=wave(t-.045)*strength*c.fold;
}
export function applyBody(p,pose){
  const freedom=1-Math.max(0,...Object.values(p.holds));
  const reach=p.prepare*freedom;
  pose.lean+=p.fold+.08*reach;
  pose.arms+=.15*reach+.18*p.absorb;
  pose.swing-=.38*p.absorb;
  pose.balance=p.balanceArm*freedom;
  pose.twist+=.18*pose.balance;
  if(!p.board){
    pose.wide+=reach*.25;
    pose.hipX+=.03*pose.balance;
    pose.footZ[0]+=.045*pose.balance;
    pose.footZ[1]-=.045*pose.balance;
  }
}

const key='laps-landing-1';
export function savedMotion(){
  try{const c=JSON.parse(localStorage.getItem(key));if(valid(c))return c;}catch{}
}
export function captureUI(panel,dialog,apply){
  panel.innerHTML=`<summary>Landing motion · <span data-label></span></summary>
    <p>Choose a side view of one landing at normal speed. Mark the same side of the body in three frames. Only the movement settings stay on this device.</p>
    <input type="file" accept="video/*" aria-label="Choose landing video">
    <div data-stage hidden>
      <canvas aria-label="Mark the rider’s joints"></canvas>
      <strong role="status"></strong>
      <input type="range" min="0" step="0.001" value="0" aria-label="Video time">
      <div class="row"><button data-back>−33 ms</button><output></output><button data-forward>+33 ms</button></div>
      <div class="row"><button data-undo>Undo</button><button data-again>Restart</button><button class="main" data-next>Next</button></div>
    </div>
    <p data-info></p><button data-reset>Use default motion</button>`;
  const get=q=>panel.querySelector(q),video=document.createElement('video'),canvas=get('canvas'),ctx=canvas.getContext('2d');
  const slider=get('[type=range]'),stage=get('[data-stage]'),info=get('[data-info]'),next=get('[data-next]');
  const frames=[],points=[],phases=['First contact','Deepest bend','Recovery'],labels=['ankle','knee','hip','shoulder'];
  let url;
  video.muted=true;video.playsInline=true;video.preload='auto';
  function dispose(){video.removeAttribute('src');video.load();if(url)URL.revokeObjectURL(url);url=null;}
  dialog.addEventListener('close',dispose,{once:true});
  function status(c){
    get('[data-label]').textContent=c?'Personal':'Default';
    get('[data-reset]').hidden=!c;
    info.textContent=c?`Personal motion active · peak at ${c.peak.toFixed(2)} s · recovery at ${c.end.toFixed(2)} s`:'';
  }
  status(savedMotion());
  get('[data-reset]').onclick=()=>{try{localStorage.removeItem(key);}catch{}apply(undefined);status();};
  function draw(){
    if(!url||video.readyState<2||video.seeking)return;
    ctx.drawImage(video,0,0,canvas.width,canvas.height);
    ctx.lineWidth=Math.max(3,canvas.width/115);ctx.strokeStyle='#ffd75c';ctx.fillStyle='#101418';
    points.forEach(({x,y},i)=>{
      if(i){ctx.beginPath();ctx.moveTo(points[i-1].x,points[i-1].y);ctx.lineTo(x,y);ctx.stroke();}
      ctx.beginPath();ctx.arc(x,y,ctx.lineWidth*1.6,0,Math.PI*2);ctx.fill();ctx.stroke();
    });
    get('strong').textContent=`${frames.length+1}/3 · ${phases[frames.length]} · ${labels[points.length]?'Tap '+labels[points.length]:'Check markers'}`;
    get('output').textContent=video.currentTime.toFixed(3)+' s';
    next.disabled=points.length!==4;next.textContent=frames.length===2?'Apply':'Next';
  }
  function seek(t){
    points.length=0;next.disabled=true;
    slider.value=String(clamp(t,0,+slider.max));video.currentTime=+slider.value;
  }
  video.onloadedmetadata=()=>{
    if(!Number.isFinite(video.duration)||!video.videoWidth){info.textContent='Choose a playable video file.';return;}
    slider.max=Math.max(0,video.duration-.001);
    const scale=Math.min(1,1280/Math.max(video.videoWidth,video.videoHeight));
    canvas.width=Math.round(video.videoWidth*scale);canvas.height=Math.round(video.videoHeight*scale);
    stage.hidden=false;seek(0);
  };
  video.onloadeddata=video.onseeked=draw;
  video.onerror=()=>{if(url){stage.hidden=true;info.textContent='This video could not be decoded. Try an MP4.';}};
  get('[type=file]').onchange=e=>{
    const file=e.target.files[0];if(!file)return;
    dispose();frames.length=points.length=0;stage.hidden=true;info.textContent='';
    video.src=url=URL.createObjectURL(file);video.load();e.target.value='';
  };
  slider.oninput=()=>seek(+slider.value);
  get('[data-back]').onclick=()=>seek(+slider.value-1/30);
  get('[data-forward]').onclick=()=>seek(+slider.value+1/30);
  canvas.onclick=e=>{
    if(video.seeking||video.readyState<2||points.length>=4)return;
    const r=canvas.getBoundingClientRect();
    points.push({x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height});
    info.textContent='';draw();
  };
  get('[data-again]').onclick=()=>{frames.length=points.length=0;info.textContent='';draw();};
  get('[data-undo]').onclick=()=>{
    if(points.length)points.pop();
    else if(frames.length){seek(frames.pop().t);return;}
    draw();
  };
  next.onclick=()=>{
    if(video.seeking||points.length!==4)return;
    try{
      const f={t:video.currentTime,...measure(points)};
      if(frames.length&&f.t<=frames.at(-1).t)throw Error('Move to a later frame.');
      if(frames.length<2){frames.push(f);seek(f.t+(frames.length===1 ? .2 : .4));return;}
      const c=calibrate([...frames,f]);apply(c);status(c);
      try{localStorage.setItem(key,JSON.stringify(c));}catch{info.textContent='Applied for this session only.';}
      stage.hidden=true;dispose();
    }catch(e){info.textContent=e.message;}
  };
}
