import { wetStone,type createIce } from "./cinema-street";
import * as THREE from "three";

import { ENTRY_Z, FOUNTAIN_SITE, MARKET_FENCES, MARKET_LANES, PLAZA_RADIUS } from "./market-landmarks";

export function isMarketPavement(x: number, z: number, margin = 0) {
  return Math.hypot(x,z)<PLAZA_RADIUS+margin || MARKET_LANES.some(({from,to,width})=>{
    const dx=to[0]-from[0], dz=to[1]-from[1];
    const t=THREE.MathUtils.clamp(((x-from[0])*dx+(z-from[1])*dz)/(dx*dx+dz*dz),0,1);
    return Math.hypot(x-from[0]-t*dx,z-from[1]-t*dz)<width/2+margin;
  });
}

const surface = (color: number, roughness = .86) => new THREE.MeshStandardMaterial({ color, roughness });
const lit = (color: number) => new THREE.MeshBasicMaterial({ color });
const timber = surface(0x583123);
const snow = surface(0xd8dfef);
const pine = surface(0x163c31);
const brass = surface(0xa97336, .49);
const warm = lit(0xffc177);

export function villagePart(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  if(material instanceof THREE.MeshBasicMaterial && !material.map && !material.transparent
     && material.color.r>.72 && material.color.g>.29 && material.color.b<.66) {
    mesh.userData.villageLight=geometry instanceof THREE.SphereGeometry?270:610;
  }
  parent.add(mesh);
  return mesh;
}

export function villageBox(parent: THREE.Object3D, material: THREE.Material, width: number, height: number, depth: number, x: number, y: number, z: number) {
  return villagePart(parent, new THREE.BoxGeometry(width, height, depth), material, x, y, z);
}

function span(parent: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, width: number, depth: number, material: THREE.Material) {
  const middle = a.clone().lerp(b, .5);
  const beam = villageBox(parent, material, width, a.distanceTo(b), depth, middle.x, middle.y, middle.z);
  beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return beam;
}

export function gabledRoof(parent: THREE.Object3D, width: number, depth: number, eaves: number, rise: number, color: number) {
  const roof = surface(color);
  const angle = Math.atan2(rise, width / 2);
  const length = Math.hypot(width / 2, rise);
  for (const side of [-1, 1]) {
    const center = side * width / 4;
    villageBox(parent, roof, length + .12, .24, depth, center, eaves + rise / 2, 0).rotation.z = -side * angle;
    const cap = new THREE.BoxGeometry(length+.04,.19,depth+.08,16,2,18);
    const points = cap.getAttribute("position");
    for (let i=0;i<points.count;i++){
      const x=points.getX(i), y=points.getY(i), z=points.getZ(i);
      const scallop=Math.cos(z*4.1 + side*.6)*.08 + Math.sin(z*8+x*3)*.042;
      points.setXYZ(i,x*(.94+scallop),y+.035*Math.sin(x*6+z*2.6)+.027*Math.cos(z*7.3),z*(.99+Math.sin(x*4.2)*.030));
    }
    cap.computeVertexNormals();
    villagePart(parent,cap,snow,center,eaves+rise/2+.215,0).rotation.z=-side*angle;
    span(parent, new THREE.Vector3(0, eaves + rise, depth / 2), new THREE.Vector3(side * width / 2, eaves, depth / 2), .14, .18, timber);
    for (let i = 0; i < Math.floor(width * 2); i++) {
      const t = (i + .4) / Math.floor(width * 2);
      villagePart(parent, new THREE.SphereGeometry(.055, 7, 5), warm, side * width / 2 * t, eaves + rise * (1 - t) - .08, depth / 2 + .085);
    }
  }
}

export function winterGarland(parent: THREE.Object3D, width: number, y: number, z: number) {
  const points = [];
  const bulb = new THREE.SphereGeometry(.058, 7, 5);
  const red = lit(0xff715e);
  const green = lit(0x8be3b2);
  const count = Math.ceil(width * 4);
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const point = new THREE.Vector3((t - .5) * width, y - .25 * Math.sin(t * Math.PI), z);
    points.push(point);
    villagePart(parent, bulb, i % 5 === 0 ? red : i % 5 === 2 ? green : warm, point.x, point.y - .066, point.z + .032);
  }
  villagePart(parent, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), count, .064, 5, false), pine, 0, 0, 0);
}

export function buildSnowPine(scene: THREE.Scene, x: number, z: number, y: number, scale: number, decorated: boolean) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.scale.setScalar(scale);
  group.rotation.y = x * .45 + z * .32;
  const shaded = surface(0x245846);
  villagePart(group, new THREE.CylinderGeometry(.12, .21, 1.15, 8), timber, 0, .53, 0);
  for (let tier = 0; tier < 5; tier++) {
    const radius = 1.01 - tier * .164;
    const height = 1.46 - tier * .106;
    const center = .94 + tier * .51;
    const geometry = new THREE.CylinderGeometry(.025, radius, height, 13, 3);
    const position = geometry.getAttribute("position");
    for (let i = 0; i < position.count; i++) {
      const a = Math.atan2(position.getX(i), position.getZ(i));
      if (position.getY(i) < 0) {
        const swell=1+.12*Math.cos(a*5+tier)+.05*Math.sin(a*9);
        position.setXYZ(i,position.getX(i)*swell,position.getY(i)+Math.sin(a*5+tier)*.13,position.getZ(i)*swell);
      }
    }
    geometry.computeVertexNormals();
    villagePart(group, geometry, tier % 2 ? shaded : pine, 0, center, 0);
    const drift = geometry.clone();
    const points = drift.getAttribute("position");
    for (let i = 0; i < points.count; i++) {
      const a = Math.atan2(points.getX(i), points.getZ(i));
      const amount = THREE.MathUtils.smoothstep(points.getY(i), -height / 2, height / 2);
      const driftSize=.79+amount*.13+.091*Math.cos(a*3+tier)+.042*Math.sin(a*8+tier);
      points.setXYZ(i,points.getX(i)*driftSize,points.getY(i)+.085+Math.cos(a*3+tier)*.077,points.getZ(i)*driftSize);
    }
    drift.computeVertexNormals();
    villagePart(group, drift, snow, 0, center + .059, 0);
    if (decorated) {
      const bulb = new THREE.SphereGeometry(.041, 6, 4);
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * Math.PI * 2 + tier * .37;
        villagePart(group, bulb, warm, Math.sin(a) * radius * .91, center - height * .40, Math.cos(a) * radius * .91);
      }
    }
  }
  scene.add(group);
}

export function makeLanternGlow() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const context = canvas.getContext("2d");
  if (context) {
    const glow = context.createRadialGradient(32,32,2,32,32,32);
    glow.addColorStop(0,"rgba(255,163,77,.93)");
    glow.addColorStop(.38,"rgba(255,155,57,.64)");
    glow.addColorStop(.72,"rgba(255,126,44,.24)");
    glow.addColorStop(1,"rgba(255,153,66,0)");
    context.fillStyle=glow;
    context.fillRect(0,0,64,64);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map, transparent:true, depthWrite:false, opacity:.34, blending:THREE.AdditiveBlending,toneMapped:false });
}

export function buildMarketPavement(scene: THREE.Scene, map: THREE.Texture, ice:ReturnType<typeof createIce>) {
  const paving = wetStone(map,ice);
  const path = (geometry: THREE.BufferGeometry, x: number, y: number, z: number, yaw=0) => {
    const positions = geometry.getAttribute("position");
    const uv = geometry.getAttribute("uv");
    const cos=Math.cos(yaw),sin=Math.sin(yaw);
    for(let i=0;i<uv.count;i++){
      const a=positions.getX(i),b=positions.getY(i);
      uv.setXY(i,(a*cos-b*sin+x)/5.1,(a*sin+b*cos-z)/5.1);
    }
    const mesh = villagePart(scene, geometry, paving, x, y, z);
    mesh.rotation.set(-Math.PI/2,0,yaw,"XYZ");
    mesh.receiveShadow = true;
  };
  path(new THREE.CircleGeometry(PLAZA_RADIUS,100),0,.018,0);
  MARKET_LANES.forEach(({from,to,width},i)=>{
    const dx=to[0]-from[0],dz=to[1]-from[1];
    path(new THREE.PlaneGeometry(Math.hypot(dx,dz),width),(from[0]+to[0])/2,-.014-i*.004,(from[1]+to[1])/2,Math.atan2(-dz,dx));
  });
  for(const side of [-1,1]){
    path(new THREE.CircleGeometry(5.3,48),side*10.1,-.012,31.45);
    path(new THREE.CircleGeometry(4.3,48),side*23.0,-.018,3.9);
  }
  path(new THREE.CircleGeometry(2.32,52),FOUNTAIN_SITE.x,-.011,FOUNTAIN_SITE.z);
  const rim = villagePart(scene, new THREE.RingGeometry(PLAZA_RADIUS-.50,PLAZA_RADIUS-.25,96), surface(0xa99683), 0, .024, 0);
  rim.rotation.x = -Math.PI / 2;
  const inner = villagePart(scene, new THREE.RingGeometry(4.7, 4.84, 72), surface(0xa99683), 0, .024, 0);
  inner.rotation.x = -Math.PI / 2;
}

export function buildSnowRanges(scene: THREE.Scene, slateMaterial: THREE.Material) {
  const driftGeometry = new THREE.SphereGeometry(1, 12, 7);
  for(let i=0;i<48;i++){
    const angle=i*2.39996;
    const radius=31+(i%9)*2.8;
    const x=Math.cos(angle)*radius,z=Math.sin(angle)*radius;
    if(isMarketPavement(x,z,3) || (x>20 && z>-23 && z<24) || (x>-30 && x<-14 && z>-10 && z<8)) continue;
    const drift=villagePart(scene,driftGeometry,snow,x,-.29,z);
    drift.scale.set(2.2+i%4*.85,.48+i%5*.092,1.34+i%3*.75);
    drift.rotation.y=angle;
  }
  const boulder = new THREE.IcosahedronGeometry(1,1);
  for (let i=0;i<27;i++){
    const side=i%2===0?-1:1;
    const x=side*(31+(i%9)*1.7),z=-33+(i%5)*1.48;
    const outcrop=villagePart(scene,boulder,slateMaterial,x,.15,z);
    outcrop.scale.set(2.2+i%3*.86,1.3+i%5*.52,1.4+i%4*.54);
    outcrop.rotation.set(i*.084,i*.73,-.22);
    const drift=villagePart(scene,driftGeometry,snow,x+.21,outcrop.scale.y*.67,z-.18);
    drift.scale.set(outcrop.scale.x*.69,.36+i%4*.15,outcrop.scale.z*.66);
    drift.rotation.y=outcrop.rotation.y;
  }
  // Wide ridges share a continuous terrain surface. Multiple elevation profiles expose
  // the shoulders behind the fir line while leaving a clear sky for the fireworks.
  const ridges = [
    { x:-48,z:-58,h:19,rx:23,rz:13 },
    { x:-26,z:-68,h:23,rx:25,rz:17 },
    { x:6,z:-78,h:26,rx:25,rz:18 },
    { x:32,z:-73,h:22,rx:26,rz:18 },
    { x:54,z:-58,h:23,rx:25,rz:20 },
    { x:-53,z:-42,h:12,rx:22,rz:13 },
    { x:-28,z:-49,h:14,rx:16,rz:12 },
    { x:26,z:-54,h:15,rx:20,rz:12 },
    { x:52,z:-42,h:18,rx:18,rz:15 },
  ];
  const ridgeGeometry=new THREE.PlaneGeometry(162,71,149,74).rotateX(-Math.PI/2).translate(0,0,-64);
  const positions=ridgeGeometry.getAttribute("position");
  const colors:number[]=[];
  const slate=new THREE.Color(0x495878), powder=new THREE.Color(0xb6c6e7), forest=new THREE.Color(0x25394a);
  const color=new THREE.Color();
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i), z=positions.getZ(i);
    let elevation=0;
    for(const r of ridges){
      const px=(x-r.x)/r.rx,pz=(z-r.z)/r.rz;
      const distance=px*px+pz*pz+(px*pz)*.43;
      elevation=Math.max(elevation,r.h*Math.exp(-distance*1.33));
    }
    const shape=Math.sin(x*.37+z*.23)*.64+Math.sin(x*.105-z*.38)*.61+Math.cos(z*.77+x*.86)*.19;
    const ridgeHeight=Math.max(0,elevation+shape*THREE.MathUtils.smoothstep(elevation,1,9)-.65)
      * (1-THREE.MathUtils.smoothstep(z,-43,-34));
    positions.setY(i,ridgeHeight);
    const strata=Math.sin(z*.68+x*.55+ridgeHeight*.39)+.36*Math.sin(x*1.24+z*.57);
    const rising=THREE.MathUtils.smoothstep(ridgeHeight,.48,7);
    const snowCoverage=THREE.MathUtils.smoothstep(strata+ridgeHeight*.039,-.45,.89);
    color.copy(forest).lerp(slate,rising).lerp(powder,snowCoverage*(.35+rising*.31));
    color.multiplyScalar(.86+.14*Math.sin(x*.34-z*.18)*Math.sin(z*.43));
    colors.push(color.r,color.g,color.b);
  }
  ridgeGeometry.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  ridgeGeometry.computeVertexNormals();
  villagePart(scene,ridgeGeometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}),0,-.115,0);
  for(const [x,z,sx,sy,sz] of [[-37,-24,9.8,1.9,6.6],[-44,-31,12,3.0,8.3],[-26,-29,9,1.5,6.3],[-47,-21,7,1.1,5]]){
    const bank=villagePart(scene,driftGeometry,snow,x,-.40,z);
    bank.scale.set(sx,sy,sz);
    bank.rotation.y=.21;
  }

}

export function buildMarketGate(scene: THREE.Scene) {
  const gate = new THREE.Group();
  gate.position.z=ENTRY_Z;
  const stone=surface(0x8e7b75);
  const grout=surface(0x51433e);
  const needles=new THREE.ConeGeometry(.17,.58,6);
  const spruce=surface(0x2c5140);
  const evergreen=surface(0x173a2e);
  for (const side of [-1, 1]) {
    const x = side * 3.95;
    villageBox(gate,grout,.80,3.66,.89,x,1.83,0);
    for(let row=0;row<11;row++){
      const y=.17+row*.31;
      villageBox(gate,stone,.78,.282,.86,x+.018*Math.sin(row*2.2),y,0);
      for(const offset of [-.21,.21])villageBox(gate,stone,.385,.269,.091,x+offset+(row%2-.5)*.055,y,.444);
    }
    villageBox(gate,stone,.98,.19,1.06,x,3.49,0);
    villageBox(gate,snow,.95,.104,1.02,x,3.605,0);
    villageBox(gate,timber,.64,1.05,.71,x,4.0,0);
    villageBox(gate, snow, .9, .21, .85, x, .19, 0);
    villageBox(gate, brass, .56, .22, .58, x, 3.43, .39);
    villageBox(gate, warm, .33, .46, .32, x, 3.73, .39);
    villagePart(gate, new THREE.ConeGeometry(.39, .27, 4), timber, x, 4.09, .39).rotation.y = Math.PI / 4;
  }
  const points = [];
  for (let i = 0; i <= 22; i++) {
    const t = i / 22;
    const x = (t - .5) * 7.9;
    const y = 4.29 + 1.36 * Math.sin(t * Math.PI);
    points.push(new THREE.Vector3(x, y, 0));
    villagePart(gate, new THREE.SphereGeometry(.078, 7, 5), warm, x, y - .18, .24);
    if (i % 3 === 0) villagePart(gate, new THREE.SphereGeometry(.16, 10, 6), surface(0xad252d, .36), x, y + .09, .25);
  }
  const arch = new THREE.CatmullRomCurve3(points);
  villagePart(gate,new THREE.TubeGeometry(arch,48,.35,9,false),pine,0,0,0);
  for(let i=0;i<=72;i++){
    const t=i/72,p=arch.getPoint(t);
    for(let layer=0;layer<5;layer++){
      const a=layer*1.25+i*.65;
      const sprig=villagePart(gate,needles,(i+layer)%3===0?spruce:evergreen,p.x+.15*Math.sin(a),p.y+.22*Math.cos(a),p.z+.26+.23*Math.sin(a));
      sprig.rotation.set(.84*Math.sin(a),a,.92*Math.cos(a));
      sprig.scale.setScalar(.85+.28*Math.sin(i*2.4+layer));
    }
    if(i%2===0)villagePart(gate,new THREE.SphereGeometry(.055,7,5),warm,p.x,p.y+.24*Math.cos(i),p.z+.53);
  }
  const crest=surface(0x95232a,.38);
  const plaque=villageBox(gate,brass,4.61,1.03,.25,0,5.01,.56);
  plaque.rotation.z=.002;
  villageBox(gate,crest,4.42,.86,.267,0,5.01,.58);
  villagePart(gate, new THREE.TubeGeometry(arch, 36, .18, 7, false), snow, 0, .22, -.05);
  const ribbon=surface(0xb71e2e,.42), ball=surface(0xd23731,.25);
  const bowLoop=new THREE.SphereGeometry(1,14,10);
  const knot=villagePart(gate,bowLoop,ribbon,0,5.57,.34);
  knot.position.set(0,5.87,.66);
  knot.scale.set(.29,.26,.20);
  for(const side of [-1,1]){
    const loop=villagePart(gate,bowLoop,ribbon,side*.59,5.99,.65);
    loop.scale.set(.61,.30,.15);
    loop.rotation.z=side*.42;
    const tail=villageBox(gate,ribbon,.32,.63,.073,side*.32,5.56,.70);
    tail.rotation.z=side*.32;
    for(let i=0;i<5;i++) {
      const y=.65+i*.69;
      const x=side*(3.96+Math.sin(i*1.6)*.19);
      const sprig=villagePart(gate,new THREE.SphereGeometry(.39,9,7),pine,x,y,.38);
      sprig.scale.set(1,1.31,.65);
      villagePart(gate,new THREE.SphereGeometry(.10,8,7),i%2?ball:brass,x+side*.16,y-.13,.59);
    }
  }
  scene.add(gate);
  return gate;
}

export function buildMarketFences(scene: THREE.Scene) {
  const wood=surface(0x6f432c), dark=surface(0x4a2c23), berry=surface(0xa5222b,.34);
  const bulb=new THREE.SphereGeometry(.068,7,5), bead=new THREE.SphereGeometry(.11,9,6);
  for(const line of MARKET_FENCES){
    for(let segment=1;segment<line.length;segment++){
      const [ax,az]=line[segment-1], [bx,bz]=line[segment];
      const spans=Math.ceil(Math.hypot(bx-ax,bz-az)/2.18);
      for(let i=0;i<spans;i++){
        const start=i/spans,end=(i+1)/spans;
        const x1=THREE.MathUtils.lerp(ax,bx,start), z1=THREE.MathUtils.lerp(az,bz,start);
        const x2=THREE.MathUtils.lerp(ax,bx,end), z2=THREE.MathUtils.lerp(az,bz,end);
        villageBox(scene,dark,.25,1.09,.25,x1,.54,z1);
        villageBox(scene,snow,.32,.082,.32,x1,1.11,z1);
        for(const y of [.38,.78]) span(scene,new THREE.Vector3(x1,y,z1),new THREE.Vector3(x2,y,z2),.14,.13,wood);
        for(let light=1;light<=6;light++){
          const t=light/7;
          const x=THREE.MathUtils.lerp(x1,x2,t),z=THREE.MathUtils.lerp(z1,z2,t);
          villagePart(scene,bulb,light===3?lit(0xff7056):warm,x,.70-.15*Math.sin(Math.PI*t),z);
          if(light===3) villagePart(scene,bead,berry,x,.54,z);
        }
      }
    }
    const [x,z]=line[line.length-1];
    villageBox(scene,dark,.25,1.09,.25,x,.54,z);
    villageBox(scene,snow,.32,.082,.32,x,1.11,z);
  }
}

export function iceRunMaterial() {
  const material=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.25,metalness:.02,clearcoat:1,clearcoatRoughness:.18,side:THREE.DoubleSide,vertexColors:true});
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader
      .replace("#include <common>",`#include <common>
 attribute vec2 iceUv; varying vec2 vIce;`)
      .replace("#include <begin_vertex>",`#include <begin_vertex>
 vIce=iceUv;`);
    shader.fragmentShader=shader.fragmentShader
      .replace("#include <common>",`#include <common>
        varying vec2 vIce;
        float crystal(vec2 p){
          float branches=0.0;
          for(int i=0;i<6;i++){
            float a=float(i)*1.047198;
            vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*p;
            float beam=1.0-smoothstep(.013,.035,abs(q.x));
            float lengthMask=step(.0,q.y)*(1.0-smoothstep(.27,.34,q.y));
            float twig=(1.0-smoothstep(.011,.033,abs(abs(q.x)-(q.y-.16)*.68)))
              *step(.163,q.y)*step(q.y,.27);
            branches=max(branches,max(beam*lengthMask,twig));
          }
          return branches;
        }`)
      .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        float edge=pow(abs(vIce.x-.5)*2.0,3.4);
        float bands=.5+.5*sin(vIce.y*49.0+1.3*cos(vIce.x*11.0));
        float vein=pow(.5+.5*cos(vIce.x*92.0+sin(vIce.y*18.0)*2.2),8.0);
        totalEmissiveRadiance+=vec3(.015,.14,.23)*(bands*.32+edge*.78+vein*.34);
        vec2 units=vec2(vIce.x*2.0,vIce.y*8.0);
        float turn=mod(floor(units.y)+floor(units.x),2.0);
        vec2 facet=fract(units)-vec2(mix(.43,.60,turn),.52);
        float frost=crystal(facet)*mix(.62,1.0,turn);
        totalEmissiveRadiance+=vec3(.48,.84,1.0)*frost;
      `);
  };
  return material;
}


export function buildMarketFestoon(scene:THREE.Scene) {
  const edge=surface(0x244035), red=lit(0xff572f), golden=lit(0xffad3c);
  const bulb=new THREE.SphereGeometry(.09,8,6);
  const spans=[
    [[-4.48,4.8,13.2],[4.48,4.8,13.2]],
    [[-4.5,4.7,25],[4.5,4.7,25]],
    [[-4.5,4.8,-19],[4.5,4.8,-19]],
    [[-4.5,4.85,-29],[4.5,4.85,-29]],
    [[-18.9,4.1,-.6],[-18.9,4.1,5.65]],
    [[18.85,4.1,-.58],[18.85,4.1,5.58]],
    [[-25.5,4.34,-.58],[-25.5,4.34,5.58]],
    [[25.45,4.29,-.58],[25.45,4.29,5.56]],
  ] as const;
  for(const [a,b] of spans){
    const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b);
    const cable:THREE.Vector3[]=[];
    for(let i=0;i<=26;i++){
      const t=i/26;
      const point=start.clone().lerp(end,t);
      point.y-=.75*Math.sin(t*Math.PI);
      cable.push(point);
      villagePart(scene,bulb,i%6===1?red:golden,point.x,point.y-.07,point.z);
    }
    const curve=new THREE.CatmullRomCurve3(cable);
    villagePart(scene,new THREE.TubeGeometry(curve,31,.031,5,false),edge,0,0,0);
    for(const p of [start,end]){
      villagePart(scene,new THREE.CylinderGeometry(.057,.092,p.y,8),timber,p.x,p.y*.5,p.z);
      villagePart(scene,new THREE.SphereGeometry(.11,8,6),golden,p.x,p.y+.065,p.z);
    }
  }
}
