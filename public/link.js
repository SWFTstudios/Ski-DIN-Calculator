/* A phone as a controller. What its two thumbs are doing goes to the big screen as twelve bytes, over and over, so a lost one never matters.
   Both sides load this file. It starts through the game's server (src/room.js) and moves to a direct line between the two when they are on
   the same wifi, which is quicker. No DOM in here. */
const LINK=(()=>{
  const SIZE=12, byte=v=>Math.round(Math.max(-1,Math.min(1,v||0))*127);
  // tx, ty: how far a finger has slid on the camera pad altogether, in pixels; turn, is it down. A total, so a lost packet costs nothing.
  // s: x, y the steering thumb; hx, hy the pop thumb; held, is it down; taps, how often it has come down; lost, the phone took the touch away
  /* point: the phone is a trackpad now, and the same twelve bytes mean something else. mx, my: how far the cursor has moved altogether; sx, sy: how far two
     fingers have scrolled; clicks, how often it was pressed; held, is it down. */
  const total=v=>Math.round((v||0)*4)<<16>>16, wrap=v=>(v*4<<16>>16)/4;
  function pack(n,s){
    const a=new DataView(new ArrayBuffer(SIZE));
    a.setUint16(0,n&65535);
    if(s.point){a.setInt16(2,total(s.sx));a.setInt16(4,total(s.sy));a.setUint8(6,s.clicks&255);a.setUint8(7,8|(s.press?1:0));a.setInt16(8,total(s.mx));a.setInt16(10,total(s.my));return a.buffer;}
    a.setInt8(2,byte(s.x));a.setInt8(3,byte(s.y));a.setInt8(4,byte(s.hx));a.setInt8(5,byte(s.hy));
    a.setUint8(6,s.taps&255);a.setUint8(7,(s.held?1:0)|(s.lost?2:0)|(s.turn?4:0));
    a.setInt16(8,total(s.tx));a.setInt16(10,total(s.ty));
    return a.buffer;
  }
  function open(b){
    if(!(b instanceof ArrayBuffer)||b.byteLength!==SIZE)return null;
    const a=new DataView(b), at=i=>Math.max(-1,a.getInt8(i)/127), f=a.getUint8(7);
    if(f&8)return {n:a.getUint16(0),point:true,sx:a.getInt16(2)/4,sy:a.getInt16(4)/4,clicks:a.getUint8(6),held:!!(f&1),mx:a.getInt16(8)/4,my:a.getInt16(10)/4};
    return {n:a.getUint16(0),x:at(2),y:at(3),hx:at(4),hy:at(5),taps:a.getUint8(6),held:!!(f&1),lost:!!(f&2),turn:!!(f&4),tx:a.getInt16(8)/4,ty:a.getInt16(10)/4};
  }
  /* Turns those into the calls a touch pad makes. `act` is one rider's hands. Taps are counted, so a quick one that came and went between two frames still pops. */
  const QUIET=1.5; // seconds without a word before the thumbs count as lifted
  function hands(act){
    let now=null, done=0, held=false, hx=0, hy=0, age=0, gone=true;
    const lift=()=>{if(held){act.release();held=false;}};
    return {
      hear(s){if(!s)return;const ahead=now?s.n-now.n&65535:1;if(!ahead||ahead>32767)return;if(!now)done=s.held?s.taps-1&255:s.taps;now=s;age=0;gone=false;},
      // The phone started over, or left.
      forget(){now=null;gone=true;held=false;act.cancel();},
      get quiet(){return gone;},
      step(dt){
        if(!now||gone)return;
        if((age+=dt)>QUIET){gone=true;held=false;done=now.taps;act.cancel();return;}
        act.drive(-now.x,now.y);
        let n=now.taps-done&255;done=now.taps;if(n>6)n=1;
        for(let i=0;i<n;i++){
          lift();const last=i===n-1&&now.held;
          hx=last?now.hx:0;hy=last?now.hy:0;act.thumb(hx,hy);held=true;if(!last)lift();
        }
        if(n||!held)return;
        if(!now.held){if(now.lost){act.cancel();held=false;}else lift();}
        else if(now.hx!==hx||now.hy!==hy)act.thumb(hx=now.hx,hy=now.hy);
      }
    };
  }
  /* The camera pad. `turn(dx, dy, held)` gets how far the finger slid, in pixels, spread over a few frames so the view glides between packets. */
  // A finger put down and kept still is a look back, for as long as it stays: `back(on)`.
  const STILL=.3, MOVED=8;
  function swipes(turn,back=()=>{}){
    let last=null, x=0, y=0, held=false, told=false, age=0, down=0, slid=0, looking=false;const look=on=>{if(on!==looking)back(looking=on);};
    return {
      hear(s){
        if(!s)return;
        if(last){const ahead=s.n-last.n&65535;if(!ahead||ahead>32767)return;const dx=wrap(s.tx-last.tx), dy=wrap(s.ty-last.ty);if(Math.abs(dx)<3000&&Math.abs(dy)<3000&&!looking){x+=dx;y+=dy;slid+=Math.hypot(dx,dy);}}
        if(s.turn&&!held)down=slid=0;
        last=s;held=s.turn;age=0;
      },
      forget(){last=null;x=y=0;held=false;look(false);if(told){told=false;turn(0,0,false);}},
      step(dt){
        if(held&&(age+=dt)>QUIET)held=false;
        if(!held)look(false);else if((down+=dt)>STILL&&slid<MOVED)look(true);
        if(!x&&!y&&held===told)return;
        const k=Math.abs(x)+Math.abs(y)<.5?1:1-Math.exp(-dt*35), dx=x*k, dy=y*k;x-=dx;y-=dy;told=held;turn(dx,dy,held);
      }
    };
  }
  /* The trackpad. Clicks are counted like pops, so a quick one is never lost, and one that went missing is made up for by the next packet. */
  function mouse(act){
    let last=null, down=false, at=0;const lift=()=>{if(down){down=false;act.up();}};
    return {
      hear(s){
        if(!s?.point)return;if(last){const ahead=s.n-last.n&65535;if(!ahead||ahead>32767)return;}
        const was=last||{...s,clicks:s.held?s.clicks-1:s.clicks}, mx=wrap(s.mx-was.mx), my=wrap(s.my-was.my), sx=wrap(s.sx-was.sx), sy=wrap(s.sy-was.sy);last=s;at=performance.now();
        if((mx||my)&&Math.hypot(mx,my)<3000)act.move(mx,my);if((sx||sy)&&Math.hypot(sx,sy)<3000)act.scroll(sx,sy);
        let n=s.clicks-was.clicks&255;if(n>6)n=1;
        for(let i=0;i<n;i++){lift();down=true;act.down();if(i<n-1||!s.held)lift();}
        if(!n&&!s.held)lift();
      },
      // A phone that went silent isn't holding anything.
      step(){if(down&&performance.now()-at>QUIET*1000)lift();},
      forget(){last=null;lift();}
    };
  }
  /* Rubbing: back and forth at least `strokes` times without a pause. `done` is called once for each rub. Feed it the slide and the time in ms. */
  function rub(done,strokes=3,far=16){
    let way=0, run=0, count=0, at=-1e9, last=-1e9;
    return (dx,now)=>{
      if(!dx)return;if(now-at>700)count=0;if(now-last>300)way=0;last=now;
      const to=Math.sign(dx);if(to!==way){way=to;run=0;}
      const before=run;run+=Math.abs(dx);if(before<far&&run>=far){at=now;if(++count>=strokes){count=0;done();}}
    };
  }
  /* The direct line. The phone calls, the screen answers, and each sends one note through the server. No outside server is asked for an address,
     so it only ever connects on the same network. If it can't, everything keeps going the long way round. */
  const can=()=>typeof RTCPeerConnection!=='undefined';
  const ready=pc=>new Promise(ok=>{if(pc.iceGatheringState==='complete')return ok();const t=setTimeout(ok,1500);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);ok();}});});
  async function call(send,hear){ // on the phone
    const pc=new RTCPeerConnection({iceServers:[]}), line=pc.createDataChannel('pads',{ordered:false,maxRetransmits:0});
    line.onmessage=m=>{try{hear?.(JSON.parse(m.data));}catch{}};
    await pc.setLocalDescription(await pc.createOffer());await ready(pc);send({rtc:pc.localDescription.sdp});
    return {get open(){return line.readyState==='open';},send:b=>{if(line.readyState==='open'&&line.bufferedAmount<2000)line.send(b);},
      answer:sdp=>pc.setRemoteDescription({type:'answer',sdp}).catch(()=>{}),close:()=>pc.close()};
  }
  async function answer(sdp,send,hear){ // on the screen
    const pc=new RTCPeerConnection({iceServers:[]});let back=null;
    pc.ondatachannel=e=>{back=e.channel;e.channel.binaryType='arraybuffer';e.channel.onmessage=m=>hear(m.data);};
    await pc.setRemoteDescription({type:'offer',sdp});await pc.setLocalDescription(await pc.createAnswer());await ready(pc);send({rtc:pc.localDescription.sdp});
    // Says something back to the phone. False when the line is not open, so it can go through the server instead.
    return {tell:d=>{if(back?.readyState!=='open')return false;if(back.bufferedAmount<2000)back.send(JSON.stringify(d));return true;},close:()=>pc.close()};
  }
  const tidy=c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6), good=c=>/^[A-HJKMNP-Z2-9]{6}$/.test(c);
  const key=()=>[...crypto.getRandomValues(new Uint8Array(12))].map(b=>b.toString(16).padStart(2,'0')).join('');
  /* A line to the server that puts itself back together. `on.word(m)`, `on.move(buffer)`, `on.state(name)`: joining, in, lost, or over with a reason. */
  function wire(code,hello,on){
    const FULL=4003, GONE=4004, MOVED=4005;let ws=null, tries=0, retry=0, heard=0, over=false;
    const say=m=>{if(ws?.readyState===1&&ws.bufferedAmount<20000)ws.send(m instanceof ArrayBuffer?m:JSON.stringify(m));};
    function end(why){over=true;clearInterval(beat);clearTimeout(retry);const s=ws;ws=null;s?.close(1000);if(why)on.state('over',why);}
    function join(){
      clearTimeout(retry);if(over)return;on.state(tries?'lost':'joining');
      const s=ws=new WebSocket(`${location.protocol==='http:'?'ws':'wss'}://${location.host}/api/room/${code}`);s.binaryType='arraybuffer';heard=performance.now();
      s.onopen=()=>{if(s!==ws)return;tries=0;say(hello());on.state('in');};
      s.onmessage=e=>{if(s!==ws)return;heard=performance.now();if(e.data==='pong')return;if(typeof e.data!=='string')return on.move?.(e.data);let m;try{m=JSON.parse(e.data);}catch{return;}if(m&&typeof m==='object')on.word(m);};
      s.onclose=e=>{if(s!==ws)return;ws=null;if(e.code===FULL||e.code===GONE||e.code===MOVED)return end(e.code===FULL?'full':e.code===GONE?'gone':'moved');on.state('lost');retry=setTimeout(join,Math.min(8000,400*1.7**tries++));};
    }
    let n=0;const beat=setInterval(()=>{
      if(!ws)return;if(performance.now()-heard>12000){const s=ws;ws=null;s.close();tries||=1;return join();}
      if(ws.readyState===1){ws.send('ping');if(++n%3===0)say({t:'here'});} // the server drops anyone silent for 45 seconds, and pings don't count
    },4000);
    const wake=()=>{if(!document.hidden&&!over&&(!ws||performance.now()-heard>9000)){const s=ws;ws=null;s?.close();join();}};
    document.addEventListener('visibilitychange',wake);
    join();
    return {say,close(){document.removeEventListener('visibilitychange',wake);end();}};
  }
  // This screen's own code, the same one until it runs out, so a reload or a change of mode needs no new scan. Throws the status when there is none to be had.
  const SAVED='laps-screen';
  const forget=()=>{try{sessionStorage.removeItem(SAVED);}catch{}};
  async function room(){
    let s=null;try{s=JSON.parse(sessionStorage.getItem(SAVED));}catch{}
    if(s&&good(s.code)&&s.key)return s;
    const r=await fetch('/api/room',{method:'POST'});if(!r.ok)throw r.status;
    s={code:(await r.json()).code,key:key()};try{sessionStorage.setItem(SAVED,JSON.stringify(s));}catch{}return s;
  }
  return {SIZE,pack,open,hands,swipes,mouse,rub,can,call,answer,tidy,good,key,wire,room,forget};
})();
if(typeof module!=='undefined')module.exports={LINK};
