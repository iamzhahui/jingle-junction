'use strict';
const core=require('./town-core');
const api=wx, canvas=api.createCanvas(), ctx=canvas.getContext('2d');
const info=typeof api.getWindowInfo==='function'?api.getWindowInfo():api.getSystemInfoSync();
const w=info.windowWidth,h=info.windowHeight,dpr=Math.min(info.pixelRatio||1,2);
canvas.width=w*dpr; canvas.height=h*dpr;
ctx.scale(dpr,dpr);
const game=core.state(), j={id:null,x:0,y:0}, pad={x:65,y:h-65,r:39}, button={x:w-66,y:h-62,r:42};
const camera={x:game.x,z:game.z}, scale=Math.min(9.4,Math.max(6.1,w/93));
const art=api.createImage(); let artReady=false;
art.onload=()=>{artReady=true;};art.src='assets/chalet.png';
let active=true, last=0, framePending=false, frameTime=0;
const tau=Math.PI*2;
function rand(seed){const x=Math.sin(seed*123.47+15.5)*43758.5453;return x-Math.floor(x);}
function rgba(hex){return '#'+hex.toString(16).padStart(6,'0');}
function rose(x,y,r,fill,stroke){ctx.beginPath();ctx.arc(x,y,r,0,tau);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}}
function ellipse(x,y,rx,ry,c){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,tau);ctx.fillStyle=c;ctx.fill();}
function poly(points,c,edge){ctx.beginPath();ctx.moveTo(...points[0]);for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);ctx.closePath();ctx.fillStyle=c;ctx.fill();if(edge){ctx.strokeStyle=edge;ctx.stroke();}}
function line(a,b,c,thick=1){ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.lineWidth=thick;ctx.strokeStyle=c;ctx.stroke();}
function text(v,x,y,size,color='#fff6dd',align='left',bold=false){ctx.textAlign=align;ctx.textBaseline='middle';ctx.font=(bold?'600 ':'')+size+'px sans-serif';ctx.fillStyle=color;ctx.fillText(v,x,y);}
function box(x,y,width,height,fill,edge,r=12){const s=Math.min(r,height/2);ctx.beginPath();ctx.moveTo(x+s,y);ctx.arcTo(x+width,y,x+width,y+height,s);ctx.arcTo(x+width,y+height,x,y+height,s);ctx.arcTo(x,y+height,x,y,s);ctx.arcTo(x,y,x+width,y,s);ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(edge){ctx.strokeStyle=edge;ctx.lineWidth=1;ctx.stroke();}}
function P(x,z,alt=0){
 const dx=x-camera.x,dz=z-camera.z;
 return [w*.5+(dx-dz*.40)*scale,h*.52+(dx*.23+dz*.54)*scale-alt*scale*.77];
}
function depth(x,z){return x*.23+z*.54;}
function bushes(x,z,n){const a=P(x,z);const q=scale*n;
 ellipse(a[0]+q*.17,a[1]+1,q*.40,q*.15,'#293d57aa');
 ctx.fillStyle='#4c333e';ctx.fillRect(a[0]-q*.063,a[1]-q*.31,q*.13,q*.33);
 for(let k=0;k<3;k++){const kq=q*(.46-k*.078), y=a[1]-q*(.14+k*.21);
  poly([[a[0]-kq,y],[a[0]+kq,y],[a[0]+q*.03,y-q*.52]],['#214a50','#2e625d','#437b6c'][k]);
  poly([[a[0]-kq*.76,y-q*.085],[a[0]-kq*.18,y-q*.04],[a[0]+kq*.60,y-q*.20],[a[0]+q*.03,y-q*.52]],'#9cb5c8');
  if(n>2.5)for(let b=0;b<4;b++)rose(a[0]+(rand(x*3+k*13+b)-.5)*kq*1.14,y-q*(.1+rand(z+b)*.12),q*.027,b%2?'#f5bd73':'#ed8e85');
 }
}
const trees=Array.from({length:33},(_,i)=>{let a=i/33*tau, r=34+rand(i)*7;return {x:Math.cos(a)*r,z:Math.sin(a)*r,size:2.1+rand(i+100)*2.1};});
function cabin(c){
 const [x,y]=P(c.x,c.z), z=scale*(c.id==='restaurant'||c.id==='cinema'?8:5.9);
 if(x+z<0||x-z>w||y+z<0||y-z>h)return;
 ellipse(x+z*.18,y+z*.12,z*.58,z*.23,'#283650b5');
 if(c.id==='restaurant'&&artReady){ctx.drawImage(art,x-z*.67,y-z*.97,z*1.34,z*1.18);}
 else {
  const L=x-z*.48,R=x+z*.48,T=y-z*.48,H=z*.40,dx=z*.22,dy=-z*.15;
  poly([[L,T],[R,T],[R,T+H],[L,T+H]],rgba(c.wall),'#554454');
  poly([[R,T],[R+dx,T+dy],[R+dx,T+H+dy],[R,T+H]],'#684756');
  poly([[L-z*.10,T],[R+z*.05,T],[R+dx,T+dy],[x+dx*.54,T-z*.27+dy*.5],[x,T-z*.32]],rgba(c.roof));
  poly([[L-z*.10,T-z*.01],[x,T-z*.35],[R+z*.08,T-z*.01],[x+dx*.32,T-z*.25]],'#d7e5ee');
  for(let i=0;i<7;i++)line([L,T+H*(i+1)/8],[R,T+H*(i+1)/8],'#33283d62',1);
  for(let side of [-1,1]){
    const k=x+side*z*.31, ly=T+H*.29;
    box(k-z*.095,ly-z*.012,z*.19,z*.16,'#3e2f36',null,2);
    ctx.fillStyle=rgba(c.trim);ctx.fillRect(k-z*.072,ly+z*.005,z*.145,z*.119);
    line([k,ly],[k,ly+z*.126],'#a26a5b',1);line([k-z*.07,ly+z*.063],[k+z*.07,ly+z*.063],'#a26a5b',1);
  }
  box(x-z*.089,T+H*.34,z*.178,H*.66,'#4c3037','#a57757',2);
  rose(x+z*.049,T+H*.71,z*.02,'#ffd69c');
  for(let i=0;i<13;i++)rose(L+z*.96*i/12,T+z*.052*Math.sin(Math.PI*i/12),z*.022,i%2?'#ffeab8':'#f4ab7c');
 }
}
function ferris(angle){
 const [x,y]=P(core.map.WHEEL_X,core.map.WHEEL_Z,10.88),r=scale*7.9,k=.89;
 if(x+r<-25||x-r>w+25||y+r<-25||y-r>h+35)return;
 const g=P(core.map.WHEEL_X,core.map.WHEEL_Z,0);
 line([g[0]-r*.51,g[1]],[x,y],'#412c44',5);line([g[0]+r*.51,g[1]],[x,y],'#412c44',5);
 ctx.save();ctx.translate(x,y);ctx.scale(k,1); ctx.lineWidth=3;rose(0,0,r,null,'#392d49');ctx.lineWidth=1.6;rose(0,0,r-3,null,'#e8a075');
 for(let q=0;q<8;q++){
  const a=angle+q*tau/8, u=Math.cos(a)*r,v=Math.sin(a)*r;
  line([0,0],[u,v],'#9e7377',1.2);
  box(u-r*.15,v+r*.025,r*.30,r*.20,q%2?'#7b3e55':'#36585d','#e9bd82',3);
  line([u-r*.08,v+r*.09],[u+r*.08,v+r*.09],'#ffd499',2);
 }
 for(let q=0;q<32;q++){const a=q*tau/32;rose(Math.cos(a)*(r+1),Math.sin(a)*(r+1),q%4===0?2:1,'#f8ca90');}
 rose(0,0,4,'#ffce83');ctx.restore();
}
function flakes(t,n=68){
 for(let i=0;i<n;i++){
 const x=(rand(i)*w+t*(3+rand(i+1)*11))%w, y=(rand(i+131)*h+t*(11+rand(i+42)*27))%h;
 rose(x,y,.55+rand(i+200)*1.25,i%3?'#d6ebff90':'#ffffffde');
 }
}
function ground(){
 const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#16243c');sky.addColorStop(.57,'#3f5970');sky.addColorStop(1,'#536d81');
 ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
 ctx.lineCap='round';ctx.lineJoin='round';
 const plaza=P(0,0),r=core.map.PLAZA_RADIUS*scale;ellipse(plaza[0],plaza[1]+4,r,r*.60,'#79818b');ellipse(plaza[0],plaza[1],r-2,r*.60-2,'#a0a3a2');
 for(const lane of core.map.MARKET_LANES){
  const a=P(...lane.from),b=P(...lane.to);line(a,b,'#7f8c98',lane.width*scale*.67);line(a,b,'#a7aaa7',lane.width*scale*.57);
 }
 for(let i=0;i<198;i++){
  const x=(rand(i+400)-.5)*85,z=(rand(i+721)-.5)*90, q=P(x,z);
  if(q[0]<-10||q[0]>w+10||q[1]<0||q[1]>h)continue;
  ellipse(q[0],q[1],1+rand(i+300)*4,.8,i%3?'#b5c9d030':'#d2e5ec8f');
 }
}
function person(){
 let x,y;
 if(game.mode==='ride'){
 const p=P(core.map.WHEEL_X,core.map.WHEEL_Z,10.88), a=game.angle+Math.PI/2, r=scale*7.9;
 x=p[0]+Math.cos(a)*r*.89;y=p[1]+Math.sin(a)*r+4;
 } else [x,y]=P(game.x,game.z);
 const r=Math.max(6,scale*.9), a=Math.sin(game.step)*r*.20;
 ellipse(x,y+1,r*.79,r*.24,'#2a344fbd');
 line([x-r*.26,y-r*.44],[x-r*.32+a,y],'#3a2738',r*.24);line([x+r*.23,y-r*.44],[x+r*.27-a,y],'#3a2738',r*.24);
 box(x-r*.50,y-r*1.43,r,r*.99,'#ab3d4e','#513244',r*.25);
 line([x-r*.55,y-r*.53],[x+r*.55,y-r*.53],'#f2d8c1',r*.19);
 rose(x,y-r*1.61,r*.38,'#f2bf94');ellipse(x,y-r*1.47,r*.36,r*.16,'#f1e3d4');
 poly([[x-r*.45,y-r*1.76],[x+r*.39,y-r*1.76],[x+r*.20*game.facing,y-r*2.41]],'#b94657');
 rose(x+r*.20*game.facing,y-r*2.37,r*.14,'#f7e6db');
}
function interior(){
 const grad=ctx.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#311f32');grad.addColorStop(.70,'#744857');grad.addColorStop(1,'#4a303f');
 ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
 const x=w*.5,y=h*.54;
 for(let i=0;i<12;i++)line([w*i/12,0],[w*i/12,h*.72],'#311f365f',4);
 poly([[0,h*.72],[w,h*.72],[w,h],[0,h]],'#734b4c');
 for(let i=0;i<14;i++)line([x+(i-7)*16,h*.72],[w*i/10-w*.16,h],'#523842',2);
 for(let side of [-1,1]){
  const a=x+side*w*.31;box(a-48,h*.17,96,h*.38,'#422d3e','#b17e72',8);
  box(a-40,h*.19,80,h*.34,'#334b66',null,5);
  for(let i=0;i<14;i++)rose(a-34+rand(i+11)*69,h*(.20+rand(i+53)*.285),1.4,'#c4dcea');
  line([a,h*.19],[a,h*.52],'#c4907b',3);line([a-38,h*.35],[a+38,h*.35],'#c4907b',3);
 }
 if(game.inside==='restaurant'){
  box(x-55,y-60,110,97,'#554050','#ba8b79',6);box(x-36,y-43,72,62,'#312331',null,4);
  const fire=ctx.createRadialGradient(x,y+14,1,x,y+12,58);fire.addColorStop(0,'#ffd48bdb');fire.addColorStop(1,'#ec775100');ctx.fillStyle=fire;ctx.fillRect(x-75,y-55,150,111);
  for(let f=0;f<5;f++){const a=x+(f-2)*9, b=Math.sin(frameTime*7+f)*4;
   poly([[a-7,y+12],[a+7,y+12],[a+b,y-7-f*3]],f%2?'#ffc16e':'#e87959');}
 }else{
  for(let k=0;k<4;k++){const a=x+(k-1.5)*27;
  box(a-12,y-22,24,43,['#70545d','#9b745f','#627774','#ad7868'][k],'#e7b58e',4);}
 }
 ctx.fillStyle='#281d2b';ctx.fillRect(0,0,w,59);
 const [title,description]=core.texts[game.inside];text(title,24,27,21,'#ffdbab','left',true);text(description,26,76,13,'#ffe8cf');
 if(game.inside==='restaurant'){
  for(const [i,label] of ['现喝一杯','打包带走'].entries()){const p=foodButton(i);box(p.x,p.y,p.w,p.h,'#603b4e','#e9b681',16);text(label,p.x+p.w/2,p.y+p.h/2,14,'#ffe6c6','center',true);}
  if(game.cocoa)text(game.cocoa==='drink'?'喝到一杯热可可':'热可可已打包',w*.5,h*.70,14,'#ffcf8b','center');
 }
}
const foodButton=i=>({x:w*.5-104+i*111,y:h*.77,w:97,h:38});
function draw(ts){
 frameTime=ts; ctx.lineWidth=1;
 if(game.mode==='cabin')interior();
 else {
  if(game.mode==='ride'){camera.x+=(0-camera.x)*.16;camera.z+=(-43-camera.z)*.16;}
  else {camera.x+=(game.x-camera.x)*.18;camera.z+=(game.z-camera.z)*.18;}
  ground();
  const drawables=[...trees.map(t=>[depth(t.x,t.z),()=>bushes(t.x,t.z,t.size)]),...core.sites.filter(p=>p.kind==='cabin').map(c=>[depth(c.x,c.z),()=>cabin(c)]),
    [depth(0,0),()=>bushes(0,0,6)],[depth(0,-40),()=>ferris(game.angle)],[game.mode==='ride'?100:depth(game.x,game.z),person]];
  drawables.sort((a,b)=>a[0]-b[0]).forEach(v=>v[1]());flakes(ts);
  box(14,12,155,46,'#17253be7','#d4ad7f');text('雪松镇圣诞集市',26,28,16,'#ffe4bc','left',true);
  text('雪松镇 · 单人离线预览',26,46,10,'#bdd6e4');
  if(game.mode==='ride')text('星灯摩天轮 · 一圈后自动下车',w*.5,h*.12,16,'#ffdfa4','center',true);
  else {
   rose(pad.x,pad.y,pad.r,'#233449bc','#aac8d9');rose(pad.x+j.x*25,pad.y+j.y*25,14,'#cedfe7c4','#edf2f2');
   const n=core.nearest(game);if(n)text(n.zh,w*.5,48,16,'#ffe7b9','center',true);
  }
 }
 if(game.mode!=='ride'){
  const n=core.nearest(game), usable=game.mode==='cabin'||n;
  rose(button.x,button.y,button.r,usable?'#5e384ddc':'#293649a9',usable?'#edc68e':'#8ea3b4');
  text(game.mode==='cabin'?'出门':n?(n.kind==='ride'?'乘坐':'进屋'):'靠近后互动',button.x,button.y,game.mode==='cabin'||n?15:11,'#fff3df','center',true);
 }
}
function reset(){j.x=j.y=0;j.id=null;}
const coord=t=>[t.clientX??t.x,t.clientY??t.y], id=t=>t.identifier??0;
function update(x,y){const dx=x-pad.x,dy=y-pad.y,len=Math.hypot(dx,dy),s=Math.max(len,32);j.x=dx/s;j.y=dy/s;}
api.onTouchStart(e=>{
 for(const t of e.changedTouches||e.touches){const [x,y]=coord(t);
  if(game.mode==='cabin'&&game.inside==='restaurant')for(let i=0;i<2;i++){const p=foodButton(i);if(x>=p.x&&x<=p.x+p.w&&y>=p.y&&y<=p.y+p.h){core.cocoa(game,i?'pack':'drink');return;}}
  if(Math.hypot(x-button.x,y-button.y)<button.r+10){core.interact(game);reset();return;}
  if(game.mode==='town'&&j.id===null&&Math.hypot(x-pad.x,y-pad.y)<pad.r+25){j.id=id(t);update(x,y);}
 }
});
api.onTouchMove(e=>{for(const t of e.changedTouches||e.touches)if(j.id!==null&&id(t)===j.id)update(...coord(t));});
const end=e=>{if(!e||!(e.touches||[]).some(t=>id(t)===j.id))reset();};
api.onTouchEnd(end);api.onTouchCancel(()=>reset());
const request=typeof canvas.requestAnimationFrame==='function'?canvas.requestAnimationFrame.bind(canvas):typeof globalThis.requestAnimationFrame==='function'?globalThis.requestAnimationFrame.bind(globalThis):fn=>setTimeout(()=>fn(Date.now()),1000/30);
function schedule(){if(active&&!framePending){framePending=true;request(loop);}}
function loop(now){
 framePending=false;if(!active)return;
 if(!last||now-last>=1000/31){
   const dt=last?Math.min(.06,(now-last)/1000):.016;
   last=now;
   core.move(game,.93*j.x+.69*j.y,-.4*j.x+1.6*j.y,dt);draw(now/1000);
 }
 schedule();
}
if(typeof api.onHide==='function')api.onHide(()=>{active=false;reset();last=0;});
if(typeof api.onShow==='function')api.onShow(()=>{active=true;last=0;schedule();});
schedule();
if(typeof globalThis.__jjDevHook==='function')globalThis.__jjDevHook({game,core});
