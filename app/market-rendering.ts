import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** Consolidate opaque scenery with matching render state, keeping invisible hit meshes for picking. */
export function batchMarketScenery(scene: THREE.Scene, roots: readonly THREE.Object3D[], hitTargets: ReadonlySet<THREE.Object3D>, excluded: ReadonlySet<THREE.Object3D>) {
  const work=stageMarketScenery(scene,roots,hitTargets,excluded);
  while(!work.next().done){}
}

export function* stageMarketScenery(scene: THREE.Scene, roots: readonly THREE.Object3D[], hitTargets: ReadonlySet<THREE.Object3D>, excluded: ReadonlySet<THREE.Object3D>) {
  const batches = new Map<string, THREE.Mesh[]>();
  const center = new THREE.Vector3();
  scene.updateMatrixWorld(true);
  const visit = (object: THREE.Object3D)=>{
    if (excluded.has(object) || !object.visible) return;
    if (object instanceof THREE.Mesh && !(object instanceof THREE.InstancedMesh) && !Array.isArray(object.material)) {
      const material = object.material;
      if ((material instanceof THREE.MeshStandardMaterial || material instanceof THREE.MeshBasicMaterial)
        && !material.transparent && material.depthWrite && material.opacity===1) {
        center.setFromMatrixPosition(object.matrixWorld);
        const standard=material instanceof THREE.MeshStandardMaterial ? material : null;
        const key=JSON.stringify([
          // Cull in coarse patches instead of drawing the whole market when a patch is off-screen.
          Math.floor((center.x+9)/18),Math.floor((center.z+9)/18),
          material.type,material.color.getHex(),material.vertexColors,material.side,material.toneMapped,material.map?.uuid,
          standard?.roughness,standard?.metalness,standard?.emissive.getHex(),standard?.emissiveIntensity,
          object.castShadow,object.receiveShadow,
          Boolean(object.geometry.index),Object.keys(object.geometry.attributes).sort(),
        ]);
        const batch=batches.get(key);
        if(batch)batch.push(object);
        else batches.set(key,[object]);
      }
    }
    object.children.forEach(visit);
  };
  for(const root of roots){visit(root);yield;}
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  let count=0;
  for (const batch of batches.values()) {
    if(count++%8===0)yield;
    if (batch.length<2) continue;
    const parts=batch.map(mesh=>mesh.geometry.clone().applyMatrix4(mesh.matrixWorld));
    const geometry=mergeGeometries(parts,false);
    parts.forEach(part=>part.dispose());
    if (!geometry) continue;
    geometry.computeBoundingSphere();
    const first=batch[0];
    const combined=new THREE.Mesh(geometry,first.material);
    combined.castShadow=first.castShadow;
    combined.receiveShadow=first.receiveShadow;
    scene.add(combined);
    for (const mesh of batch) {
      if (hitTargets.has(mesh)) mesh.visible=false;
      else {
        geometries.add(mesh.geometry);
        materials.add(mesh.material as THREE.Material);
        mesh.removeFromParent();
      }
    }
  }
  scene.traverse(object=>{
    if(object instanceof THREE.Mesh){
      geometries.delete(object.geometry);
      const list=Array.isArray(object.material)?object.material:[object.material];
      list.forEach(material=>materials.delete(material));
    }
  });
  geometries.forEach(geometry=>geometry.dispose());
  materials.forEach(material=>material.dispose());
}

export function makeMarketSnow(mobile: boolean) {
  const count=mobile?775:1460;
  const positions=new Float32Array(count*3), motion=new Float32Array(count*3);
  for(let i=0;i<count;i++){
    const n=i*3;
    positions[n]=(Math.random()-.5)*85;
    positions[n+1]=Math.random()*26;
    positions[n+2]=(Math.random()-.5)*85;
    motion[n]=.76+Math.random()*1.19;
    motion[n+1]=Math.random()*Math.PI*2;
    motion[n+2]=.62+Math.random()*.84;
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.BufferAttribute(positions,3));
  geometry.setAttribute("snowMotion",new THREE.BufferAttribute(motion,3));
  geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,13,0),65);
  const canvas=document.createElement("canvas");
  canvas.width=32;
  canvas.height=32;
  const ctx=canvas.getContext("2d");
  if(ctx){
    const edge=ctx.createRadialGradient(16,16,0,16,16,16);
    edge.addColorStop(0,"#fff");
    edge.addColorStop(.35,"#fffffff1");
    edge.addColorStop(.72,"#ffffff75");
    edge.addColorStop(1,"#ffffff00");
    ctx.fillStyle=edge;
    ctx.fillRect(0,0,32,32);
  }
  const map=new THREE.CanvasTexture(canvas);
  const material=new THREE.PointsMaterial({
    color:0xfffaf2,size:mobile?.27:.32,map,transparent:true,opacity:.94,depthWrite:false,sizeAttenuation:true,
  });
  const elapsed={value:0};
  material.onBeforeCompile=shader=>{
    shader.uniforms.snowElapsed=elapsed;
    shader.vertexShader=`uniform float snowElapsed;
attribute vec3 snowMotion;
`+shader.vertexShader
      .replace("#include <begin_vertex>",`#include <begin_vertex>
transformed.y = mod(position.y - snowElapsed * snowMotion.x, 26.0) + .25;
transformed.x += sin(snowElapsed * .56 + snowMotion.y) * .92;
transformed.z += cos(snowElapsed * .41 + snowMotion.y) * .58;`)
      .replace("gl_PointSize = size;", "gl_PointSize = size * snowMotion.z;");
  };
  return { flakes:new THREE.Points(geometry,material), update:(dt:number)=>{elapsed.value+=dt;} };
}
