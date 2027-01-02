/* The speed (km/h) and height off the snow (m) in every film of the opening, ten a second, as homedrop.js wants them: node tools/landing/drop-numbers.mjs */
import {spawn} from 'node:child_process';import fs from 'node:fs';import os from 'node:os';import {CUT,LEAD} from '../clips/drop.mjs';
const out={};await Promise.all(CUT.map(q=>new Promise(done=>{const dir=fs.mkdtempSync(os.tmpdir()+'/drop-');
  spawn('node',[new URL('film.js',import.meta.url).pathname,dir,JSON.stringify({...q.job,w:96,h:54,fps:10,slices:1,marks:1,only:[0,q.long]})],{stdio:'ignore'}).on('exit',()=>{
    const m=JSON.parse(fs.readFileSync(dir+'/marks.json')).slice(q.id==='run'?0:LEAD*10);out[q.id]=m.map(r=>[Math.round(r.v),r.on==='air'?+Math.max(0,r.up-.15).toFixed(1):0]);fs.rmSync(dir,{recursive:true});done();});})));
console.log(JSON.stringify(out));
