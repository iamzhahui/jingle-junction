import * as THREE from "three";
import {traits} from "../../../app/town";
import type {AvatarId} from "../../../app/market-scene";
export const avatars=[["santa","圣诞老人"],["elf","圣诞精灵"],["reindeer","驯鹿伙伴"],["snowman","雪人朋友"],["gingerbread","姜饼人"],["visitor","冬日游客"]] as const;
export function avatarEntrance(wx:any,host:any,enter:(a:AvatarId,name:string)=>()=>void){
 const key="jj-portrait-avatar-v1";let saved:any;
 try{saved=wx.getStorageSync(key);}catch{}
 let active:AvatarId=avatars.some(([id])=>id===saved?.avatar)?saved.avatar:"visitor", name=saved?.name??"Merry", dirty=true,done=false,cleanup:(()=>void)|undefined,raf=0;
 const r=new THREE.WebGLRenderer({canvas:host.canvas,context:host.gl,alpha:false}),scene=new THREE.Scene(),eye=new THREE.OrthographicCamera(-1,1,1,-1,0,2);
 const canvas=host.element("canvas"),c=canvas.getContext("2d"),mytex=new THREE.CanvasTexture(canvas);
 mytex.colorSpace=THREE.SRGBColorSpace;r.outputColorSpace=THREE.SRGBColorSpace;
 const mat=new THREE.MeshBasicMaterial({map:mytex,toneMapped:false}),mesh=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);
 mesh.position.z=-1;scene.add(mesh);
 const photos=Object.fromEntries(avatars.map(([id])=>{const im=host.element("img");im.addEventListener("load",()=>dirty=true);im.src="/cinema/cast/"+id+".png";return [id,im];}));
 let hits:{x:number;y:number;w:number;h:number;act:()=>void}[]=[];
 const release=()=>{cancelAnimationFrame(raf);wx.offTouchStart?.(tap);r.dispose();mat.dispose();mytex.dispose();mesh.geometry.dispose();};
 const begin=()=>{if(done)return;done=true;try{wx.setStorageSync(key,{avatar:active,name});}catch{}
 release();try{cleanup=enter(active,name);}catch(error){console.error(error);wx.showModal?.({title:"进入集市失败",content:"请退出后重新进入小游戏。",showCancel:false});}};
 function tap(e:any){if(done)return;const p=(e.changedTouches??e.touches)?.[0];if(p){const x=p.clientX??p.x,y=p.clientY??p.y;hits.find(h=>x>=h.x&&x<=h.x+h.w&&y>=h.y&&y<=h.y+h.h)?.act();}}
 function frame(){
  if(done)return;
  const s=host.sizes(),w=s.windowWidth,h=s.windowHeight;
  if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h;r.setSize(w,h,false);dirty=true;}
  if(dirty){
   dirty=false;hits=[];
   const top=Math.max(39,s.safeArea?.top??0)+16,bottom=Math.min(h,s.safeArea?.bottom??h)-12, card=top+101,grid=card+71,x=20,iw=w-40, cw=(iw-16)/3, ch=Math.max(41,Math.min(123,(bottom-grid-129)/2));
   const box=(x:number,y:number,w:number,h:number,col:string,stroke?:string)=>{const radius=Math.min(14,h/2);c.beginPath();c.moveTo(x+radius,y);c.arcTo(x+w,y,x+w,y+h,radius);c.arcTo(x+w,y+h,x,y+h,radius);c.arcTo(x,y+h,x,y,radius);c.arcTo(x,y,x+w,y,radius);c.closePath();c.fillStyle=col;c.fill();if(stroke){c.strokeStyle=stroke;c.stroke();}};
   const text=(t:string,x:number,y:number,font:string,col:string,mw=iw)=>{c.font=font;c.textAlign="left";c.textBaseline="top";c.fillStyle=col;c.fillText(t,x,y,mw);};
   const bg=c.createLinearGradient(0,0,w,h);bg.addColorStop(0,"#25344b");bg.addColorStop(1,"#081021");
   c.fillStyle=bg;c.fillRect(0,0,w,h);
   for(let j=0;j<42;j++){c.fillStyle=j%3?"#dce9ff55":"#ffe7b57a";c.fillRect((j*97)%w,(j*73)%h,1+j%2,1+j%2);}
   text("✦ JINGLE JUNCTION  /  雪松镇 · 冬至灯会",x,top,"bold 11px Georgia","#ecc17b");
   text("今夜，点亮雪松镇。",x,top+23,"bold 29px Songti SC, serif","#fff0d0");
   text("从南门的圣诞市集出发，捧杯热可可逛到树下。",x,top+67,"13px sans-serif","#d4dce4");
   box(12,card,w-24,bottom-card,"#132438","#e7c48b55");
   text("雪松镇 · 居民证",x+6,card+12,"bold 11px sans-serif","#ecc17b");
   text("选一位冬日旅伴",x+6,card+32,"bold 23px Songti SC, serif","#fff0d0");
   avatars.forEach(([id,t],i)=>{const px=x+i%3*(cw+8),py=grid+Math.floor(i/3)*(ch+8),im=photos[id]?.drawable;box(px,py,cw,ch,id===active?"#443b39":"#1d3048",id===active?"#f0c77f":"#e7c48b42");if(im?.width&&im?.height){const hh=ch-24,ww=Math.min(cw-12,hh*im.width/im.height);c.drawImage(im,px+(cw-ww)/2,py+2,ww,hh);}text(t,px+7,py+ch-19,"12px sans-serif","#fff0d0",cw-12);hits.push({x:px,y:py,w:cw,h:ch,act:()=>{active=id;dirty=true;}});});
   const y=grid+(ch+8)*2;
   box(x,y,iw,36,"#1d3048","#e7c48b42");text("你的昵称　"+name+"　✎",x+9,y+10,"14px sans-serif","#fff0d0",iw-18);
   hits.push({x,y,w:iw,h:36,act:()=>wx.showModal?.({title:"你的昵称",editable:true,placeholderText:name,success:(v:any)=>{if(v.confirm&&typeof v.content==="string"){const clean=v.content.replace(/[\u0000-\u001f\u007f<>]/g,"").trim().slice(0,12);if(clean){name=clean;dirty=true;}}}})});
   text(traits[active],x,y+44,"11px sans-serif","#d4dce4");
   box(x,y+61,iw,42,"#f7ce8d");text("进入集市",w/2-31,y+74,"bold 16px sans-serif","#201808");hits.push({x,y:y+61,w:iw,h:42,act:begin});
   mytex.needsUpdate=true;r.render(scene,eye);host.onFrame?.();
  }
  raf=requestAnimationFrame(frame);
 }
 wx.onTouchStart(tap);frame();return ()=>{if(!done){done=true;release();}else cleanup?.();};
}
