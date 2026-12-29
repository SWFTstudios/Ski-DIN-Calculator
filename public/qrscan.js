/* Scanning the code on the big screen from inside the game, so a game opened from the Home Screen stays there. The phone's own camera
   app can only open a link in the browser. Used by the menu (phone.js) and the controller page (pad.js), and only loaded when somebody wants the camera. */
const SIDE=560, EVERY=140; // the picture that is searched, in pixels, and how often, in milliseconds
export const can=()=>!!globalThis.navigator?.mediaDevices?.getUserMedia;
// What a scanned code says: {code}, or {why} in words. `here` is this game's own address, since a code only works on the game that made it.
export function read(text,here,tidy,good){
  let u;try{u=new URL(text);}catch{return {why:'That isn’t a code from the game.'};}
  const c=tidy(u.hash.slice(1));if(!/^\/pad(\.html)?$/.test(u.pathname)||!good(c))return {why:'That isn’t a code from the game.'};
  return u.host===here?{code:c}:{why:'That code is from another version of the game. Open the same one on both.'};
}
async function reader(){
  try{if(globalThis.BarcodeDetector&&(await BarcodeDetector.getSupportedFormats()).includes('qr_code')){const d=new BarcodeDetector({formats:['qr_code']});return async c=>(await d.detect(c))[0]?.rawValue||'';}}catch{}
  const {decodeQR}=await import('./qrread.js');
  return async c=>{try{return decodeQR(c.getContext('2d').getImageData(0,0,c.width,c.height));}catch{return '';}}; // it throws when there is nothing to read
}
/* Puts the camera in `el`. `found(code)` once, `shut()` when they had enough. Gives back a way to stop. The camera is off again whenever `el` is gone
   or the phone is locked. */
export function scan(el,{tidy,good,found,shut}){
  let stream=null, done=false, timer=0;
  el.classList.add('qrScan');el.innerHTML='<div class="qrView"><video playsinline muted autoplay></video><i></i></div><p role="status">Point the camera at the code on the big screen.</p><button type="button">Close camera</button>';
  const video=el.querySelector('video'), say=el.querySelector('p'), put=t=>{if(say.textContent!==t)say.textContent=t;};
  const stop=()=>{if(done)return;done=true;clearTimeout(timer);stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;document.removeEventListener('visibilitychange',away);removeEventListener('pagehide',stop);el.classList.remove('qrScan');el.replaceChildren();};
  const quit=()=>{stop();shut?.();}, away=()=>{if(document.hidden)quit();};
  el.querySelector('button').onclick=quit;document.addEventListener('visibilitychange',away);addEventListener('pagehide',stop);
  const fail=e=>{el.querySelector('.qrView').hidden=true;put(e?.name==='NotAllowedError'?'The camera is off for this app. Allow it in your phone’s settings, or type the code.':e?.name==='NotFoundError'?'There is no camera here. Type the code instead.':'The camera didn’t start. Type the code instead.');};
  (async()=>{
    try{
      const s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'environment',width:{ideal:1280},height:{ideal:1280}}});
      if(done){s.getTracks().forEach(t=>t.stop());return;}stream=s;video.srcObject=s;await video.play().catch(()=>{});
      const look=await reader(), c=document.createElement('canvas'), g=c.getContext('2d',{willReadFrequently:true});c.width=c.height=SIDE;
      const step=async()=>{
        if(done)return;if(!el.isConnected)return stop();const w=video.videoWidth, h=video.videoHeight, n=Math.min(w,h);
        // Only the square you see.
        if(n){g.drawImage(video,(w-n)/2,(h-n)/2,n,n,0,0,SIDE,SIDE);const text=await look(c).catch(()=>'');if(done)return;if(text){const r=read(text,location.host,tidy,good);if(r.code){navigator.vibrate?.(20);stop();found(r.code);return;}put(r.why);}}
        timer=setTimeout(step,EVERY);
      };step();
    }catch(e){if(!done){stream?.getTracks().forEach(t=>t.stop());stream=null;fail(e);}}
  })();
  return stop;
}
