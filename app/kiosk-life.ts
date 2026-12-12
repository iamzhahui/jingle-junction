import * as T from "three";
import {gesture,merchandise} from "./merchant-gesture";
import {buildAvatar,disposeAvatar,poseAvatar} from "./market-avatar";
import type {CastId} from "./market-avatar-skin";
import type {AvatarId} from "./market-scene";
import {sellerSide} from "./kiosk";

const sellers:CastId[]=["nora","mia","walker","john","elf","santa","visitor"];
export function seller(index:number,avatar:AvatarId,preferred?:CastId){
  if(preferred&&preferred!==avatar)return preferred;
  const people=sellers.filter(id=>id!==avatar);
  return people[index%people.length];
}

// Street-only sales. Retain each seller's serial so a still-mounted dialogue
// cannot replay an order. Product geometry is allocated only on first contact.
export function streetMerchants(scene:T.Scene,avatar:AvatarId,sites:readonly (readonly number[])[]){
  const stands=sites.slice(1).map(([x,z,yaw],i)=>{
    const index=i+1;
    const clerk=buildAvatar(seller(index,avatar),"");
    const side=sellerSide(index);
    clerk.position.set(x+Math.sin(yaw)*.128+side*.556*Math.cos(yaw),.337,
      z+Math.cos(yaw)*.128-side*.556*Math.sin(yaw));
    clerk.rotation.y=yaw;clerk.scale.setScalar(.942);clerk.visible=false;
    scene.add(clerk);
    return {index,clerk,x,z,yaw,side,serial:null as number|null,age:10,
      chatting:false,near:false,wave:0,show:0,product:null as T.Object3D|null};
  });
  const smooth=T.MathUtils.smoothstep;
  return {
    tick(dt:number,t:number,hero:T.Vector3,talking?:number|null,sale?:{index:number;serial:number}|null){
      for(const state of stands){
        const {index,clerk,x,z,yaw,side}=state;
        const active=talking===index;
        const dx=hero.x-x,dz=hero.z-z;
        const distance=Math.hypot(dx,dz);
        const forward=dx*Math.sin(yaw)+dz*Math.cos(yaw);
        const nearby=distance<(state.near?5.82:5.08)&&forward>.69;
        if(sale?.index===index&&sale.serial!==state.serial){
          state.serial=sale.serial;state.age=0;
        }else state.age+=dt;
        if(!active&&state.age>2.95&&((nearby&&!state.near)||state.chatting))state.wave=1.72;
        else state.wave=Math.max(0,state.wave-dt);
        state.near=nearby;state.chatting=active;
        clerk.visible=(distance<14&&forward>-.84)||active;
        if(state.product)state.product.visible=false;
        if(!clerk.visible){state.show=0;continue;}
        const selling=state.age<.85;
        const farewell=state.age>=.85&&state.age<2.82;
        const show=state.show=T.MathUtils.damp(state.show,(selling||active&&!farewell)?1:0,selling?19:11,dt);
        const offer=smooth(state.age,.034,.428)*(1-smooth(state.age,.662,.979));
        const travel=smooth(state.age,.411,.85);
        const wave=active||selling?0:farewell?
          smooth(state.age,.967,1.396)*(1-smooth(state.age,2.282,2.801)):
          smooth(state.wave,0,.452)*(1-smooth(state.wave,1.315,1.72));
        const delta=Math.atan2(hero.x-clerk.position.x,hero.z-clerk.position.z)-yaw;
        const angle=T.MathUtils.clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-.39,.39);
        clerk.rotation.y=T.MathUtils.damp(clerk.rotation.y,yaw+angle,8.5,dt);
        poseAvatar(clerk,0,dt);
        if(!clerk.userData.avatarMotion.skin)continue;
        if((selling||active&&state.age>=2.82)&&show>.006){
          if(!state.product){state.product=merchandise(index);scene.add(state.product);}
          state.product.visible=true;
        }
        gesture(clerk,index,-side,hero,t,show,offer,wave,selling?travel:0,state.product);
      }
    },
    dispose(){
      for(const {clerk,product} of stands){
        disposeAvatar(clerk);
        product?.removeFromParent();
        const assets=new Set<T.BufferGeometry|T.Material>();
        product?.traverse(o=>{
          if(o instanceof T.Mesh){assets.add(o.geometry);assets.add(o.material);}
        });
        assets.forEach(asset=>asset.dispose());
      }
    }
  };
}
