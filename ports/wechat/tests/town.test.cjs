'use strict';
const test=require('node:test'), assert=require('node:assert/strict'), c=require('../town-core');
function travel(s,dx,dz,n,dt=.06){for(let i=0;i<n;i++)c.move(s,dx,dz,dt);}
test('real town layout, spawn, and bounded movement',()=>{
 const s=c.state();assert.equal(c.sites.filter(p=>p.kind==='cabin').length,7);
 assert.deepEqual([s.x,s.z],[.2,31.5]); assert.equal(c.interact(s),'not-near');
 travel(s,1,0,100);assert.ok(s.x>8&&s.x<14); // cinema collision
 travel(s,0,1,100);assert.equal(s.z,42);
 travel(s,1,0,100);assert.equal(s.x,36);
});
test('walk to restaurant, enter, choose cocoa, and exit',()=>{
 const s=c.state(), target=c.sites.find(p=>p.id==='restaurant');let n=0;
 while(!c.nearest(s)&&n++<50){c.move(s,target.dx-s.x,target.dz-s.z,.06);}
 assert.equal(c.nearest(s)?.id,'restaurant');assert.equal(c.interact(s),'entered');
 assert.equal(s.mode,'cabin');assert.deepEqual(s.visited,['restaurant']);
 const previous=[s.x,s.z];travel(s,1,1,20);assert.deepEqual([s.x,s.z],previous);
 assert.equal(c.cocoa(s,'pack'),true);assert.equal(s.cocoa,'pack');
 assert.equal(c.interact(s),'exit');assert.equal(s.mode,'town');assert.equal(c.cocoa(s,'drink'),false);
});
test('walking to wheel boards a full timed round and exits',()=>{
 const s=c.state();travel(s,0,-1,82);
 assert.equal(c.nearest(s)?.id,'wheel');assert.equal(c.interact(s),'boarded');
 travel(s,0,-1,100);assert.equal(s.mode,'ride');assert.ok(Math.abs(s.elapsed-6)<.00001);
 travel(s,0,-1,101);assert.equal(s.mode,'town');assert.ok(s.z>-36&&s.z<-32);
});
test('all cabins accept entry only near their front',()=>{
 for(const p of c.sites.filter(p=>p.kind==='cabin')) {
  const s=c.state();s.x=p.dx;s.z=p.dz;
  assert.equal(c.nearest(s)?.id,p.id);assert.equal(c.interact(s),'entered');assert.equal(s.inside,p.id);
  assert.equal(c.interact(s),'exit');
 }
});
test('runtime works as a native wx game and multi-touch does not leave movement stuck',()=>{
 const vm=require('node:vm'),fs=require('node:fs'),events={},ran=[];
 const empty=()=>{};
 const ctx=new Proxy({createLinearGradient:()=>({addColorStop:empty}),createRadialGradient:()=>({addColorStop:empty}),fillText:v=>ran.push(v)},{get:(a,k)=>a[k]??empty});
 let next, hook;
 const wx={createCanvas:()=>({getContext:()=>ctx}),getWindowInfo:()=>({windowWidth:800,windowHeight:440,pixelRatio:1}),createImage:()=>({})};
 for(const n of ['TouchStart','TouchMove','TouchEnd','TouchCancel','Hide','Show'])wx['on'+n]=fn=>events[n]=fn;
 const src=fs.readFileSync(require.resolve('../game.js'),'utf8');
 vm.runInNewContext(src,{wx,require:p=>require('../'+p.replace('./','')),globalThis:{requestAnimationFrame:f=>{next=f;},__jjDevHook:x=>{hook=x;}},setTimeout});
 next(1000);assert.ok(ran.includes('雪松镇圣诞集市'));
 const t={identifier:61,clientX:65,clientY:342};events.TouchStart({changedTouches:[t],touches:[t]});
 next(1044);const moved=hook.game.z; assert.ok(moved<31.5);
 events.TouchEnd({touches:[{identifier:71,clientX:800,clientY:0}]});next(1088);assert.equal(hook.game.z,moved);
 events.Hide();next(1132);events.Show();next(1300);assert.equal(hook.game.z,moved);
 const p=c.sites.find(p=>p.id==='restaurant');hook.game.x=p.dx;hook.game.z=p.dz;
 const button={identifier:73,clientX:734,clientY:378};events.TouchStart({changedTouches:[button],touches:[button]});next(1344);
 assert.equal(hook.game.inside,'restaurant');assert.ok(ran.includes('现喝一杯'));
 const drink={identifier:74,clientX:301,clientY:355};events.TouchStart({changedTouches:[drink],touches:[drink]});next(1388);
 assert.equal(hook.game.cocoa,'drink');
 events.TouchStart({changedTouches:[button],touches:[button]});assert.equal(hook.game.mode,'town');
});
