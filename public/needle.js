/* The Needle: a made-up line down a steep face, for riding somewhere tight. An open bowl, a rock chute with a dogleg and a choke, a natural
   drop into deep snow, close trees, a slot barely wider than you are, and a snow booter somebody shovelled by hand with powder under it.
   The rock is ours: no real mountain. `walls` says where it stands: from, to, and how far left (+) and right (-) the snow reaches between. */
export const NEEDLE={
  name:'The Needle · chutes and deep snow',
  credit:'A made-up backcountry line: two rock chutes, tight trees, a drop and a hand-built booter, all in deep snow.',
  length:900,finish:810,roughness:.25,ramp:8,wild:true,
  grade:[[-60,8],[0,15],[36,25],[96,33],[118,37],[214,37],[236,30],[284,27],[286,56],[291,56],[296,38],[326,31],[350,26],[452,28],[470,36],[548,36],[572,28],[604,22],[632,21],[650,31],[690,30],[730,17],[770,9],[800,4],[830,1],[900,0]],
  width:[[0,34],[740,34],[810,46],[900,60]],
  powder:[[-60,752,-23,23,1]],
  groves:[[344,456,-22,-1.5,4],[344,456,1.5,22,4],[250,280,6,22,5.5],[560,600,-22,-8,5]],
  walls:[
    {from:116,to:218,high:13,line:[[116,5.2,-5.2],[130,3,-2.8],[146,2.7,-1.1],[160,1,-2.7],[176,1.7,-1.5],[186,1.05,-1.05],[194,1.05,-1.05],[206,2.6,-2.4],[218,5,-5]]},
    {from:470,to:552,high:17,line:[[470,4.6,-4.6],[484,2,-1.9],[500,1.4,-1.5],[512,.8,-.8],[522,.8,-.8],[534,1.8,-1.6],[552,4.6,-4.6]]}],
  features:[{kind:'jump',name:'Hand-built booter',size:'M',s:618,x:0,h:1.7,angle:25,kick:0,table:5,land:30,width:4.2,deck:.6,wild:true}],
  decor:{title:'THE NEEDLE',lodge:'BASE LODGE',laden:.8,guns:[],nets:[],
    signs:[[16,13,'THE NEEDLE','810 m · steep, tight and deep','#1c2433'],[92,14,'THE SLOT','Hold back a little for short turns','#1b1f2a'],[334,15,'TIGHT TREES','Look at the gaps, not the trunks','#1f7a43'],[448,14,'THE NEEDLE','Point it through the narrow part','#1b1f2a'],[752,17,'TO THE LODGE','Slow zone ahead','#1f7a43']]}
};
