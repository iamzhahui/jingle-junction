'use strict';
const map=require('./town-data');
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const sites=[
 ...map.CABINS.map(c=>({...c, kind:'cabin', dx:c.x+3.45*Math.sin(c.yaw),dz:c.z+3.45*Math.cos(c.yaw), range:3.8})),
 {id:'wheel',kind:'ride',zh:'星灯摩天轮',x:map.WHEEL_X,z:map.WHEEL_Z,dx:map.WHEEL_X,dz:map.WHEEL_BOARD_Z,range:4.6}
];
const texts={
 restaurant:['松木餐厅','窗边有暖炉，桌上摆着一杯热可可。'],
 vintage:['铃铛中古店','铜铃、雪花球，还有一只红色旧邮筒。'],
 cinema:['星光电影院','看看银幕前的暖红座位。此预览不播放影片。'],
 workshop:['礼物工坊','雪松木的桌上摆满了彩带和纸盒。'],
 reading:['炉边阅览室','打开书页时，窗外还在下雪。'],
 bakery:['姜饼面包房','新出炉的姜饼带着肉桂香气。'],
 toyshop:['星铃玩具店','架子上有会转动的小木马。']
};
const state=()=>({x:map.MARKET_SPAWN.x,z:map.MARKET_SPAWN.z,mode:'town',inside:null,elapsed:0,angle:0,facing:1,step:0,cocoa:null,visited:[]});
function nearest(s){
 let best=null, ds=Infinity;
 for(const p of sites){const d=Math.hypot(s.x-p.dx,s.z-p.dz);if(d<=p.range&&d<ds){best=p;ds=d;}}
 return best;
}
function move(s,dx,dz,dt){
 dt=clamp(dt,0,.06); s.angle=(s.angle+dt*.53)%(Math.PI*2);
 if(s.mode==='ride'){s.elapsed+=dt;if(s.elapsed>=12){s.mode='town';s.elapsed=0;s.x=map.WHEEL_X;s.z=map.WHEEL_BOARD_Z+1;} return;}
 if(s.mode!=='town')return;
 const length=Math.hypot(dx,dz); if(length<.06)return;
 const speed=13*Math.min(1,length), x=clamp(s.x+dx/length*speed*dt,-36,36),z=clamp(s.z+dz/length*speed*dt,-36,42);
 const inside=(x,z)=>sites.some(c=>c.kind==='cabin' && Math.hypot(x-c.x,z-c.z)<2.55);
 // Axis splitting makes cabin collisions slide instead of stopping the joystick.
 if(!inside(x,s.z))s.x=x;
 if(!inside(s.x,z))s.z=z;
 if(Math.abs(dx)>.2)s.facing=dx<0?-1:1;
 s.step+=speed*dt*2;
}
function interact(s){
 if(s.mode==='ride')return 'riding';
 if(s.mode==='cabin'){s.mode='town';s.inside=null;return 'exit';}
 const n=nearest(s);
 if(!n)return 'not-near';
 if(n.kind==='ride'){s.mode='ride';s.elapsed=0;return 'boarded';}
 s.mode='cabin';s.inside=n.id;
 if(!s.visited.includes(n.id))s.visited.push(n.id);
 return 'entered';
}
function cocoa(s,choice){
 if(s.mode!=='cabin'||s.inside!=='restaurant'||!['drink','pack'].includes(choice))return false;
 s.cocoa=choice;return true;
}
module.exports={map,sites,texts,state,nearest,move,interact,cocoa};
