const assert=require('node:assert/strict'),test=require('node:test'),esbuild=require('esbuild'),fs=require('node:fs');
const loadFile=file=>{
 const mod={exports:{}};
 new Function('module','exports',esbuild.transformSync(fs.readFileSync(require.resolve(file),'utf8'),{loader:'ts',format:'cjs'}).code)(mod,mod.exports);
 return mod.exports;
};
const {warmMarketEntrance}=loadFile('../app/market-entry-warmup.ts');
const {incrementalBuild}=loadFile('../app/incremental-build.ts');
const drain=()=>new Promise(resolve=>setImmediate(resolve));
function scheduler(){
 const jobs=new Map();let id=0;
 return {schedule(fn){jobs.set(++id,fn);return id;},unschedule(i){jobs.delete(i);},tick(){
  const callbacks=[...jobs.values()];jobs.clear();callbacks.forEach(fn=>fn());
 },get size(){return jobs.size;}};
}
function fixture(){
 const frames=scheduler(),avatars=[],budgets=[];let loads=0,cancels=0;
 const job={get ready(){return budgets.length>=3;},advance(ms){budgets.push(ms);},cancel(){cancels++;}};
 const gate=warmMarketEntrance(async()=>{loads++;return {createWebMarketPreparation:()=>job,preloadMarketAvatar:async avatar=>{avatars.push(avatar);}};},frames.schedule,frames.unschedule);
 return {gate,frames,avatars,budgets,job,get loads(){return loads;},get cancels(){return cancels;}};
}
test('the real world and chosen avatar start before entry, then early submit expedites the same job',async()=>{
 const {gate,frames,avatars,budgets,job}=fixture();
 gate.select('visitor');gate.warm();await drain();frames.tick();
 assert.deepEqual(avatars,['visitor']);assert.deepEqual(budgets,[7]);
 gate.select('santa');assert.deepEqual(avatars,['visitor','santa']);
 const result=gate.enter();assert.equal(gate.enter(),result);
 frames.tick();assert.deepEqual(budgets,[7,12]);
 frames.tick();assert.equal(await result,job);assert.deepEqual(budgets,[7,12,12]);
});
test('an already-warm scene needs no extra frame when the customer enters',async()=>{
 const s=fixture();s.gate.warm();await drain();
 s.frames.tick();s.frames.tick();s.frames.tick();assert.equal(s.loads,1);
 assert.equal(await s.gate.enter(),s.job);assert.equal(s.frames.size,0);
});
test('navigation cancels the frame and rejects a waiting form without running callbacks',async()=>{
 const s=fixture();const entry=s.gate.enter();await drain();
 assert.equal(s.frames.size,1);const rejection=assert.rejects(entry,/closed/);
 s.gate.cancel();s.gate.cancel();await rejection;s.frames.tick();
 assert.deepEqual(s.budgets,[]);assert.equal(s.cancels,1);
});
test('failed chunk load stays recoverable and retries on the next click',async()=>{
 const frames=scheduler();let tries=0;
 const job={ready:true,advance(){},cancel(){}};
 const gate=warmMarketEntrance(async()=>{if(!tries++)throw Error('offline');return {createWebMarketPreparation:()=>job,preloadMarketAvatar:async()=>{}};},frames.schedule,frames.unschedule);
 await assert.rejects(gate.enter(),/offline/);
 const retry=gate.enter();await drain();frames.tick();
 assert.equal(await retry,job);assert.equal(tries,2);
});
test('a prepared world transfers only once; a cancelled partial world releases exactly once',()=>{
 let time=0,released=0;
 function* build(){time+=4;yield 'trees';time+=4;return {scene:{}};}
 const job=incrementalBuild(build(),()=>released++,()=>time);
 job.advance(3);assert.equal(job.ready,false);
 job.advance(3);assert.equal(job.ready,true);
 assert.deepEqual(job.take(),{scene:{}});assert.throws(()=>job.take(),/not prepared/);
 job.cancel();assert.equal(released,0);
 const incomplete=incrementalBuild(build(),()=>released++,()=>time);
 incomplete.advance(3);incomplete.cancel();incomplete.cancel();assert.equal(released,1);
});
