import * as T from "three";
import {seatAvatar,poseAvatar} from "./market-avatar";
import type {InteriorId} from "./interior-world";
import type {AvatarId} from "./market-scene";
import {tableService} from "./table-service";

type Seat={name:string;x:number;z:number;h:number;yaw:number;tx:number;tz:number;top:number};
export type Meal={name:string;cost:number;vendor?:number;gift?:string};
export type Sitting={index:number;phase:"menu"|"preparing"|"served"|"eating"|"finished"|"film";meal?:Meal};
const half=Math.PI/2;
export function seating(id:InteriorId):Seat[]{
 if(id==="restaurant")return [
  {name:"1 号桌 · 窗边",x:-2.076,z:2.37,h:.583,yaw:-half,tx:-3.01,tz:2.37,top:.915},
  {name:"2 号桌 · 左侧",x:-2.076,z:-1.945,h:.583,yaw:-half,tx:-3.01,tz:-1.945,top:.915},
  {name:"3 号桌 · 内侧",x:2.076,z:-1.945,h:.583,yaw:half,tx:3.01,tz:-1.945,top:.915},
 ];
 if(id==="cocoa")return [{name:"窗边沙发",x:2.086,z:1.881,h:.583,yaw:half,tx:3.015,tz:1.881,top:.915}];
 if(id==="reading"||id==="lodge"){
   const x=id==="reading"?-3.529:3.566;
   return [{name:"壁炉沙发",x,z:3.16,h:.583,yaw:Math.PI,tx:x,tz:1.735,top:.601}];
 }
 if(id==="cinema")return Array.from({length:12},(_,i)=>{
   const row=Math.floor(i/4),x=[-3.77,-2.304,2.304,3.77][i%4],z=-1.688+row*2.273;
   return {x,z:z-.165,h:.68,yaw:Math.PI,tx:x,tz:z-1,top:.986,name:String.fromCharCode(65+row)+(i%4+1)+" 座"};
 });
 return [{name:"休息桌",x:1.401,z:1.42,h:.589,yaw:Math.PI,tx:1.401,tz:.32,top:.899}];
}

export function installSeating(space:T.Group,id:InteriorId,scale:number,blocks:number[][],avatar:AvatarId){
 const seats=seating(id);
 const cinema=id==="cinema";
 const extra=!["restaurant","cocoa","reading","lodge","cinema"].includes(id);
 const furniture=new T.Group();space.add(furniture);
 const cushion=new T.MeshStandardMaterial({color:0x9e2333,roughness:.85});
 const wood=new T.MeshStandardMaterial({color:0x65331c});
 const brass=new T.MeshStandardMaterial({color:0xffc369,roughness:.31,metalness:.31});
 const hits:T.Mesh[]=[];
 const spot=(p:T.Object3D,x:number,y:number,z:number)=>{p.position.set(x,y,z);furniture.add(p)};
 const platform=new T.Mesh(new T.BoxGeometry(.96,.045,.74),wood);
 platform.visible=false;furniture.add(platform);
 const service=tableService(space,scale);
 for(const [i,s] of seats.entries()){
   const hit=new T.Mesh(new T.BoxGeometry(.91,.876,.89),wood);
   hit.visible=false;hit.userData.seat=i;spot(hit,s.x,.674,s.z);hits.push(hit);
   if(extra){
     blocks.push([s.x,s.z,.333,.333]);
     for(const [r,y,h,m] of [[.31,.064,.062,wood],[.066,s.h/2,s.h-.08,brass],[.354,s.h-.115,.062,brass],[.356,s.h-.048,.096,cushion]] as const){
       spot(new T.Mesh(new T.CylinderGeometry(r,r,h,32),m),s.x,y,s.z);
     }
     const hoop=new T.Mesh(new T.TorusGeometry(.24,.018,8,32),brass);
     hoop.rotation.x=half;spot(hoop,s.x,s.h*.42,s.z);
     for(let j=0;j<3;j++){
       const a=j*2*Math.PI/3;
       const bar=new T.Mesh(new T.CylinderGeometry(.018,.018,.29),brass);
       bar.rotation.z=half;bar.rotation.order="YXZ";bar.rotation.y=-a;
       spot(bar,s.x+.109*Math.cos(a),s.h*.42,s.z+.109*Math.sin(a));
     }
     blocks.push([s.tx,s.tz,.57,.42]);
     spot(new T.Mesh(new T.BoxGeometry(1.14,.106,.84),wood),s.tx,s.top-.053,s.tz);
     spot(new T.Mesh(new T.BoxGeometry(1.16,.027,.86),brass),s.tx,s.top-.102,s.tz);
     spot(new T.Mesh(new T.CylinderGeometry(.109,.145,.78,18),wood),s.tx,.444,s.tz);
     spot(new T.Mesh(new T.CylinderGeometry(.34,.38,.106,18),brass),s.tx,.06,s.tz);
   }
 }
 const movie=cinema?document.createElement("video"):null;
 let screen:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>|null=null;
 if(movie){
   movie.src="/cabins/snowlight.mp4";movie.loop=true;movie.muted=true;movie.playsInline=true;movie.preload="none";
   const map=new T.VideoTexture(movie);map.colorSpace=T.SRGBColorSpace;
   screen=new T.Mesh(new T.PlaneGeometry(6.8,3.4),new T.MeshBasicMaterial({map,toneMapped:false}));
   screen.visible=false;spot(screen,0,2.62,-5.647);
 }
 const prev=new T.Vector3(),eye=new T.Vector3(),at=new T.Vector3();
 let index=-1,phase="",time=0;
 const scaleY=avatar==="snowman"?.782:avatar==="reindeer"?.68:avatar==="gingerbread"?.973:avatar==="santa"?.805:.867;
 function stand(actor:T.Group){
   if(index===-1)return;
   actor.position.copy(prev);
   actor.rotation.set(0,Math.PI,0);
   actor.scale.set(1/scale,1,1/scale);actor.visible=true;
   service.clear();platform.visible=false;
   if(movie&&screen){movie.pause();screen.visible=false}
   index=-1;phase="";
 }
 function sit(actor:T.Group,state:Sitting,dt:number,camera:T.PerspectiveCamera,ratio:number,rotate:number){
   const seat=seats[state.index];
   const {x,z,yaw,h,tx,tz,top}=seat;
   if(index===-1)prev.copy(actor.position);
   if(index!==state.index){
     index=state.index;phase="";
     if(movie)void movie.play().catch(()=>{});
   }
   if(phase!==state.phase){
     time=0;phase=state.phase;
     if(phase==="served"&&state.meal)service.serve(state.meal.name,tx,top,tz);
     if(phase==="menu"||phase==="film"||phase==="preparing")service.clear();
   }
   time+=dt;
   if(movie&&screen)screen.visible=movie.readyState>=2;
   platform.visible=cinema&&phase!=="film";
   platform.position.set(tx,top-.025,tz);
   const front=avatar==="reindeer"?-.01:avatar==="snowman"?.026:.123;
   actor.visible=true;
   actor.scale.set(scaleY/scale,scaleY,scaleY/scale);
   actor.rotation.set(0,yaw,0);
   actor.position.set(x+Math.sin(yaw)*front,0,z+Math.cos(yaw)*front);
   seatAvatar(actor,h,"dining");
   poseAvatar(actor,0,dt,"dining");
   const rig=actor.userData.avatarMotion.skin?.rig;
   if(rig&&phase==="eating"){
     const bite=.5-.5*Math.cos(time*2*Math.PI);
     rig.head.rotation.x+=.33*bite;
     rig.spine.rotation.x+=.108*bite;
     if(rig.arms.length===2){
       rig.arms[1].upper.rotation.x-=bite*.48;
       rig.arms[1].lower.rotation.x-=bite*.5;
     }
   }
   service.tick(dt,phase==="eating"||phase==="finished");
   // Frame the actual chair, table and character, not a second portrait scene.
   const vertical=ratio<.95;
   const spread=vertical?1.21:1;
   const ax=x*scale,az=z*scale;
   const orderPanel=phase==="menu";
   if(cinema&&phase==="film"){
     eye.set(ax*.66,2.11,az+1.92);at.set(ax*.42,1.52,-4.2);
   }else if(Math.abs(yaw)===half){
     eye.set(ax+Math.sin(yaw)*.73,1.96,az+2.35*spread);
     at.set(ax+Math.sin(yaw)*.38,1.05,az);
   }else{
     const side=x<0?1:-1;
     eye.set(ax+side*(cinema?1.98:2.12)*spread,2.21,az-(cinema?.86:1.19));
     at.set(ax,cinema?1.29:1.07,az-.37);
   }
   if(rotate){
     eye.sub(at).applyAxisAngle(new T.Vector3(0,1,0),rotate).add(at);
     eye.x=T.MathUtils.clamp(eye.x,-5.53*scale,5.53*scale);eye.z=T.MathUtils.clamp(eye.z,-5.48*scale,5.48*scale)
   }
   camera.aspect=ratio;camera.fov=cinema&&phase==="film"?62:vertical?56:cinema?53:48;
   camera.position.copy(eye);camera.lookAt(at);
   if(orderPanel)camera.setViewOffset(ratio,1,vertical?0:Math.min(.19*ratio,.231),vertical?.096:0,ratio,1);
   else if(camera.view?.enabled)camera.clearViewOffset();
   camera.updateProjectionMatrix();
 }
 return {stand,sit,hits,dispose(){
   if(movie){movie.pause();movie.removeAttribute("src");movie.load()}
   service.dispose();
 }};
}
