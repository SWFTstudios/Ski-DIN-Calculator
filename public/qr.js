/* A QR code for a short link, as an SVG. Byte mode, the lightest error correction, up to 106 letters: plenty for a code on a clean screen. No DOM in here. */
const QR=(()=>{
  const SPACE=[0,26,44,70,100,134], CHECK=[0,7,10,15,20,26], ALIGN=[0,0,18,22,26,30]; // by version: codewords in all, how many are for checking, where the small square sits
  const EXP=[], LOG=[];for(let i=0,x=1;i<255;i++){EXP[i]=x;LOG[x]=i;x<<=1;if(x&256)x^=285;}
  const times=(a,b)=>a&&b?EXP[(LOG[a]+LOG[b])%255]:0;
  function checks(data,n){
    let g=[1];for(let i=0;i<n;i++){const next=Array(g.length+1).fill(0);g.forEach((v,k)=>{next[k]^=v;next[k+1]^=times(v,EXP[i]);});g=next;}
    const rest=[...data,...Array(n).fill(0)];
    for(let i=0;i<data.length;i++){const k=rest[i];if(k)g.forEach((v,j)=>{rest[i+j]^=times(v,k);});}
    return rest.slice(data.length);
  }
  const MASKS=[(r,c)=>(r+c)%2,r=>r%2,(r,c)=>c%3,(r,c)=>(r+c)%3,(r,c)=>((r>>1)+Math.floor(c/3))%2,(r,c)=>r*c%2+r*c%3,(r,c)=>(r*c%2+r*c%3)%2,(r,c)=>((r+c)%2+r*c%3)%2];
  function grid(text){
    const bytes=[...new TextEncoder().encode(text)], v=[1,2,3,4,5].find(v=>bytes.length+2<=SPACE[v]-CHECK[v]);if(!v)throw new Error('Too long for a QR code');
    const room=SPACE[v]-CHECK[v], bits=[0,1,0,0], add=(n,len)=>{for(let i=len-1;i>=0;i--)bits.push(n>>i&1);};
    add(bytes.length,8);bytes.forEach(b=>add(b,8));for(let i=0;i<4&&bits.length<room*8;i++)bits.push(0);while(bits.length%8)bits.push(0);
    const data=[];for(let i=0;i<bits.length;i+=8)data.push(parseInt(bits.slice(i,i+8).join(''),2));
    for(let i=0;data.length<room;i++)data.push(i%2?17:236);
    const stream=[...data,...checks(data,CHECK[v])].flatMap(b=>Array.from({length:8},(_,i)=>b>>7-i&1));
    const n=17+4*v, dark=Array.from({length:n},()=>Array(n).fill(0)), fixed=Array.from({length:n},()=>Array(n).fill(false));
    const set=(r,c,on)=>{if(r>=0&&c>=0&&r<n&&c<n){dark[r][c]=+!!on;fixed[r][c]=true;}};
    for(const [r,c] of [[0,0],[0,n-7],[n-7,0]])for(let y=-1;y<8;y++)for(let x=-1;x<8;x++){const d=Math.max(Math.abs(x-3),Math.abs(y-3));set(r+y,c+x,d!==2&&d<4);}
    for(let i=8;i<n-8;i++){set(6,i,i%2===0);set(i,6,i%2===0);}
    if(ALIGN[v])for(let y=-2;y<3;y++)for(let x=-2;x<3;x++)set(ALIGN[v]+y,ALIGN[v]+x,Math.max(Math.abs(x),Math.abs(y))!==1);
    const stamp=(g,mask)=>{ // which mask was used, twice over
      let f=8|mask, rest=f<<10;for(let i=14;i>9;i--)if(rest>>i&1)rest^=1335<<i-10; // 01 is the lightest error correction
      f=(f<<10|rest)^21522;
      for(let i=0;i<15;i++){const on=f>>i&1;
        const [r,c]=i<6?[i,8]:i<8?[i+1,8]:i===8?[8,7]:[8,14-i];g[r][c]=on;
        if(i<8)g[8][n-1-i]=on;else g[n-15+i][8]=on;}
      g[n-8][8]=1;
    };
    stamp(dark,0);for(let i=0;i<9;i++){fixed[i][8]=fixed[8][i]=true;}for(let i=0;i<8;i++){fixed[8][n-1-i]=fixed[n-1-i][8]=true;}
    let k=0;for(let c=n-1,up=true;c>0;c-=2,up=!up){if(c===6)c--;for(let i=0;i<n;i++)for(const x of [c,c-1]){const r=up?n-1-i:i;if(!fixed[r][x])dark[r][x]=stream[k++]||0;}}
    let best=null, least=1e9;
    MASKS.forEach((m,mask)=>{
      const g=dark.map((row,r)=>row.map((d,c)=>fixed[r][c]?d:d^+(m(r,c)===0)));stamp(g,mask);
      let bad=0;for(const at of [(a,b)=>g[a][b],(a,b)=>g[b][a]])for(let a=0;a<n;a++){let run=1;for(let b=1;b<=n;b++){if(b<n&&at(a,b)===at(a,b-1))run++;else{if(run>4)bad+=run-2;run=1;}}
        const line=Array.from({length:n},(_,b)=>at(a,b)).join('');bad+=40*(line.split('10111010000').length+line.split('00001011101').length-2);}
      for(let r=1;r<n;r++)for(let c=1;c<n;c++)if(g[r][c]===g[r-1][c]&&g[r][c]===g[r][c-1]&&g[r][c]===g[r-1][c-1])bad+=3;
      bad+=10*Math.floor(Math.abs(g.flat().reduce((a,b)=>a+b)/n/n-.5)*20);
      if(bad<least){least=bad;best=g;}
    });
    return best;
  }
  const svg=text=>{const g=grid(text), n=g.length+8;return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="QR code"><path fill="#fff" d="M0 0h${n}v${n}H0z"/><path fill="#14181b" d="${g.map((row,r)=>row.map((d,c)=>d?`M${c+4} ${r+4}h1v1h-1z`:'').join('')).join('')}"/></svg>`;};
  return {grid,svg};
})();
if(typeof module!=='undefined')module.exports={QR};
