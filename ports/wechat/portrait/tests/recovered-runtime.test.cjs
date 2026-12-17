'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const fs=require('node:fs'),path=require('node:path'),esbuild=require('esbuild'),vm=require('node:vm'),mod={exports:{}};
vm.runInNewContext(esbuild.transformSync(fs.readFileSync(path.join(__dirname,'../music.js'),'utf8'),{format:'cjs'}).code,{module:mod});
const {createMusic}=mod.exports;
const load=name=>{const sandbox={module:{exports:{}}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..',name),'utf8'),sandbox);return sandbox.module.exports;};
const launch=load('startup.js'),paths=load('canvas-paths.js');
test('old mute does not suppress original music; first native gesture retries playback; hide and show are balanced',()=>{
 const hooks={},events={};let plays=0,pauses=0;
 const audio={play(){plays++;if(plays===1)throw Error('needs tap');},pause(){pauses++;},onPlay(f){events.play=f;},onError(f){events.error=f;}};
 const music=createMusic({createInnerAudioContext:()=>audio,getStorageSync:()=>false,onHide:f=>{hooks.hide=f;},onShow:f=>{hooks.show=f;}});
 assert.equal(audio.loop,true);assert.equal(audio.src,'winter-night.wav');
 music.sceneReady();assert.equal(plays,1);music.firstTouch();assert.equal(plays,2);
 events.play();music.firstTouch();assert.equal(plays,2);
 hooks.hide();assert.equal(pauses,1);music.firstTouch();assert.equal(plays,2);
 hooks.show();assert.equal(plays,3);events.error();music.firstTouch();assert.equal(plays,4);
 assert.doesNotThrow(()=>createMusic({}).sceneReady());
});
test('opaque Canvas without roundRect creates original sign path without replacing context methods',()=>{
 const calls=[];
 const context=Object.freeze(Object.fromEntries(['moveTo','arc','lineTo','closePath'].map(k=>[k,(...args)=>calls.push([k,...args])])));
 paths.roundRectPath(context,8,8,404,84,22);
 assert.deepEqual(calls.filter(x=>x[0]==='arc').map(x=>x.slice(1,4)),[[390,30,22],[390,70,22],[30,70,22],[30,30,22]]);
 assert.ok(calls.some(x=>x[0]==='closePath'));
});
test('startup shows a native prompt, then clears it upon actual first rendered frame',()=>{
 const timeouts=[], cleared=[], markers=[];
 const diagnostic=launch({showLoading:o=>markers.push(o.title),hideLoading:()=>markers.push('done')},()=>()=>({}),()=>({}),()=>({start(){}}),
   {setTimeout:(f,n)=>{timeouts.push([f,n]);return n;},clearTimeout:n=>cleared.push(n)});
 assert.ok(markers[0].includes('启动'));
 timeouts.find(x=>x[1]===25)[0]();
 diagnostic.firstFrame();assert.equal(markers.at(-1),'done');assert.ok(cleared.includes(25000));
});
