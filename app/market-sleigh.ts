import * as THREE from "three";
import { buildAvatar, disposeAvatar, poseAvatar } from "./market-avatar";
import { villageBox, villagePart } from "./market-village";

const metal=new THREE.MeshStandardMaterial({color:0xe8ad47,metalness:.56,roughness:.34,emissive:0x92641e,emissiveIntensity:.30});
const crimson=new THREE.MeshStandardMaterial({color:0xad1630,metalness:.22,roughness:.44});
const velvet=new THREE.MeshStandardMaterial({color:0x6a1528,roughness:.82});
const evergreen=new THREE.MeshStandardMaterial({color:0x254f40,roughness:.89});
const sparkle=new THREE.MeshBasicMaterial({color:0xffcf5f,toneMapped:false});
const white=new THREE.MeshBasicMaterial({color:0xffe3aa,toneMapped:false});
const runner=[
  [-2.35,.18],[-1.95,.025],[-1.16,-.02],[.65,-.02],[1.43,.06],[1.86,.26],[1.95,.56],[1.75,.65],[1.61,.52],
] as const;

function curvedTrim(parent:THREE.Object3D, points:THREE.Vector3[], radius:number, material:THREE.Material) {
  villagePart(parent,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),24,radius,7,false),material,0,0,0);
}

function parcel(parent:THREE.Object3D, x:number,y:number,z:number,size:number,color:THREE.Material){
  const box=new THREE.Group();
  box.position.set(x,y,z);
  box.rotation.y=x*.38+z*.24;
  villageBox(box,color,size,size*.88,size,0,size*.44,0);
  villageBox(box,metal,.082,size*.91,size*1.018,0,size*.44,0);
  villageBox(box,metal,size*1.018,size*.91,.078,0,size*.44,0);
  for(const side of [-1,1]){
    const loop=villagePart(box,new THREE.TorusGeometry(size*.19,.023,6,13),metal,side*size*.13,size*.925,0);
    loop.rotation.set(.35,.4,side*.31);
    loop.scale.y=.7;
  }
  parent.add(box);
}

export function buildSantaFlight(scene:THREE.Scene,mobile:boolean){
  const sleigh=new THREE.Group();
  scene.add(sleigh);
  const frame=new THREE.Shape();
  frame.moveTo(-1.95,.38);
  frame.bezierCurveTo(-2.02,.78,-2.23,1.45,-2.16,1.66);
  frame.quadraticCurveTo(-1.78,1.6,-1.25,1.13);
  frame.bezierCurveTo(-.55,.56,.37,.66,.95,.90);
  frame.quadraticCurveTo(1.59,1.12,1.52,1.35);
  frame.quadraticCurveTo(1.90,1.38,1.67,.85);
  frame.quadraticCurveTo(1.23,.41,.71,.35);
  frame.lineTo(-1.95,.38);
  const hull=new THREE.ExtrudeGeometry(frame,{depth:1.18,bevelEnabled:true,bevelSize:.045,bevelThickness:.045,bevelSegments:2,curveSegments:12});
  hull.translate(0,0,-.59);
  villagePart(sleigh,hull,crimson,0,0,0);
  villageBox(sleigh,velvet,1.03,.22,1.16,-.40,1.03,0);
  for(const side of [-1,1]){
    const z=side*.77;
    curvedTrim(sleigh,runner.map(([x,y])=>new THREE.Vector3(x,y,z)),.068,metal);
    curvedTrim(sleigh,[new THREE.Vector3(-2.13,1.52,z*.79),new THREE.Vector3(-1.21,1.08,z*.82),new THREE.Vector3(-.38,.77,z*.83),new THREE.Vector3(.67,.89,z*.83),new THREE.Vector3(1.51,1.23,z*.77)],.043,metal);
    for(const x of [-1.42,.94]) villageBox(sleigh,metal,.11,.48,.094,x,.25,z);
    const badge=villagePart(sleigh,new THREE.TorusGeometry(.17,.033,7,19),metal,-.68,.61,z*.82);
    badge.rotation.y=side<0?Math.PI:0;
    villagePart(sleigh,new THREE.SphereGeometry(.072,8,7),sparkle,-.68,.61,z*.81);
  }
  for(const [x,z,size,color] of [[-1.92,.17,.51,evergreen],[-1.55,-.32,.52,crimson],[-1.37,.31,.41,evergreen],[-1.77,.04,.35,velvet]] as const) parcel(sleigh,x,.67,z,size,color);
  const santa=buildAvatar("santa","");
  santa.scale.setScalar(1.0);
  santa.position.set(-.31,1.04,0);
  santa.rotation.y=Math.PI/2;
  sleigh.add(santa);
  const deerTravel: {deer:THREE.Group; y:number;z:number;phase:number}[]=[];
  for(let i=0;i<4;i++){
    const deer=buildAvatar("reindeer","");
    const x=3.6+Math.floor(i/2)*2.18, z=i%2===0?.56:-.56;
    deer.rotation.y=Math.PI/2;
    deer.scale.setScalar(.88);
    deer.position.set(x,.15,z);
    sleigh.add(deer);
    deerTravel.push({deer,y:.15,z,phase:i*.85});
    const y=.8, points=[new THREE.Vector3(.18,1.39,z*.42),new THREE.Vector3(1.9,.98,z*.67),new THREE.Vector3(x-.66,y,z)];
    curvedTrim(sleigh,points,.023,metal);
    villagePart(sleigh,new THREE.SphereGeometry(.049,8,6),white,x+.49,.94,z);
  }

  const starShape=new THREE.Shape();
  for(let i=0;i<8;i++){
    const a=Math.PI*.25*i,r=i%2?.133:.43;
    const x=Math.cos(a)*r,y=Math.sin(a)*r;
    if(i===0)starShape.moveTo(x,y);else starShape.lineTo(x,y);
  }
  starShape.closePath();
  const starCount=mobile?33:51;
  const stars=new THREE.InstancedMesh(new THREE.ShapeGeometry(starShape),new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false,side:THREE.DoubleSide}),starCount);
  const gifts=new THREE.Group();
  for(let i=0;i<6;i++){
    const gift=new THREE.Group();
    parcel(gift,0,-.29,0,.58,i%2?evergreen:crimson);
    gifts.add(gift);
  }
  for(let i=0;i<starCount;i++) stars.setColorAt(i,new THREE.Color(i%3===0?0xffedb4:0xffbe45));
  stars.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  stars.frustumCulled=false;
  scene.add(stars,gifts);
  const dummy=new THREE.Object3D(), path=new THREE.Vector3();
  function position(t:number, out:THREE.Vector3){
    out.set(-53+t*111,20.5+Math.sin(t*Math.PI)*4.2,-19+Math.sin(t*Math.PI*1.26)*9);
  }
  let last=-1;
  return {
    update(now:number,dt:number){
      if(now-last<32&&last>=0)return;
      last=now;
      const progress=((now+7200)%44500)/44500;
      position(progress,sleigh.position);
      sleigh.rotation.y=-.073*Math.cos(progress*Math.PI*1.26);
      sleigh.rotation.z=.051*Math.sin(progress*Math.PI*2);
      const scale=Math.min(1,progress*26,(1-progress)*24);
      sleigh.scale.setScalar(Math.max(.001,scale*1.23));
      poseAvatar(santa,0,dt,"wheel");
      deerTravel.forEach(({deer,y,z,phase})=>{
        deer.position.y=y+.13*Math.sin(now*.009+phase);
        deer.position.z=z+.04*Math.cos(now*.009+phase);
        deer.rotation.z=.11*Math.sin(now*.009+phase);
        poseAvatar(deer,2.2*dt,Math.max(dt,.032));
      });
      for(let i=0;i<starCount;i++){
        const lag=.016+(i+1)/starCount*.105;
        const phase=progress-lag;
        position(Math.max(0,phase),path);
        path.x-=2.4+Math.sin(i*3.32)*.48;
        path.y+=Math.sin(i*2.2)*(.33+lag*8)-lag*8;
        path.z+=Math.cos(i*2.693)*(.2+lag*7);
        dummy.position.copy(path);
        dummy.rotation.set(.16,i*.62,i*.58+now*.0015);
        const pulse=.54+.42*Math.sin(now*.006+i*2.43);
        dummy.scale.setScalar(phase>0?pulse*(1-lag*6.5)*(i%4===0?1.3:.67):.001);
        dummy.updateMatrix();
        stars.setMatrixAt(i,dummy.matrix);
      }
      stars.instanceMatrix.needsUpdate=true;
      gifts.children.forEach((gift,i)=>{
        const phase=progress-(i+1)*.018;
        position(Math.max(0,phase),gift.position);
        gift.position.x-=2.5;
        gift.position.y-=i*.28+.38;
        gift.position.z+=Math.sin(i*2.5)*.51;
        gift.rotation.set(.63*now*.001+i,.89*now*.001+i*.4,.43*now*.001);
        gift.scale.setScalar(Math.max(.001,THREE.MathUtils.clamp(phase*30,0,1)*(1-i*.11)));
      });
    },
    dispose(){
      disposeAvatar(santa);
      deerTravel.forEach(({deer})=>disposeAvatar(deer));
    },
  };
}
