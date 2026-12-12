import * as T from "three";
import {buildAvatar,disposeAvatar,poseAvatar} from "./market-avatar";
import type {CastId} from "./market-avatar-skin";
import type {AvatarId} from "./market-scene";
import {batchMarketScenery,makeMarketSnow} from "./market-rendering";
import {createCinemaSky} from "./cinema-sky";

const sellers:CastId[]=["nora","mia","walker","john","elf","santa","visitor"];
export function seller(index:number,avatar:AvatarId,preferred?:CastId){
  if(preferred&&preferred!==avatar)return preferred;
  const people=sellers.filter(id=>id!==avatar);
  return people[index%people.length];
}

// The booth is an open market stand, so the snow, pine trees and nearby
// windows remain visible beyond its walls even while the customer is inside.
export function kioskStreet(scene:T.Scene){
  const dusk=createCinemaSky(scene);
  const weather=makeMarketSnow(true);
  weather.flakes.scale.set(.31,.39,.31);
  weather.flakes.position.z=-5;
  scene.add(weather.flakes);
  const outside=new T.Group();
  scene.add(outside);
  const snow=new T.MeshStandardMaterial({color:0xd8e7ff,roughness:1});
  const pine=new T.MeshStandardMaterial({color:0x184238});
  const oak=new T.MeshStandardMaterial({color:0x593428});
  const glass=new T.MeshBasicMaterial({color:0xffbf69,toneMapped:false});
  const box=new T.BoxGeometry();
  const bough=new T.ConeGeometry(1,1,9);
  function part(g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number){
    const mesh=new T.Mesh(g,m);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);outside.add(mesh);
  }
  part(box,snow,0,-.135,0,46,.2,45);
  for(const side of [-1,1]){
    for(let i=0;i<5;i++){
      const x=side*(3.48+i*2.88),z=-5.4-i%2*3.7;
      const scale=.88+(i%3)*.135;
      for(let j=0;j<5;j++){
        const r=(1.36-.207*j)*scale,h=(1.89-.15*j)*scale;
        part(bough,pine,x,(1.01+j*.64)*scale,z,r,h,r);
        part(bough,snow,x,(1.19+j*.64)*scale,z,r*.87,h*.84,r*.87);
      }
    }
    for(let i=0;i<4;i++){
      const x=side*(4.2+6.5*i),z=-12;
      part(box,oak,x,2,z,5.6,4,3.5);
      part(box,snow,x,4.1,z,6,.3,3.94);
      for(let j=0;j<4;j++)for(const y of [1.4,2.87]){
        part(box,glass,x-1.93+j*1.26,y,z+1.76,.77,.85,.04);
        part(box,oak,x-1.93+j*1.26,y,z+1.8,.04,.9,.04);
      }
    }
  }
  batchMarketScenery(outside,[...outside.children],new Set(),new Set());
  return (t:number,dt:number)=>{weather.update(dt);dusk(t)};
}

export function kioskGuest(room:T.Group,index:number,player:AvatarId,owner:CastId,blocks:number[][]){
  const pool=sellers.filter(i=>i!==player&&i!==owner);
  const guest=buildAvatar(pool[(index+2)%pool.length],"");
  guest.scale.setScalar(.84);
  guest.position.set(.978,.01,.53);
  guest.rotation.y=-2.52;
  guest.name="Browsing customer";
  room.add(guest);
  const zone=[guest.position.x,guest.position.z,.285,.27];
  blocks.push(zone);
  const shade=new T.Mesh(new T.CircleGeometry(.307,24),new T.MeshBasicMaterial({color:0x140609,transparent:true,opacity:.35,depthWrite:false}));
  shade.rotation.x=-Math.PI/2;room.add(shade);
  const parcel=new T.Group();
  const red=new T.MeshStandardMaterial({color:0xb62138});
  const gold=new T.MeshStandardMaterial({color:0xf9cb66});
  for(const [x,y,z,mat] of [[.25,.19,.176,red],[.03,.196,.18,gold],[.255,.032,.181,gold]] as const){
    parcel.add(new T.Mesh(new T.BoxGeometry(x,y,z),mat));
  }
  room.add(parcel);
  return {
    tick(dt:number,t:number,pos:T.Vector3){
      const phase=(t+index*.814)%10;
      const u=T.MathUtils.smoothstep(phase,.5,2)-T.MathUtils.smoothstep(phase,5,7);
      const z=.72-.32*u;
      const dz=z-guest.position.z;
      const step=Math.abs(pos.x-.98)<.72&&Math.abs(pos.z-z)<.69?0:T.MathUtils.clamp(dz,-dt*.49,dt*.49);
      guest.position.z+=step;
      guest.rotation.y=T.MathUtils.damp(guest.rotation.y,-2.09-.86*u+.06*Math.cos(t*2.16),4,dt);
      zone[1]=guest.position.z;
      shade.position.set(.978,.025,zone[1]);
      const takes=T.MathUtils.smoothstep(phase,2,3)-T.MathUtils.smoothstep(phase,8.55,9.6);
      poseAvatar(guest,Math.abs(step),dt,null,takes);
      const rig=guest.userData.avatarMotion.skin?.rig;
      if(rig){
        rig.head.rotation.x+=.12+.16*u+.052*Math.sin(4.1*t);
        rig.head.rotation.y+=.23*Math.cos(t*1.34);
      }
      parcel.visible=takes>.06;
      if(parcel.visible){
        parcel.scale.setScalar(takes);
        parcel.position.copy(guest.position).add(new T.Vector3(0,.78,.32).applyQuaternion(guest.quaternion));
        parcel.rotation.y=guest.rotation.y;
      }
    },
    dispose(){disposeAvatar(guest)}
  };
}

// Only animate nearby street stalls. The same merchant runs the counter on
// either side of the threshold, including when the user changes costumes.
export function streetMerchants(scene:T.Scene,avatar:AvatarId,sites:readonly (readonly number[])[]){
 const stands=sites.slice(1).map(([x,z,yaw],i)=>{
   const clerk=buildAvatar(seller(i+1,avatar),"");
   // Keep the face visible over the player's shoulder from the map landing.
   const side=i%2?.56:-.56;
   clerk.position.set(x+Math.sin(yaw)*.145+side*Math.cos(yaw),.33,z+Math.cos(yaw)*.145-side*Math.sin(yaw));
   clerk.rotation.y=yaw;clerk.scale.setScalar(.92);clerk.visible=false;
   scene.add(clerk);
   return {clerk,x,z,yaw};
 });
 return {
   tick(dt:number,t:number,hero:T.Vector3){
     stands.forEach(({clerk,x,z,yaw},i)=>{
       const dx=hero.x-x,dz=hero.z-z;
       const distance=Math.hypot(dx,dz);
       clerk.visible=distance<14&&dx*Math.sin(yaw)+dz*Math.cos(yaw)>-.84;
       if(!clerk.visible)return;
       const phase=t*2.3+i*5.16;
       const look=Math.atan2(dx,dz)-yaw;
       clerk.rotation.y=yaw+T.MathUtils.clamp(Math.atan2(Math.sin(look),Math.cos(look)),-.38,.38);
       poseAvatar(clerk,0,dt,null,.72+.22*Math.sin(phase));
       const rig=clerk.userData.avatarMotion.skin?.rig;
       if(!rig)return;
       rig.head.rotation.x+=.13*Math.cos(phase);
       if(distance<5.5){
         const wave=T.MathUtils.smoothstep(Math.cos(phase*.46),-.1,.64);
         rig.arms[0].upper.rotation.z-=wave*1.58;
         rig.arms[0].lower.rotation.z-=wave*(.86+.32*Math.sin(phase*4.4));
       }
     });
   },
   dispose(){for(const {clerk} of stands)disposeAvatar(clerk)}
 };
}
