/* Your phone: who texts and calls, when, and what they want. Also the side challenges and what they pay. No DOM and no graphics in here.
   Everything is one plain object kept with the player, and it goes on in Free Ride as well as in the story. callsui.js shows it. */
export const PEOPLE={pip:'Pip',moss:'Moss',juno:'Juno',tuck:'Tuck',sal:'Sal',dot:'Dot',rook:'Rook',hollis:'Hollis',home:'Home',starter:'Starter',you:'You'}, SHOP='Second Chair';
export const PHONES={flip:{name:'Flip phone',price:20,note:'Snaps shut. Tiny, blocky video.'},slide:{name:'Slide phone',price:55,note:'Slim metal. Soft, warm video.'},smart:{name:'Smartphone',price:120,note:'Big screen. Sharp, steady video.'}};
export const GIFT=90, CREDIT=30, // the hat, and how much Sal lets you owe on a phone
  NEW_TRICK=5, OWN_BEST=5;

/* Side challenges. `live` reads the try going on now, `got` the one just finished. Each mark belongs to a local and pays once.
   After the last one, beating yourself by a twentieth pays a little. */
const press=end=>({unit:' s',live:p=>p.loaded===end&&!p.rail&&p.surface==='snow'?p.pressTime:0,got:e=>e.hold?.end===end?e.hold.time:0});
export const DARES={
  nose:{title:'Longest nose press',how:'On snow. Hold pop, push up, and find the balance.',...press(1),marks:[['juno',2,10],['moss',4,20],['tuck',7,40]]},
  tail:{title:'Longest tail press',how:'On snow. Hold pop, pull back, and find the balance.',...press(-1),marks:[['pip',2,10],['juno',4,20],['moss',7,40]]},
  rail:{title:'Longest slide',how:'Any rail, box or ledge. It counts when you ride away.',unit:' m',live:p=>p.rail?p.slid:0,got:e=>e.feat?.kind==='rail'?e.feat.slid||0:0,marks:[['tuck',6,10],['pip',12,20],['juno',20,40]]},
  air:{title:'Biggest air',how:'Any jump, or out of the pipe. You have to land it.',unit:' s',live:p=>p.surface==='air'?p.airTime:0,got:e=>e.feat?.air||0,marks:[['moss',1.2,10],['tuck',1.7,20],['pip',2.2,40]]}
};
export const says=(k,v)=>v.toFixed(1)+DARES[k].unit;
export const nextMark=(c,k)=>DARES[k].marks[c.dares[k].tier]||null;

/* What happens, in order of how much it matters. `when(c)` says it is time. kind: a text waits on your phone, a call rings, a scene plays at the bottom
   of the hill. `replies` are [what you say, what they say back]. `act` runs once, when you get it. */
const n=c=>c.n;
export const BEATS=[
  {id:'crack',kind:'scene',when:c=>n(c).slams>0&&n(c).lands>=5&&n(c).runs>=2,act:c=>{c.cracked=true;},pays:GIFT,go:'phones',next:'Pick a phone',lines:[
    ['pip','Yo. I heard your phone from the lift. It cracked on that last crash, bro.','crack'],['juno','That thing is done. You can’t even read our texts on it.'],['pip',`So we passed the hat round. Here’s ${GIFT} bucks, we got you. Go get yourself a new one.`,'hat']]},
  {id:'crew',kind:'scene',when:c=>n(c).over>0,lines:[['tuck','I watched that film lap back three times.','camera'],['moss','Me too. Nobody rides that hill like that.'],['pip','You’re crew now. Lift line, first chair, every morning. Don’t be late.','lift']]},
  {id:'sponsor',kind:'call',when:c=>c.job==='paid',act:c=>{c.sponsor=SHOP;},lines:[['sal','It’s Sal. I showed your lap to everybody who came in today.','sal'],['sal',`I want you riding for ${SHOP}. Your name goes on the wall, right by the till.`],['sal',`And every time you land something you’ve never landed before, that’s ${NEW_TRICK} bucks from me.`],['sal','Keep doing what you’re doing.']]},
  {id:'hi',kind:'text',from:'pip',when:c=>n(c).runs>=1,lines:['Yo it’s Pip, from the hill','Good lap. Saved your number'],replies:[['Same time tomorrow?','First chair. Bring snacks'],['Who’s this?','The one in the lift line who never shuts up'],['Thanks!','Don’t thank me, ride again']]},
  {id:'seen',kind:'text',from:'sal',when:c=>n(c).lands>=12,lines:[`Hey, Sal here. I run ${SHOP}, the shop by the lift`,'I’ve been seeing you around at the hill. You’ve been crushing it','Just keep doing what you’re doing'],replies:[['Appreciate it, Sal','Any time. I’m watching from the window'],['You need a rider?','Ha. Maybe. Keep landing stuff and we’ll talk']]},
  {id:'dares',kind:'text',from:'juno',when:c=>n(c).lands>=18,lines:['Bet you can’t hold a nose press longer than me','Everybody puts in a few bucks. Longest one takes it'],replies:[['You’re on','Look under Side challenges'],['What else is there?','Tail press, longest slide, biggest air. All of us have a mark up']]},
  {id:'job',kind:'text',from:'sal',when:c=>n(c).lands>=30&&c.got.some(g=>g.id==='seen'),act:c=>{c.job={grabs:[]};},lines:['Got a small job for you','Land 3 different grabs, any hill you like. There’s 50 bucks in it'],replies:[['On it','That’s what I like to hear']]},
  {id:'paid',kind:'text',from:'sal',when:c=>c.job?.grabs?.length>=3,act:c=>{c.job='paid';},pays:50,lines:['Saw all three. Clean','50 bucks, as promised. I’ll call you'],replies:[['Easy money','Don’t get cocky. Okay, get a little cocky']]},
  {id:'new',kind:'text',from:'moss',when:c=>!!c.model&&!c.cracked&&c.got.some(g=>g.id==='crack'),lines:['New phone who dis','Jk it’s Moss. Send clips'],replies:[['On my way up now','Film it or it didn’t happen']]},
  {id:'king',kind:'text',from:'tuck',when:c=>Object.keys(DARES).some(k=>c.dares[k].tier>=3),lines:['You took every mark on the board??','Okay. Now beat yourself'],replies:[['Watch me','I am. That’s the problem']]}
];
export const beat=id=>BEATS.find(b=>b.id===id);

const count=x=>Number.isFinite(+x)&&+x>0?+x:0, list=x=>Array.isArray(x)?x.filter(v=>typeof v==='string'):[];
// Whatever was saved, made safe to use.
export function calls(o){
  o=o&&typeof o==='object'&&!Array.isArray(o)?o:{};const d=o.dares&&typeof o.dares==='object'?o.dares:{};
  return {got:(Array.isArray(o.got)?o.got:[]).filter(g=>g&&beat(g.id)).map(g=>({id:g.id,at:count(g.at),read:!!g.read,...Number.isInteger(g.reply)&&beat(g.id).replies?.[g.reply]?{reply:g.reply}:{}})),
    n:Object.fromEntries(['runs','lands','slams','over'].map(k=>[k,count(o.n?.[k])])),
    dares:Object.fromEntries(Object.keys(DARES).map(k=>[k,{best:count(d[k]?.best),tier:Math.min(3,Math.floor(count(d[k]?.tier)))}])),
    names:list(o.names).slice(0,300),cracked:!!o.cracked,owes:Math.min(CREDIT,count(o.owes)),model:PHONES[o.model]?o.model:'',sponsor:o.sponsor===SHOP?SHOP:'',job:o.job==='paid'?'paid':o.job?{grabs:list(o.job.grabs).slice(0,3)}:null,pin:DARES[o.pin]?o.pin:''};
}
export const unread=c=>c.got.filter(g=>!g.read).length;
// The next thing that is due and may happen here. Scenes only play at the bottom.
export const due=(c,bottom)=>BEATS.find(b=>(bottom||b.kind!=='scene')&&!c.got.some(g=>g.id===b.id)&&b.when(c))||null;
export function get(c,b,pay){c.got.push({id:b.id,at:Date.now(),read:b.kind==='scene'});b.act?.(c);if(b.pays)pay(b.pays,PEOPLE[b.from||b.lines[0][0]]);}
// How much Sal has to put in for you to get this phone with what you have. Null when that is more than Sal will.
export function short(c,model,have){const n=Math.max(0,PHONES[model].price-have);return n>(c.owes?0:CREDIT)?null:n;}
// Buy a phone. `spend` is the wallet's, and says no when there isn't enough. Sal can put in the last bit, and takes it back from your first job.
export function buy(c,model,spend,have=Infinity){
  const n=PHONES[model]?short(c,model,have):null;if(n===null||!spend(PHONES[model].price-n,PHONES[model].name))return false;
  if(n)c.owes=n;c.model=model;c.cracked=false;return true;
}
// Act one of the story ends with the same cracked phone and the same hat, so it happens once, there or in Free Ride. False when you had it already.
export function hat(c,pay){if(c.got.some(g=>g.id==='crack'))return false;get(c,beat('crack'),pay);return true;}

/* Watches one rider, once a picture. Gives what just happened: [{dare, value, beat, pay}, {trick, pay}]. */
export function makeWatch(c){
  let feat=null, hold=null, stats=null, was=false, down=false;
  return p=>{
    if(p.stats!==stats){stats=p.stats;feat=p.feat;hold=p.hold;was=p.done;}
    const f=p.feat&&p.feat!==feat?p.feat:null, h=p.hold&&p.hold!==hold?p.hold:null, news=[];feat=p.feat;hold=p.hold;
    if(p.done&&!was)c.n.runs++;was=p.done;
    if(p.tumble>0&&!down&&p.hurt>.25)c.n.slams++;down=p.tumble>0;
    if(f?.name){
      c.n.lands++;if(c.job?.grabs&&f.grab&&!c.job.grabs.includes(f.grab)&&c.job.grabs.length<3)c.job.grabs.push(f.grab);
      if(!c.names.includes(f.name)&&c.names.length<300){c.names.push(f.name);if(c.sponsor)news.push({trick:f.name,pay:NEW_TRICK,why:SHOP});}
    }
    if(f||h)for(const [k,d] of Object.entries(DARES)){
      const v=d.got({feat:f,hold:h}), my=c.dares[k], old=my.best;if(!(v>old))continue;my.best=v;
      let pay=0, beaten='';while(my.tier<3&&v>d.marks[my.tier][1]){pay+=d.marks[my.tier][2];beaten=d.marks[my.tier][0];my.tier++;}
      if(!beaten&&my.tier>=3&&v>old*1.05)pay=OWN_BEST;
      if(pay||c.pin===k)news.push({dare:k,value:v,beat:beaten,pay,why:d.title});
    }
    return news;
  };
}
