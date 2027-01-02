/* Going to another mountain together. The host asks, everyone answers, and after 30 seconds it is settled. The host picks how: everyone has to say yes,
   more than half do, or the host decides alone. Somebody who doesn't answer hasn't said yes. No DOM in here. The group online counts the
   same way on the server (src/vote.js), and test/votes.test.mjs holds the two together. */
const VOTES=(()=>{
  const TIME=30, RULES={all:'Everyone agrees',most:'More than half',host:'The host decides'}, KEY='laps-rule';
  // true: go. false: stay. null: still waiting. `voters`, `yes` and `no` are numbers of people, and `late` is when the time is up.
  function decide(rule,voters,yes,no,late){
    if(rule==='host'||voters<2)return true;
    const need=rule==='most'?Math.floor(voters/2)+1:voters;
    return yes>=need?true:late||voters-no<need?false:null;
  }
  const kept=()=>{try{const r=localStorage.getItem(KEY);return Object.hasOwn(RULES,r)?r:'all';}catch{return 'all';}}, keep=r=>{try{localStorage.setItem(KEY,r);}catch{}};
  return {TIME,RULES,decide,kept,keep};
})();
if(typeof module!=='undefined')module.exports={VOTES};
