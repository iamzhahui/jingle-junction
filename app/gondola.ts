import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { CABIN_COUNT } from "../lib/ferris-wheel";

// Cabin-local origin is the top of the cushion. All positions including the
// mount bolt and player come from that same origin; the open side faces +Z.
const suspension = 1.835;
const cabinDepth = 1.14;
// The characters sit just behind the rounded front lip, leaving clearance
// for the short gingerbread shins as well as the reindeer's folded legs.
const sittingPoint = .065;

const oxblood=0x71152b, ruby=0xb72438, dark=0x281d26, spruce=0x154c47;
const brass=0xdf953e, trim=0xffcb6a, white=0xf9e6c2;
const plain=0, gilded=1, lit=2;

function coachGeometry() {
  const bins:T.BufferGeometry[][]=[[],[],[]];
  const tint=new T.Color();
  function part(g:T.BufferGeometry,color:number,x:number,y:number,z:number,layer=plain) {
    g.translate(x,y,z);
    const geo=g.index ? g.toNonIndexed() : g;
    if(geo!==g)g.dispose();
    const n=geo.attributes.position.count,colors=new Float32Array(n*3);
    tint.setHex(color);
    for(let i=0;i<n;i++)tint.toArray(colors,3*i);
    geo.setAttribute("color",new T.BufferAttribute(colors,3));
    bins[layer].push(geo);
  }
  function box(color:number,x:number,y:number,z:number,w:number,h:number,d:number,layer=plain,bevel=0) {
    const shape=bevel ? new RoundedBoxGeometry(w,h,d,1,bevel) : new T.BoxGeometry(w,h,d);
    part(shape,color,x,y,z,layer);
  }
  function stud(color:number,x:number,y:number,z:number,r:number,layer=gilded) {
    part(new T.SphereGeometry(r,7,5),color,x,y,z,layer);
  }
  function star(x:number,y:number,z:number,r:number) {
    const points:number[]=[];
    for(let i=0;i<16;i++){
      const a=Math.PI*i/8,b=Math.PI*(i+1)/8;
      const ra=r*(i%2?.33:i%4?.67:1),rb=r*((i+1)%2?.33:(i+1)%4?.67:1);
      points.push(0,0,.018,Math.cos(a)*ra,Math.sin(a)*ra,0,Math.cos(b)*rb,Math.sin(b)*rb,0);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(points,3));
    geo.setAttribute("uv",new T.Float32BufferAttribute(new Float32Array(points.length/3*2),2));
    geo.computeVertexNormals();
    part(geo,trim,x,y,z,gilded);
  }

  // Floor joists, front kick panel and thin brass guard rail. Keep the space
  // in front of mittens open and the lap visible from the follow camera.
  box(dark,0,-.594,.14,1.99,.127,1.959,plain,.049);
  box(brass,0,-.557,.14,2.004,.029,1.98,gilded);
  for(let i=0;i<9;i++)box(i%2?0x8f5242:0x763c31,(i-4)*.214,-.523,.14,.21,.026,1.868);
  box(ruby,0,-.305,1.066,1.944,.481,.106,plain,.045);
  box(oxblood,0,-.307,1.126,1.609,.305,.019);
  box(trim,0,-.065,1.073,1.96,.042,.117,gilded);
  box(brass,0,-.48,1.122,1.796,.024,.016,gilded);
  box(white,0,-.128,1.129,1.791,.014,.014);
  function fillet(points:number[][],r:number,color:number,layer:number){
    const curve=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)));
    part(new T.TubeGeometry(curve,20,r,6),color,0,0,0,layer);
  }
  fillet([[-.93,.176,1.068],[-.62,.156,1.068],[-.39,-.003,1.068],[0,-.028,1.068],
          [.39,-.003,1.068],[.62,.156,1.068],[.93,.176,1.068]],.026,brass,gilded);
  for(const x of [-.78,-.60,.60,.78])box(brass,x,.051,1.065,.027,.205,.034,gilded);
  for(const x of [-.663,-.395,0,.395,.663])star(x,-.301,1.143,x===0?.142:.081);
  for(const x of [-.878,.878])for(const y of [-.413,-.206])stud(trim,x,y,1.116,.023);
  // Cushion, upholstery seams and setback for the reindeer's tail.
  box(dark,0,-.316,-.216,1.476,.402,.641);
  box(brass,0,-.177,-.219,1.523,.034,.678,gilded);
  box(spruce,0,-.076,-.221,1.559,.152,.787,plain,.066);
  box(0x3b7162,0,-.087,.172,1.474,.017,.008);
  box(oxblood,0,.31,-.696,1.671,.934,.153,plain,.073);
  box(spruce,0,.375,-.618,1.565,.723,.145,plain,.067);
  for(const x of [-.577,-.29,0,.29,.577])for(const y of [.233,.528])stud(brass,x,y,-.544,.021);
  for(const side of [-1,1]){
    box(oxblood,.915*side,-.291,.14,.078,.47,1.873);
    box(brass,.948*side,-.074,.14,.044,.051,1.879,gilded);
    box(brass,.927*side,.216,.14,.036,.042,1.86,gilded);
    box(ruby,.804*side,.065,-.215,.136,.38,.846,plain,.058);
    box(brass,.804*side,.244,-.215,.149,.056,.853,gilded);
    for(const z of [-.739,1.039]){
      const x=side*.909;
      box(oxblood,x,.522,z,.099,2.095,.102);
      box(brass,x-side*.037,.756,z+.039,.026,1.615,.027,gilded);
      for(const y of [.167,1.386])box(trim,x,y,z,.126,.066,.124,gilded);
      box(trim,x,1.474,z,.165,.112,.167,gilded);
    }
    box(oxblood,side*.52,1.5,1.044,.82,.089,.084);
    // Gilded scrolls echo the arch around the snowy market entrance.
    fillet([[side*.898,1.146,1.081],[side*.824,1.326,1.081],
            [side*.652,1.431,1.081],[side*.391,1.486,1.081]],.017,brass,gilded);
    star(side*.794,1.413,1.086,.076);
    star(side*.758,1.333,1.082,.044);
    part(new T.BoxGeometry(.471,.041,.049).rotateZ(-side*.76),brass,side*.746,1.352,1.042,gilded);
  }
  // A shallow bell roof with striped, folded panels and a band of warm lamps.
  box(oxblood,0,1.584,.14,2.034,.094,2.026);
  box(trim,0,1.611,.14,2.056,.032,2.048,gilded);
  for(let i=0;i<13;i++){
    const x=(i-6)*.154;
    box(i%2 ? white : ruby,x,1.534,1.115,.154,.071,.049);
    stud(0xffd886,x,1.551,1.152,.026,lit);
    stud(0xffda85,x,1.566,-.884,.026,lit);
  }
  const roof=new T.CylinderGeometry(.413,1.413,.149,4,1,false,Math.PI/4);
  part(roof,ruby,0,1.691,.14);
  box(brass,0,1.772,.14,.604,.04,.605,gilded);
  box(dark,0,1.806,.14,.304,.08,.376);
  part(new T.CylinderGeometry(.087,.087,3.29,10).rotateX(Math.PI/2),dark,0,suspension,-1.23);
  part(new T.CylinderGeometry(.092,.092,.104,12).rotateX(Math.PI/2),brass,0,suspension,.435);
  return bins.map(parts=>{
    const combined=mergeGeometries(parts)!;
    for(const geo of parts)geo.dispose();
    return combined;
  });
}

export function installGondolas(wheel:T.Group,hub:number,radius:number) {
  const finish=[
    new T.MeshStandardMaterial({vertexColors:true,roughness:.59}),
    new T.MeshStandardMaterial({vertexColors:true,roughness:.29,metalness:.42}),
    new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),
  ];
  const parts=coachGeometry().map((geo,i)=>new T.InstancedMesh(geo,finish[i],CABIN_COUNT));
  const lamps=new T.InstancedMesh(new T.SphereGeometry(.061,10,6).translate(0,-.298,1.164),
    new T.MeshBasicMaterial({toneMapped:false}),CABIN_COUNT);
  parts.push(lamps);
  for(const mesh of parts) {
    mesh.name="Gondola";
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.boundingSphere=new T.Sphere(new T.Vector3(0,hub,0),radius+3.96);
    wheel.add(mesh);
  }
  const seats=Array.from({length:CABIN_COUNT},()=>new T.Vector3());
  const placement=new T.Matrix4();
  const available=new T.Color(0xffd87d),occupied=new T.Color(0x70ffd6);
  let previousMask=-1,previousAngle=NaN;
  function update(angle:number,passengers:number[]){
    if(angle!==previousAngle){
      previousAngle=angle;
      for(let i=0;i<CABIN_COUNT;i++){
        const phase=angle+i*Math.PI*2/CABIN_COUNT;
        const seat=seats[i];
        seat.set(Math.sin(phase)*radius,hub-Math.cos(phase)*radius-suspension,cabinDepth);
        // The cabins hang freely on the rotating axles. Translation only
        // keeps the cushion normal pointing up throughout the whole ride.
        placement.makeTranslation(seat.x,seat.y,seat.z);
        for(const mesh of parts)mesh.setMatrixAt(i,placement);
      }
      for(const mesh of parts)mesh.instanceMatrix.needsUpdate=true;
    }
    const mask=passengers.reduce((bits,i)=>bits|(1<<i),0);
    if(mask!==previousMask){
      previousMask=mask;
      for(let i=0;i<CABIN_COUNT;i++)lamps.setColorAt(i,mask&(1<<i)?occupied:available);
      lamps.instanceColor!.needsUpdate=true;
    }
  }
  update(0,[]);
  function passenger(seat:number,target:T.Vector3){
    target.copy(seats[seat]);
    target.z+=sittingPoint;
    return wheel.localToWorld(target);
  }
  return {update,passenger};
}
