import * as THREE from "three";

import { ENTRY_Z, PLAZA_RADIUS } from "./market-landmarks";

export function isMarketPavement(x: number, z: number, margin = 0) {
  return Math.hypot(x, z) < PLAZA_RADIUS + margin
    || (Math.abs(x) < 4.04 + margin && z > -29 - margin && z < 37 + margin)
    || (Math.abs(z - 2) < 2.6 + margin && x > -21 - margin && x < 23 + margin);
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
    glow.addColorStop(0,"rgba(255,139,46,.78)");
    glow.addColorStop(.38,"rgba(255,156,57,.52)");
    glow.addColorStop(.72,"rgba(255,128,39,.14)");
    glow.addColorStop(1,"rgba(255,153,66,0)");
    context.fillStyle=glow;
    context.fillRect(0,0,64,64);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,toneMapped:false });
}

export function buildMarketPavement(scene: THREE.Scene, map: THREE.Texture) {
  const paving = new THREE.MeshStandardMaterial({map,color:0xffdbbe,roughness:.36,metalness:.12,emissive:0x462f30,emissiveIntensity:.23});
  const path = (geometry: THREE.BufferGeometry, x: number, y: number, z: number) => {
    const positions = geometry.getAttribute("position");
    const uv = geometry.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (positions.getX(i) + x) / 5.1, (positions.getY(i) - z) / 5.1);
    const mesh = villagePart(scene, geometry, paving, x, y, z);
    mesh.rotation.x = -Math.PI / 2;
    mesh.receiveShadow = true;
  };
  path(new THREE.CircleGeometry(PLAZA_RADIUS, 100), 0, .005, 0);
  path(new THREE.PlaneGeometry(8.15, 66), 0, -.012, 4);
  path(new THREE.PlaneGeometry(44, 5.2), 1, -.026, 2);
  for(const side of [-1,1]) {
    path(new THREE.CircleGeometry(4.65,48),side*8.25,-.016,24.55);
    path(new THREE.CircleGeometry(5.25,48),side*14.6,-.018,3.9);
  }
  path(new THREE.CircleGeometry(5.8,54),2.95,-.019,-25.2);
  const rim = villagePart(scene, new THREE.RingGeometry(12.23, 12.53, 96), surface(0xa99683), 0, .011, 0);
  rim.rotation.x = -Math.PI / 2;
  const inner = villagePart(scene, new THREE.RingGeometry(4.7, 4.84, 72), surface(0xa99683), 0, .011, 0);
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
    { x:-48,z:-43,h:12,rx:22,rz:13 },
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

}

export function buildMarketGate(scene: THREE.Scene) {
  const gate = new THREE.Group();
  gate.position.z = ENTRY_Z;
  for (const side of [-1, 1]) {
    const x = side * 3.95;
    villageBox(gate, timber, .56, 4.55, .6, x, 2.27, 0);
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
  villagePart(gate, new THREE.TubeGeometry(arch, 36, .28, 8, false), pine, 0, 0, 0);
  villagePart(gate, new THREE.TubeGeometry(arch, 36, .18, 7, false), snow, 0, .22, -.05);
  const ribbon=surface(0xb71e2e,.42), ball=surface(0xd23731,.25);
  const bowLoop=new THREE.SphereGeometry(1,14,10);
  const knot=villagePart(gate,bowLoop,ribbon,0,5.57,.34);
  knot.scale.set(.23,.24,.17);
  for(const side of [-1,1]){
    const loop=villagePart(gate,bowLoop,ribbon,side*.48,5.69,.32);
    loop.scale.set(.49,.24,.135);
    loop.rotation.z=side*.42;
    const tail=villageBox(gate,ribbon,.32,.63,.073,side*.24,5.28,.27);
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
