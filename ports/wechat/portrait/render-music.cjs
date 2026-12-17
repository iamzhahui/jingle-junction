'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),esbuild=require('esbuild');
const mod={ exports:{} };
vm.runInNewContext(esbuild.transformSync(fs.readFileSync(path.join(__dirname,'../../../app/winter-score.js'),'utf8'),{format:'cjs'}).code,{module:mod});
const {beat,winterBars,scheduleWinterBar}=mod.exports;
module.exports=function renderWinterNight(dest){
 const rate=16000,samples=Math.round(winterBars.length*beat*6*rate),pcm=new Float64Array(samples);
 const felt=[1,.27,.108,.039,.016,.009],hammer=[.03,.3,.37,.25,.18,.09,.07,.04,.02];
 function note(start,pitch,level,tail=1){
  const freq=440*2**((pitch-69)/12);
  function mode(modes,ratio,strength,attack,decay){
   const length=decay*tail,loud=level*strength,fall=Math.log(.00001/loud)/(length-attack),at=Math.round(start*rate),step=2*Math.PI*freq*ratio/rate;
   for(let i=0;i<Math.ceil(rate*length);i++){
    const t=i/rate,amp=t<attack?loud*t/attack:loud*Math.exp((t-attack)*fall);let sum=0;
    for(let k=0;k<modes.length&&freq*ratio*(k+1)<rate/2;k++)sum+=modes[k]*Math.sin(step*(k+1)*i);
    pcm[(at+i)%samples]+=amp*sum;
   }
  }
  mode(felt,1,.76,.012,4.75);mode(felt,1.00184,.35,.017,3.7);mode(hammer,1.001,.22,.003,.58);
 }
 for(let bar=0;bar<winterBars.length;bar++)scheduleWinterBar(bar*beat*6,bar,note);
 const w=Buffer.alloc(44+samples*2);
 w.write('RIFF');w.writeUInt32LE(w.length-8,4);w.write('WAVEfmt ',8);w.writeUInt32LE(16,16);
 w.writeUInt16LE(1,20);w.writeUInt16LE(1,22);w.writeUInt32LE(rate,24);w.writeUInt32LE(rate*2,28);
 w.writeUInt16LE(2,32);w.writeUInt16LE(16,34);w.write('data',36);w.writeUInt32LE(samples*2,40);
 for(let i=0;i<samples;i++){const v=(pcm[i]+.135*(pcm[(i+samples-2096)%samples]+pcm[(i+samples-3248)%samples]))*.61;w.writeInt16LE(Math.round(Math.max(-1,Math.min(1,v))*32767),44+2*i);}
 fs.writeFileSync(dest,w);
};
