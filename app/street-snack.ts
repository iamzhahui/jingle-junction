import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { AvatarSkin, CastId } from "./market-avatar-skin";

type Snack = {id:string;name:string};
type Motion = {id:CastId;skin?:AvatarSkin;effort:number;phase:number};
type Point = [number,number,number];
type Chain = AvatarSkin["rig"]["arms"][number];
const tau=Math.PI*2;
const white=0xfff5df,honey=0xffc054,gold=0xefaf43,dough=0xc66c27,red=0xcb2933,pine=0x20633e;
const dark=0x49231c,pear=0x87ad38,cinnamon=0x8f451d,linen=0xffd69b,wood=0xbf773b;
const smooth=THREE.MathUtils.smoothstep;

// Portable goods are modelled upright in centimetres, with the hand on the
// origin. Bake trims, crumbs and piping into two vertex-coloured draw calls.
function makeSnack(name:string,deer:boolean){
  const cup=/可可|苹果汁/.test(name);
  const root=new THREE.Group(),food=new THREE.Group();
  root.add(food);root.name="Street snack · "+name;
  const finish=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.59,side:THREE.DoubleSide});
  const boxGeo=new THREE.BoxGeometry(),orb=new THREE.SphereGeometry(1,15,10);
  const bead=new THREE.SphereGeometry(1,8,5),rodGeo=new THREE.CylinderGeometry(1,1,1,20);
  const pose=new THREE.Matrix4(),normal=new THREE.Matrix3(),q=new THREE.Quaternion(),e=new THREE.Euler();
  const p=new THREE.Vector3(),n=new THREE.Vector3(),color=new THREE.Color();
  let vertices:number[]=[],normals:number[]=[],colors:number[]=[],indices:number[]=[];
  function part(g:THREE.BufferGeometry,c:number,x:number,y:number,z:number,w:number,h:number,d:number,rotation?:Point){
    pose.compose(p.set(x,y,z),q.setFromEuler(rotation?e.set(...rotation):e.set(0,0,0)),n.set(w,h,d));
    normal.getNormalMatrix(pose);color.setHex(c);
    const source=g.getAttribute("position"),lighting=g.getAttribute("normal"),offset=vertices.length/3;
    for(let j=0;j<source.count;j++){
      p.fromBufferAttribute(source,j).applyMatrix4(pose);
      n.fromBufferAttribute(lighting,j).applyNormalMatrix(normal);
      vertices.push(p.x,p.y,p.z);normals.push(n.x,n.y,n.z);colors.push(color.r,color.g,color.b);
    }
    const index=g.getIndex();
    if(index)for(let i=0;i<index.count;i++)indices.push(offset+index.getX(i));
    else for(let i=0;i<source.count;i++)indices.push(offset+i);
  }
  function baked(parent:THREE.Group){
    const g=new THREE.BufferGeometry();
    g.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
    g.setAttribute("normal",new THREE.Float32BufferAttribute(normals,3));
    g.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));g.setIndex(indices);
    const obj=new THREE.Mesh(g,finish);
    obj.castShadow=true;obj.receiveShadow=true;parent.add(obj);
    vertices=[];normals=[];colors=[];indices=[];
    return obj;
  }
  function block(c:number,x:number,y:number,z:number,w:number,h:number,d:number,r?:Point){
    part(boxGeo,c,x,y,z,w,h,d,r);
  }
  function ball(c:number,x:number,y:number,z:number,w:number,h=w,d=w,r?:Point){
    part(w>.93?orb:bead,c,x,y,z,w,h,d,r);
  }
  function rod(c:number,x:number,y:number,z:number,r:number,h:number,rot?:Point){
    part(rodGeo,c,x,y,z,r,h,r,rot);
  }
  function pipe(c:number,r:number,path:Point[]){
    const curve=new THREE.CatmullRomCurve3(path.map(t=>new THREE.Vector3(...t)));
    const g=new THREE.TubeGeometry(curve,Math.max(12,path.length*3),r,7,false);
    part(g,c,0,0,0,1,1,1);g.dispose();
  }
  function rim(c:number,y:number,r:number,t:number){
    const g=new THREE.TorusGeometry(r,t,6,32);
    part(g,c,0,y,0,1,1,1,[Math.PI/2,0,0]);g.dispose();
  }
  function taper(c:number,y:number,top:number,bottom:number,h:number){
    const g=new THREE.CylinderGeometry(top,bottom,h,32,1,true);
    part(g,c,0,y,0,1,1,1);g.dispose();
  }
  function ribbon(c:number,y:number,z:number){
    for(const s of [-1,1])ball(c,1.48*s,y+.16,z,1.99,1.19,.66,[0,0,s*.235]);
    ball(c,0,y,z+.25,.966);
  }
  if(deer){
    taper(wood,-4.3,12.5,9.5,10);
    rod(dark,0,-9.36,0,9.65,.65);
    for(let j=0;j<6;j++)rim(j%2?cinnamon:wood,-8.58+j*1.66,10+.483*j,.526);
    for(let j=0;j<20;j++){
      const a=tau*j/20;
      pipe(dark,.197,[[9.61*Math.sin(a),-9,9.61*Math.cos(a)],[12.77*Math.sin(a),.36,12.77*Math.cos(a)]]);
    }
    rim(red,.589,12.52,.736);ribbon(red,.021,12.75);
    for(const side of [-1,1]){
      pipe(cinnamon,.86,[[side*12.42,.16,0],[side*18.32,7.12,-12],[side*20.83,28.68,-31],[side*18.02,35.22,-50]]);
      ball(gold,side*12.28,.58,.22,1.314);
    }
  }
  const wrapped=/焗土豆|栗子|香肠|蛋糕/.test(name);
  if(cup){
    const glaze=name.includes("可可")?pine:red;
    taper(glaze,.2,7.74,6.16,14.4);
    taper(dark,.2,7.21,5.76,14.4);
    rod(glaze,0,-7.01,0,6.17,.54);
    rim(gold,7.42,7.56,.372);rim(gold,-6.08,6.33,.241);
    for(let j=0;j<8;j++){
      const a=tau*j/8;
      for(let k=0;k<3;k++)block(white,7*Math.sin(a),.5,7*Math.cos(a),.28,3.39,.267,[-.092*Math.cos(a),a,k*Math.PI/3]);
      ball(gold,7.17*Math.sin(a),.5,7.17*Math.cos(a),.421);
    }
    pipe(glaze,.835,[[6.96,5.86,0],[11.41,5.19,0],[12.04,1.29,0],[10.62,-2.21,0],[6.05,-3.44,0]]);
  }else if(wrapped){
    taper(red,-.338,7.63,4.393,10.418);
    rod(red,0,-5.55,0,4.44,.24);
    rim(white,4.911,7.64,.295);
    rim(gold,3.446,7.24,.166);
    for(let j=0;j<8;j++){
      const a=tau*j/8;
      block(white,6.205*Math.sin(a),-.52,6.205*Math.cos(a),1.147,8.28,.184,[-.292*Math.cos(a),a,-.292*Math.sin(a)]);
    }
    ribbon(pine,.892,6.483);
  }else{
    const stick=/苹果|棉花糖/.test(name);
    if(stick)rod(wood,0,3.11,0,.494,18.57);
    else{
      taper(pine,-.877,6.06,4.468,8.444);
      rod(pine,0,-5.1,0,4.41,.281);
      rim(gold,3.29,6.075,.264);
      rim(red,-3.24,4.807,.287);
    }
  }
  const container=baked(root);
  if(cup){
    const juice=name.includes("苹果汁");
    rod(juice?0xd88026:dark,0,-.01,0,6.51,13.417);
    rod(juice?0xf9a731:0x62301c,0,6.535,0,7.19,.54);
    if(juice){
      for(let j=0;j<2;j++){
        rod(0xffb42b,1.4+1.4*j,6.923,1.621-3.4*j,2.714,.682,[.137*j,0,.063]);
        rod(linen,1.4+1.4*j,7.225,1.621-3.4*j,2.283,.222,[.137*j,0,.063]);
      }
      rod(cinnamon,-3.13,8.341,1.678,.573,7.38,[.406,0,-.175]);
    }else{
      ball(white,.14,7.319,.619,4.118,1.255,3.67);
      pipe(white,.761,Array.from({length:27},(_,j):Point=>{
        const u=j/26,r=(1-u)*4.117;
        return [r*Math.sin(u*tau*2.6),7.69+u*3.929,.619+r*Math.cos(u*tau*2.6)];
      }));
      for(let i=0;i<3;i++)block(linen,-3.15+2.945*i,7.833,4.33,1.995,2.197,2.045,[.248,i,.244]);
    }
  }else if(name.includes("香肠")){
    for(const s of [-1,1]){
      ball(dough,s*3.072,10.863,.059,3.657,10.173,4.054,[.128,0,-.063*s]);
      ball(linen,s*2.639,10.485,1.732,2.951,8.928,2.724,[.124,0,-.052*s]);
      for(let j=0;j<10;j++)ball(white,s*(4.63+.41*Math.sin(j)),6.58+j*1.131,3.958,.22,.465,.15,[0,0,Math.cos(j)]);
    }
    ball(0xa83b1e,0,13.686,2.282,2.688,11.491,3.151,[.066,0,0]);
    for(let i=0;i<5;i++)block(cinnamon,0,13.139+i*2.031,5.186,.366,3.018,.231,[0,0,1.074]);
    pipe(0xffc625,.439,Array.from({length:16},(_,i):Point=>[1.61*Math.sin(i*1.35),6.262+i*1.009,5.074+.426*Math.sin(i*.23)]));
  }else if(name.includes("姜饼")){
    const shape=new THREE.Shape();shape.moveTo(0,23);
    shape.bezierCurveTo(4.462,23,5.678,18.396,3.17,15.837);
    shape.bezierCurveTo(4.688,16.283,8.41,19.218,9.563,16.03);
    shape.bezierCurveTo(10.996,13.76,7.634,11.621,4.711,11.168);
    shape.lineTo(4.941,8.203);shape.lineTo(7.208,3.812);
    shape.bezierCurveTo(8.228,.469,3.783,-.48,1.716,1.666);
    shape.quadraticCurveTo(0,4.508,-1.716,1.666);
    shape.bezierCurveTo(-3.783,-.48,-8.228,.469,-7.208,3.812);
    shape.lineTo(-4.941,8.203);shape.lineTo(-4.711,11.168);
    shape.bezierCurveTo(-7.634,11.621,-10.996,13.76,-9.563,16.03);
    shape.bezierCurveTo(-8.41,19.218,-4.688,16.283,-3.17,15.837);
    shape.bezierCurveTo(-5.678,18.396,-4.462,23,0,23);
    const g=new THREE.ExtrudeGeometry(shape,{depth:2.61,bevelSegments:2,curveSegments:6,bevelSize:.336,bevelThickness:.317});
    part(g,0xb75c21,0,0,-1.308,1,1,1);g.dispose();
    for(const s of [-1,1]){
      ball(dark,1.6*s,19.688,1.749,.54);
      ball(white,1.6*s-.12,19.911,2.18,.154);
      ball(0xe77b64,2.771*s,18.202,1.685,.794,.667,.224);
      pipe(white,.325,[[7.294*s,16.421,1.629],[6.923*s,14.992,1.629],[7.746*s,13.96,1.629],[7.3*s,12.877,1.629]]);
    }
    pipe(white,.24,[[-1.62,18.344,1.689],[0,17.446,1.684],[1.62,18.344,1.689]]);
    ribbon(red,14.383,1.83);
    for(let j=0;j<3;j++)ball(j%2?red:pine,0,11.635-j*2.12,1.839,.726,.726,.396);
  }else if(name.includes("苹果")){
    ball(red,0,14.146,0,7.645,7.316,7.613);
    for(let j=0;j<28;j++)ball(j%3===0?gold:white,6.29*Math.sin(.2244*j),10.283+.394*Math.sin(j*6),6.293*Math.cos(.2244*j),.671);
    rod(dark,0,21.63,0,.315,2.22,[.084,0,-.235]);
    ball(pear,2.384,21.539,0,2.615,.717,1.33,[0,0,.442]);
  }else if(name.includes("卷饼")){
    pipe(0xd07a28,1.832,[[-7.12,8.721,1.982],[1.22,14.232,0],[6.725,19.795,0],[9.74,14.11,0],[6.751,8.038,0],
      [0,4.962,0],[-6.751,8.038,0],[-9.74,14.11,0],[-6.725,19.795,0],[-1.046,14.11,3.489],[7.12,8.721,1.982]]);
    for(let j=0;j<19;j++){
      const a=-2.131+.238*j;
      block(white,9.688*Math.sin(a),13.874-8.276*Math.cos(a),1.72,.617,.47,.44,[0,.06,a]);
    }
  }else if(name.includes("栗子")){
    for(let j=0;j<10;j++){
      const x=Math.sin(j*2.4)*4.719,z=Math.cos(j*2.4)*4.719;
      const y=4.773+j*.531;
      ball(0x7b321c,x,y,z,2.683,2.814,2.424);
      ball(0xf4aa57,x,y+2.68,z,1.483,.285,.309,[0,j,0]);
      ball(linen,x,y+2.684,z,.968,.271,.308,[0,j+1.241,0]);
    }
    ball(cinnamon,0,12.081,0,3.36,3.489,3.456);
    ball(gold,0,15.339,0,1.921,.494,.4);
  }else if(name.includes("松饼")){
    block(dough,0,11,0,15.2,16.1,3);
    for(const s of [-1,1])for(let i=-3;i<=3;i++){
      block(honey,i*2.41,11,1.786*s,.654,16.111,.786);
      block(honey,0,11+i*2.46,1.786*s,15.3,.689,.786);
    }
    for(let j=0;j<3;j++)ball(red,j*3.54-3.54,19.281,0,1.72,1.623,1.639);
    pipe(white,.82,[[-7.23,17.815,2.215],[-2.483,17.611,2.435],[1.438,18.703,2.038],[6.338,18.211,1.711]]);
  }else if(name.includes("棉花糖")){
    rod(wood,0,14.19,0,.36,13.74);
    for(let i=0;i<3;i++){
      const y=8.205+i*5.282;
      rod(i===2?0xf2aa61:linen,0,y,0,3.617,4.673);
      ball(i===2?0xc66c24:white,0,y+2.266,0,3.596,.595,3.586);
      ball(linen,0,y-2.266,0,3.597,.591,3.589);
      for(let j=0;j<9;j++)ball(cinnamon,Math.sin(j*2.4)*3.473,y+1.261*Math.cos(j*.83),Math.cos(j*2.4)*3.473,.364);
    }
  }else if(name.includes("土豆")){
    ball(cinnamon,0,8,0,8,6.325,6.53);
    ball(honey,0,10.378,1.388,7.449,4.03,5.812);
    for(let j=0;j<15;j++){
      const x=5.177*Math.sin(j*2.43),z=4.003*Math.cos(j*2.43);
      block(j%3?pine:red,x,13.286,z+1.514,1.6,.655,.827,[.081,j*.56,-x*.084]);
      ball(linen,x*.701,13.426,z*.47,1.38,1.084,.954);
    }
  }else if(name.includes("蛋糕")){
    rod(dough,0,6.196,0,6.626,3.717);
    for(let j=0;j<4;j++){
      const r=7.581-1.408*j,y=8.864+j*3.315;
      taper(j%2?pine:0x347640,y,r-2.162,r,4.185);
      rim(white,y-1.864,r,.281);
      for(let i=0;i<5;i++)ball(i%2?red:gold,(r-.48)*Math.sin(i*1.254+j),y-.813,(r-.48)*Math.cos(i*1.254+j),.681);
    }
    for(let i=0;i<3;i++)block(gold,0,22.112,0,.741,5.294,.813,[0,0,i*Math.PI/3]);
  }else{
    rod(dough,0,11.091,0,8.94,3.701,[Math.PI/2,0,0]);
    for(let j=0;j<15;j++)ball(linen,7.594*Math.sin(tau*j/15),11.091+7.594*Math.cos(tau*j/15),1.884,1.689,1.713,.881);
    ball(red,0,11.091,1.871,4.212,4.294,.869);
  }
  const portion=baked(food);
  for(const g of [boxGeo,orb,bead,rodGeo])g.dispose();
  const attr=portion.geometry.getAttribute("position");
  const base=new Float32Array(attr.array);
  portion.geometry.computeBoundingBox();
  const top=portion.geometry.boundingBox!.max.y;
  const bottom=wrapped?4.945:/棉花糖|苹果/.test(name)?6.826:3.412;
  const back=/苹果|土豆|栗子|蛋糕|香肠/.test(name)?2.21:.854;
  const lip=new THREE.Vector3(0,top,-back);
  let previous=-1;
  function consume(amount:number){
    if(amount===previous)return;
    previous=amount;
    portion.visible=amount<.999;
    if(cup){
      portion.scale.y=1-amount*.967;
      portion.position.y=-6.685*(1-portion.scale.y);
      portion.scale.x=portion.scale.z=1-amount*.139;
      lip.set(0,7.42,-7.39);
      return;
    }
    const cut=top+(bottom-top)*amount;
    lip.y=cut;
    // Compress just the bitten cap to preserve the remaining crumb outline and
    // keep a closed, softly scalloped edge, including each layer of icing.
    for(let i=0;i<attr.count;i++){
      const x=base[i*3],y=base[i*3+1],z=base[i*3+2];
      const edge=cut+Math.min(2.134,x*x*.033+.298*(1+Math.sin(x*2.177+z)));
      attr.setY(i,Math.min(edge,y));
    }
    attr.needsUpdate=true;
  }
  return {root,lip,cup,consume,container,portion,dispose(){
    root.removeFromParent();
    container.geometry.dispose();portion.geometry.dispose();finish.dispose();
  }};
}

// Keep the display sample, including the glaze and edible garnishes, identical
// to the portable item. The display mesh is built just once per kiosk.
export function counterSnack(name:string){
  const model=makeSnack(name,false);
  const geometry=mergeGeometries([model.container.geometry,model.portion.geometry]);
  model.dispose();
  geometry.scale(.01,.01,.01);
  geometry.computeBoundingBox();
  geometry.translate(0,-geometry.boundingBox!.min.y,0);
  return geometry;
}

// Bind-space landmarks taken from the joints and lip geometry of the six GLBs.
function lipOffset(id:CastId){
  if(id==="snowman")return new THREE.Vector3(0,.074,.307);
  if(id==="gingerbread")return new THREE.Vector3(0,.138,.198);
  if(id==="reindeer")return new THREE.Vector3(0,.169,.744-.249);
  return new THREE.Vector3(0,id==="santa"?.128:.135,id==="santa"?.241:.224);
}

const vec=()=>new THREE.Vector3();
const delta=vec(),pole=vec(),elbow=vec(),fore=vec(),axis=vec(),wrist=vec(),contact=vec();
const gripQ=new THREE.Quaternion(),upperInv=new THREE.Quaternion(),foreInv=new THREE.Quaternion();

// Work entirely in spine space: turns, gait bounce, squash and character scale
// are inherited from poseAvatar without a second world-space correction.
function hold(chain:Chain,grip:THREE.Vector3,offset:THREE.Vector3,orientation:THREE.Quaternion){
  wrist.copy(grip).sub(offset);
  delta.copy(wrist).sub(chain.upper.position);
  const a=chain.length1,b=chain.length2;
  const dist=THREE.MathUtils.clamp(delta.length(),Math.abs(a-b)+.002,a+b-.001);
  delta.normalize();
  pole.set(.94,-.652,-.17);
  pole.addScaledVector(delta,-pole.dot(delta)).normalize();
  const side=(a*a+dist*dist-b*b)/(2*dist);
  elbow.copy(delta).multiplyScalar(side).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-side*side)));
  fore.copy(delta).multiplyScalar(dist).sub(elbow);
  chain.upper.quaternion.setFromUnitVectors(axis.copy(chain.lower.position).normalize(),elbow.normalize());
  upperInv.copy(chain.upper.quaternion).invert();
  chain.lower.quaternion.setFromUnitVectors(axis.copy(chain.tip.position).normalize(),fore.normalize().applyQuaternion(upperInv));
  foreInv.copy(chain.lower.quaternion).invert();
  chain.tip.quaternion.copy(foreInv).multiply(upperInv).multiply(orientation);
  return contact.copy(chain.upper.position).addScaledVector(delta,dist).add(offset);
}

export function streetSnack(root:THREE.Group) {
  const motion=root.userData.avatarMotion as Motion;
  const id=motion.id, snow=id==="snowman", cookie=id==="gingerbread", deer=id==="reindeer";
  const mouth=lipOffset(id),goal=vec(),lifted=vec(),grip=vec(),thumb=vec(),lip=vec(),rest=vec();
  const gripOffset=vec(),tilt=new THREE.Quaternion(),standby=new THREE.Quaternion(),angles=new THREE.Euler();
  let snack:ReturnType<typeof makeSnack>|null=null;
  let current:string|null=null;
  let elapsed=0;
  const poses=new Map<THREE.Bone,{base:THREE.Quaternion;last:THREE.Quaternion}>();
  function restore(){
    for(const [bone,pose] of poses)if(bone.quaternion.equals(pose.last))bone.quaternion.copy(pose.base);
  }
  function clear(){
    restore();
    snack?.dispose();snack=null;
  }
  function tick(dt:number,item:Snack|null,paused=false):boolean{
    if(!item){if(snack)clear();current=null;return false;}
    if(item.id!==current){
      clear();current=item.id;elapsed=0;
    }
    if(elapsed>=8)return false;
    if(paused){
      if(snack){restore();snack.root.visible=false;}
      return false;
    }
    const skin=motion.skin;
    if(!skin)return false;
    if(!snack){
      snack=makeSnack(item.name,deer);
      skin.rig.spine.add(snack.root);
      const arm=skin.rig.arms[1];
      for(const bone of arm?[skin.rig.head,arm.upper,arm.lower,arm.tip]:[skin.rig.head]){
        poses.set(bone,{base:bone.quaternion.clone(),last:bone.quaternion.clone()});
      }
    }
    elapsed+=Math.max(0,dt);
    if(elapsed>=8-1e-9){elapsed=8;clear();return true;}
    restore();
    for(const [bone,pose] of poses)pose.base.copy(bone.quaternion);
    const {head,arms,spine}=skin.rig;
    const {root:prop,cup}=snack;
    const phase=elapsed%2.55;
    const lift=smooth(phase,.455,1.27)*(1-smooth(phase,1.685,2.361));
    const bite=smooth(phase,1.295,1.682);
    const amount=Math.min(1,(Math.floor(elapsed/2.55)+bite)/3);
    const visibility=smooth(elapsed,0,.215)*(1-smooth(elapsed,7.413,7.983));
    const step=motion.effort*Math.sin(tau*motion.phase);
    const scale=(cookie?.00846:deer?.0094:.01);
    prop.visible=true;
    prop.scale.setScalar(scale*visibility);
    snack.consume(amount);
    const chewing=.029*Math.sin(phase*24)*smooth(phase,1.37,1.57)*(1-smooth(phase,1.97,2.23));
    const dip=deer?
      Math.atan2(mouth.y,mouth.z)+Math.asin(THREE.MathUtils.clamp((.813-.563-snack.lip.y*scale)/mouth.length(),-.7,.7)):
      (snow?.066:cookie?.161:.18);
    head.rotation.x+=(dip*lift+chewing)*visibility;
    head.rotation.y+=deer?0:(.211-.112*lift)*visibility;
    head.rotation.z+=deer?0:.068*lift;
    goal.copy(mouth).applyQuaternion(head.quaternion).add(head.position);
    if(deer){
      prop.position.set(0,.563-.73+.014*step*(1-lift),1.068-.043*lift);
      prop.position.z=THREE.MathUtils.lerp(prop.position.z,goal.z-snack.lip.z*scale,lift);
      prop.rotation.z=step*.045*(1-lift);
    }else{
      const arm=arms[1];
      standby.setFromEuler(angles.set(-.075+.044*step,.101,-.111));
      const pitch=cup?-.316:snow?-.29:cookie?-.239:-.489;
      tilt.setFromEuler(angles.set(pitch,.025,.306));
      prop.quaternion.copy(standby).slerp(tilt,lift);
      lip.copy(snack.lip).multiplyScalar(scale).applyQuaternion(prop.quaternion);
      lifted.copy(goal).sub(lip);
      rest.set(snow?.341:cookie?.243:.227,
        snow?.557:cookie?.352:.333,
        snow?.406:cookie?.237:.289);
      rest.y+=.019*step+.009*Math.sin(elapsed*4.318);
      rest.x+=.019*Math.sin(elapsed*3.31);
      prop.position.copy(rest).lerp(lifted,lift);
      // Right-side hand encloses the cup handle or the paper sleeve. In the
      // winter costumes the mitten centre lies 59 mm past the wrist joint.
      thumb.set(cup?(snow||cookie?.103:.109):(snow||cookie?.082:.057),-.007,-.011);
      gripQ.setFromEuler(angles.set(snow?-.35:cookie?-.13:-1.989-.316*lift,0,-.177));
      gripOffset.set(0,0,0);
      if(!snow&&!cookie)gripOffset.set(0,-.059,.014).applyQuaternion(gripQ);
      grip.copy(prop.position).add(thumb);
      const palm=hold(arm,grip,gripOffset,gripQ);
      prop.position.copy(palm).sub(thumb);
      for(const bone of [arm.upper,arm.lower,arm.tip]){
        bone.quaternion.slerp(poses.get(bone)!.base,1-visibility);
      }
    }
    for(const [bone,pose] of poses)pose.last.copy(bone.quaternion);
    spine.updateWorldMatrix(true,true);
    return false;
  }
  return {tick,dispose:()=>{clear();poses.clear();current=null;}};
}
