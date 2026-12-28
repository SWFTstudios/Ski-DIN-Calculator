// Chapter bounds are distances along the same run as perform() in rider.js.
function studySteps(t,goofy=false){
  const m=t.motion,B=t.sport==='board',k=m.kind,[a,b,c]=t.how,steps=[];
  const add=(lo,hi,title,thought,eyes,body,feet)=>steps.push({lo,hi,title,thought,eyes,body,feet});
  const stance=B?'Keep your shoulders roughly parallel to the board. Let the knees bend in line with the bindings.':'Hands in view, ribs over pelvis. Flex ankles and knees together so your hips stay above the boots.';
  const centre=B?'Feel both bindings under you, with the base flat.':'Feel both soles inside the boots, with light shin contact and parallel skis.';
  const landing=(start,end,sw)=>add(start,end,sw?'Ride away switch':'Absorb the landing',
    sw?'Find the new direction before the snow comes up.':'Let the snow come to you. Stay tall enough to bend.',
    sw?(B?'Look past the new leading shoulder.':'Look back over the open shoulder and keep the runout in sight.'):'Pick an open patch beyond touchdown. Keep scanning as you ride away.',
    'Watch the ankles, knees and hips fold together. The chest stays up as the legs shorten, then the rider returns to a mobile stance.',
    B?'Look for both bindings settling together, then a controlled edge change.':'Both skis match the slope. The pressure builds through both feet as the legs absorb it.');
  if(k==='pipe'){
    const wall=m.side*(B&&goofy?-1:1)>0?'left':'right',switchOut=(m.spin-180)%360!==0;
    add(1,7,'Pick your line','Head for the '+wall+' wall at an angle, with speed you can hold.','Look up the wall to the spot on the lip where you will leave.',stance,centre);
    add(7,11,'Ride up the wall','Stay on flat bases and let the wall turn you upward.','Eyes on the lip, then over your uphill shoulder.','Stand tall against the wall as it steepens. Your body tips with it and stays square to the snow.','Pressure builds through the curve, then fades near the lip.');
    add(11,15.6,'Turn uphill',a,'Look over the uphill shoulder. The pipe goes out of sight, then comes back round.',b,'Airborne. You keep drifting down the pipe while the turn goes the other way.');
    add(15.6,17,'Spot the wall','Find the snow below the lip before your feet get there.','Look at the wall where you will land, not at the flat.','Reach down with the legs and match the angle of the wall.','Watch the bases line up with the wall.');
    landing(17,23,switchOut);
  }else if(k==='rail'){
    const angle=m.in||0,exit=m.out||0,side=m.side*(B&&goofy?-1:1),feature=m.box?'box':'rail';
    const left=angle*(B&&goofy?-1:1)>0,lip=t.id.includes('lip');
    const sign=m.sw?180:0,sw=!!((sign+angle+(m.swap||0)+(m.second||0)+exit)%360);
    const line=side?'The '+feature+' is on your '+(side>0?'left':'right')+'. Approach nearly parallel.':'Follow the middle of the approach toward the '+feature+'.';
    add(1,5.6,'Read the line',line,'Trace the entry, far end and runout. Check for a clear landing before dropping in.',
      m.sw?'Turn the head over the open shoulder. Keep hips centred as the tails lead.':stance,
      'Set speed early. If the line feels wrong, use the bypass before reaching the takeoff.');
    add(5.6,7.9,'Load both legs','Get smaller without sitting back.',
      'See the lip in your lower field of view while looking along the feature.',
      B?'Lower the hips between the bindings without tipping the chest toward the feature.':'Bend your ankles first. As your knees flex, keep the shoulders level and hands ahead of your jacket.',
      centre+' A last-second edge change shifts the whole approach.');
    const crossing=lip?(B?'Rear foot crosses first.':'Tails cross first.'):B?'Lead foot crosses first.':'Tips cross first.';
    const on=9.4+Math.max(0,Math.abs(angle)-90)/150;
    add(7.8,on,angle?'Pop & turn':'Move onto the feature',
      angle?(Math.abs(angle)===90?crossing+' ':'')+'Watch the '+Math.abs(angle)+'° turn '+(left?'left':'right')+' after takeoff.':'Rise evenly and keep the base pointing along the feature.',
      'Move your gaze to the far end. Use peripheral vision to track the near edge.',
      angle?(Math.abs(angle)>90?'In slow motion, follow the head and shoulders through the turn. Notice when the feature comes back into view.':'Extend both legs. Keep the shoulders level as the hips and feet turn beneath them. Throwing one shoulder down pulls the hips sideways.'):stance,
      side?'Watch the whole base lift clear before it moves across. The jump carries the rider along the line as well as sideways.':angle?'Press through both feet together. Watch for daylight beneath the base before the equipment turns.':'Follow the centre of the box. Keep pressure even across both feet.');
    const contact=B?(angle?'The feature runs between the bindings. Keep the base flat without digging in a toe or heel edge.':'Both bindings travel directly along the centre line. Keep the base flat.'):angle? 'The feature runs under both boots. Keep the skis flat and about shoulder width apart. Feel the leading foot as well as the trailing one.':'Keep both ski bases flat on the box, equally supported.';
    const balance=B?'Keep hips above the contact point and soften the knees. Hinging at the waist moves your chest off the line.':'Let the knees soften on contact. Keep your belt buckle over the boots and the leading shoulder from rising.';
    const look='Track the end of the '+feature+'. Looking down between your feet can tip your chest forward.';
    add(on,m.swap?(m.second?10.7:12):on+2.1,'Find the centre',angle?'Land across it, keep moving along it.':'Keep the same line from entry to exit.',look,balance,contact);
    if(!m.swap)add(on+2.1,16.8,'Hold the slide','Quiet hands. Let the feature pass beneath you.',look,
      angle&&!sw&&Math.abs(exit)===90?'Notice how the upper body stays oriented toward the exit while the legs stay across. Save the unwind until the base is clear.':balance,contact);
    if(m.swap)for(const [i,rot] of [m.swap,m.second].entries()){
      if(!rot)continue;
      const from=i?13.75:m.second?10.7:12;
      const before=angle+(i?m.swap:0),front=Math.sin(before*Math.PI/180)*rot<0;
      add(from,i||!m.second?16.8:13.75,i?'Second swap':front?'Front swap':'Blind swap',
        (front?'Tips':'Tails')+' pass through downhill during the '+(rot>0?'left':'right')+' half-turn. Which boot leads now?',
        'Use the end of the rail as a reference before and after the swap.','Pause as the skis leave the rail. Compare the shoulder line to the hips as the legs exchange places.','Notice the gap under both skis. They settle across the feature before the next move.');
    }
    const down=18.6+Math.max(0,Math.abs(exit)-90)/140;
    add(16.7,down,'Clear the end',exit?(m.swap&&Math.sign(m.second||m.swap)!==Math.sign(exit)?'Reverse the last swap. Watch the ':'Watch the ')+Math.abs(exit)+'° exit '+(exit*(B&&goofy?-1:1)>0?'left':'right')+'.':'Ride straight beyond the end.',
      sw?'Find the runout over your shoulder.':'Shift focus from the end of the feature to the landing line.',
      Math.abs(exit)>90?'Compare the direction of the shoulders and the last turn on the rail. Pause when the landing comes into view.':'As the base clears, let the legs follow the upper body into the new direction.',
      'Watch the base leave cleanly. Keep the legs available to absorb the snow.');
    landing(down,23,sw);
  }else if(k==='jump'||k==='drop'){
    const drop=k==='drop',lip=drop?9.4:10,end=drop?17:17.6,spin=m.spin||0,axis=m.flip||m.cork;
    const switchOut=!!(((m.sw?180:0)+spin)%360);
    const hand={safety:'Same-side hand outside the ski under the boot.',mute:B?'Front hand to the toe edge between bindings.':'Reach across to the other ski ahead of the boot.',indy:'Back hand to the toe edge between the bindings.',melon:'Front hand behind the front knee to the heel edge.',method:'Front hand to the heel edge as the board lifts behind the rider.'}[m.grab];
    add(2,7,'Choose a line',m.sw?'Find the lip over your shoulder.':'See the landing and the way out before committing.',
      'Inspect from a safe position first. Look along the approach and check that the runout is empty.',stance,centre);
    add(7,lip,'Takeoff',drop?'Study where the feet lose contact.':axis?'Watch the last frame of snow contact with a coach.':'Rise through the lip with both legs.',
      'Follow the line beyond the lip. Looking down at the tips folds the upper body.',
      axis?'Compare head, shoulder and hip angles at release. This model cannot teach the forces for an inversion.':spin?'Watch how the shoulders prepare while the base still tracks up the takeoff.':'Bend through ankles, knees and hips. Follow the extension from the side as the surface falls away.',centre);
    if(spin||axis)add(lip,m.grab?12.3:15.6,'Read the rotation',axis?b: 'Track the '+Math.abs(spin)+'° '+(spin*(B&&goofy?-1:1)>0?'left':'right')+' turn against the horizon.',
      'Pause halfway. Which shoulder opens toward the landing first?',
      axis?'Orbit to the side and compare the tilt of the torso with the turn of the hips. Off-axis tricks require supervised progression.':'Follow the head and leading shoulder. Look for the legs turning with the hips rather than a twist only at the waist.',
      'Airborne. Compare the base direction with the landing slope. There is no snow pressure here.');
    if(m.grab)add(spin||axis?12.3:lip,15.6,['daffy','eagle','scratch','seaman'].includes(m.grab)?'Shape in the air':'Find the grip',
      hand||c,'Keep the landing in view when it comes around. Pause and orbit to inspect the hand position.',
      hand?'Bring the equipment toward the hand by folding the legs. Compare each knee with the other and check that the chest stays lifted.':b,
      'Airborne. Check the distance between the feet and hips at the apex. The equipment should return beneath the rider before touchdown.');
    if(!m.grab&&!spin&&!axis)add(lip,15.6,'Stay balanced',b,'Find a clear patch beyond the landing.',stance,'No ground pressure. Watch the base start matching the slope.');
    add(15.6,end,'Spot the landing',switchOut?'Identify the switch landing.':'Bring the feet beneath the hips.',
      switchOut?'Watch how the head turns toward the new direction of travel.':'Look along the runout instead of staring at the contact point.',
      m.grab?'See the hand release and the legs unfold. Leave room to flex again.':'Keep hands visible and knees soft. Compare the level of the shoulders to the slope.',
      'Watch for the base aligning with the slope before the first contact.');
    landing(end,23,switchOut);
  }else if(k==='carve'||k==='gates'||k==='short'){
    const h=Math.PI/(.3*(m.freq||(k==='short'?3:k==='gates'?2:1.5)));
    for(const i of [0,1]){
      const foot=i?'right':'left',dir=i?'left':'right';
      add(h*i,h*(i+.83),'Turn '+dir,B?(t.id==='b-hard'?'Build edge angle gradually.':i?c:a):k==='gates'?(i?'Finish the arc with room for the next gate.':a):k==='short'?(i?b:a):'Feel the '+foot+' ski carry the arc.',
        k==='gates'?'Look beyond this gate toward the next opening.':'Trace the exit of the arc with your eyes. Check the space across the slope.',
        B?'Flex through the ankles and knees to tip the board. Keep the hips over the working edge without folding at the waist.':'Let the legs turn beneath a quieter chest. Shorten the inside leg as the outside leg takes more load. Keep the hands level.',
        B?'Feel pressure spread along the engaged edge beneath both bindings.':'Balance mainly on the '+foot+' ski, along its big-toe edge. Keep the other ski light and in contact.');
      if(!i)add(.83*h,1.17*h,'Release the edge','Let the old edge go before engaging the new one.','Find the start of the next arc.',B?'Move the hips across the board while the knees remain mobile.':'Soften the old outside leg and let the hips cross over the feet.',B?'Feel the base pass through flat.':'Feel support move from the left foot to the right without stepping uphill.');
    }
  }else groundSteps(t,add,stance,centre);
  return steps;
}
function groundSteps(t,add,stance,centre){
  const m=t.motion,k=m.kind,B=t.sport==='board', [a,b,c]=t.how;
  const ahead='Scan the clear space you intend to ride through. Check uphill before traversing.';
  const flow='Keep hands in view and let knees and hips flex together. Leave room to move in either direction.';
  if(k==='wedge'){
    add(0,1.6,'Make a small wedge','Tips close, tails apart. Keep the tips separate.',ahead,stance,'Feel both inside edges evenly. A bigger wedge gives more resistance.');
    if(m.amp){
      add(1.6,6.98,'Turn right',b,'Look across to the right.',flow,'Allow more pressure under the left boot while steering both legs.');
      add(6.98,13.96,'Turn left',c,'Check the path left.',flow,'Release the left ski before building support on the right.');
    }else add(1.6,7,'Check speed','Change the width a little at a time.',ahead,stance,'Slide both heels out evenly. Keep the knees tracking toward the tips.');
  }else if(k==='butter'){
    add(2,6,'Set up','Pick open, mellow terrain.',ahead,stance,centre);
    add(6,9,'Move the hips','Slide the hips toward the nose.','Keep looking along your line.','Bend the front knee as the back leg gets longer. Keep the chest tall above the hips.','Feel the front binding load as the tail becomes lighter.');
    if(m.spin)add(9,15,'Follow the turn','Track the tail around the nose.','Find the new direction over the shoulder.',flow,'Watch the raised tail move freely before it comes back to snow.');
    add(15,20,'Re-centre',c,ahead,stance,'Bring the hips back between the feet until both bindings feel supported.');
  }else if(k==='bumps'||m.bumps){
    const look='Scan one or two bumps ahead. Choose a route with space to stop.';
    add(0,5,'Plan the path',a,look,flow,'Keep contact light enough that you can steer across the hill.');
    add(5,12,'Absorb the rise','Let the terrain bring the feet up.',look,'As each bump rises, shorten the legs so the head travels a smoother path. Keep the torso over the feet.','Feel pressure build, then yield through the ankles and knees.');
    add(12,19,'Follow the backside','Lengthen the legs as the terrain falls away.',look,'Keep the arms quiet. Extend from the hips and knees without locking them.','Maintain contact with the snow. Finish the turn across the hill to manage speed.');
  }else if(k==='powder'){
    const look=m.trees?'Choose gaps well ahead and stay in sight of a partner. Avoid tree wells.':ahead;
    add(0,6,'Read the snow',m.trees?'Follow open spaces with a partner.':'Start with a gentle, open arc.',look,flow,B?'Let the nose float without hanging off the back leg.':'Spread support more evenly across both skis than on firm snow.');
    add(6,14,'Find a rhythm','Let the legs flex as the snow pushes back.',look,'Keep shoulders quiet. Use a gradual rise and fall through the hips and knees.','Let the base plane through the turn. Avoid stabbing an edge or making an abrupt speed check.');
  }else if(k==='skin'){
    add(0,5,'Glide',a,'Look along the uphill track. Check your route with a qualified guide.', 'Stay tall at the waist. Shorten the stride as the grade changes.','Slide the unweighted ski ahead with the skin close to the surface.');
    add(5,10,'Transfer',b,'Check the track ahead for changes in slope.',flow,'Bring the hips above the new foot. Let the heel settle to engage more skin before pushing.');
  }else if(k==='switch'&&!m.still){
    add(0,5,'Find the view',a,'Look over the shoulder in the direction of travel. Practise on clear, easy terrain.',B?'Lead with the new front shoulder. Keep the hips between the bindings.':'Turn your head and upper chest enough to see, keeping the legs mobile.',centre);
    add(5,12,'Link gentle arcs',c,'Check the new path before changing direction.',flow,B?'Guide the board with the new leading foot.':'Keep the tails apart and feel the new outside foot as each turn develops.');
  }else{
    const start=k==='stop'?10:k==='flat'?(m.pop?10:8):k==='leaf'?3.74:5;
    const end=k==='stop'?12.6:k==='flat'?(m.pop?14:Math.abs(m.spin)>200?17:13):k==='leaf'?7.48:10;
    const weight=k==='slip'||k==='leaf'?(B?'Use both feet on the same edge. Vary the edge angle gently to control the drift.':'Release the uphill edges gradually. Tip them back into the slope to slow down.'):k==='stop'?'Build edge pressure gradually as you finish across the slope.':m.pop?'Notice the tail load before the board springs away from the snow.':m.still?'Keep the front foot supported and the free foot close to the board.':'Ease edge pressure so the base can pivot without catching.';
    add(0,start,'Set up',a,ahead,stance,m.still?'Keep the free foot on the snow until balanced.':k==='slip'||k==='leaf'?weight:centre);
    add(start,end,k==='stop'?'Turn across':k==='flat'?(m.pop?'Spring':'Pivot'):m.still?'Push':'Control the slide',b,k==='leaf'?'Look toward the end of the board you want to lead.':ahead,flow,weight);
    add(end,end+4,'Finish',c,ahead,stance,k==='flat'||m.still?centre:weight);
  }
}
if(typeof module!=='undefined')module.exports=studySteps;
