import * as T from "three";
import {streetSnack} from "./street-snack";
import type {SnackOrder} from "../lib/market-stalls";
import {installSeating,type Sitting} from "./seating";
import {furnish} from "./interior-furnish";
import {seller} from "./kiosk-life";
import {guests} from "./indoor-guests";
import {shopkeeper} from "./shopkeeper";
import {buildAvatar,disposeAvatar,poseAvatar} from "./market-avatar";
import {dress} from "./cinema-park";
import {stepSound} from "./cinema-sound";
import type {GameInput} from "./town-keys";
import type {AvatarId} from "./market-scene";
import type {CabinId} from "../lib/market-cabins";
import type {CastId} from "./market-avatar-skin";
import {batchMarketScenery} from "./market-rendering";

export type InteriorId=CabinId|"cocoa"|"lodge"|`stall${number}`;
export type Visit={id:CabinId|"cocoa"|"lodge";name:string};
export const isStall=(id:InteriorId):id is `stall${number}`=>id.startsWith("stall");
export type Portal={
  talking?:number|null; sale?:{index:number;serial:number;until?:number};
  gesture?:"wave"|"stretch";slideReady?:boolean;slideQueued?:boolean;
  snack:SnackOrder|null;finishSnack:()=>void;coasterView:number;speed:(v:number)=>void;sitting:Sitting|null;sit:(i:number)=>void;ordering:boolean;sales:number;request:Visit|null;exit:boolean;service:()=>void;ready:boolean;atExit:boolean};
export const stallId=(i:number):InteriorId=>i===0?"cocoa":`stall${i}`;
export const vendorFor=(id:InteriorId)=>id==="cocoa"?0:id.startsWith("stall")?Number(id.slice(5)):null;
export const serviceNames={
  restaurant:"入座点餐",cinema:"选座看电影",workshop:"制作礼物",reading:"坐下阅读",
  vintage:"挑选旧物",bakery:"选购面包",toyshop:"挑选玩具",cocoa:"点热可可",lodge:"喝热汤暖身"
};
type Block=(x:number,z:number,hx:number,hz:number)=>void;
const wood=0x643f30, gold=0xddaa58, pine=0x174435;
const tau=Math.PI*2;
const hues=[0x77332c,0x315e4e,0x952e36,0x425378,0x315b57,0x824332];
const ash=[0x7b4931,0x965d3d,0x945538,0x86533b,0x885039];
const hosts:Record<string,CastId>={restaurant:"walker",vintage:"john",workshop:"elf",bakery:"nora",reading:"mia",toyshop:"santa",cocoa:"nora",lodge:"john"};

function shell(room:T.Group,visit:Visit,exitTargets:T.Object3D[]){
 const {id}=visit;
 const vendor=vendorFor(id);
 const accent=hues[(vendor??Object.keys(serviceNames).indexOf(id))%hues.length];
 const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,12,8);
 const paints=new Map<number,T.Material>();
 function paint(hex:number){
   if(!paints.has(hex))paints.set(hex,new T.MeshStandardMaterial({color:hex,roughness:.75}));
   return paints.get(hex)!;
 }
 const flame=new T.MeshBasicMaterial({color:new T.Color(3.2,1.5,.52)});
 function item(parent:T.Object3D,g:T.BufferGeometry,m:number|T.Material,x:number,y:number,z:number,w:number,h:number,d:number){
   const obj=new T.Mesh(g,typeof m==="number"?paint(m):m);
   obj.position.set(x,y,z);obj.scale.set(w,h,d);parent.add(obj);return obj;
 }
 const box=(parent:T.Object3D,m:number|T.Material,x:number,y:number,z:number,w:number,h:number,d:number)=>item(parent,cube,m,x,y,z,w,h,d);
 const ball=(parent:T.Object3D,m:number|T.Material,x:number,y:number,z:number,w:number,h:number,d:number)=>item(parent,sphere,m,x,y,z,w,h,d);
 const sign=(parent:T.Object3D,text:string,y:number,z:number,width:number)=>{
   const c=document.createElement("canvas");c.width=768;c.height=140;
   const ctx=c.getContext("2d")!;
   ctx.fillStyle="#10352e";ctx.fillRect(0,0,768,140);ctx.strokeStyle="#d6a661";ctx.lineWidth=5;ctx.strokeRect(9,9,750,122);
   ctx.fillStyle="#ffedb7";ctx.textAlign="center";ctx.font='bold 70px "Songti SC",serif';ctx.fillText(text,384,94,690);
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
   const obj=new T.Mesh(new T.PlaneGeometry(width,width/5.48),new T.MeshBasicMaterial({map,toneMapped:false}));
   obj.position.set(0,y,z);parent.add(obj);
 };
 // Random-length oak floor boards with inlaid runners and beam ceilings.
 box(room,0x301b19,0,-.07,0,12.2,.1,12.2);
 for(let j=0;j<36;j++){
   const x=j/3-5.833;
   for(let k=-1;k<4;k++){
     const a=Math.max(-6,-6+k*3+j%4*.75),b=Math.min(6,-3+k*3+j%4*.75);
     if(b>a)box(room,ash[(j*7+k+2)%5],x,-.03,(a+b)/2,.327,.06,b-a-.006);
   }
 }
 box(room,0x43282b,0,.009,1,2.85,.018,9.94);
 box(room,accent,0,.021,1,2.75,.012,9.86);
 for(const side of [-1,1])for(const x of [1.19,1.27])box(room,gold,side*x,.029,1,.022,.005,9.79);
 for(let i=-3;i<=5;i++){
   for(const s of [-1,1])box(room,0xc39259,1.07*s,.031,i,.098,.005,.098).rotation.y=.785;
 }
 box(room,0x573020,0,4.87,0,12.1,.15,12.1);
 for(let i=-5;i<=5;i+=2)box(room,0x3b221c,0,4.64,i,12.1,.32,.26);
 // A distant view through each bay window, with timber mullions in front.
 const view=new T.TextureLoader().load("/cinema/winter.jpg");view.colorSpace=T.SRGBColorSpace;
 const glass=new T.MeshBasicMaterial({map:view,color:0x9db4d7});
 for(let k=0;k<4;k++){
   const wall=new T.Group();wall.rotation.y=k*Math.PI/2;
   wall.position.set(-6*Math.sin(wall.rotation.y),0,-6*Math.cos(wall.rotation.y));room.add(wall);
   box(wall,id==="cinema"?0x3c2127:0xad7550,0,2.4,-.07,12,.14+4.8,.14);
   for(let i=0;i<14;i++)box(wall,0x754930,0,.16+i*.332,.001,12,.023,.02);
   box(wall,wood,0,.55,.058,12,1.1,.12);box(wall,gold,0,1.105,.1,12,.046,.11);
   for(let x=-5.8;x<6;x+=1.16)box(wall,0x43251d,x,.54,.133,.061,1.07,.064);
   for(const x of [-5.84,-.06,5.84])box(wall,0x4a271c,x,2.4,.095,.24,4.8,.21);
   if(k%2)for(const x of [-2.5,2.5]){
     box(wall,wood,x,2.49,.11,2.86,2.29,.17);
     box(wall,glass,x,2.49,.215,2.58,2.04,.01);
     for(const dx of [-1.28,-.42,.42,1.28])box(wall,wood,x+dx,2.49,.249,.052,2.08,.06);
     box(wall,wood,x,2.5,.251,2.58,.054,.065);
     box(wall,0x482825,x,1.4,.22,3,.14,.38);
     for(const s of [-1,1])for(let i=0;i<4;i++){
       box(wall,accent,x+s*(1.05+.106*i),2.59,.31-(i%2)*.055,.145,2.27,.14);
     }
     for(let i=0;i<=18;i++)ball(wall,i%3?pine:flame,x-1.4+i*.155,3.72-.23*Math.sin(Math.PI*i/18),.37,.105,.086,.101);
   }
   if(k===2){
     box(wall,0x3c221c,0,1.57,.206,2.65,3.14,.24);
     for(let i=-4;i<=4;i++)box(wall,accent,i*.254,1.48,.35,.246,2.96,.09);
     for(const y of [.21,1.47,2.86])box(wall,gold,0,y,.406,2.28,.061,.039);
     ball(wall,gold,.92,1.23,.5,.081,.081,.081);
     sign(wall,"返 回 广 场",3.53,.265,2.52);
     const target=box(wall,wood,0,1.93,.53,2.7,3.93,.04);
     target.visible=false;exitTargets.push(target);
   }
 }
 // Suspended ring chandeliers; warm pools stay fixed over the tables.
 for(const z of [-1.5,2.35]){
   const h=3.82;
   box(room,wood,0,4.32,z,.047,1,.047);
   const hoop=new T.Mesh(new T.TorusGeometry(.81,.042,7,36),paint(gold));hoop.rotation.x=Math.PI/2;hoop.position.set(0,h,z);room.add(hoop);
   for(let j=0;j<12;j++){
     const x=.81*Math.cos(tau*j/12),a=z+.81*Math.sin(tau*j/12);
     ball(room,flame,x,h-.065,a,.075,.138,.075);
     box(room,gold,x,h+.055,a,.12,.11,.12);
     if(!(j%3))box(room,gold,x*.5,4.15,(a+z)*.5,.026,1.1,.026).rotation.set(-Math.sin(tau*j/12)*.88,0,Math.cos(tau*j/12)*.88,"ZXY");
   }
 }
}

const proportions:Record<string,number>={cinema:.79,restaurant:.79,lodge:.70,cocoa:.75};
export function interior(visit:Visit,avatar:AvatarId,service:()=>void,exit:()=>void){
 const {id}=visit;
 const index=vendorFor(id);
 const scale=proportions[id]??.73;
 const scene=new T.Scene();
 const camera=new T.PerspectiveCamera(68,1,.046,80);
 const space=new T.Group(),room=new T.Group(),decor=new T.Group();
 space.scale.set(scale,1,scale);
 scene.add(space);space.add(room,decor);
 const exitHits:T.Object3D[]=[];
 const blocks:number[][]=[];
 const block:Block=(...bounds)=>blocks.push(bounds);
 shell(room,visit,exitHits);
 batchMarketScenery(room,room.children.slice(),new Set(),new Set(exitHits));
 const tick=furnish(decor,id,block);
 const actor=buildAvatar(avatar,"");
 const held=streetSnack(actor);
 const owner=seller(index??3,avatar,hosts[id]);
 const host=buildAvatar(owner,"");
 actor.scale.set(1/scale,1,1/scale);host.scale.copy(actor.scale);
 host.position.set(0,0,-4.64);
 block(0,host.position.z,.4/scale,.27/scale);
 space.add(actor,host);
 const merchant=shopkeeper(space,host,id,scale);
 const tables=installSeating(space,id,scale,blocks,avatar);
 const fixedCount=blocks.length;
 const patrons=guests(space,id,avatar,blocks,scale);
 const wear=dress(actor,avatar);
 actor.position.set(0,0,3.05);actor.rotation.y=Math.PI;
 scene.background=new T.Color(0x34271f);
 scene.add(new T.HemisphereLight(0xffebcd,0xc89874,1.37));
 const lighting=[[0,3.45,-1.7,29,0xffd097],[0,3.52,2.28,32,0xffcf86],[3,2.6,-3.7,13,0xffb675],[-4,2.8,0,16,0xd4e8ff]];
 for(const [x,y,z,power,col] of lighting){
   const light=new T.PointLight(col,power,10,2);light.position.set(x,y,z);space.add(light);
 }
 const pad=(avatar==="reindeer"?.54:.352)/scale;
 const clear=(x:number,z:number)=>{
   if(Math.abs(x)>5.67-pad||Math.abs(z)>5.67-pad)return false;
   return !blocks.some(([cx,cz,w,d])=>Math.abs(cx-x)<w+pad&&Math.abs(cz-z)<d+pad);
 };
 const floor=new T.Plane(new T.Vector3(0,1,0),0);
 const dest=actor.position.clone(),aim=new T.Vector3(),delta=new T.Vector3();
 const ray=new T.Raycaster();
 const view={yaw:0,pitch:.305,distance:3.75};
 const nearExit=()=>actor.position.z>4.38&&Math.abs(actor.position.x)<1.27;
 let occupied=false,pan=0;
 let walkingOut=false,lastSales=0,deliveryUntil=-1,focus=0;
 const pos=actor.position;
 const shadowMat=new T.MeshBasicMaterial({color:0x200e14,transparent:true,opacity:.32,depthWrite:false});
 const shadow=new T.Mesh(new T.CircleGeometry(.355/scale,24),shadowMat);shadow.rotation.x=-Math.PI/2;space.add(shadow);
 return {
   nearExit,
   orbit:view,
   tap:(pointer:T.Vector2,portal:Portal)=>{
     if(occupied||portal.ordering||portal.sitting)return;
     ray.setFromCamera(pointer,camera);
     const chair=ray.intersectObjects(tables.hits,false)[0];
     if(chair){portal.sit(chair.object.userData.seat);return}
     if(ray.intersectObjects(exitHits,false).length){exit();return}
     const p=ray.ray.intersectPlane(floor,new T.Vector3());
     if(!p)return;
     p.divideScalar(scale);
     if(p.z<-3||Math.abs(p.x)>5.6){service();return}
     if(p.z>4.5&&Math.abs(p.x)<1.25){exit();return}
     if(clear(p.x,p.z))dest.copy(p);else service();
   },
   draw:(renderer:T.WebGLRenderer,control:GameInput,dt:number,now:number,ratio:number,cape:number,ordering:boolean,sales:number,sitting:Sitting|null,portal:Portal)=>{
     if(sitting){
       held.tick(0,portal.snack,true);
       if(!occupied){dest.copy(pos);pan=0}
       occupied=true;lastSales=sales;focus=0;deliveryUntil=-1;
       shadow.visible=false;wear(cape,now,true);
       if(control.recenter){pan=0;control.recenter=false}
       pan=T.MathUtils.clamp(pan+(control.yaw??0)*dt*1.3,-.88,.88);
       tables.sit(actor,sitting,dt,camera,ratio,pan);
       poseAvatar(host,0,dt);
       merchant.tick(dt,now,pos,sitting.phase==="preparing",sales);
       patrons.tick(dt,now,pos);tick(now);
       renderer.render(scene,camera);return;
     }
     if(occupied){
       tables.stand(actor);dest.copy(pos);occupied=false;
       if(!clear(pos.x,pos.z)){pos.set(0,0,3.05);dest.copy(pos)}
       if(camera.view?.enabled)camera.clearViewOffset();
     }
     if(control.stop||ordering){dest.copy(pos);control.stop=false}
     if(control.recenter){view.yaw=actor.rotation.y-Math.PI;view.pitch=.305;control.recenter=false}
     view.yaw+=(control.yaw??0)*dt*1.98;
     view.pitch=T.MathUtils.clamp(view.pitch+(control.pitch??0)*dt,-.12,.72);
     if(lastSales!==sales){lastSales=sales;deliveryUntil=now+3.08}
     const c=Math.cos(view.yaw),s=Math.sin(view.yaw);
     delta.set(control.x*c+control.z*s,0,control.z*c-control.x*s);
     const manual=delta.lengthSq()>.001;
     if(!manual)delta.subVectors(dest,pos);
     if(manual)deliveryUntil=-1;
     const dist=delta.length();
     const step=Math.min((control.sprint?4.6:2.96)*dt/scale,dist);
     let moved=0;
     if(dist>.028&&!ordering){
       delta.multiplyScalar(step/dist);
       const x=pos.x,z=pos.z;
       if(clear(x+delta.x,z))pos.x+=delta.x;
       if(clear(pos.x,z+delta.z))pos.z+=delta.z;
       moved=Math.hypot(pos.x-x,pos.z-z);
       if(manual||moved<.0001)dest.copy(pos);
       actor.rotation.y=Math.atan2(delta.x,delta.z);
       if(!walkingOut&&manual&&nearExit()&&pos.z>4.86&&delta.z>.002){
         walkingOut=true;exit();
       }
     }
     if(moved>.003)stepSound();
     wear(cape,now,false);
     poseAvatar(actor,moved*scale,dt);poseAvatar(host,0,dt);
     merchant.tick(dt,now,pos,ordering,sales);
     patrons.tick(dt,now,pos);
     shadow.position.set(pos.x,.043,pos.z);
     camera.aspect=ratio;
     const serving=ordering||deliveryUntil>now;
     focus=T.MathUtils.damp(focus,Number(serving),7,dt);
     const mobile=window.innerWidth<=960&&window.innerHeight>530;
     const shift=mobile?0:.31*focus;
     const h=Math.max(0,Math.sin(view.pitch)*view.distance);
     const dx=s*view.distance,dz=c*view.distance;
     const bound=(v:number,d:number)=>Math.abs(d)<.0001?1:(Math.sign(d)*5.40-v)/d;
     let factor=Math.max(0,Math.min(1,bound(pos.x,dx),bound(pos.z,dz)));
     for(let i=0;i<fixedCount;i++){
       const [x,z,hx,hz]=blocks[i];
       if(Math.abs(x)<2.75&&Math.abs(z)<4.4)continue;
       const u=(x-pos.x)/(dx||1e-8),v=(z-pos.z)/(dz||1e-8);
       const ex=(hx+.14)/Math.max(1e-8,Math.abs(dx)),ez=(hz+.14)/Math.max(1e-8,Math.abs(dz));
       const entry=Math.max(u-ex,v-ez);
       if(entry>=0&&entry<Math.min(u+ex,v+ez))factor=Math.min(factor,entry);
     }
     const back=view.distance*factor*scale;
     actor.visible=back>1.1&&focus<.25;
     camera.position.set((pos.x+dx*factor)*scale,back>1.1?Math.min(4.26,1.46+h+.36*(1-factor)):1.58,(pos.z+dz*factor)*scale);
     aim.set((pos.x-2.1*s)*scale,back>1.1?1.19-view.pitch*.65:1.56-view.pitch,(pos.z-2.1*c)*scale);
     if(focus>.001){
       camera.position.lerp(delta.set(-.26,1.87,-1.18*scale),focus);
       aim.lerp(delta.set(shift*2.39,1.43,-4.6*scale),focus);
     }
     if(portal.snack&&actor.visible&&!serving&&moved<.002){
       const face=Math.atan2(camera.position.x-pos.x*scale,camera.position.z-pos.z*scale);
       actor.rotation.y+=Math.atan2(Math.sin(face-actor.rotation.y),Math.cos(face-actor.rotation.y))*(1-Math.exp(-5*dt));
     }
     if(held.tick(dt,portal.snack,serving||!actor.visible))portal.finishSnack();
     shadow.visible=actor.visible;
     camera.fov=68-17*focus;
     camera.lookAt(aim);camera.updateProjectionMatrix();
     if(mobile&&serving)camera.setViewOffset(ratio,1,0,ordering?.14:.055,ratio,1);
     else if(camera.view?.enabled)camera.clearViewOffset();
     tick(now);
     renderer.render(scene,camera);
   },
   dispose:()=>{
     held.dispose();tables.dispose();merchant.dispose();patrons.dispose();disposeAvatar(actor);disposeAvatar(host);
     const mats=new Set<T.Material>(),geo=new Set<T.BufferGeometry>();
     const clean=(o:T.Object3D)=>{
       if(o instanceof T.SkinnedMesh||o instanceof T.Sprite)return;
       if(o instanceof T.InstancedMesh)o.dispose();
       if(o instanceof T.Mesh||o instanceof T.Points||o instanceof T.Line){
         geo.add(o.geometry);
         const materials=Array.isArray(o.material)?o.material:[o.material];
         materials.forEach((m:T.Material)=>mats.add(m));
       }
     };
     scene.traverse(clean);actor.traverse(clean);
     mats.forEach(m=>{if("map" in m && m.map instanceof T.Texture)m.map.dispose();m.dispose()});
     geo.forEach(g=>g.dispose());
   }
 };
}
