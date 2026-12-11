import * as THREE from "three";
import { gabledRoof, villageBox, villagePart, winterGarland } from "./market-village";

type Material = THREE.Material;
const paint = (color: number, roughness = .79) => new THREE.MeshStandardMaterial({color,roughness});
const glow = (color: number) => new THREE.MeshBasicMaterial({color,toneMapped:false});

export function loadVillageMaterials() {
  const loader = new THREE.TextureLoader();
  const load = (name: string) => {
    const texture = loader.load(`/market-materials/${name}.webp`);
    texture.colorSpace=THREE.SRGBColorSpace;
    texture.wrapS=texture.wrapT=THREE.MirroredRepeatWrapping;
    texture.anisotropy=4;
    return texture;
  };
  const stone=load("cobbles"), wood=load("oak"), red=load("cranberry"), slate=load("slate");
  return {
    stone,
    slate:new THREE.MeshStandardMaterial({map:slate,color:0xbac9e5,roughness:.92}),
    wood:new THREE.MeshStandardMaterial({map:wood,color:0xeaba8a,roughness:.77,emissive:0x32180a,emissiveIntensity:.32}),
    red:new THREE.MeshStandardMaterial({map:red,color:0xffb2a3,roughness:.64,emissive:0x5d090c,emissiveIntensity:.30}),
    dispose() { for (const texture of [stone,wood,red,slate]) texture.dispose(); },
  };
}

function gildedPlaque(parent: THREE.Group, width: number, y: number, z: number, icon: "cup" | "film") {
  const brass=paint(0xffb858,.31), red=paint(0x7b191c,.44), candle=glow(0xffce77);
  const backing=villagePart(parent,new THREE.CylinderGeometry(width*.50,width*.50,.11,34),red,0,y,z);
  backing.rotation.x=Math.PI/2;
  villagePart(parent,new THREE.TorusGeometry(width*.48,.044,8,40),brass,0,y,z+.075);
  if(icon==="film"){
    const radius=width*.26;
    for(let i=0;i<5;i++){
      const angle=i*Math.PI*2/5;
      villagePart(parent,new THREE.TorusGeometry(width*.095,.039,7,18),brass,Math.sin(angle)*radius,y+Math.cos(angle)*radius,z+.085);
    }
    villagePart(parent,new THREE.SphereGeometry(.07,10,7),candle,0,y,z+.09);
    return;
  }
  const bowl=villagePart(parent,new THREE.SphereGeometry(width*.26,16,9),candle,-width*.035,y-.08,z+.085);
  bowl.scale.set(1,.61,.18);
  villagePart(parent,new THREE.TorusGeometry(width*.098,.028,6,16),candle,width*.257,y-.07,z+.09);
  villageBox(parent,candle,width*.59,.041,.09,0,y-.23,z+.11);
  for(const x of [-.15,0,.15]) {
    const points=[new THREE.Vector3(x,y+.13,z+.09),new THREE.Vector3(x-.033,y+.23,z+.09),new THREE.Vector3(x+.022,y+.32,z+.09)];
    villagePart(parent,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),8,.017,5,false),candle,0,0,0);
  }
}

export function facadeLamp(parent: THREE.Object3D, x: number, y: number, z: number, scale=1) {
  const frame=paint(0x573120,.45), window=glow(0xffae51);
  const lamp = new THREE.Group();
  lamp.position.set(x,y,z);
  lamp.scale.setScalar(scale);
  villagePart(lamp,new THREE.CylinderGeometry(.17,.12,.34,4),window,0,0,0).rotation.y=Math.PI/4;
  villagePart(lamp,new THREE.ConeGeometry(.24,.15,4),frame,0,.245,0).rotation.y=Math.PI/4;
  villageBox(lamp,frame,.29,.06,.29,0,-.19,0);
  for(const dx of [-.108,.108]) for (const dz of [-.108,.108]) villageBox(lamp,frame,.023,.35,.023,dx,0,dz);
  parent.add(lamp);
}

function curtain(parent: THREE.Group, x: number, y: number, z: number, side: number) {
  const folds = new THREE.PlaneGeometry(.92,2.17,12,8);
  const vertices=folds.getAttribute("position");
  for(let i=0;i<vertices.count;i++){
    const px=vertices.getX(i), py=vertices.getY(i);
    const t=(py+1.085)/2.17;
    vertices.setXYZ(i,px*(.46+.54*t)+side*.28*(1-t),py,.062*Math.cos((px+.46)*30) + .15*Math.sin(t*Math.PI));
  }
  folds.computeVertexNormals();
  villagePart(parent,folds,new THREE.MeshStandardMaterial({color:0xa51425,roughness:.72,side:THREE.DoubleSide,emissive:0x471006,emissiveIntensity:.4}),x,y,z);
}

function visitor(parent: THREE.Object3D, x: number, y: number, z: number, color: number, seated: boolean, yaw: number, size=1) {
  const person=new THREE.Group();
  person.position.set(x,y,z);
  person.rotation.y=yaw;
  person.scale.setScalar(size);
  const coat=paint(color), boot=paint(0x4b3030), skin=paint(0xcf946a), hat=paint(0xad3035);
  const body=villagePart(person,new THREE.CapsuleGeometry(.195,.37,5,9),coat,0,seated?.72:1.03,0);
  body.scale.z=.69;
  villagePart(person,new THREE.SphereGeometry(.149,10,8),skin,0,seated?1.125:1.445,.026);
  villagePart(person,new THREE.SphereGeometry(.157,10,6,0,Math.PI*2,0,Math.PI*.52),hat,0,seated?1.156:1.47,.012);
  for(const side of [-1,1]){
    const arm=villagePart(person,new THREE.CapsuleGeometry(.065,.23,4,7),coat,side*.205,seated?.74:1.055,seated?.12:.025);
    arm.rotation.x=seated?1.02:.12;
    const leg=villagePart(person,new THREE.CapsuleGeometry(.07,.32,4,7),boot,side*.092,seated?.28:.36,seated?.18:0);
    leg.rotation.x=seated?1:0;
    villageBox(person,boot,.135,.113,.22,side*.091,.065,seated?.32:.05);
  }
  parent.add(person);
}

function restaurantBay(parent: THREE.Group, timber: Material, front: number) {
  const brass=paint(0xbc792f,.42), iron=paint(0x4d291b), red=paint(0xa62730), light=glow(0xffbc60);
  const cream=paint(0xf5d29d);
  const glass=new THREE.MeshPhysicalMaterial({
    color:0xffebd9,metalness:.05,roughness:.13,transparent:true,opacity:.095,depthWrite:false,clearcoat:1,clearcoatRoughness:.14,
  });
  const reflectedLight=new THREE.MeshBasicMaterial({color:0xffca88,transparent:true,opacity:.14,depthWrite:false});
  for(const side of [-1,1]){
    const x=side*2.33, z=front+.2;
    const bay=new THREE.Group();
    bay.position.set(x,.23,z);
    parent.add(bay);
    villageBox(bay,new THREE.MeshBasicMaterial({color:0xa64d20}),3.05,2.41,.11,0,1.35,-.068);
    villageBox(bay,timber,3.15,.17,1.28,0,.23,.54);
    villageBox(bay,timber,3.15,.19,1.28,0,2.62,.54);
    for(const xEdge of [-1.52,1.52]) {
      villageBox(bay,iron,.10,2.43,.13,xEdge,1.4,1.19);
      villageBox(bay,glass,.045,2.32,1.14,xEdge,1.4,.61);
      facadeLamp(parent,x+xEdge,2.02,z+1.2,.67);
    }
    for(const divider of [-1.43,-.48,.48,1.43]) villageBox(bay,timber,.085,2.42,.085,divider,1.41,1.21);
    villageBox(bay,glass,2.95,2.08,.018,0,1.47,1.262).renderOrder=1;
    for(const x of [-1.25,-.37,.52,1.37]){
      villageBox(bay,reflectedLight,.016,1.66,.018,x,1.55,1.276).rotation.z=-.16;
    }
    villageBox(bay,timber,3,.065,.082,0,1.83,1.22);
    villageBox(bay,timber,3.13,.09,.075,0,.50,1.23);
    for(const tableX of [-.73,.73]){
      villageBox(bay,red,.65,.088,.52,tableX,.78,.64);
      villageBox(bay,iron,.07,.53,.08,tableX,.49,.64);
      for(const personSide of [-1,1]) {
        visitor(bay,tableX+personSide*.39,.23,.56,personSide>0?0x234642:0xa32e30,true,personSide*(-Math.PI/2),.69);
      }
      visitor(bay,tableX-.14,.16,.23,tableX<0?0x775260:0x945126,true,.16,.60);
      for(const x of [tableX-.40,tableX+.40]){
        villageBox(bay,red,.34,.075,.34,x,.39,.53);
        villageBox(bay,iron,.061,.38,.09,x,.20,.53);
      }
      villagePart(bay,new THREE.CylinderGeometry(.085,.075,.031,10),cream,tableX-.14,.839,.62);
      villagePart(bay,new THREE.CylinderGeometry(.085,.075,.031,10),cream,tableX+.14,.839,.62);
      villagePart(bay,new THREE.SphereGeometry(.049,8,6),paint(0xb46a38),tableX-.14,.868,.62);
      villagePart(bay,new THREE.CylinderGeometry(.025,.025,.10,8),light,tableX+.12,.894,.64);
      villagePart(bay,new THREE.CylinderGeometry(.16,.22,.22,12),light,tableX,2.17,.66);
      villagePart(bay,new THREE.CylinderGeometry(.014,.018,.39,6),brass,tableX,2.45,.66);
    }
    const windowLight=new THREE.PointLight(0xffae62,14,4.3,2);
    windowLight.position.set(0,1.65,.88);
    bay.add(windowLight);
    winterGarland(bay,3.08,2.5,1.285);
  }
  const upper=new THREE.Group();
  upper.position.set(0,0,front+.73);
  parent.add(upper);
  gabledRoof(upper,3.07,.98,3.76,1.38,0x703d2c);
  villageBox(upper,timber,2.82,1.11,.37,0,3.98,.41);
  villageBox(upper,iron,1.39,.97,.11,0,4.21,.63);
  villageBox(upper,light,1.21,.79,.07,0,4.21,.70);
  villageBox(upper,iron,.061,.83,.078,0,4.21,.76);
  villageBox(upper,iron,1.28,.06,.081,0,4.18,.76);
  const cup=new THREE.Group();
  cup.position.x=3.75;
  parent.add(cup);
  gildedPlaque(cup,.99,3.24,front+1.22,"cup");
  facadeLamp(parent,-.89,2.27,front+.78,.84);
  facadeLamp(parent,.89,2.27,front+.78,.84);
}

function cinemaEntry(parent: THREE.Group, red: Material, front: number) {
  const gold=paint(0xfcc069,.32), redPaint=paint(0xae212a), dark=paint(0x521b24), lamp=glow(0xffb94d);
  villageBox(parent,red,5.44,.95,.61,0,3.34,front+.84);
  villageBox(parent,gold,5.58,.11,.69,0,3.87,front+.84);
  villageBox(parent,gold,5.56,.096,.69,0,2.87,front+.84);
  for(const y of [2.94,3.79]) for(let i=0;i<24;i++) villagePart(parent,new THREE.SphereGeometry(.046,7,5),lamp,(i-11.5)*.224,y,front+1.2);
  const sign=document.createElement("canvas");
  sign.width=512; sign.height=100;
  const context=sign.getContext("2d");
  if(context){
    context.fillStyle="#821e22";
    context.fillRect(0,0,512,100);
    context.fillStyle="#ffdf9d";
    context.font="bold 72px Georgia";
    context.textAlign="center";
    context.textBaseline="middle";
    context.fillText("CINEMA",256,53);
    const map=new THREE.CanvasTexture(sign);
    map.colorSpace=THREE.SRGBColorSpace;
    villagePart(parent,new THREE.PlaneGeometry(4.3,.70),new THREE.MeshBasicMaterial({map}),0,3.36,front+1.212);
  }
  gildedPlaque(parent,1.42,4.58,front+.53,"film");
  villageBox(parent,dark,2.58,2.29,.13,0,1.34,front+.45);
  villageBox(parent,new THREE.MeshBasicMaterial({color:0xdb733c}),1.74,1.94,.12,0,1.31,front+.54);
  villageBox(parent,dark,.09,1.98,.15,0,1.31,front+.61);
  curtain(parent,-.94,1.56,front+.731,-1);
  curtain(parent,.94,1.56,front+.731,1);
  villageBox(parent,redPaint,2.06,.052,1.9,0,.03,front+1.07);
  for(const side of [-1,1]){
    villageBox(parent,gold,.85,1.46,.116,side*2.45,1.79,front+.36);
    villageBox(parent,dark,.73,1.32,.115,side*2.45,1.79,front+.43);
    for(const offset of [-.18,.19]) villagePart(parent,new THREE.TorusGeometry(.14,.031,6,18),gold,side*2.45+offset,1.98,front+.51);
    villageBox(parent,gold,.33,.25,.063,side*2.45,1.68,front+.518);
    for(const z of [1.03,2.05]){
      villagePart(parent,new THREE.CylinderGeometry(.027,.044,.83,8),gold,side*.99,.44,front+z);
      villagePart(parent,new THREE.SphereGeometry(.065,8,6),gold,side*.99,.90,front+z);
    }
    const rope=new THREE.CatmullRomCurve3([new THREE.Vector3(side*.99,.84,front+1.04),new THREE.Vector3(side*.99,.72,front+1.54),new THREE.Vector3(side*.99,.84,front+2.05)]);
    villagePart(parent,new THREE.TubeGeometry(rope,9,.026,6,false),redPaint,0,0,0);
    facadeLamp(parent,side*3.19,2.8,front+.75,.88);
  }
  visitor(parent,.44,0,front+1.63,0x32545b,false,Math.PI, .82);
  visitor(parent,-.30,0,front+2.34,0x882b38,false,Math.PI+.18,.87);
}

export function buildFeatureFacade(parent: THREE.Group, style: "restaurant" | "cinema", timber: Material, front: number) {
  if(style==="restaurant") restaurantBay(parent,timber,front);
  else cinemaEntry(parent,timber,front);
}

export function buildStallFront(stall: THREE.Group, index: number) {
  const wood=paint(0xac6836), red=paint(0xad222e), gold=paint(0xdca356), lamp=glow(0xffae58);
  const colors=[0x9d2432,0x264f41,0xe2bb78,0x843929];
  for(const side of [-1,1]) {
    facadeLamp(stall,side*1.28,2.1,1.02,.56);
    villageBox(stall,wood,.12,1.6,.11,side*1.22,1.77,.64);
  }
  for(let j=0;j<7;j++) {
    const x=(j-3)*.32;
    const item=paint(colors[(j+index)%colors.length]);
    villageBox(stall,item,.21,.18,.22,x,1.31,.72);
    villageBox(stall,gold,.034,.184,.223,x,1.314,.72);
    villageBox(stall,gold,.215,.187,.033,x,1.315,.72);
    if(j%2===0) villagePart(stall,new THREE.SphereGeometry(.057,8,6),lamp,x,2.41,1.21);
  }
  villagePart(stall,new THREE.TorusGeometry(.21,.053,7,15),red,0,2.94,1.08);
  if (index%2===0) visitor(stall,1.16,0,1.76,colors[(index+1)%colors.length],false,Math.PI-.25,.68);
}

/** Weeknight visitors use instanced coats and limbs, independent of playable avatars. */
export function buildMarketVisitors(scene: THREE.Scene, mobile: boolean) {
  const locations=[
    [-8.6,32],[-9.7,29],[-7,25.3],[-7.8,23],[7.8,31.2],[9.7,27.7],[7.4,24.2],[6.5,21.2],
    [-9,8.8],[-10.4,12.7],[-12.4,4.8],[-8.4,-7.8],[9.8,8.5],[10.8,12.9],[13.8,4],
    [-4.8,-19.7],[-4.6,-24.4],[5.5,-20.1],[4.8,-27.6],[7.5,-34.1],[8.3,-35.9],
    [-21.5,3.6],[-20.5,-.14],[-26.5,2.6],[-21.1,-6.9],[-23.5,-9],
    [19.8,4.6],[21.4,5.4],[25.3,4],[27.7,6.2],[30.5,13.8],
    [-20.6,22.6],[-23.1,22.7],[20.7,23.5],[24.2,21.3],
    [-1.15,16.8],[1.3,18.9],[-1.34,-16.6],[-1.92,42.6],[1.53,43.2],
  ];
  const guests=locations.filter((_,i)=>!mobile || i%3!==1);
  const coatColors=[0x9b2338,0xad7634,0x30476c,0x335e4b,0x694059,0x8d3234,0x7a4b34];
  const hatColors=[0xd23037,0x43545e,0xa36b3a,0x405f50,0x6f4669];
  const cloth=paint(0xffffff);
  const part=(geometry: THREE.BufferGeometry, copies=1)=>{
    const mesh=new THREE.InstancedMesh(geometry,cloth,guests.length*copies);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled=false;
    scene.add(mesh);
    return mesh;
  };
  const torso=part(new THREE.CapsuleGeometry(.167,.33,4,8));
  const head=part(new THREE.SphereGeometry(.124,8,6));
  const hat=part(new THREE.SphereGeometry(.138,8,6,0,Math.PI*2,0,Math.PI*.56));
  const scarf=part(new THREE.TorusGeometry(.135,.028,5,10).rotateX(Math.PI/2));
  const arms=part(new THREE.CapsuleGeometry(.052,.26,3,7),2);
  const legs=part(new THREE.CapsuleGeometry(.064,.31,3,7).translate(0,-.17,0),2);
  const transform=new THREE.Object3D(), body=new THREE.Object3D();
  const set=(mesh:THREE.InstancedMesh,i:number,x:number,y:number,z:number,rx:number,rz:number,sz=1)=>{
    transform.position.set(x,y,z);
    transform.rotation.set(rx,0,rz);
    transform.scale.set(1,1,sz);
    transform.updateMatrix();
    transform.matrix.premultiply(body.matrix);
    mesh.setMatrixAt(i,transform.matrix);
  };
  guests.forEach((_,i)=>{
    const coat=new THREE.Color(coatColors[i%coatColors.length]);
    torso.setColorAt(i,coat);
    hat.setColorAt(i,new THREE.Color(hatColors[i%hatColors.length]));
    scarf.setColorAt(i,new THREE.Color(coatColors[(i+3)%coatColors.length]));
    head.setColorAt(i,new THREE.Color([0xcf926b,0xb27d5a,0x936247,0xe1a878][i%4]));
    for(let side=0;side<2;side++){
      arms.setColorAt(i*2+side,coat);
      legs.setColorAt(i*2+side,new THREE.Color(0x3c2f39));
    }
  });
  let last=-1;
  const update=(now:number)=>{
    if(now-last<1/24 && last>=0)return;
    last=now;
    guests.forEach(([x,z],i)=>{
      const phase=now*.61+i*2.24;
      const walking=i%3===1;
      body.position.set(x+(walking?.49*Math.sin(phase):0),walking?Math.abs(Math.sin(phase*9))*.019:0,z+(walking?.27*Math.cos(phase):0));
      body.rotation.y=walking?Math.atan2(.49*Math.cos(phase),-.27*Math.sin(phase)):i*2.36+Math.sin(phase)*.31;
      body.scale.setScalar(.88+i%5*.059);
      body.updateMatrix();
      const step=walking?.30*Math.sin(phase*9):0;
      set(torso,i,0,.84,0,0,0,.72);
      set(head,i,0,1.203,0,0,0);
      set(hat,i,0,1.237,0,0,.05);
      set(scarf,i,0,1.085,0,0,0);
      for(let leg=0;leg<2;leg++){
        const direction=leg*2-1;
        set(arms,i*2+leg,direction*.169,.82,.035,step*direction+.09,-direction*.16);
        set(legs,i*2+leg,direction*.079,.436,.01,-step*direction,0);
      }
    });
    for(const mesh of [torso,head,hat,scarf,arms,legs]) mesh.instanceMatrix.needsUpdate=true;
  };
  update(0);
  return update;
}
