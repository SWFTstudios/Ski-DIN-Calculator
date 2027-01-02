/* The ground and maps of the resorts in public/resorts.js would push the Worker over its size limit, so they live in the laps-clips bucket, one file per
   resort under ground/. The name has a fingerprint of what is inside, so putting up a new one never changes what the live game reads.

       node tools/pack.mjs            writes src/packs.js, which says where each piece is
       node tools/pack.mjs --upload   also puts up every pack the bucket does not have yet. Do this before you deploy. */
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {RESORTS} from '../public/resorts.js';
import {AROUND,roamOf} from '../public/course.js';
const at=p=>new URL(p,import.meta.url), packs={}, dir=mkdtempSync(tmpdir()+'/pack-');
// The land around the resorts (tools/wild.py) is a pack of its own for each piece, without a map.
for(const r of [...RESORTS,...[...new Set(Object.values(AROUND))].map(id=>({id,wild:true}))]){
  const parts=(r.wild?[['land/'+r.id]]:[['maps/'+r.id],...r.trails.map(t=>['land/'+t[0]]),...roamOf(r.id)?[['land/'+roamOf(r.id)]]:[]]).map(([n])=>[n,readFileSync(at(`../public/${n}.js`))]), all=Buffer.concat(parts.map(p=>p[1]));
  const key=`ground/${r.id}-${createHash('sha256').update(all).digest('hex').slice(0,12)}.txt`;let from=0;
  packs[r.id]={key,map:r.wild?0:parts[0][1].length,land:Object.fromEntries(parts.slice(r.wild?0:1).map(([n,b])=>[n.slice(5),b.length]))};
  if(process.argv[2]==='--upload'){
    const f=`${dir}/${r.id}.txt`;writeFileSync(f,all);
    execFileSync('npx',['--yes','wrangler','r2','object','put','laps-clips/'+key,'--file',f,'--content-type','text/javascript; charset=utf-8','--remote'],{stdio:'inherit'});
  }
}
writeFileSync(at('../src/packs.js'),'// Made by tools/pack.mjs: where the bucket keeps the ground and map of each resort, and how many bytes each piece is, in order.\nexport const PACKS = '+JSON.stringify(packs)+';\n');
console.log(Object.values(packs).map(p=>p.key).join('\n'));
