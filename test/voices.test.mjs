import test from 'node:test';
import assert from 'node:assert/strict';
import {CAST,makeVoices,packName,reading,unpack} from '../public/voices.js';
import {PEOPLE} from '../public/calls.js';
const file=lines=>{const at={};let n=0;for(const [k,b] of Object.entries(lines)){at[k]=[n,b.length];n+=b.length;}const h=new TextEncoder().encode(JSON.stringify(at)), out=new Uint8Array(4+h.length+n);new DataView(out.buffer).setUint32(0,h.length);out.set(h,4);out.set(Object.values(lines).flat(),4+h.length);return out.buffer;};
class Ctx{state='running';destination={};resume(){return Promise.resolve();}decodeAudioData(b){return Promise.resolve({duration:.02,bytes:[...new Uint8Array(b)]});}createGain(){return {gain:{},connect(){}};}createBiquadFilter(){return {frequency:{},connect(){}};}
  createBufferSource(){return {connect(){},start(){Ctx.played.push(this.buffer.bytes);setTimeout(()=>this.onended?.(),this.buffer.duration*1000);},stop(){}};}static played=[];}
test('every voice belongs to somebody in the story',()=>{for(const who of Object.keys(CAST))assert.ok(PEOPLE[who],who);});
test('a pack finds a line by its words, and only by them',()=>{const f=unpack(file({'Yo. Nice.':[1,2],'Don’t.':[3]}));assert.deepEqual([...new Uint8Array(f('Don’t.'))],[3]);assert.equal(f('toString'),null);});
test('a language without recordings falls back to English',()=>{assert.equal(packName('pip','fr'),packName('pip'));assert.equal(packName('nobody'),'');});
test('a recorded line is played to its end',async()=>{const v=makeVoices({Ctx,get:async()=>file({'Yo. Nice.':[7]})});v.wake();assert.equal(await v.say('pip','Yo. Nice.',{phone:true}),true);assert.deepEqual(Ctx.played,[[7]]);});
test('without a recording, a voice or sound it waits as long as it takes to read',async()=>{
  for(const o of [{get:async()=>{throw new Error('404');}},{get:async()=>file({})},{volume:()=>'off'}]){const v=makeVoices({Ctx,...o});v.wake();const t=performance.now();assert.equal(await v.say('pip','Hi.'),false);assert.ok(performance.now()-t>reading('Hi.')*900);}
});
test('Skip and the next line end a line at once',async()=>{const v=makeVoices({Ctx,volume:()=>'off'}), a=v.say('pip','A long line that takes a while to read out loud.');await null;const b=v.say('sal','Hi.');assert.equal(await a,false);v.stop();assert.equal(await b,false);});
