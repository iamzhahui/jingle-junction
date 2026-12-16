import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { AvatarId } from "./market-scene";

export type CastId = AvatarId | "nora" | "mia" | "john" | "walker";
type Point = [number, number, number];
type Limb = [Point, Point, Point];
type RigSpec = { height:number; hip:Point; neck:Point; arms:Limb[]; legs:Limb[]; eyes?:Point };
type Chain = { upper: THREE.Bone; lower: THREE.Bone; tip: THREE.Bone; restTip: THREE.Vector3; length1: number; length2: number; pole: THREE.Vector3 };
type Skeleton = { spine: THREE.Bone; head: THREE.Bone; eyes?:THREE.Bone; arms: Chain[]; legs: Chain[] };
export type AvatarSkin = { model: THREE.SkinnedMesh; rig: Skeleton; height: number; seatHeight: number };
const loader = new GLTFLoader();
const templates = new Map<CastId, Promise<THREE.SkinnedMesh>>();
const sides=[-1,1];
const heights={visitor:1.94,nora:1.85,john:1.92,santa:1.94,elf:1.99,mia:1.81,walker:1.8};

// Coordinates match the joint centres used in art/characters, converted to Y up.
function spec(id:CastId):RigSpec {
  if(id==="snowman")return {height:1.77,hip:[0,.283,0],neck:[0,1.009,0],legs:[],
    arms:[[[-.363,.743,-.142],[-.451,.867,-.142],[-.584,.974,-.115]],[[.372,.814,.177],[.478,.938,.204],[.602,1.089,.266]]]};
  if(id==="gingerbread")return {height:1.52,hip:[0,.423,0],neck:[0,.882,0],
    arms:[[[-.204,.795,0],[-.342,.670,.027],[-.458,.572,.071]],[[.204,.795,0],[.357,.745,.029],[.503,.798,.068]]],
    legs:sides.map(s=>[[s*.126,.418,0],[s*.155,.263,.027],[s*.172,.099,.021]])};
  if(id==="reindeer")return {height:1.66,hip:[0,.73,-.299],neck:[0,.813,.249],arms:[],
    legs:[...sides.map<Limb>(s=>[[s*.159,.725,-.266],[s*.166,.392,-.171],[s*.179,.106,-.282]]),
          ...sides.map<Limb>(s=>[[s*.163,.735,.226],[s*.173,.367,.199],[s*.171,.106,.266]])]};
  const x=(id==="santa"?.30:id==="john"?.245:.21)*.952;
  const leg=id==="santa"||id==="john"?.147:.109;
  return {height:heights[id],hip:[0,.599,0],neck:[0,1.134,0],eyes:[0,1.411,.20],
    arms:sides.map(s=>[[s*x,.985,0],[s*(x+.079),.805,.018],[s*(x+.117),.619,.083]]),
    legs:sides.map(s=>[[s*leg,.599,0],[s*leg,.375,.016],[s*leg,.132,0]])};
}

// Preserve one draw per actor. Different fibres, skin, eyes and hardware carry
// surface parameters in the vertex stream instead of separate material groups.
const finishes:Record<string,Point>={
  cloth:[.85,0,0],skin:[.69,0,.08],metal:[.32,.38,.05],eye:[.29,0,.11],shine:[.21,0,.68],
};
const fabric=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0,side:THREE.DoubleSide});
fabric.onBeforeCompile=shader=>{
  shader.vertexShader="attribute vec3 finish; varying vec3 surface; varying vec3 loom;\n"+shader.vertexShader.replace(
    "#include <begin_vertex>","#include <begin_vertex>\nsurface=finish; loom=position;");
  shader.fragmentShader="varying vec3 surface; varying vec3 loom;\n"+shader.fragmentShader
    .replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\nroughnessFactor=surface.x;")
    .replace("#include <metalnessmap_fragment>","#include <metalnessmap_fragment>\nmetalnessFactor=surface.y;")
    .replace("#include <color_fragment>",`#include <color_fragment>
      vec2 fibres=vec2(loom.x+loom.z*.614,loom.y)*905.;
      float detail=1.-smoothstep(2.,6.,length(fwidth(fibres)));
      float weft=sin(fibres.y)*cos(fibres.x+sin(fibres.y*.5)*.7);
      diffuseColor.rgb*=1.+.09*weft*detail*step(.8,surface.x);`)
    .replace("#include <opaque_fragment>",`
      float edge=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.);
      outgoingLight+=diffuseColor.rgb*(surface.z+.14)+edge*vec3(.085,.104,.134)*step(.45,surface.x);
      #include <opaque_fragment>`);
};

function bind(scene:THREE.Group,id:CastId) {
  const fit=spec(id);
  const bones:THREE.Bone[]=[];
  const index=new Map<string,number>();
  function bone(name:string,p:Point,parent?:THREE.Bone,from:Point=[0,0,0]){
    const b=new THREE.Bone();
    b.name=name;
    b.position.fromArray(p).sub(new THREE.Vector3(...from));
    parent?.add(b);
    index.set(name,bones.length);bones.push(b);
    return b;
  }
  const body=bone("spine",fit.hip);
  const head=bone("head",fit.neck,body,fit.hip);
  if(id==="visitor")bone("pack",[0,.8,0],body,fit.hip);
  if(fit.eyes)bone("eyes",fit.eyes,head,fit.neck);
  for(const [limbs,prefix] of [[fit.arms,["arm","fore","hand"]],[fit.legs,["leg","shin","foot"]]] as const){
    limbs.forEach(([a,b,c],i)=>{
      const upper=bone(prefix[0]+i,a,body,fit.hip);
      const lower=bone(prefix[1]+i,b,upper,a);
      bone(prefix[2]+i,c,lower,b);
    });
  }
  const parts:THREE.BufferGeometry[]=[];
  scene.updateMatrixWorld(true);
  scene.traverse(obj=>{
    if(!(obj instanceof THREE.Mesh))return;
    const {joint,surface}=obj.userData;
    const slot=index.get(joint);
    if(slot===undefined)throw Error("No joint for "+obj.name+" in "+id);
    const g:THREE.BufferGeometry=obj.geometry;
    g.applyMatrix4(obj.matrixWorld);
    const count=g.attributes.position.count;
    const slots=new Uint16Array(count*4),weights=new Float32Array(count*4);
    const finish=new Float32Array(count*3);
    const params=finishes[surface]??finishes.cloth;
    for(let n=0;n<count;n++){
      finish.set(params,n*3);slots[n*4]=slot;weights[n*4]=1;
    }
    g.setAttribute("skinIndex",new THREE.BufferAttribute(slots,4));
    g.setAttribute("skinWeight",new THREE.BufferAttribute(weights,4));
    g.setAttribute("finish",new THREE.BufferAttribute(finish,3));
    parts.push(g);
    obj.material.dispose();
  });
  const geo=mergeGeometries(parts,false);
  if(!geo)throw Error("Invalid costume geometry: "+id);
  for(const part of parts)part.dispose();
  const model=new THREE.SkinnedMesh(geo,fabric);
  model.name=id;
  model.add(body);
  model.updateMatrixWorld(true);
  model.bind(new THREE.Skeleton(bones));
  model.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1,0),1.55);
  return model;
}

export async function loadAvatarSkin(id:CastId):Promise<AvatarSkin>{
  let pending=templates.get(id);
  if(!pending){
    pending=loader.loadAsync("/cinema/cast/"+id+".glb").then(g=>bind(g.scene,id));
    templates.set(id,pending);
    void pending.catch(()=>templates.delete(id));
  }
  const model=clone(await pending) as THREE.SkinnedMesh;
  model.updateMatrixWorld(true);
  const bones=new Map(model.skeleton.bones.map(b=>[b.name,b]));
  const chains=(limbs:Limb[],arm:boolean)=>limbs.map((limb,i)=>{
    const upper=bones.get((arm?"arm":"leg")+i)!;
    const lower=bones.get((arm?"fore":"shin")+i)!;
    const tip=bones.get((arm?"hand":"foot")+i)!;
    return {upper,lower,tip,restTip:new THREE.Vector3(...limb[2]),length1:lower.position.length(),length2:tip.position.length(),pole:new THREE.Vector3(i?1:-1,-.35,-.45)};
  });
  const fit=spec(id);
  return {model,height:fit.height,seatHeight:id==="snowman"?.71:id==="reindeer"?.55:Math.max(0,.69-fit.hip[1]),
    rig:{spine:bones.get("spine")!,head:bones.get("head")!,eyes:bones.get("eyes"),arms:chains(fit.arms,true),legs:chains(fit.legs,false)}};
}
