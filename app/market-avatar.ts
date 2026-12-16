import * as THREE from "three";
import { benchBody, benchFeet, benchFrame, benchHand, benchWrist, type BenchFrame } from "./bench-life";
import { loadAvatarSkin, type CastId, type AvatarSkin } from "./market-avatar-skin";


type Motion = { id: CastId; skin?: AvatarSkin; effort: number; phase: number; reach: number; skis: THREE.Mesh[]; label?: THREE.Sprite; dead?: boolean };
type Chain = AvatarSkin["rig"]["legs"][number];

const v = () => new THREE.Vector3();
const giftOffset = new THREE.Vector3(0,.04,.09);
const origin = v(), goal = v(), axis = v(), bend = v(), joint = v(), tip = v(), direction = v();
const rotation = new THREE.Quaternion(), world = new THREE.Quaternion();
const boneTranslation = v(), boneScale = v();
const lerp = THREE.MathUtils.lerp;
const damp = THREE.MathUtils.damp;

export function buildAvatar(id: CastId, name: string) {
  const root = new THREE.Group();
  const board = new THREE.BoxGeometry(.24,.06,id==="reindeer"?1.9:1.42);
  const skis = [-1,1].map(side=>{
    const material = new THREE.MeshStandardMaterial({color:side<0?0x1d8394:0xc94255, roughness:.7});
    const mesh = new THREE.Mesh(board,material);
    mesh.position.set(side*(id==="snowman"?.24:.15),.035,.1);
    mesh.visible = false;
    root.add(mesh);
    return mesh;
  });
  const motion: Motion = {id,effort:0,phase:0,reach:0,skis};
  root.userData.avatarMotion = motion;
  root.userData.skiBoards = skis;

  if(name){
    const canvas=document.createElement("canvas");
    canvas.width=512;canvas.height=128;
    const ctx=canvas.getContext("2d");
    if(ctx){
      ctx.scale(1.6,1.6);
      ctx.fillStyle="rgba(21,31,43,.78)";
      ctx.beginPath();ctx.roundRect(12,8,296,64,24);ctx.fill();
      ctx.fillStyle="#fff8e8";ctx.font="600 32px Arial";ctx.textAlign="center";ctx.textBaseline="middle";
      ctx.fillText(name.slice(0,18),160,42,276);
    }
    const label=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(canvas),transparent:true,depthTest:true}));
    label.material.map!.colorSpace=THREE.SRGBColorSpace;
    label.material.toneMapped=false;label.material.depthWrite=false;
    label.scale.set(.8,.2,1);
    label.visible=false;
    root.add(label);
    motion.label=label;
  }
  void loadAvatarSkin(id).then(skin=>{
    if(motion.dead){skin.model.skeleton.dispose();return;}
    root.add(skin.model);
    motion.skin=skin;
    if(motion.label){
      motion.label.position.y=skin.height+.2;
      motion.label.visible=true;
    }
  }).catch(error=>console.error(`Could not load the ${id} avatar`,error));
  return root;
}

export function disposeAvatar(root: THREE.Group) {
  const motion=root.userData.avatarMotion as Motion;
  motion.dead=true;
  motion.skin?.model.skeleton.dispose();
  motion.label?.material.map?.dispose();
  motion.label?.material.dispose();
  motion.skis[0].geometry.dispose();
  motion.skis.forEach(ski=>(ski.material as THREE.Material).dispose());
  root.removeFromParent();
}

// Contact heights measured in the cast's bind coordinates. The floor of the
// gondola, the bench cushion and the saddle are independent of avatar scale.
function contactY(id:CastId, pose:string) {
  if(id==="snowman") return 0;
  if(id==="reindeer") return .420;
  if(id==="gingerbread") return pose==="carousel"?.319:pose==="slide"?.306:pose==="dining"?.301:.310;
  if(id==="nora")return .47;
  if(pose==="slide")return id==="santa"?.485:.492;
  if(pose==="carousel")return id==="santa"?.499:.502;
  return pose==="dining"?.495:.499;
}

export function seatAvatar(root:THREE.Group,surfaceY:number,pose:string):void {
  const motion=root.userData.avatarMotion as Motion;
  root.position.y=surfaceY-contactY(motion.id,pose)*root.scale.y;
}

export function avatarSeatHeight(root:THREE.Group) {
  const motion=root.userData.avatarMotion as Motion;
  return .71-contactY(motion.id,"rest")*root.scale.y;
}

// Two grips, one bar. The park builder uses these exact local dimensions, so
// the prop and mittens share a target even on the shorter gingerbread rider.
export function saddleGrip(id:CastId) {
  const cookie=id==="gingerbread";
  return {forward:cookie?.339:.404, height:cookie?.49:.48, span:id==="santa"?.228:.169};
}

const boneRest=v(),boneDirection=v(),ankleRotation=new THREE.Quaternion();
function foldedLeg(chain:Chain, spine:THREE.Bone, side:number, pose:string, deer:boolean, cookie:boolean) {
  const upper=chain.upper,lower=chain.lower;
  const riding=pose==="carousel",sliding=pose==="slide";
  if (upper.userData.hipForward === undefined) upper.userData.hipForward = upper.position.z;
  const onChair=!deer&&!riding&&!sliding;
  // Scoot hips forward over the seat apron so the boot cuffs clear the edge.
  upper.position.z=upper.userData.hipForward+(onChair?(cookie?.103:.048):0);
  if(deer){
    // Knees meet the seat on either side of the belly. Front hooves fold
    // backwards, while the hind hooves point forward under the blanket.
    const forward=chain.restTip.z>0?1:-1;
    boneDirection.set(side*.195,-.552,forward*.799);
    bend.set(side*.132,-.023,-forward);
  } else if(riding){
    // Open hips over the saddle and let the feet drop outside its flanks.
    boneDirection.set(side*(cookie?.956:.84),cookie?-.186:-.301,.477);
    bend.set(side*(cookie?.54:.304),-.954,.092);
  } else if(sliding){
    boneDirection.set(side*.075,.186,1);
    bend.set(side*.045,.07,1);
  } else {
    boneDirection.set(side*.094,.028,1);
    bend.set(side*.063,-1,cookie?.262:pose==="dining"?.109:.192);
  }
  ankleRotation.copy(spine.quaternion).invert();
  upper.quaternion.setFromUnitVectors(boneRest.copy(lower.position).normalize(),
    boneDirection.normalize().applyQuaternion(ankleRotation));
  ankleRotation.copy(spine.quaternion).multiply(upper.quaternion).invert();
  lower.quaternion.setFromUnitVectors(boneRest.copy(chain.tip.position).normalize(),
    bend.normalize().applyQuaternion(ankleRotation));
  chain.tip.quaternion.copy(spine.quaternion).multiply(upper.quaternion).multiply(lower.quaternion).invert();
  const pitch=deer?-.08:sliding?-1.16:riding?.198:pose==="dining"?.026:.093;
  chain.tip.quaternion.multiply(ankleRotation.setFromAxisAngle(axis.set(1,0,0),pitch));
}

const gripRotation=new THREE.Quaternion(),glove=v();
function seatedMotion(root:THREE.Group, skin:AvatarSkin, id:CastId, pose:string, time:number, bench?:BenchFrame){
  const {model,rig}=skin;
  const snow=id==="snowman",deer=id==="reindeer",cookie=id==="gingerbread";
  const riding=pose==="carousel",slide=pose==="slide";
  const surface=contactY(id,pose);
  const sway=Math.sin(time*1.93);
  model.position.y=0;
  model.scale.y=snow?.956:1;
  const {spine,head}=rig;
  spine.position.y=spine.userData.bindHeight;
  spine.rotation.set(snow||deer?0:riding?.051:slide?-.115:pose==="dining"?.045:-.05,0,0);
  head.rotation.set((slide?-.063:.012)+.045*sway,.12*Math.sin(time*1.13),.036*Math.cos(time*1.42));
  if(bench)benchBody(bench,skin,id);
  for(let i=0;i<rig.legs.length;i++){
    const leg=rig.legs[i],side=i%2===0?-1:1;
    foldedLeg(leg,spine,side,pose,deer,cookie);
    if(bench)benchFeet(bench,leg,side,deer,leg.restTip.z>0);
  }
  root.updateWorldMatrix(true,true);
  for(let i=0;i<rig.arms.length;i++){
    const chain=rig.arms[i];
    const side=i===0?-1:1;
    chain.tip.quaternion.identity();
    if(bench){
      if(benchHand(bench,chain,side,id,surface,target)){
        place(chain,model.localToWorld(target),chain.pole,model);
        benchWrist(bench,chain,model,side);
      }
      continue;
    }
    if(snow){
      chain.upper.rotation.set(-.27+.071*sway,side*-.18,side*(slide?.119:pose==="wheel"?-1.18:-.16));
      chain.lower.rotation.set(-.23,0,side*.084*sway);
      continue;
    }
    if(riding){
      const bar=saddleGrip(id);
      target.set(side*bar.span,surface+bar.height,bar.forward);
      // Mittens are offset from human wrists. Cookie hands are centred on them.
      gripRotation.setFromAxisAngle(axis.set(1,0,0),-Math.PI/2);
      if(!cookie)target.sub(glove.set(0,-.059,.014).applyQuaternion(gripRotation));
    } else if(slide){
      target.set(side*(cookie?.371:.389),surface+(cookie?.207:.158),.102);
    } else if(pose==="dining"){
      target.set(side*.19,surface+.47,.328);
    } else {
      target.set(side*(id==="santa"?.233:.165),surface+.221,.264);
    }
    place(chain,model.localToWorld(target),chain.pole,model);
    if(riding){
      chain.lower.getWorldQuaternion(rotation);
      model.getWorldQuaternion(world);
      chain.tip.quaternion.copy(rotation.invert()).multiply(world).multiply(gripRotation);
    }
  }
  root.updateWorldMatrix(true,true);
}
function aim(bone: THREE.Bone, rest: THREE.Vector3, wanted: THREE.Vector3) {
  bone.parent!.matrixWorld.decompose(boneTranslation,rotation,boneScale);
  rotation.invert();
  direction.copy(wanted).applyQuaternion(rotation).normalize();
  bone.quaternion.setFromUnitVectors(axis.copy(rest).normalize(),direction);
  bone.updateWorldMatrix(false,true);
}

// Two-link inverse kinematics keeps the boots and mittens on their targets.
// Work in world space so tilted ski slopes and scaled gondola riders share a rig.
function place(chain: Chain, desired: THREE.Vector3, preferred: THREE.Vector3, model: THREE.SkinnedMesh) {
  origin.setFromMatrixPosition(chain.upper.matrixWorld);
  goal.copy(desired).sub(origin);
  const scale=model.matrixWorld.getMaxScaleOnAxis();
  const upper=chain.length1*scale, lower=chain.length2*scale;
  const distance=THREE.MathUtils.clamp(goal.length(),Math.abs(upper-lower)+.001,upper+lower-.001);
  goal.normalize();
  if(!goal.lengthSq())goal.set(0,-1,0);
  model.matrixWorld.decompose(boneTranslation,world,boneScale);
  bend.copy(preferred).applyQuaternion(world);
  bend.addScaledVector(goal,-bend.dot(goal));
  if(bend.lengthSq()<.00001) bend.set(1,0,0).addScaledVector(goal,-goal.x);
  bend.normalize();
  const along=(upper*upper-lower*lower+distance*distance)/(2*distance);
  joint.copy(goal).multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,upper*upper-along*along)));
  tip.copy(goal).multiplyScalar(distance).sub(joint);
  aim(chain.upper,chain.lower.position,joint);
  aim(chain.lower,chain.tip.position,tip);
}

const target = v();
const footTarget = v();
const kneeForward = new THREE.Vector3(0,0,1);
const forelegBend = new THREE.Vector3(0,0,-1);
const hand = v();

export function avatarGiftPoint(root: THREE.Group, out: THREE.Vector3) {
  const {skin,id}=root.userData.avatarMotion as Motion;
  if(skin?.rig.arms.length===2 && id!=="snowman"){
    const [left,right]=skin.rig.arms;
    return out.setFromMatrixPosition(left.tip.matrixWorld)
      .add(hand.setFromMatrixPosition(right.tip.matrixWorld)).multiplyScalar(.5)
      .add(hand.copy(giftOffset).applyQuaternion(root.quaternion).multiplyScalar(root.scale.x));
  }
  return root.localToWorld(out.set(0,id==="reindeer"?.79:.78,id==="reindeer"?.70:.56));
}

export function poseAvatar(root: THREE.Group, distance: number, dt: number, pose?: string|null, giftReach=0) {
  const motion=root.userData.avatarMotion as Motion;
  const {id,skin}=motion;
  if(!skin)return;
  const {model,rig}=skin;
  if(id==="visitor")model.skeleton.getBoneByName("pack")?.scale.setScalar(root.userData.capeVisible ? .001 : 1);
  const snow=id==="snowman", deer=id==="reindeer", cookie=id==="gingerbread";
  const bench=benchFrame(root,pose,dt);
  const seated=pose==="dining"||pose==="carousel"||pose==="rest"||pose==="wheel"||pose==="slide";
  const skiing=pose==="ski";
  const effort=bench||seated||skiing?0:Math.min(1,distance/Math.max(dt,.001)/1.8);
  motion.effort=damp(motion.effort,effort,14,dt);
  motion.reach=damp(motion.reach,seated||skiing?0:giftReach,12,dt);
  const {reach}=motion;
  const weight=motion.effort;
  const stride=snow?1.65:deer?2:cookie?1.52:1.84;
  motion.phase=(motion.phase+Math.min(distance,.22)/stride)%1;
  const phase=motion.phase;
  const wave=Math.sin(2*Math.PI*phase);
  const hop=snow?Math.sin(Math.PI*phase):0;
  if(rig.spine.userData.bindHeight===undefined)rig.spine.userData.bindHeight=rig.spine.position.y;
  const hip=rig.spine.userData.bindHeight as number;
  const time=performance.now()*.001+root.id*.437;
  if(rig.eyes){
    const t=time%4.31;
    const blink=1-THREE.MathUtils.smoothstep(Math.abs(t-.14),.013,.097);
    rig.eyes.scale.y=1-.962*blink;
    rig.eyes.position.z=.20+.001*blink;
  }
  model.position.z=0;
  if(bench||seated){
    seatedMotion(root,skin,id,pose||"rest",time,bench);
    return;
  }
  model.position.y=snow?.23*hop*weight:0;
  model.scale.y=snow?1-weight*.06*(1-hop)**4:1;
  rig.spine.position.y=hip-(skiing?.12:0)-(snow?0:weight*(.035+.035*Math.cos(phase*4*Math.PI)));
  rig.spine.rotation.set(snow?.08*wave*weight+reach*.12:(skiing?.18:0),0,.035*wave*weight);
  const still=1-weight;
  rig.head.rotation.set((deer?.22:.09)*reach+.021*still*Math.sin(time*2.2), -.052*wave*weight+.082*still*Math.sin(time*1.26),.023*still*Math.cos(time));
  rig.spine.position.y+=still*.005*Math.sin(time*2.5);
  for(const leg of rig.legs) {
    if(leg.upper.userData.hipForward!==undefined)leg.upper.position.z=leg.upper.userData.hipForward;
  }
  root.updateWorldMatrix(true,true);

  rig.legs.forEach((leg,i)=>{
    const left=i%2===0;
    const ahead=leg.restTip.z>0;
    const cycle=(phase+(deer?([0,.48,.65,.17][i]):left?.5:0))%1;
    const stance=cycle<.60;
    const travel=stance?cycle/.60:(cycle-.60)/.40;
    const sweep=stance?1-2*travel:2*THREE.MathUtils.smoothstep(travel,0,1)-1;
    const lift=stance?0:Math.sin(Math.PI*travel);
    footTarget.copy(leg.restTip);
    footTarget.z=lerp(id==="elf"?leg.restTip.z*.28:leg.restTip.z,(deer?leg.restTip.z*.76:0)+.30*sweep,weight);
    footTarget.y=lerp(leg.restTip.y,leg.restTip.y+lift*(deer?.13:.15),weight);
    if(skiing){footTarget.y=leg.restTip.y+.065;footTarget.z=leg.restTip.z;}
    const amount=Math.max(weight,Number(skiing));
    if(amount>.001||id==="elf"){
      place(leg,model.localToWorld(footTarget),deer&&ahead?forelegBend:kneeForward,model);
      model.matrixWorld.decompose(boneTranslation,world,boneScale);
      leg.tip.parent!.matrixWorld.decompose(boneTranslation,rotation,boneScale);
      leg.tip.quaternion.copy(rotation.invert().multiply(world));
      leg.tip.rotation.x+=(stance?0:-Math.sin(travel*2*Math.PI)*.14*weight);
    }else{
      leg.upper.quaternion.identity();leg.lower.quaternion.identity();leg.tip.quaternion.identity();
    }
  });

  rig.arms.forEach((arm,i)=>{
    const side=i===0?-1:1;
    arm.tip.quaternion.identity();
    const swing=side*wave*weight;
    const gift=Math.abs(reach);
    if(gift>.001&&!snow){
      const handHeight=cookie?.76:.91;
      target.set(side*.13,handHeight+(reach<0?.045:0),lerp(.25,.44,gift));
      const current=arm.restTip;
      target.lerpVectors(current,target,gift);
      place(arm,model.localToWorld(target),arm.pole,model);
    }else{
      arm.upper.rotation.set(snow?-.31*gift-.10*swing:-.41*swing,side*.10*gift,side*(snow?-.24*gift:0));
      arm.lower.rotation.set(snow?0:-.13*weight,0,0);
    }
  });
  root.updateWorldMatrix(true,true);
}
