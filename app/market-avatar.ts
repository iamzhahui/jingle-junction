import * as THREE from "three";
import type { AvatarId } from "./market-scene";

const styles = {
  santa: [0xbe303d, 0xffeee1, 0xe9ae8a, 0x34252c],
  elf: [0x277865, 0xf7b44e, 0xbc7e5e, 0x5a2848],
  reindeer: [0x804d35, 0x42a299, 0xb78055, 0x432b2b],
  snowman: [0xf1f7ff, 0x529ce4, 0xf7fbff, 0x30456f],
  gingerbread: [0xa65832, 0xffdfb0, 0xc47b47, 0x793824],
  visitor: [0x4769a1, 0xffa06b, 0xd79576, 0x292a46],
};
type Leg = { thigh: THREE.Mesh; shin: THREE.Mesh; boot: THREE.Group; x: number };
type Rig = { body: THREE.Group; arms: THREE.Group[]; legs: Leg[]; phase: number; effort: number };

export function buildAvatar(avatar: AvatarId, name: string) {
  const [coat, trim, skin, bootColor] = styles[avatar];
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const materials = new Map<number, THREE.MeshStandardMaterial>();
  const sphere = new THREE.SphereGeometry(1, 14, 10);
  const box = new THREE.BoxGeometry(1, 1, 1);
  function part(parent: THREE.Object3D, color: number, x: number, y: number, z: number,
                w: number, h: number, d: number, geometry: THREE.BufferGeometry = sphere) {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({color, roughness:.78}));
    const mesh = new THREE.Mesh(geometry, materials.get(color));
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    parent.add(mesh);
    return mesh;
  }
  const snow = avatar === "snowman";
  const cookie = avatar === "gingerbread";
  const deer = avatar === "reindeer";
  part(body,coat,0,.84,0, snow?.38:cookie?.34:.31,snow?.40:.36,cookie?.19:.235);
  if (snow) part(body,0xf7fbff,0,1.11,0,.27,.24,.22);
  if (cookie || deer) part(body,trim,0,.83,.186,.23,.26,.077);
  if (avatar === "santa") {
    part(body,trim,0,.61,0,.302,.088,.234);
    part(body,0x3a2730,0,.75,.021,.315,.066,.23);
    part(body,0xf7c266,0,.75,.251,.115,.1,.048,box);
  }
  for (const y of [.77,.91,1.02]) part(body,snow?0x323953:cookie?0x9c353d:trim,0,y,.241,.034,.034,.024);
  if (!cookie) {
    part(body,trim,0,1.15,0,.285,.086,.252);
    const scarf = part(body,trim,.169,1.023,.218,.083,.154,.048);
    scarf.rotation.z = .21;
  }
  const head = new THREE.Group();
  head.position.y = 1.43;
  body.add(head);
  part(head,skin,0,0,0,cookie?.305:.264,.272,cookie?.17:.228);
  const faceZ = cookie?.16:.213;
  for (const side of [-1,1]) {
    const x = side*.102;
    if (!snow && !cookie) {
      const ear = part(head,skin,side*.252,.015,0,deer?.16:.081,deer?.076:.097,.061);
      ear.rotation.z = side*.42;
      if (deer) part(head,0xe1a17e,side*.32,.058,.035,.076,.043,.026);
    }
    part(head,0x352835,x,.039,faceZ,.031,.044,.025);
    part(head,0xfff8e8,x-.008,.055,faceZ+.018,.011,.013,.008);
    part(head,snow?0xf3a290:0xc46f62,side*.153,-.056,faceZ-.025,.046,.029,.017);
    const brow = part(head,cookie?trim:bootColor,x,.122,faceZ-.02,.052,.015,.015);
    brow.rotation.z = side*.16;
  }
  const smile = new THREE.TorusGeometry(.059,.011,6,14,Math.PI);
  const mouth = part(head,cookie?trim:0x643e3f,0,-.078,faceZ+.002,1,.7,1,smile);
  mouth.rotation.z = Math.PI;
  if (snow) {
    const carrot = part(head,0xec893b,0,-.025,.296,1,1,1,new THREE.ConeGeometry(.052,.202,12));
    carrot.rotation.x = Math.PI/2;
    part(head,0x242d4a,0,.21,0,.302,.047,.265);
    part(head,0x283451,0,.344,0,1,1,1,new THREE.CylinderGeometry(.173,.207,.27,18));
    part(head,trim,0,.247,0,1,1,1,new THREE.CylinderGeometry(.217,.221,.059,18));
  } else if (deer) {
    part(head,0xe8bb91,0,-.056,.189,.143,.107,.093);
    part(head,0xba4240,0,-.019,.279,.066,.043,.048);
    for(const side of [-1,1]) {
      part(head,0x69452e,side*.16,.29,0,.05,.17,.045).rotation.z = -side*.29;
      part(head,0x69452e,side*.218,.38,0,.102,.04,.039).rotation.z = side*.56;
      part(head,0x69452e,side*.247,.439,0,.041,.10,.036);
    }
  } else if (cookie) {
    for (const x of [-.15,0,.15]) part(head,0xffead1,x,.30,0,.123,.141,.127);
    part(head,0xf6d8b1,0,.208,0,.269,.065,.172);
    part(body,0xc73b42,0,1.077,.224,.12,.043,.045);
  } else if (avatar === "santa" || avatar === "elf") {
    const santa = avatar === "santa";
    part(head,santa?trim:0x255c49,0,.204,0,.275,.057,.246);
    part(head,coat,.043,.313,-.009,1,1,1,new THREE.ConeGeometry(.219,.325,18)).rotation.z = -.38;
    part(head,santa?trim:0xffca60,.11,.465,-.016,.064,.064,.063);
    if(santa){
      for(const x of [-.106,0,.106]) part(head,0xffeee1,x,-.165,.128,.113,.124,.104);
      for(const side of [-1,1]) part(head,0xffeee1,side*.07,-.074,.223,.089,.033,.042).rotation.z=side*.22;
    }
    part(head,skin,0,-.025,.234,.051,.047,.049);
  } else {
    part(head,bootColor,0,.157,-.004,.275,.188,.233);
    part(head,coat,0,.241,-.009,.275,.151,.238);
    part(head,trim,0,.172,0,.287,.063,.241);
    part(head,trim,.02,.386,0,.071,.061,.065);
  }
  const rig: Rig={body,arms:[],legs:[],phase:0,effort:0};
  const skis: THREE.Mesh[]=[];
  for(const side of [-1,1]){
    const arm=new THREE.Group();
    arm.position.set(side*.283,.99,0);
    arm.rotation.z=side*.17;
    body.add(arm);
    rig.arms.push(arm);
    part(arm,coat,0,-.132,0,.098,.193,.093);
    part(arm,trim,0,-.272,0,.089,.044,.082);
    part(arm,snow?0x396aab:bootColor,0,-.34,.024,.083,.087,.074);
    const x=side*.144;
    const thigh=part(root,cookie?coat:bootColor,x,.44,0,.103,.18,.098);
    const shin=part(root,cookie?coat:bootColor,x,.23,0,.091,.146,.086);
    const boot=new THREE.Group();
    root.add(boot);
    part(boot,bootColor,0,0,.061,.111,.103,.172);
    part(boot,trim,0,.052,.007,.108,.033,.085);
    part(boot,bootColor,0,-.071,.067,.113,.030,.173);
    rig.legs.push({thigh,shin,boot,x});
    const ski=part(root,side<0?0x1d8394:0xc94255,x,.033,.23,.139,.043,1.23,box);
    ski.visible=false;
    skis.push(ski);
  }
  root.userData.rig=rig;
  root.userData.skiBoards=skis;
  if(name){
    const canvas=document.createElement("canvas");
    canvas.width=320;canvas.height=80;
    const ctx=canvas.getContext("2d");
    if(ctx){
      ctx.fillStyle="rgba(21,31,43,.78)";
      ctx.beginPath();ctx.roundRect(12,8,296,64,24);ctx.fill();
      ctx.fillStyle="#fff8e8";ctx.font="600 32px Arial";ctx.textAlign="center";ctx.textBaseline="middle";
      ctx.fillText(name.slice(0,18),160,42,276);
    }
    const label=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(canvas),transparent:true,depthTest:false}));
    label.scale.set(.95,.24,1);
    label.position.y=2.11;
    root.add(label);
  }
  poseAvatar(root,0,0);
  return root;
}

function link(mesh:THREE.Mesh, x:number, y1:number,z1:number,y2:number,z2:number){
  mesh.position.set(x,(y1+y2)/2,(z1+z2)/2);
  mesh.rotation.x=Math.atan2(z1-z2,y1-y2);
  mesh.scale.y=Math.hypot(y1-y2,z1-z2)*.61;
}

export function poseAvatar(root:THREE.Group, distance:number, dt:number, pose?:string|null){
  const {rig}=root.userData as {rig:Rig};
  const seated=pose==="rest"||pose==="wheel";
  const riding=pose==="ski"||pose==="slide";
  const speed=distance/Math.max(dt,.001);
  const strength=seated||riding?0:THREE.MathUtils.clamp(speed/.85,0,1);
  rig.effort=THREE.MathUtils.damp(rig.effort,strength,16,dt);
  rig.phase=(rig.phase+Math.min(distance,.12)/1.15)%1;
  const weight=seated||riding?0:rig.effort;
  const hips=seated?.16:riding?.46:.565-.035*weight*Math.cos(rig.phase*4*Math.PI);
  rig.body.position.y=hips-.565;
  rig.body.rotation.z=.036*weight*Math.sin(rig.phase*2*Math.PI);
  rig.legs.forEach(({thigh,shin,boot,x},index)=>{
    const phase=(rig.phase+index*.5)%1;
    const stance=phase<.61;
    const t=stance?phase/.61:(phase-.61)/.39;
    const swing=t*t*(3-2*t);
    const ankleZ=seated?.36:riding?.12:weight*.35*(stance?1-2*t:2*swing-1);
    const ankleY=seated?-.21:.102+(stance?0:.16*Math.sin(Math.PI*t)*weight)+(pose==="ski"?.025:0);
    const kneeY=seated?.03:(hips+ankleY)*.5+.02;
    const kneeZ=seated?.35:ankleZ*.48+(riding?.19:.052+(stance?0:.12*Math.sin(Math.PI*t)*weight));
    link(thigh,x,hips,0,kneeY,kneeZ);
    link(shin,x,kneeY,kneeZ,ankleY,ankleZ);
    boot.position.set(x,ankleY,ankleZ);
    boot.rotation.x=seated?0:(!stance?-.2*Math.sin(t*Math.PI*2)*weight:0);
    rig.arms[index].rotation.x=seated?-.83:riding?-.35:-.47*weight*Math.cos(phase*Math.PI*2);
  });
}
