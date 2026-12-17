import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import type { AvatarId } from "./market-scene";

type Point = [number, number, number];
type Limb = [Point, Point, Point];
type Fit = {
  height: number;
  spine: [Point, Point];
  head: [Point, Point];
  legs?: Limb[];
  arms?: Limb[];
  yaw?: number;
  footDepth?: number;
};

// Landmarks measured on the approved meshes in front and side projections.
// Coordinates are relative to the imported model's ground and height.
const fits: Record<AvatarId, Fit> = {
  santa: {
    height: 1.89, spine: [[0,.37,-.03],[0,.67,-.01]], head: [[0,.66,.01],[-.1,.94,0]],
    arms: [[[-.16,.61,-.04],[-.26,.51,.03],[-.31,.41,.10]], [[.16,.61,-.05],[.25,.52,.03],[.32,.41,.16]]],
    legs: [[[-.10,.38,.02],[-.13,.23,.04],[-.15,.065,.06]], [[.10,.38,-.035],[.10,.23,-.06],[.13,.055,-.04]]],
    footDepth:.053,
  },
  elf: {
    height: 1.76, spine: [[.07,.39,0],[.05,.66,.01]], head: [[.05,.66,.01],[-.08,.92,.01]],
    arms: [[[-.02,.62,-.03],[-.105,.55,-.015],[-.18,.445,.035]], [[.15,.62,.03],[.24,.58,.095],[.235,.625,.15]]],
    legs: [[[-.015,.39,0],[-.045,.245,-.075],[-.13,.105,-.19]], [[.12,.39,.03],[.14,.25,.07],[.165,.11,.14]]],
    footDepth:.045,
  },
  visitor: {
    height: 1.8, spine: [[-.015,.40,-.035],[-.02,.69,-.015]], head: [[-.03,.68,-.015],[-.11,.94,-.03]],
    arms: [[[-.13,.62,.02],[-.195,.505,.11],[-.235,.407,.15]], [[.12,.62,-.06],[.18,.495,-.005],[.255,.40,.075]]],
    legs: [[[-.07,.405,.015],[-.10,.245,.12],[-.13,.055,.10]], [[.055,.405,-.055],[.05,.235,-.02],[.065,.05,.025]]],
    footDepth:.064,
  },
  gingerbread: {
    height: 1.52, spine: [[0,.27,0],[0,.61,0]], head: [[0,.57,0],[-.04,.94,0]],
    arms: [[[-.16,.52,0],[-.24,.51,.025],[-.37,.48,.045]], [[.18,.55,0],[.27,.57,.025],[.38,.59,.04]]],
    legs: [[[-.09,.275,0],[-.14,.20,0],[-.22,.10,.04]], [[.08,.26,0],[.13,.15,0],[.24,.065,.035]]],
    footDepth:.034,
  },
  reindeer: {
    height: 1.66, yaw: -.99, spine: [[-.23,.48,-.12],[.20,.49,.06]], head: [[.13,.47,.06],[.34,.72,.16]],
    legs: [
      [[-.26,.46,-.08],[-.30,.225,-.08],[-.365,.052,-.048]],
      [[-.22,.43,-.19],[-.14,.22,-.25],[-.072,.048,-.246]],
      [[.095,.457,-.04],[.12,.225,-.115],[.115,.048,-.16]],
      [[.14,.46,.135],[.16,.24,.13],[.275,.05,.215]],
    ],
    footDepth:.026,
  },
  snowman: {
    height:1.77, spine: [[0,.16,0],[0,.58,0]], head: [[0,.57,0],[-.12,.93,0]],
    arms: [[[-.205,.42,-.08],[-.255,.49,-.08],[-.33,.55,-.065]], [[.21,.46,.10],[.27,.53,.115],[.34,.615,.15]]],
  },
};

type Segment = { start: THREE.Vector3; end: THREE.Vector3; limb?: number; priority: number };
type Chain = { upper: THREE.Bone; lower: THREE.Bone; tip: THREE.Bone; restTip: THREE.Vector3; length1: number; length2: number; pole: THREE.Vector3 };
type Skeleton = { spine: THREE.Bone; head: THREE.Bone; arms: Chain[]; legs: Chain[] };
export type AvatarSkin = { model: THREE.SkinnedMesh; rig: Skeleton; height: number; seatHeight: number };
type Template = { model: THREE.SkinnedMesh; armCount: number; legCount: number; height: number; seatHeight: number };
const loader = new GLTFLoader();
const templates = new Map<AvatarId, Promise<Template>>();
const up = new THREE.Vector3(0,1,0);

export function preloadAvatarSkin(id: AvatarId) {
  let pending = templates.get(id);
  if (!pending) {
    pending = loader.loadAsync(`/avatars/${id}.glb`).then(({scene}) => bind(scene, id));
    templates.set(id, pending);
    void pending.catch(() => templates.delete(id));
  }
  return pending;
}

export async function loadAvatarSkin(id: AvatarId): Promise<AvatarSkin> {
  const { model: template, armCount, legCount, height, seatHeight } = await preloadAvatarSkin(id);
  const model = clone(template) as THREE.SkinnedMesh;
  const [spine, head, ...joints] = model.skeleton.bones;
  const chains = (start: number, count: number) => Array.from({length:count}, (_, i) => {
    const [upper, lower, tip] = joints.slice(start+3*i,start+3*i+3);
    const restTip = new THREE.Vector3().setFromMatrixPosition(tip.matrixWorld);
    return {
      upper, lower, tip, restTip, length1:lower.position.length(), length2:tip.position.length(),
      pole: start === 0 && armCount ? new THREE.Vector3(upper.position.x<0?-1:1,-.35,-.45) : new THREE.Vector3(0,0,1),
    };
  });
  model.updateMatrixWorld(true);
  return {model, rig:{spine, head, arms:chains(0,armCount), legs:chains(3*armCount,legCount)}, height, seatHeight};
}

function bind(scene: THREE.Group, id: AvatarId): Template {
  let source: THREE.Mesh | undefined;
  scene.traverse(object => { if (object instanceof THREE.Mesh) source = object; });
  if (!source) throw new Error(`Missing avatar mesh: ${id}`);
  scene.updateMatrixWorld(true);
  const fit = fits[id];
  const geometry = source.geometry.applyMatrix4(source.matrixWorld);
  geometry.computeBoundingBox();
  const bounds = geometry.boundingBox!;
  const center = bounds.getCenter(new THREE.Vector3());
  const scale = fit.height / (bounds.max.y-bounds.min.y);
  geometry.translate(-center.x,-bounds.min.y,-center.z).rotateY(Math.PI+(fit.yaw??0)).scale(scale,scale,scale);
  const point = (p: Point) => new THREE.Vector3(...p).applyAxisAngle(up,fit.yaw??0).multiplyScalar(fit.height);
  const model = new THREE.SkinnedMesh(geometry, source.material);
  // Geometry and material are shared. Skeleton instances are owned by the actor.
  model.userData.sharedAvatarAsset = true;
  model.frustumCulled = false;
  const bones: THREE.Bone[] = [];
  const segments: Segment[] = [];
  const bone = (p: THREE.Vector3, end: THREE.Vector3, parent: THREE.Object3D, origin: THREE.Vector3, priority: number, limb?: number) => {
    const joint = new THREE.Bone();
    joint.position.copy(p).sub(origin);
    parent.add(joint);
    bones.push(joint);
    segments.push({start:p,end,priority,limb});
    return joint;
  };
  const spineOrigin = point(fit.spine[0]);
  const spine = bone(spineOrigin,point(fit.spine[1]),model,new THREE.Vector3(),.8);
  bone(point(fit.head[0]),point(fit.head[1]),spine,spineOrigin,.88);
  const limbs = [...(fit.arms??[]), ...(fit.legs??[])];
  for (const [index, [a,b,c]] of limbs.entries()) {
    const a3 = point(a), b3 = point(b), c3 = point(c);
    const upper = bone(a3,b3,spine,spineOrigin,1,index);
    const lower = bone(b3,c3,upper,a3,1,index);
    const end = c3.clone();
    const arm = index < (fit.arms?.length??0);
    if (arm) end.addScaledVector(c3.clone().sub(b3).normalize(),.045*fit.height);
    else {
      end.y = Math.max(0,end.y-.04*fit.height);
      end.z += (fit.footDepth??0)*fit.height;
    }
    bone(c3,end,lower,b3,1,index);
  }
  addSkinWeights(geometry, segments, fit.height, id);
  model.updateMatrixWorld(true);
  model.bind(new THREE.Skeleton(bones));
  const seatHeight = id==="snowman" ? .71 : id==="reindeer" ? .55 : Math.max(0,.69-spineOrigin.y);
  return {model, armCount:fit.arms?.length??0, legCount:fit.legs?.length??0, height:fit.height, seatHeight};
}

function addSkinWeights(geometry: THREE.BufferGeometry, segments: Segment[], height: number, id: AvatarId) {
  const positions = geometry.getAttribute("position");
  const indices = new Uint16Array(positions.count*4);
  const weights = new Float32Array(positions.count*4);
  const vertex = new THREE.Vector3();
  const offset = new THREE.Vector3();
  const proximity = segments.map(segment => {
    const direction = segment.end.clone().sub(segment.start);
    return {...segment, direction, inverseLength:1/direction.lengthSq()};
  });
  const distanceTo = (s: typeof proximity[number]) => {
    offset.copy(vertex).sub(s.start);
    const t = THREE.MathUtils.clamp(offset.dot(s.direction)*s.inverseLength,0,1);
    return offset.addScaledVector(s.direction,-t).length()/height*s.priority;
  };
  for (let i=0; i<positions.count; i++) {
    vertex.fromBufferAttribute(positions,i);
    const distances = proximity.map(distanceTo);
    let closest = 0;
    for (let j=1;j<distances.length;j++) if (distances[j]<distances[closest]) closest=j;
    const limb = segments[closest].limb;
    const ranked = distances.map((distance,index) => ({distance,index}))
      .filter(({index}) => segments[index].limb===undefined || segments[index].limb===limb)
      .sort((a,b)=>a.distance-b.distance).slice(0,4);
    const sharpness = id==="gingerbread"?95:67;
    let total=0;
    ranked.forEach(({distance,index},j)=>{
      indices[4*i+j]=index;
      const weight=Math.exp(-sharpness*(distance-ranked[0].distance));
      weights[4*i+j]=weight;
      total+=weight;
    });
    for(let j=0;j<ranked.length;j++) weights[4*i+j]/=total;
  }
  geometry.setAttribute("skinIndex",new THREE.BufferAttribute(indices,4));
  geometry.setAttribute("skinWeight",new THREE.BufferAttribute(weights,4));
}
