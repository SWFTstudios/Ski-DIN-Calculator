/* Your marker: a spot on the hill you can come back to with one press, at the speed you had there, to try a trick again.
   It remembers the last moment you were riding on snow, so setting it in the air, on a rail or after a fall gives you the run-in, not the crash.
   No graphics in here. world.js puts you back and draws the flag. */
const rolling=p=>p.surface==='snow'&&!p.rail&&!p.foot&&!p.fix&&!p.pipe&&!p.done&&!p.slip&&!p.tumble&&!p.sim&&!p.lost&&!(p.down>0)&&!(p.seat>0)&&!(p.prone>0);
export function makeMarker(){
  let last=null, at=null;
  return {
    // Once a frame. `run` is the trail you are on and `course` its ground.
    watch(p,run,course){if(rolling(p))last={run,course,s:p.s,x:p.x,v:p.v,base:p.base,turn:p.turn,switched:Math.cos(p.heading)<0,time:p.time,points:p.points,stats:{...p.stats}};},
    // Where the marker would go now. A long press asks this as it starts.
    here:()=>last,
    set(spot=last){at=spot;return !!at;},
    // A new run starts with nothing to mark, and going to another mountain takes the marker away.
    fresh(){last=null;}, clear(){at=last=null;},
    get at(){return at;}
  };
}
// Put a newly made rider back at the marker. Time and points go back too, so tries don't add up.
export function rewind(p,at,course){
  Object.assign(p,{base:at.base,v:at.v,turn:at.turn,going:at.v>.1,heading:at.switched?Math.PI:0,time:at.time,points:at.points,stats:{...at.stats},startLine:'Marker'});
  p.yaw=p.heading+p.turn;course.at?.(p);
  // Follow the slope under the skis from the first moment, whichever way they point, or the start looks like a takeoff.
  const way=(p.base||0)+p.turn;p.y=course.height(p.s,p.x);
  p.grade=(p.y-course.height(p.s-.15*Math.cos(way),p.x-.15*Math.sin(way)))/.15;p.vy=p.v*p.grade/Math.hypot(1,p.grade);p.lie=-Math.atan(p.grade);
}
