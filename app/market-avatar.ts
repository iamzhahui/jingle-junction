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
type Leg = { thigh: THREE.Mesh; shin: THREE.Mesh; boot: THREE.Group; x: number; z: number; side: number };
type Rig = { avatar: AvatarId; head: THREE.Group; seat: number; reach: number; body: THREE.Group; arms: THREE.Group[]; legs: Leg[]; phase: number; effort: number };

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
  if(!snow&&!cookie&&!deer){
    const santa=avatar==="santa";
    part(body,coat,0,.84,0,santa?.365:.307,santa?.38:.351,santa?.274:.235);
    if(santa){
      part(body,trim,0,.61,0,.353,.091,.275);
      part(body,0x3a2730,0,.75,.021,.368,.067,.261);
      part(body,0xf7c266,0,.75,.279,.115,.10,.048,box);
    }else{
      for(const y of [.77,.91,1.02])part(body,trim,0,y,.241,.035,.035,.024);
      part(body,trim,0,1.15,0,.285,.086,.252);
      part(body,trim,.169,1.023,.218,.083,.154,.048).rotation.z=.21;
    }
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
    for(let i=0;i<=10;i++){
      const angle=i*Math.PI/10;
      part(head,trim,Math.cos(angle)*.244,.027+Math.sin(angle)*.204,.145,.043,.027,.020).rotation.z=angle+Math.PI/2;
    }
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
  const rig: Rig={avatar,head,body,arms:[],legs:[],phase:0,effort:0,seat:0,reach:0};
  const skis: THREE.Mesh[]=[];
  if (snow) {
    part(body,0xf4f8ff,0,.40,0,.43,.40,.43);
    part(body,0xf7fbff,0,.92,0,.33,.32,.32);
    head.position.y=1.36;
    part(body,0x315e90,0,1.142,0,.296,.076,.285);
    const scarf=part(body,0x315e90,.14,.96,.306,.10,.213,.038);
    scarf.rotation.z=.23;
    for(let i=0;i<5;i++)part(body,0x83aaca,.11+i*.019,.77,.321,.013,.045,.018);
    for(const [y,z] of [[.46,.429],[.83,.309],[1.00,.31]])part(body,0x342d32,0,y,z,.042,.038,.026);
    for(const side of [-1,1]){
      const twig=new THREE.Group();
      twig.position.set(side*.29,.96,0);
      body.add(twig);
      rig.arms.push(twig);
      part(twig,0x734930,side*.19,.095,0,.22,.032,.031).rotation.z=side*.45;
      part(twig,0x805238,side*.34,.20,0,.13,.019,.022).rotation.z=side*.95;
      part(twig,0x805238,side*.34,.11,.018,.11,.018,.020).rotation.z=-side*.28;
    }
  } else if(deer){
    part(body,0xb97c4c,0,.68,-.12,.248,.29,.49);
    part(body,0xdeaa78,0,.73,.219,.22,.32,.21);
    part(body,0xf0c69a,0,.83,.32,.155,.298,.095);
    part(body,0xbe8454,0,.71,-.605,.089,.12,.132).rotation.x=.46;
    head.position.set(0,1.13,.38);
    part(body,0x973d41,0,1.015,.245,.185,.055,.177);
    part(body,0xe7af44,0,.94,.405,.065,.075,.058);
    part(body,0x79512c,0,.902,.453,.028,.009,.009);
    for(const side of [-1,1])for(let i=0;i<4;i++){
      part(body,0xecc59d,side*(.20+(i%2)*.015),.79+((i+1)%2)*.045,-.25+i*.078,.054,.031,.039);
    }
  } else if(cookie){
    head.position.y=1.15;
    // Extruded baked-cookie torso, with rounded biscuit limbs in the same material.
    const dough=new THREE.Shape();
    dough.moveTo(-.24,0);
    dough.quadraticCurveTo(-.37,.19,-.23,.50);
    dough.quadraticCurveTo(0,.68,.23,.50);
    dough.quadraticCurveTo(.37,.19,.24,0);
    dough.quadraticCurveTo(0,-.10,-.24,0);
    const crust=new THREE.ExtrudeGeometry(dough,{depth:.22,bevelEnabled:true,bevelThickness:.038,bevelSize:.046,bevelSegments:3,steps:1,curveSegments:8});
    part(body,skin,0,.39,-.125,1,1,1,crust);
    for(const y of [.53,.65,.77]) part(body,trim,0,y,.152,.041,.041,.025);
    for(const side of [-1,1])part(body,0xaa3e3f,side*.064,.92,.16,.086,.041,.037).rotation.z=side*.3;
    part(body,0xe07355,0,.92,.194,.039,.037,.025);
  } else if(avatar==="visitor"){
    for(const y of [.66,.79,.94]){
      part(body,coat,0,y,0,.309,.112,.237);
      part(body,0x7292b7,0,y,.239,.018,.062,.014);
    }
    part(body,0x6f4634,0,.88,-.235,.254,.30,.136);
    for(const side of [-1,1])part(body,0xad7b59,side*.19,.91,.206,.039,.216,.028).rotation.z=side*.11;
  } else if(avatar==="elf"){
    for(const side of [-1,1]){
      part(body,0xeab14a,side*.16,.61,.16,.12,.09,.08).rotation.z=side*.35;
      part(body,0xa16d33,side*.245,.75,.175,.08,.111,.075);
    }
  } else {
    for(const side of [-1,1]){
      part(body,0xc74951,side*.19,.68,.175,.099,.109,.062).rotation.z=-side*.24;
      part(body,0xc88a53,side*.11,1.484,.244,.067,.006,.010);
    }
  }

  for(const side of [-1,1]){
    if(!snow&&!deer){
      const arm=new THREE.Group();
      arm.position.set(side*(cookie?.245:.283),cookie?.77:.99,0);
      arm.rotation.z=side*(cookie?.48:.17);
      body.add(arm);
      rig.arms.push(arm);
      part(arm,cookie?skin:coat,0,-.151,0,cookie?.102:.098,.194,cookie?.102:.093);
      part(arm,trim,0,-.256,cookie?.089:0,.087,cookie?.021:.044,cookie?.022:.082);
      if(!cookie)part(arm,bootColor,0,-.34,.024,.083,.087,.074);
    }
    if(!snow) for(const z of (deer?[-.409,.234]:[0])){
      const x=side*(deer?.153:.144);
      const limbColor=deer?0xc79162:cookie?skin:avatar==="elf"?0xab3543:bootColor;
      const thigh=part(root,limbColor,x,.44,z,deer?.074:.103,.18,cookie?.11:.094);
      const shin=part(root,limbColor,x,.23,z,deer?.056:.090,.146,cookie?.108:.085);
      const boot=new THREE.Group();
      root.add(boot);
      if(deer){
        part(boot,0x453128,0,0,.021,.061,.074,.079);
        part(boot,0xa47954,0,.029,.047,.055,.027,.035);
      } else if(cookie){
        part(boot,skin,0,.004,.024,.109,.112,.118);
        part(boot,trim,0,.031,.133,.083,.018,.013);
      } else {
        part(boot,bootColor,0,0,.061,.111,.103,.172);
        part(boot,trim,0,.052,.007,.108,.033,.085);
        part(boot,bootColor,0,-.071,.067,.113,.030,.173);
        if(avatar==="elf"){
          part(boot,bootColor,0,.028,.18,.085,.063,.085);
          part(boot,0xffc963,0,.081,.212,.028,.031,.025);
        }
      }
      rig.legs.push({thigh,shin,boot,x,z,side});
    }
    const ski=part(root,side<0?0x1d8394:0xc94255,side*(snow?.22:.144),.033,.13,.139,.043,deer?1.49:1.23,box);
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

export function poseAvatar(root:THREE.Group, distance:number, dt:number, pose?:string|null, giftReach=0){
  const {rig}=root.userData as {rig:Rig};
  const snow=rig.avatar==="snowman", deer=rig.avatar==="reindeer", cookie=rig.avatar==="gingerbread";
  const seatTarget=pose==="rest"||pose==="wheel"?1:0;
  const riding=pose==="ski"||pose==="slide";
  rig.seat=dt?THREE.MathUtils.damp(rig.seat,seatTarget,11,dt):seatTarget;
  rig.reach=dt?THREE.MathUtils.damp(rig.reach,giftReach,15,dt):giftReach;
  const movingSpeed=distance/Math.max(dt,.001);
  const strength=seatTarget||riding?0:THREE.MathUtils.clamp(movingSpeed/.85,0,1);
  rig.effort=dt?THREE.MathUtils.damp(rig.effort,strength,16,dt):strength;
  rig.phase=(rig.phase+Math.min(distance,.12)/(snow?1.58:deer?1.32:1.15))%1;
  const weight=riding?0:rig.effort*(1-rig.seat);
  const step=Math.sin(rig.phase*2*Math.PI);
  const baseHip=deer?.55:cookie?.42:.565;
  const hips=THREE.MathUtils.lerp(baseHip-(riding?.10:.031*weight*Math.cos(rig.phase*4*Math.PI)),deer?.27:.16,rig.seat);
  if(snow){
    const hop=Math.max(0,Math.sin(Math.PI*rig.phase));
    rig.body.position.y=weight*.27*hop;
    rig.body.scale.y=1-weight*.07*(1-hop)**4-rig.seat*.075;
    rig.body.rotation.x=.085*step*weight+rig.reach*.22;
    rig.body.rotation.z=.07*step*weight;
  }else{
    rig.body.position.y=hips-baseHip;
    rig.body.rotation.z=.037*weight*step;
    rig.body.rotation.x=deer?rig.reach*.14:rig.reach*.07;
  }
  rig.head.rotation.x=-rig.reach*.15+rig.seat*.09;
  rig.legs.forEach(({thigh,shin,boot,x,z,side})=>{
    const offset=deer?(side<0)===(z<0):side<0;
    const phase=(rig.phase+(offset?.5:0))%1;
    const stance=phase<.61;
    const t=stance?phase/.61:(phase-.61)/.39;
    const swing=t*t*(3-2*t);
    const walkZ=z+(deer?.39:.35)*weight*(stance?1-2*t:2*swing-1);
    const walkY=(deer?.073:.102)+(stance?0:.16*Math.sin(Math.PI*t)*weight)+(pose==="ski"?.025:0);
    const ankleZ=THREE.MathUtils.lerp(riding?z+.12:walkZ,deer?z+(z>0?.29:.22):.36,rig.seat);
    const ankleY=THREE.MathUtils.lerp(walkY,deer?-.075:-.23,rig.seat);
    const kneeY=THREE.MathUtils.lerp((hips+ankleY)*.5+.02,deer?.04:.085,rig.seat);
    const kneeZ=THREE.MathUtils.lerp((z+ankleZ)*.5+(riding?.19:.052+(stance?0:.10*Math.sin(Math.PI*t)*weight)),deer?z+(z>0?.26:-.09):.32,rig.seat);
    link(thigh,x,hips,z,kneeY,kneeZ);
    link(shin,x,kneeY,kneeZ,ankleY,ankleZ);
    boot.position.set(x,ankleY,ankleZ);
    boot.rotation.x=(!stance?-.2*Math.sin(t*Math.PI*2)*weight:0);
  });
  rig.arms.forEach((arm,index)=>{
    const side=index===0?-1:1;
    arm.rotation.x=THREE.MathUtils.lerp(-.47*weight*side*Math.cos(rig.phase*Math.PI*2),-.82,rig.seat)-1.05*rig.reach;
    if(snow) arm.rotation.z=-side*(rig.reach*.48+.12*weight*step);
  });
}
