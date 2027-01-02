/* The menu each player opens on their own part of a split screen. Only that rider waits while it is open. Everyone finds their own camera and
   controls in it, and the host also finds what is for everybody. It is a list of rows: up and down moves, left and right changes a row, pop picks.
   No DOM in here: party.js draws it in the pane and sends the same rows to a phone. `o` is what party.js lends. */
function makeSeatMenu(o){
  const ROWS=8, LOOK={slow:['Slow',.55],normal:['Normal',1],quick:['Fast',1.7]}, STEER={soft:'Precise',normal:'Balanced',quick:'Quick'}, BUZZ={off:'Off',low:'Soft',mid:'Full'};
  const fresh=()=>({look:'normal',flip:false,calm:false}), PAGE=k=>({page:k,at:0,from:0});
  const row=(label,more)=>({label,...more}), to=(label,page,more)=>row(label,{page,...more});
  // A row with a few answers. Left and right go through them, and so does a pick.
  const choice=(q,label,list,now,set)=>{const ks=Object.keys(list), turn=by=>set(ks[(Math.max(0,ks.indexOf(now))+by+ks.length)%ks.length]);return row(label,{value:list[now]??'',turn,pick:()=>turn(1)});};
  const pref=(q,label,list,key,now=q.pref[key])=>choice(q,label,list,now,v=>{q.pref[key]=v;o.changed(q,key);});
  const flag=(q,label,key,on,off)=>choice(q,label,{0:off,1:on},+!!q.pref[key],v=>{q.pref[key]=v==='1';o.changed(q,key);});

  const pages={
    main:q=>{
      const host=o.host(q), held=o.held();
      const v=o.asked(q);return {title:held?host?'Paused':'Everyone is paused':'Your menu',say:v?.text||'',rows:[
        ...v?[row('Let’s go',{pick:()=>{v.say(true);close(q);}}),row('Stay here',{pick:()=>{v.say(false);close(q);}})]:[],
        ...held&&!host?[]:[row('Ride on',{main:true,pick:()=>held?o.resume():close(q)})],
        to('Camera','camera'),to('Controls','controls'),...held?[]:[to('Go somewhere','go')],
        ...host?[to('Move everyone','move'),...held?[]:[row('Pause for everyone',{pick:()=>{close(q);o.pause();}})]]:[]]};
    },
    camera:q=>({title:'Camera',rows:[
      choice(q,'View',o.views,q.view,v=>o.view(q,v)),
      pref(q,'Looking around',Object.fromEntries(Object.entries(LOOK).map(([k,v])=>[k,v[0]])),'look'),
      flag(q,'Up and down','flip','Flipped','Normal'),flag(q,'Camera shake','calm','Off','On'),
      row('Look straight ahead',{pick:()=>{q.act.centre();close(q);}})]}),
    controls:q=>{
      const rows=[pref(q,'Steering',STEER,'steer',q.pref.steer||o.steering(q))], pads=q.kind==='pad'?o.layouts(q):null;
      if(pads)rows.push(choice(q,'Buttons',pads.list,pads.now,v=>{q.pref.layout=v;o.changed(q,'layout');}));
      if(q.kind!=='keys')rows.push(pref(q,'Vibration',BUZZ,'buzz',q.pref.buzz||o.buzz()));
      if(q.kind==='pad')rows.push(row('Calibrate the sticks',{pick:()=>{q.menu.stack.push(PAGE('cal'));o.calibrate(q,true);}}));
      if(q.kind==='phone')rows.push(row('Calibrate my thumbs',{pick:()=>{close(q);o.calibrate(q,true);}}));
      return {title:q.kind==='keys'?'Keyboard':q.kind==='phone'?'Phone controller':o.label(q),rows};
    },
    cal:q=>({title:'Calibrate the sticks',say:o.calText(q),rows:[row('Cancel',{pick:()=>back(q)})]}),
    go:q=>({title:'Go somewhere',rows:[row('Back to the top',{pick:()=>{close(q);o.top(q);}}),
      ...o.others(q).map(p=>row('Go to '+p.name,{pick:()=>{close(q);o.join(q,p);}})),
      ...o.spots().some(s=>s.lift)?[to('Top of a lift','lifts')]:[],...o.spots().some(s=>!s.lift)?[to('Top of a trail','trails')]:[]]}),
    lifts:q=>spots(q,'Top of a lift',s=>s.lift), trails:q=>spots(q,'Top of a trail',s=>!s.lift),
    move:q=>({title:'Move everyone',rows:[choice(q,'How we decide',VOTES.RULES,o.rule(),o.setRule),...o.places().map(p=>p.runs.length===1?row(p.name,{pick:()=>ask(q,p.runs[0][0])}):to(p.name,'in:'+p.id))]})
  };
  const spots=(q,title,want)=>({title,rows:o.spots().filter(want).map(s=>row(s.name,{pick:()=>{close(q);o.to(q,s);}}))});
  const ask=(q,run)=>{close(q);o.propose(run);};
  function page(q){
    const k=q.menu.stack.at(-1).page;if(!k.startsWith('in:'))return pages[k](q);
    const p=o.places().find(p=>'in:'+p.id===k);return {title:p?.name||'',rows:(p?.runs||[]).map(([run,name])=>row(name,{pick:()=>ask(q,run)}))};
  }
  /* What is shown now: {title, say, back, rows: [{label, value, main, more}], at}. A long list comes eight at a time. */
  function sheet(q){
    if(!q.menu)return null;const m=q.menu.stack.at(-1), p=page(q), deep=q.menu.stack.length>1, long=p.rows.length>ROWS+1;
    let rows=p.rows;
    if(long){if(m.from>=rows.length)m.from=0;const at=m.from, all=rows.length;rows=rows.slice(at,at+ROWS);if(at+ROWS<all)rows.push(row('More',{on:true,pick:()=>{m.from+=ROWS;m.at=0;}}));if(at)rows.push(row('Earlier ones',{on:true,pick:()=>{m.from-=ROWS;m.at=0;}}));}
    if(deep&&m.page!=='cal')rows=[...rows,row('Back',{pick:()=>back(q)})];
    m.at=Math.max(0,Math.min(rows.length-1,m.at));return {title:p.title,say:p.say||'',rows,at:m.at};
  }
  function open(q){q.menu={stack:[PAGE('main')]};o.opened(q);o.draw(q);}
  function close(q){if(!q.menu)return;if(q.menu.stack.at(-1).page==='cal')o.calibrate(q,false);q.menu=null;o.closed(q);o.draw(q);}
  function back(q){if(!q.menu)return;const was=q.menu.stack.pop();if(was.page==='cal')o.calibrate(q,false);if(!q.menu.stack.length){q.menu.stack=[was];return close(q);}o.draw(q);}
  return {LOOK,fresh,sheet,open,close,back,
    move(q,by){const s=sheet(q);if(!s)return;q.menu.stack.at(-1).at=(s.at+by+s.rows.length)%s.rows.length;o.draw(q);},
    turn(q,by,i){const s=sheet(q), r=s?.rows[i??s.at];if(!r?.turn)return;if(i!==undefined)q.menu.stack.at(-1).at=i;r.turn(by);o.draw(q);},
    pick(q,i){const s=sheet(q);if(!s)return;const r=s.rows[i??s.at];if(!r)return;if(i!==undefined)q.menu.stack.at(-1).at=i;if(r.page)q.menu.stack.push(PAGE(r.page));else r.pick?.();o.draw(q);}};
}
if(typeof module!=='undefined')module.exports={makeSeatMenu};
