import * as THREE from "three";
import { STREET_FOOD } from "../lib/market-stalls";
import type { AvatarSkin } from "./market-avatar-skin";
import { counterSnack } from "./street-snack";

function parcel(index:number) {
  const group=new THREE.Group();
  const paper=new THREE.MeshStandardMaterial({color:[0xb51c37,0x174c40,0x394a7b][index%3],roughness:.52});
  const silk=new THREE.MeshStandardMaterial({color:0xffca62,roughness:.32,metalness:.36});
  const box=new THREE.BoxGeometry();
  function wrap(material:THREE.Material,w:number,h:number,d:number,y:number){
    const mesh=new THREE.Mesh(box,material);
    mesh.position.y=y;mesh.scale.set(w,h,d);group.add(mesh);
  }
  wrap(paper,.203,.154,.182,.077);
  wrap(paper,.216,.035,.198,.148);
  wrap(silk,.035,.17,.201,.085);
  wrap(silk,.22,.17,.031,.085);
  const loop=new THREE.TorusGeometry(.034,.006,6,18);
  for(const side of [-1,1]){
    const knot=new THREE.Mesh(loop,silk);
    knot.scale.set(1.19,.631,1);knot.rotation.z=side*.41;
    knot.position.set(side*.036,.189,0);
    group.add(knot);
  }
  return group;
}

export function merchandise(index:number){
  const name=STREET_FOOD[index];
  const product=name?new THREE.Mesh(counterSnack(name),new THREE.MeshStandardMaterial({
    roughness:.53,vertexColors:true,side:THREE.DoubleSide,
  })):parcel(index);
  product.name="Merchant offering "+(name??index);
  return product;
}

type Chain=AvatarSkin["rig"]["arms"][number];
const vec=()=>new THREE.Vector3();
const direction=vec(),pole=vec(),u=vec(),l=vec(),rest=vec(),wrist=vec(),palm=vec();
const handQ=new THREE.Quaternion(),inverse=new THREE.Quaternion();
const clamp=THREE.MathUtils.clamp;

// Compute the elbow plane in the spine's bind frame. The wrist is not at the
// centre of the seller's mitten; its palm lies 59 mm below the cuff.
function reach(arm:Chain,side:number,target:THREE.Vector3,weight:number,pitch:number,roll:number){
  handQ.setFromEuler(rot.set(pitch,0,roll));
  palm.set(0,-.059,.014).applyQuaternion(handQ);
  wrist.copy(target).sub(palm);
  direction.copy(wrist).sub(arm.upper.position);
  const a=arm.length1,b=arm.length2;
  const d=clamp(direction.length(),Math.abs(a-b)+.002,a+b-.001);
  direction.normalize();
  pole.set(side*.938,-.87,-.27);
  pole.addScaledVector(direction,-pole.dot(direction)).normalize();
  const axis=(a*a+d*d-b*b)/(2*d);
  u.copy(direction).multiplyScalar(axis).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-axis*axis)));
  l.copy(direction).multiplyScalar(d).sub(u);
  elbowQ.setFromUnitVectors(rest.copy(arm.lower.position).normalize(),u.normalize());
  inverse.copy(elbowQ).invert();
  wristQ.setFromUnitVectors(rest.copy(arm.tip.position).normalize(),l.normalize().applyQuaternion(inverse));
  handQ.premultiply(inverse).premultiply(inverse.copy(wristQ).invert());
  arm.upper.quaternion.slerp(elbowQ,weight);
  arm.lower.quaternion.slerp(wristQ,weight);
  arm.tip.quaternion.slerp(handQ,weight);
}
const wristQ=new THREE.Quaternion(),elbowQ=new THREE.Quaternion(),rot=new THREE.Euler();
const target=vec(),origin=vec(),end=vec();

export function gesture(clerk:THREE.Group,index:number,side:number,hero:THREE.Vector3,t:number,
  show:number,offer:number,wave:number,travel:number,product:THREE.Object3D|null){
  const skin=clerk.userData.avatarMotion.skin as AvatarSkin|undefined;
  if(!skin)return;
  const {arms,spine,head}=skin.rig;
  const arm=arms[side===1?1:0];
  head.rotation.x+=.051*Math.sin(t*2.52+index)+.109*show*Math.cos(t*4.81)-.09*wave;
  head.rotation.z+=side*(.086*wave-.057*show);
  spine.rotation.x+=.094*offer+.044*show;
  if(show>.001){
    const x=arm.upper.position.x+side*(.183-.104*offer);
    target.set(x,arm.upper.position.y+.22-.044*offer,.251+.164*offer);
    reach(arm,side,target,show,-2.306+.506*offer,-.117*side);
  }
  if(wave>.001){
    const oscillation=Math.sin(t*10.38+index);
    const x=arm.upper.position.x+side*(.155+.151*oscillation);
    target.set(x,arm.upper.position.y+.371+.037*Math.cos(t*20.76+index),.165);
    reach(arm,side,target,wave,-2.829,side*(.147+.471*oscillation));
  }
  if(!product?.visible)return;
  spine.updateWorldMatrix(true,true);
  // The prop starts at the actual posed mitten. Once released, arc it over
  // the counter to the buyer. The player's own snack takes over at 850 ms.
  origin.set(0,-.059,.014).applyMatrix4(arm.tip.matrixWorld);
  origin.y+=.041;
  end.copy(hero);
  end.y+=.99;
  const cos=Math.cos(clerk.rotation.y),sin=Math.sin(clerk.rotation.y);
  end.x-=.205*cos+.244*sin;
  end.z+=.205*sin-.244*cos;
  product.position.lerpVectors(origin,end,travel);
  const arc=Math.sin(travel*Math.PI);
  product.position.x+=side*arc*.236*cos;
  product.position.z-=side*arc*.236*sin;
  product.position.y+=arc*.37;
  product.rotation.set(offer*.037,clerk.rotation.y+.117*Math.sin(4.023*t),-.069*side*show);
  product.scale.setScalar(show*(1.15-.89*THREE.MathUtils.smoothstep(travel,.696,1)));
}
