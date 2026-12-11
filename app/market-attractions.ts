import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { gabledRoof, villageBox, winterGarland } from "./market-village";
import { WHEEL_X, WHEEL_Z, WHEEL_BOARD_Z } from "./market-landmarks";
import { CABIN_COUNT } from "../lib/ferris-wheel";

const TAU = Math.PI * 2;
function brassMaterial() {
  return new THREE.MeshStandardMaterial({ color: 0xf1cd83, metalness: .48, roughness: .28 });
}
function warmMaterial() {
  return new THREE.MeshBasicMaterial({ color: 0xffe0a0, toneMapped: false });
}

function placed(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function glowMaterial(pixelRatio: number) {
  return new THREE.ShaderMaterial({
    uniforms: { pixelRatio: { value: pixelRatio } },
    vertexShader: `
      attribute vec3 tint;
      attribute float strength;
      attribute float size;
      uniform float pixelRatio;
      varying vec3 vTint;
      varying float vStrength;
      void main() {
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        gl_Position = strength > .001 ? projectionMatrix * view : vec4(2.0, 2.0, 2.0, 1.0);
        gl_PointSize = clamp(size * pixelRatio / max(1.0, -view.z), 1.0, 96.0);
        vTint = tint;
        vStrength = strength;
      }`,
    fragmentShader: `
      varying vec3 vTint;
      varying float vStrength;
      void main() {
        float r = length(gl_PointCoord - vec2(.5)) * 2.0;
        float halo = exp(-5.5 * r * r) * (1.0 - smoothstep(.65, 1.0, r));
        float core = exp(-37.0 * r * r);
        gl_FragColor = vec4(mix(vTint, vec3(1.0), core * .7), (halo * .26 + core * .88) * vStrength);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

function glowGeometry(count: number) {
  const geometry = new THREE.BufferGeometry();
  for (const [name, size] of [["position", 3], ["tint", 3], ["strength", 1], ["size", 1]] as const) {
    geometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array(count * size), size));
  }
  return geometry;
}

function drawGlows(parent: THREE.Object3D, positions: THREE.Vector3[], size: number, pixelRatio: number) {
  const geometry = glowGeometry(positions.length);
  positions.forEach(({ x, y, z }, i) => {
    geometry.attributes.position.setXYZ(i, x, y, z);
    geometry.attributes.tint.setXYZ(i, 1, .82, .48);
    geometry.attributes.strength.setX(i, .78);
    geometry.attributes.size.setX(i, size);
  });
  parent.add(new THREE.Points(geometry, glowMaterial(pixelRatio)));
}

export function buildVillageLightHalos(scene: THREE.Scene, pixelRatio: number) {
  const lights:{ point:THREE.Vector3; tint:THREE.Color; size:number }[]=[];
  scene.updateMatrixWorld(true);
  scene.traverse(object=>{
    const size=object.userData.villageLight as number|undefined;
    if(!size||!(object instanceof THREE.Mesh)||!(object.material instanceof THREE.MeshBasicMaterial)) return;
    lights.push({point:object.getWorldPosition(new THREE.Vector3()),tint:object.material.color,size});
  });
  const geometry=glowGeometry(lights.length);
  lights.forEach(({point,tint,size},i)=>{
    geometry.attributes.position.setXYZ(i,point.x,point.y,point.z);
    geometry.attributes.tint.setXYZ(i,1,Math.max(.52,tint.g+.15),Math.max(.17,tint.b*1.4));
    geometry.attributes.strength.setX(i,.67);
    geometry.attributes.size.setX(i,size);
  });
  scene.add(new THREE.Points(geometry,glowMaterial(pixelRatio)));
}

function lightTube(parent: THREE.Object3D, points: THREE.Vector3[], radius: number, segments: number, material: THREE.Material) {
  return placed(parent, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), segments, radius, 6, false), material, 0, 0, 0);
}

export function buildChristmasTree(scene: THREE.Scene, pixelRatio: number) {
  const brass = brassMaterial();
  const warmLight = warmMaterial();
  const tree = new THREE.Group();
  tree.scale.setScalar(1.17);
  scene.add(tree);
  const foliageHeight = 7.65;
  const base = .58;
  const radiusAt = (t: number) => .055 + 3.24 * Math.pow(1 - t, .85) * (1 + .024 * Math.cos(t * TAU * 11));
  const profile = Array.from({ length: 111 }, (_, i) => new THREE.Vector2(radiusAt(i / 110), base + foliageHeight * i / 110));
  profile.unshift(new THREE.Vector2(0, base));
  profile.push(new THREE.Vector2(0, base + foliageHeight));
  const foliage = new THREE.LatheGeometry(profile, 64);
  const colors: number[] = [];
  const pine = new THREE.Color();
  for (let i = 0; i < foliage.attributes.position.count; i++) {
    const t = (foliage.attributes.position.getY(i) - base) / foliageHeight;
    const grain = Math.sin(i * 2.39) * .014;
    pine.setHSL(.397 + grain, .62, .137 + .036 * Math.cos(t * TAU * 11) + grain);
    colors.push(pine.r, pine.g, pine.b);
  }
  foliage.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  placed(tree, foliage, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .91 }), 0, 0, 0).castShadow = true;
  placed(tree, new THREE.CylinderGeometry(3.28, 3.52, .32, 48), brass, 0, .16, 0);

  const onTree = (t: number, angle: number, lift: number) => {
    const r = radiusAt(t) + lift;
    return new THREE.Vector3(Math.cos(angle) * r, base + t * foliageHeight, Math.sin(angle) * r);
  };
  const garland = (t: number, track: number) => onTree(t, t * TAU * 4.9 + track * .16, .052 + track * .022);
  for (const track of [0, 1]) {
    lightTube(tree, Array.from({ length: 221 }, (_, i) => garland(.035 + .94 * i / 220, track)), .021, 300, warmLight);
  }

  const dummy = new THREE.Object3D();
  const bead = new THREE.SphereGeometry(1, 10, 8);
  const ornaments = new THREE.InstancedMesh(bead, new THREE.MeshStandardMaterial({
    color: 0xffffff, metalness: .29, roughness: .26, emissive: 0x45240c, emissiveIntensity: .22,
  }), 400);
  const ornamentColors = [0xc02331, 0xf4c465, 0xffecbf, 0xd8a862, 0xfff5dd];
  for (let i = 0; i < ornaments.count; i++) {
    const t = .047 + .9 * i / ornaments.count;
    const angle = t * TAU * 4.9 + (i % 5 === 0 ? -.52 : .31);
    const size = (.071 + (.147 * (i % 7 === 0 ? 1 : .3))) * (1 - t * .63);
    dummy.position.copy(onTree(t, angle, size * .64));
    dummy.scale.setScalar(size);
    dummy.updateMatrix();
    ornaments.setMatrixAt(i, dummy.matrix);
    ornaments.setColorAt(i, new THREE.Color(ornamentColors[i % ornamentColors.length]));
  }
  tree.add(ornaments);

  const bowMaterial = new THREE.MeshStandardMaterial({color:0xf4b964,metalness:.16,roughness:.5});
  const bowLoop = new THREE.SphereGeometry(1,12,8);
  const bowRibbon = new THREE.BoxGeometry(.15,.46,.035);
  for (let i=0;i<18;i++) {
    const t=.11+(i%6)*.127;
    const angle=i*2.399963;
    const point=onTree(t,angle,.16);
    const bow=new THREE.Group();
    bow.position.copy(point);
    bow.rotation.y=Math.PI/2-angle;
    bow.scale.setScalar(1.13-t*.57);
    tree.add(bow);
    const knot=placed(bow,bowLoop,bowMaterial,0,0,.047);
    knot.scale.set(.093,.085,.086);
    for(const side of [-1,1]){
      const loop=placed(bow,bowLoop,bowMaterial,side*.2,.054,0);
      loop.scale.set(.237,.117,.062);
      loop.rotation.z=side*.31;
      placed(bow,bowRibbon,bowMaterial,side*.11,-.204,.018).rotation.z=side*.32;
    }
  }

  const glows = Array.from({ length: 1550 }, (_, i) => onTree(.028 + .954 * i / 1550, i * 2.399963, .04));
  for (let i = 0; i < 142; i++) glows.push(garland(.04 + .92 * i / 141, 0));
  drawGlows(tree, glows, 162, pixelRatio);

  for (let arch = 0; arch < 8; arch++) {
    const entry = new THREE.Group();
    const angle = arch * TAU / 8;
    entry.position.set(Math.sin(angle) * 3.29, .31, Math.cos(angle) * 3.29);
    entry.rotation.y = angle;
    tree.add(entry);
    for (const offset of [0, .13]) {
      const width = .53 + offset;
      const top = 1.18 + (arch % 2) * .2;
      const archPoints = [new THREE.Vector3(-width, 0, .14), new THREE.Vector3(-width, top, .14)];
      for (let i = 1; i <= 12; i++) {
        const a = Math.PI - i * Math.PI / 12;
        archPoints.push(new THREE.Vector3(Math.cos(a) * width, top + Math.sin(a) * width * 1.15, .14));
      }
      archPoints.push(new THREE.Vector3(width, 0, .14));
      const archCurve = new THREE.CurvePath<THREE.Vector3>();
      for (let i = 1; i < archPoints.length; i++) archCurve.add(new THREE.LineCurve3(archPoints[i - 1], archPoints[i]));
      placed(entry, new THREE.TubeGeometry(archCurve, 40, .026, 7), warmLight, 0, 0, 0);
    }
  }

  const starShape = new THREE.Shape();
  for (let i = 0; i < 16; i++) {
    const angle = Math.PI / 2 + i * Math.PI / 8;
    const radius = i % 2 ? .18 : i % 4 === 0 ? .77 : .53;
    const x = Math.cos(angle) * radius, y = Math.sin(angle) * radius;
    if (i === 0) starShape.moveTo(x, y);
    else starShape.lineTo(x, y);
  }
  starShape.closePath();
  const star = new THREE.ExtrudeGeometry(starShape, { depth: .1, bevelEnabled: true, bevelSize: .035, bevelThickness: .035, bevelSegments: 1 });
  const starY = 8.68;
  placed(tree, star, warmLight, 0, starY, 0);
  placed(tree, star, warmLight, 0, starY, 0).rotation.y = Math.PI / 2;
  const starbursts = [new THREE.Vector3(0, starY, .13)];
  for (let i = 0; i < 13; i++) {
    const t = .14 + i * .054;
    const angle = t * TAU * 4.9 + (i % 2 ? .66 : -.6);
    const position = onTree(t, angle, .15);
    const flare = placed(tree, star, warmLight, position.x, position.y, position.z);
    flare.rotation.y = Math.PI / 2 - angle;
    flare.scale.setScalar((i % 3 === 0 ? .41 : .27) * (1 - t * .39));
    starbursts.push(position);
  }
  drawGlows(tree, starbursts, 820, pixelRatio);
  drawGlows(tree, [starbursts[0]], 1900, pixelRatio);
  const light = new THREE.PointLight(0xffc878, 32, 11, 2);
  light.position.set(0, 2.5, 0);
  tree.add(light);

  for (let i = 0; i < 16; i++) {
    const angle = i * 2.399963;
    const x = Math.sin(angle) * (3.32 + i % 3 * .26);
    const z = Math.cos(angle) * (3.32 + i % 3 * .26);
    const height = .29 + i % 4 * .09;
    const box = new THREE.Group();
    box.position.set(x, height / 2, z);
    box.rotation.y = i * .55;
    tree.add(box);
    placed(box, new THREE.BoxGeometry(.48, height, .43), new THREE.MeshStandardMaterial({ color: i % 2 ? 0x9f2033 : 0x254639 }), 0, 0, 0);
    placed(box, new THREE.BoxGeometry(.085, height + .014, .447), brass, 0, 0, 0);
    placed(box, new THREE.BoxGeometry(.494, height + .014, .075), brass, 0, 0, 0);
  }
}

const WHEEL_HUB = 7.17;
const WHEEL_RADIUS = 5.68;

export function buildFerrisWheel(scene: THREE.Scene, pixelRatio: number) {
  const brass = brassMaterial();
  const warmLight = warmMaterial();
  const wheel = new THREE.Group();
  wheel.position.set(WHEEL_X,0,WHEEL_Z);
  scene.add(wheel);
  const steel = new THREE.MeshStandardMaterial({ color: 0xb41932, metalness: .35, roughness: .3 });
  const roof = new THREE.MeshStandardMaterial({ color: 0xe6504d, metalness: .16, roughness: .35 });
  const platform = new THREE.MeshStandardMaterial({ color: 0x48576a, roughness: .62 });
  const beam = (parent: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, width: number, material: THREE.Material) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(width, width, a.distanceTo(b), 8), material);
    mesh.position.copy(a).lerp(b, .5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    parent.add(mesh);
  };
  placed(wheel, new THREE.BoxGeometry(13, .24, 5.2), platform, 0, .10, .55);
  placed(wheel, new THREE.BoxGeometry(3.2, .16, 2), steel, 0, .07, 3.65);
  for (const side of [-1, 1]) {
    for (const depth of [-1.15, 1.15]) {
      beam(wheel, new THREE.Vector3(side * 4.48, .21, depth), new THREE.Vector3(0, WHEEL_HUB, depth), .16, steel);
    }
  }
  placed(wheel, new THREE.CylinderGeometry(.54, .54, 2.7, 20), steel, 0, WHEEL_HUB, 0).rotation.x = Math.PI / 2;
  const rotor = new THREE.Group();
  rotor.position.y = WHEEL_HUB;
  wheel.add(rotor);
  const rimGlows: THREE.Vector3[] = [];
  const spokes: THREE.BufferGeometry[] = [];
  const spoke=new THREE.Object3D();
  for (const depth of [-.46, .46]) {
    placed(rotor, new THREE.TorusGeometry(WHEEL_RADIUS, .098, 10, 120), steel, 0, 0, depth);
    placed(rotor, new THREE.TorusGeometry(WHEEL_RADIUS, .043, 7, 120), warmLight, 0, 0, depth + .145);
    for (let i = 0; i < 100; i++) {
      const a = TAU * i / 100;
      rimGlows.push(new THREE.Vector3(Math.sin(a) * WHEEL_RADIUS, -Math.cos(a) * WHEEL_RADIUS, depth + .105));
    }
    for (let i = 0; i < 15; i++) {
      const angle = TAU * i / 15;
      spoke.position.set(Math.sin(angle)*WHEEL_RADIUS/2,-Math.cos(angle)*WHEEL_RADIUS/2,depth);
      spoke.rotation.z=angle+Math.PI;
      spoke.updateMatrix();
      spokes.push(new THREE.CylinderGeometry(.048,.048,WHEEL_RADIUS,8).applyMatrix4(spoke.matrix));
    }
  }
  const spokeGeometry=mergeGeometries(spokes);
  if(spokeGeometry)placed(rotor,spokeGeometry,steel,0,0,0);
  spokes.forEach(geometry=>geometry.dispose());
  for(let i=0;i<15;i++){
    const angle=TAU*i/15;
    for(let j=1;j<12;j++){
      const r=.8+j*(WHEEL_RADIUS-.89)/12;
      rimGlows.push(new THREE.Vector3(Math.sin(angle)*r,-Math.cos(angle)*r,.563));
    }
  }
  drawGlows(rotor, rimGlows, 535, pixelRatio);
  placed(rotor, new THREE.TorusGeometry(.58, .044, 8, 32), warmLight, 0, 0, 1.38);
  const cabinWidth = 1.04;
  const structureParts=[
    new THREE.BoxGeometry(cabinWidth,.16,.84).translate(0,-1,0),
    new THREE.BoxGeometry(.89,.08,.06).translate(0,-.75,.37),
  ];
  const columnParts=[-.44,.44].flatMap(x=>[-.35,.35].map(z=>new THREE.BoxGeometry(.056,.81,.056).translate(x,-.54,z)));
  const structure=mergeGeometries(structureParts)!;
  const columns=mergeGeometries(columnParts)!;
  [...structureParts,...columnParts].forEach(geometry=>geometry.dispose());
  const glass = new THREE.MeshStandardMaterial({ color: 0xffbe72, emissive:0xd75c21,emissiveIntensity:.53,transparent: true, opacity: .43, depthWrite: false });
  const lampColors=[new THREE.Color(0xffe0a0),new THREE.Color(0xff603a)];
  const parts: [THREE.BufferGeometry,THREE.Material][] = [
    [structure,steel],
    [columns,brass],
    [new THREE.CylinderGeometry(.49,.66,.26,8).scale(1,1,.77).translate(0,-.08,0),roof],
    [new THREE.BoxGeometry(cabinWidth-.09,.57,.025).translate(0,-.55,-.36),glass],
    [new THREE.SphereGeometry(.083,10,8).translate(0,-.14,.43),new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false})],
  ];
  const cabinMeshes=parts.map(([geometry,material])=>{
    const mesh=new THREE.InstancedMesh(geometry,material,CABIN_COUNT);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,WHEEL_HUB,0),WHEEL_RADIUS+1.3);
    wheel.add(mesh);
    return mesh;
  });
  const lamps=cabinMeshes[cabinMeshes.length-1];
  for(let i=0;i<CABIN_COUNT;i++)lamps.setColorAt(i,lampColors[0]);
  const cabins=Array.from({length:CABIN_COUNT},()=>new THREE.Vector3());
  const pose=new THREE.Matrix4();
  let priorAngle=NaN;
  let priorOccupied=-1;
  const light = new THREE.PointLight(0xfda553, 27, 12, 2);
  light.position.set(0, 3, 1.6);
  wheel.add(light);

  return {
    object:wheel,
    update(angle: number, occupied: number[]) {
      if(angle!==priorAngle){
        priorAngle=angle;
        rotor.rotation.z=angle;
        cabins.forEach((cabin,i)=>{
          const phase=angle+i*TAU/CABIN_COUNT;
          cabin.set(Math.sin(phase)*WHEEL_RADIUS,WHEEL_HUB-Math.cos(phase)*WHEEL_RADIUS,0);
          pose.makeTranslation(cabin.x,cabin.y,cabin.z);
          cabinMeshes.forEach(mesh=>mesh.setMatrixAt(i,pose));
        });
        cabinMeshes.forEach(mesh=>{mesh.instanceMatrix.needsUpdate=true;});
      }
      const mask=occupied.reduce((flags,i)=>flags|1<<i,0);
      if(priorOccupied!==mask){
        priorOccupied=mask;
        for(let i=0;i<CABIN_COUNT;i++)lamps.setColorAt(i,lampColors[Number(Boolean(mask&(1<<i)))]);
        lamps.instanceColor!.needsUpdate=true;
      }
    },
    passenger(seat: number, target: THREE.Vector3) {
      target.copy(cabins[seat]).add(wheel.position);
      target.y -= .89;
    },
  };
}

export const SKI_START_Z = -14;
export const SKI_END_Z = 18;
export function skiCenter(z: number) {
  const t = THREE.MathUtils.clamp((z - SKI_START_Z) / (SKI_END_Z - SKI_START_Z), 0, 1);
  return 39.5 + Math.sin(t * Math.PI) * 3.8;
}

export function skiHeight(z: number) {
  const t = THREE.MathUtils.clamp((z - SKI_START_Z) / (SKI_END_Z - SKI_START_Z), 0, 1);
  const landing = Math.min(t / .93, 1);
  return 13.1 * (1 - THREE.MathUtils.smoothstep(landing, 0, 1)) + .035 * (1 - t);
}

const SKI_TERRAIN_START = -30;
const SKI_TERRAIN_END = 27;
const SKI_SHOULDER = 20.4;

export function skiTerrainHeight(x: number, z: number) {
  const offset = x - skiCenter(z);
  const side = 1 - THREE.MathUtils.smoothstep(Math.abs(offset),2.25,SKI_SHOULDER);
  const north = THREE.MathUtils.smoothstep(z, SKI_TERRAIN_START, SKI_START_Z - 1);
  const south = 1 - THREE.MathUtils.smoothstep(z, SKI_END_Z, SKI_TERRAIN_END);
  const shoulder = THREE.MathUtils.smoothstep(Math.abs(offset), 2.25, 6);
  const ridge = (1.43 * Math.sin(z * .32 + offset * .58) + .61 * Math.cos(z * .72 - offset * .31)) * shoulder;
  const foothill=shoulder*(1.1+.76*Math.cos(z*.29+offset*.58));
  return Math.max(0,(skiHeight(z)+(ridge+foothill)*THREE.MathUtils.smoothstep(SKI_END_Z-z,-2.6,1.7))*side*north*south);
}

export function isNearSkiRun(x: number, z: number) {
  return z >= SKI_TERRAIN_START - 2 && z <= SKI_TERRAIN_END
    && (skiTerrainHeight(x,z) > .2 || Math.abs(x-skiCenter(z)) < (z>0 ? 11 : 8));
}

export function buildSkiHill(scene: THREE.Scene) {
  const vertices: number[] = [], colors: number[] = [], indices: number[] = [];
  const rows = 82, columns = 56;
  const powder = new THREE.Color(0xe5f2fa);
  const track = new THREE.Color(0xb4d9ec);
  const ridgeShadow = new THREE.Color(0x8ba7c9);
  const shaded = new THREE.Color();
  for (let row = 0; row <= rows; row++) {
    const z = THREE.MathUtils.lerp(SKI_TERRAIN_START, SKI_TERRAIN_END, row / rows);
    for (let column = 0; column <= columns; column++) {
      const offset = THREE.MathUtils.lerp(-SKI_SHOULDER,SKI_SHOULDER,column/columns);
      const x = skiCenter(z) + offset;
      vertices.push(x, skiTerrainHeight(x, z) - .012, z);
      shaded.copy(powder).lerp(track, (1 - THREE.MathUtils.smoothstep(Math.abs(offset), 1.8, 2.35)) * .8);
      const shoulder = THREE.MathUtils.smoothstep(Math.abs(offset), 2.7, 8);
      shaded.lerp(ridgeShadow,shoulder * (.13 + Math.max(0,Math.sin(z * .36 + offset * 1.24))*.28));
      shaded.multiplyScalar(.94 + Math.cos(z * .42 + offset * 4.1) * .035);
      colors.push(shaded.r, shaded.g, shaded.b);
      if (column < columns && row < rows) {
        const index = row * (columns + 1) + column;
        indices.push(index, index + columns + 1, index + 1, index + 1, index + columns + 1, index + columns + 2);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const hill = placed(scene, geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), 0, 0, 0);
  hill.receiveShadow = true;

  const lodge = new THREE.Group();
  const summitZ = SKI_START_Z - 2.1;
  const summitX = skiCenter(summitZ)+3.1;
  const summitY = skiHeight(SKI_START_Z)+.16;
  lodge.position.set(summitX,summitY,summitZ);
  const baseY = skiTerrainHeight(summitX,summitZ);
  villageBox(scene,new THREE.MeshStandardMaterial({color:0xbecce4}),4.45,Math.max(.3,summitY-baseY+.45),3.25,summitX,(summitY+baseY-.45)/2,summitZ);
  lodge.scale.setScalar(1.26);
  lodge.rotation.y=-.16;
  const lodgeWall = new THREE.MeshStandardMaterial({color:0x794b35, roughness:.86});
  const lodgeTrim = new THREE.MeshStandardMaterial({color:0x462a25, roughness:.9});
  const windowLight = warmMaterial();
  villageBox(lodge,lodgeWall,3.36,1.77,2.28,0,.89,0);
  villageBox(lodge,lodgeTrim,3.57,.16,2.45,0,.08,0);
  gabledRoof(lodge,3.75,2.76,1.82,.91,0x712f36);
  winterGarland(lodge,3.20,1.76,1.41);
  villageBox(lodge,lodgeTrim,.69,1.22,.1,0,.71,1.19);
  for (const x of [-1.06,1.06]) {
    villageBox(lodge,lodgeTrim,.67,.66,.11,x,1.06,1.19);
    villageBox(lodge,windowLight,.54,.53,.08,x,1.06,1.262);
    villageBox(lodge,lodgeTrim,.042,.54,.09,x,1.06,1.31);
  }
  scene.add(lodge);

  for (const side of [-1, 1]) {
    const pole = new THREE.CylinderGeometry(.035, .049, .92, 8);
    const polePaint = new THREE.MeshStandardMaterial({ color: 0x31597c });
    const gate = new THREE.MeshStandardMaterial({ color: side < 0 ? 0xb63941 : 0x3e80b7, side: THREE.DoubleSide });
    for (let z = SKI_START_Z; z <= SKI_END_Z - 2; z += 3.3) {
      const x = skiCenter(z) + side * 2.08;
      const y = skiHeight(z);
      placed(scene, pole, polePaint, x, y + .4, z);
      placed(scene, new THREE.PlaneGeometry(.38, .24), gate, x - side * .19, y + .72, z);
    }
  }
}

const showAim = new THREE.Vector3(WHEEL_X,11.8,WHEEL_Z-2);
const showDirection = new THREE.Vector3(.25,.045,1).normalize();
const showRight = new THREE.Vector3(0,1,0).cross(showDirection).normalize();
const showUp = showDirection.clone().cross(showRight);
const showLanes = [-19,-10,0,10,19];
const showSkyZ=WHEEL_Z-14;
const showSkyX=(z:number)=>showAim.x+(z-showAim.z)*showDirection.x/showDirection.z;

function fireworksStage(aspect: number) {
  const portrait = THREE.MathUtils.smoothstep(aspect,.42,1.15);
  return { width:THREE.MathUtils.lerp(.26,1,portrait), radius:THREE.MathUtils.lerp(.62,1.22,portrait) };
}

// Fit the wheel's base, gondolas and complete firework crowns within the ride viewport.
export function frameWheelShow(aspect: number, verticalFov: number) {
  const stage=fireworksStage(aspect);
  const point=new THREE.Vector3();
  const halfHeight=Math.tan(THREE.MathUtils.degToRad(verticalFov*.5));
  let distance=32;
  const fit=(x:number,y:number,z:number, safeX:number,safeY:number)=>{
    point.set(x,y,z).sub(showAim);
    const depth=point.dot(showDirection);
    distance=Math.max(distance,
      depth+Math.abs(point.dot(showRight))/(halfHeight*aspect*safeX),
      depth+Math.abs(point.dot(showUp))/(halfHeight*safeY));
  };
  for (const x of [-6.65,6.65]) for (const y of [0,WHEEL_HUB+WHEEL_RADIUS+.45]) for (const z of [WHEEL_Z-2.1,WHEEL_BOARD_Z+.4]) {
    fit(WHEEL_X+x,y,z,.87,.73);
  }
  // Fit the spherical burst envelope against the frustum planes. A crown cannot
  // reach its maximum height, width and forward extent at the same point.
  for (const [index,lane] of showLanes.entries()) {
    const radius=11*stage.radius;
    point.set(showSkyX(showSkyZ)+lane*stage.width,19.1+(index%3)*2.25,showSkyZ).sub(showAim);
    const depth=point.dot(showDirection);
    const horizontal=halfHeight*aspect*.92;
    const vertical=halfHeight*.86;
    distance=Math.max(distance,
      depth+Math.abs(point.dot(showRight))/horizontal+radius*Math.hypot(1,1/horizontal),
      depth+point.dot(showUp)/vertical+radius*Math.hypot(1,1/vertical));
  }
  return { eye:showAim.clone().addScaledVector(showDirection,distance), aim:showAim };
}

export function buildFireworks(scene: THREE.Scene, pixelRatio: number) {
  const patterns = [0xffd777, 0xf6a2d4, 0x81d8ff, 0xffead5, 0xd0b4ff, 0xff816f].map((hex) => new THREE.Color(hex));
  const bursts = 12, sparks = 88, trail = 5, rocket = 12;
  const geometry = glowGeometry(bursts * (sparks * trail + rocket));
  const { position, tint, strength, size } = geometry.attributes;
  const display = new THREE.Points(geometry, glowMaterial(pixelRatio));
  display.frustumCulled = false;
  display.renderOrder = 2;
  scene.add(display);
  const flash = new THREE.PointLight(0xffc286, 0, 44, 2);
  scene.add(flash);
  const origin = new THREE.Vector3();
  const polar = Array.from({ length: sparks }, (_, i) => {
    const y = 1 - (i + .5) * 2 / sparks;
    const radius = Math.sqrt(1 - y * y);
    return new THREE.Vector3(Math.cos(i * 2.399963) * radius, y, Math.sin(i * 2.399963) * radius);
  });
  const cycle = 5.8;
  let showTime = 1.38;
  const fireworkScale=(index:number)=>1+(index%7)*.027;
  return (dt: number, finale: boolean, aspect: number) => {
    showTime += dt * (finale ? 1.36 : 1);
    const stage=finale?fireworksStage(aspect):null;
    let brightest = 0;
    for (let b = 0; b < bursts; b++) {
      const seconds = showTime + b * .48;
      const age = seconds % cycle;
      const round = Math.floor(seconds / cycle);
      const seed = (round * 7 + b * 13) % 67;
      if (stage) {
        const lane=(b+round*2)%showLanes.length;
        const z=showSkyZ-(seed%3)*2.2;
        origin.set(showSkyX(z)+showLanes[lane]*stage.width,17.7+(lane%3)*2.25+(seed%3)*.7,z);
      } else {
        origin.set(Math.sin(seed * 1.73) * 31, 24 + (seed % 8) * 1.65, WHEEL_Z - 5 - (seed % 4) * 1.8);
      }
      const color = patterns[(seed + b) % patterns.length];
      const launch = .74;
      const burstAge = age - launch;
      if (burstAge >= 0 && burstAge < .62) {
        const impulse = 245 * Math.exp(-burstAge * 6.5);
        if (impulse > brightest) {
          brightest = impulse;
          flash.position.set(origin.x * .66, 10, -32);
          flash.color.copy(color);
        }
      }
      const first = b * (sparks * trail + rocket);
      for (let i = 0; i < rocket; i++) {
        const index = first + i;
        const p = (age - i * .026) / launch;
        const visible = p >= 0 && p < 1;
        if (visible) {
          position.setXYZ(index, origin.x + (1 - p) * 2.1, 2 + (origin.y - 2) * p, origin.z);
          tint.setXYZ(index, 1, .72, .36);
          size.setX(index, i === 0 ? 790 : 480);
        }
        strength.setX(index, visible ? 1 - i * .066 : 0);
      }
      for (let k = 0; k < sparks; k++) {
        const direction = polar[k];
        const speed = (4.8 + (k % 11) * .43 + (seed % 4) * .46) * (stage?.radius??1);
        const shape = stage ? fireworkScale(k) : b % 3 === 0 && k < 35 ? 1.36 : 1;
        for (let j = 0; j < trail; j++) {
          const index = first + rocket + k * trail + j;
          const t = burstAge - j * .036;
          const visible = t >= 0 && t < 2.18;
          if (visible) {
            const travel = speed * (1 - Math.exp(-1.32 * t)) * shape;
            position.setXYZ(index, origin.x + direction.x * travel, origin.y + direction.y * travel - 1.22 * t * t, origin.z + direction.z * travel);
            tint.setXYZ(index, color.r, color.g, color.b);
            size.setX(index, ((j ? 310 : 670) + (k % 5) * 29)*(stage?1.36:1));
          }
          strength.setX(index, visible ? Math.pow(1 - t / 2.18, 1.14) * (1 - j * .178) * (.79 + .21 * Math.cos(t * 27 + k))*(stage?1.24:1) : 0);
        }
      }
    }
    flash.intensity = brightest;
    for (const attribute of [position, tint, size, strength]) attribute.needsUpdate = true;
  };
}
