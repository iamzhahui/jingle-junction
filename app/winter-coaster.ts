import * as T from "three";
import { COASTER_BOARD } from "./market-landmarks";
import { seatAvatar } from "./market-avatar";

export { COASTER_BOARD };
const V = T.Vector3, Q = T.Quaternion;
const up = new V(0,1,0);
const tau = Math.PI*2;
const stationX=COASTER_BOARD.x-1.15, stationZ=COASTER_BOARD.z-2.43;
const cruise = .83;
const burgundy=0x8c1530,red=0xc22736,brass=0xe6aa45,wood=0x6d3424,oak=0xbc7842;
const steel=0x153f53,iron=0x122739,ice=0x93e5ff,ivory=0xffedc2,amber=0xffb436;
const seatLevel=.785;

type Knot = { point:T.Vector3; rotation:T.Quaternion; at:number; speed:number; time:number };

// Noninterpolating, periodic cubic B-spline. Both derivatives are continuous
// at the station join and at the transition from the chain lift to free fall.
function route() {
  const knots = [
    [stationX-.89,cruise,stationZ],[stationX-1.94,cruise,stationZ],[-13.78,.98,-14.55],
    [-15.9,2.95,-14.58],[-19.5,6.85,-14.62],[-23.5,10.52,-15.12],
    [-28.6,15.2,-16.42],[-32.8,19.1,-18.71],[-36.84,22.56,-21.24],
    [-40.12,23.77,-24.8],[-43.25,23.43,-27.35],[-46.6,21.44,-30.14],
    [-50.94,12.86,-31.94],[-56.46,5.66,-31.54],[-61.68,2.87,-32.14],
    [-67.72,2.94,-35.98],[-71.07,4.09,-42.62],[-70.81,8.7,-51.6],
    [-66.38,15.84,-59.89],[-60.6,18.41,-65.96],[-52.01,15.65,-68.92],
    [-43.19,7.76,-66.35],[-35.8,3.47,-60.75],[-32.52,4.45,-52.01],
    [-35.91,9.04,-44.47],[-42,10.87,-40.22],[-50.8,13.48,-41.65],
    [-56.82,14.8,-48.84],[-55.37,11.6,-55.57],[-49.28,7.17,-60.21],
    [-40.8,8.56,-59.47],[-34.15,13.66,-55.51],[-25.27,15.6,-54.42],
    [-20.71,12.31,-60.83],[-13.77,4.91,-62.58],[-7.36,3.65,-59.59],
    [-5.7,6.23,-54.37],[-7.36,11.5,-49.53],[-12.6,15.74,-44.37],
    [-15.31,15.22,-38.82],[-15.3,11.46,-33.85],[-12.19,9.4,-27.73],
    [-9.81,7.32,-23.75],[-8.64,4.08,-19.87],[-7.76,1.52,-17.45],
    [-7.85,.86,-15.57],[-8.58,cruise,-14.71],[-9.48,cruise,stationZ],
    [stationX,cruise,stationZ],
  ].map(p=>new V(...p));
  const count=knots.length,n=count*24;
  const samples:Knot[]=[];
  let lift=0;
  for(let i=0;i<=n;i++) {
    const k=Math.floor(i/24),u=i/24-k;
    const point=knots[(k+count-1)%count].clone().multiplyScalar((1-u)**3/6)
      .addScaledVector(knots[k%count],(4-6*u*u+3*u**3)/6)
      .addScaledVector(knots[(k+1)%count],(1+3*u+3*u*u-3*u**3)/6)
      .addScaledVector(knots[(k+2)%count],u**3/6);
    const at=i?samples[i-1].at+point.distanceTo(samples[i-1].point):0;
    samples.push({point,at,rotation:new Q(),speed:0,time:0});
    if(point.y>samples[lift].point.y)lift=i;
  }
  const length=samples[n].at;
  const pos=(k:number)=>samples[(k+n)%n].point;
  const tangent=(k:number)=>pos(k+1).clone().sub(pos(k-1)).normalize();
  const bends:number[]=[];
  // Limit lift speed, gravitational speed and lateral acceleration, then
  // propagate the braking envelope backwards from the station.
  for(let i=0;i<=n;i++){
    const s=samples[i];
    const dir=tangent(i);
    const bend=tangent(i+3).sub(tangent(i-3)).dot(up.clone().cross(dir).normalize())/
      Math.max(.0001,pos(i+3).distanceTo(pos(i-3)));
    bends.push(bend);
    const gravity=Math.sqrt(5.5**2 + 19.62*Math.max(0,samples[lift].point.y-s.point.y));
    const stationLimit=2.92+.75*Math.max(0,length-s.at-4.6);
    s.speed=Math.min(i<=lift?5.5:gravity,stationLimit,20.6,Math.sqrt(20/Math.max(.001,Math.abs(bend))));
  }
  samples[0].speed=samples[n].speed=0;
  for(let i=n-1;i>0;i--){
    const s=samples[i],next=samples[i+1];
    s.speed=Math.min(s.speed,Math.sqrt(next.speed**2 + 10.8*(next.at-s.at)));
  }
  for(let i=0;i<=n;i++){
    const s=samples[i];
    if(i){
      const p=samples[i-1],ds=s.at-p.at;
      s.speed=Math.min(s.speed,Math.sqrt(p.speed**2+ds*15.5),Math.sqrt(s.at*6.7));
      s.time=p.time+(2*ds)/(s.speed+p.speed);
    }
    bends[i]=T.MathUtils.clamp(Math.atan(bends[i]*s.speed*s.speed/10.5),-1.01,1.01)
      * T.MathUtils.smoothstep(Math.min(s.at,length-s.at),3.3,8.5);
  }
  for(let i=0;i<=n;i++){
    let bank=0;
    for(let j=-12;j<=12;j++)bank+=bends[(i+n+j)%n]*(13-Math.abs(j))/169;
    const dir=tangent(i);
    const side=up.clone().cross(dir).normalize().applyAxisAngle(dir,-bank);
    samples[i].rotation.setFromRotationMatrix(new T.Matrix4().makeBasis(side,dir.clone().cross(side),dir));
  }
  function lookup(value:number,field:"time"|"at"){
    let lo=0,hi=n;
    while(hi-lo>1){
      const mid=(lo+hi)>>1;
      if(samples[mid][field]>value)hi=mid;
      else lo=mid;
    }
    return lo;
  }
  const duration=samples[n].time;
  function speedAt(seconds:number) {
    const t=T.MathUtils.clamp(seconds,0,duration);
    const i=lookup(t,"time"),s=samples[i],e=samples[i+1];
    return T.MathUtils.lerp(s.speed,e.speed,(t-s.time)/(e.time-s.time));
  }
  function travel(seconds:number) {
    const t=T.MathUtils.clamp(seconds,0,duration);
    const i=lookup(t,"time"),s=samples[i],e=samples[i+1];
    const dt=t-s.time;
    return s.at+s.speed*dt+.5*(e.speed-s.speed)*dt*dt/(e.time-s.time);
  }
  function frame(distance:number,point=new V(),rotation=new Q()) {
    const d=(distance%length+length)%length;
    const i=lookup(d,"at"),a=samples[i],b=samples[i+1],f=(d-a.at)/(b.at-a.at);
    point.lerpVectors(a.point,b.point,f);
    rotation.slerpQuaternions(a.rotation,b.rotation,f);
    return {point,rotation};
  }
  return {length,duration,travel,frame,speedAt};
}

type Route=ReturnType<typeof route>;

// Each primitive and surface type is submitted just once, even for the
// sleepers, truss members and individual bulbs around the entire track.
function workshop(root:T.Group) {
  const shapes={
    box:new T.BoxGeometry(),beam:new T.CylinderGeometry(.5,.5,1,8),
    bead:new T.SphereGeometry(.5,7,5),cone:new T.ConeGeometry(.5,1,8),
  };
  type Shape=keyof typeof shapes;
  const paint=new T.MeshStandardMaterial({roughness:.45,metalness:.22});
  const light=new T.MeshBasicMaterial({toneMapped:false});
  const batches=new Map<string,{shape:Shape;glow:boolean; transforms:T.Matrix4[]; tints:number[]}>();
  const quat=new Q(),delta=new V();
  function part(shape:Shape,p:T.Vector3,q:T.Quaternion,w:number,h:number,d:number,c:number,glow=false) {
    const key=shape+glow;
    if(!batches.has(key))batches.set(key,{shape,glow,transforms:[],tints:[]});
    const batch=batches.get(key)!;
    batch.transforms.push(new T.Matrix4().compose(p,q,new V(w,h,d)));
    batch.tints.push(c);
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,c:number,glow=false){
    part("box",new V(x,y,z),quat.identity(),w,h,d,c,glow);
  }
  function beam(a:T.Vector3,b:T.Vector3,r:number,c:number,glow=false) {
    delta.subVectors(b,a);
    const len=delta.length();
    part("beam",a.clone().lerp(b,.5),quat.setFromUnitVectors(up,delta.normalize()),r*2,len,r*2,c,glow);
  }
  function orb(p:T.Vector3,r:number,c:number) {
    part("bead",p,quat.identity(),r*2,r*2,r*2,c,true);
  }
  function bake(){
    for(const {shape,transforms,tints,glow} of batches.values()) {
      const mesh=new T.InstancedMesh(shapes[shape],glow?light:paint,transforms.length);
      transforms.forEach((m,i)=>{
        mesh.setMatrixAt(i,m);
        mesh.setColorAt(i,new T.Color(tints[i]));
      });
      mesh.computeBoundingSphere();
      root.add(mesh);
    }
    for(const [k,v] of Object.entries(shapes))if(!batches.has(k+"true")&&!batches.has(k+"false"))v.dispose();
  }
  return {part,box,beam,orb,bake};
}
type Builder=ReturnType<typeof workshop>;

function buildRails(root:T.Group,b:Builder,track:Route,blocks:number[][]) {
  const rows=Math.ceil(track.length/.355);
  const frames=Array.from({length:rows+1},(_,i)=>track.frame(track.length*i/rows));
  const anchor=(index:number,x:number,y:number)=>{
    const f=frames[index];
    return new V(x,y,0).applyQuaternion(f.rotation).add(f.point);
  };
  function rail(x:number,y:number,r:number,color:number,lit=false) {
    const positions:number[]=[],normals:number[]=[],indices:number[]=[];
    for(let i=0;i<=rows;i++){
      const center=anchor(i,x,y);
      for(let j=0;j<7;j++){
        const u=tau*j/7;
        const normal=new V(Math.cos(u),Math.sin(u),0).applyQuaternion(frames[i].rotation);
        positions.push(...center.clone().addScaledVector(normal,r).toArray());
        normals.push(...normal.toArray());
        if(i<rows){
          const a=i*7+j,c=i*7+(j+1)%7;
          indices.push(a,c,c+7,a,c+7,a+7);
        }
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(positions,3));
    g.setAttribute("normal",new T.Float32BufferAttribute(normals,3));
    g.setIndex(indices);
    const material=lit ? new T.MeshBasicMaterial({color,toneMapped:false})
      : new T.MeshStandardMaterial({color,metalness:.37,roughness:.36});
    root.add(new T.Mesh(g,material));
  }
  rail(0,-.33,.12,steel);
  for(const side of [-1,1]){
    rail(side*.564,0,.073,brass);
    rail(side*.716,-.144,.039,ice,true);
  }
  const points:number[]=[],phase:number[]=[];
  for(let i=0;i<rows;i+=2) {
    b.part("box",anchor(i,0,-.125),frames[i].rotation,1.46,.103,.139,burgundy);
    for(const side of [-1,1]){
      if(i%4===0)b.beam(anchor(i,0,-.33),anchor(i,side*.57,-.125),.042,steel);
      points.push(...anchor(i,side*.722,-.126).toArray());
      phase.push(i/rows);
    }
  }
  // Animated bulbs share one draw, including the light wave trailing the train.
  const bulbs=new T.BufferGeometry();
  bulbs.setAttribute("position",new T.Float32BufferAttribute(points,3));
  bulbs.setAttribute("phase",new T.Float32BufferAttribute(phase,1));
  const progress={value:0};
  const glow=new T.ShaderMaterial({
    uniforms:{progress},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute float phase;
      uniform float progress;
      varying float flare;
      void main(){
        vec4 eye=modelViewMatrix*vec4(position,1.);
        float delta=fract(progress-phase+1.);
        flare=.25+.7*pow(.5+.5*sin(289.0265*(phase-progress)),6.)+.96*exp(-delta*36.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp((95.+185.*flare)/max(1.,-eye.z),2.,52.);
      }`,
    fragmentShader:`
      varying float flare;
      void main(){
        float d=distance(gl_PointCoord,vec2(.5));
        gl_FragColor=vec4(mix(vec3(.13,.72,1.),vec3(1.,.58,.13),min(1.,flare)),flare*(exp(-18.*d*d)*.65+exp(-105.*d*d)));
      }`,
  });
  const lights=new T.Points(bulbs,glow);
  lights.renderOrder=2;
  root.add(lights);

  // Supports are placed at surveyed clearings. The long span at 220 m
  // bridges the lower track and must not have a pier underneath it.
  const piers=[3.8,10,15,21,30,38.1,47,55,62,69,76,83,90,97,104,111,118,125,132,
    139,146,153,160,167,174,181,188,195,202,209,214,226,232,239,246,253,260,267,273,280,286,293,299,304.4,307.2];
  for(const arc of piers){
    const {point,rotation}=track.frame(arc);
    const top=new V(0,-.335,0).applyQuaternion(rotation).add(point);
    const foot=new V(top.x,.07,top.z);
    const high=top.y>8;
    const r=high?.22:.15;
    b.beam(foot,top,r,steel);
    b.box(foot.x,.16,foot.z,.72,.34,.72,iron);
    b.box(foot.x,.335,foot.z,.628,.065,.628,brass);
    if(foot.x>=-44 && foot.z>=-43)blocks.push([foot.x,foot.z,.36,.36]);
    const shoulders=new V(1,0,0).applyQuaternion(rotation);
    for(const side of [-1,1]){
      const out=top.clone().addScaledVector(shoulders,.535*side);
      out.y+=.211;
      b.beam(top.clone().addScaledVector(up,-Math.min(top.y*.72,1.17)),out,.084,steel);
    }
    if(high) {
      for(let y=1.54;y<top.y-1;y+=3.2) {
        b.box(foot.x,y,foot.z,.476,.14,.476,brass);
        b.box(foot.x,y+.088,foot.z,.466,.044,.466,amber,true);
      }
    }
  }
  blocks.push([stationX,stationZ,2.725,1.35],[stationX+.74,stationZ+1.595,.832,.255],[-14.54,-14.56,1.21,.761],
    [-8.14,-17.08,.85,1.73],[-8.42,-18.93,.84,.65]);
  // Portal arches alternate with the track lights in the glacier valley.
  for(const d of [68,71,74,77,80,83,139,143,147,151,155,159,196,201,206,246,250,254,258]) {
    const {point,rotation}=track.frame(d);
    const anchor=(x:number,y:number)=>new V(x,y,0).applyQuaternion(rotation).add(point);
    const polygon=[[-1.61,-.22],[-1.76,1.88],[-1.38,2.81],[0,3.42],[1.38,2.81],[1.76,1.88],[1.61,-.22]];
    for(let j=1;j<polygon.length;j++){
      const a=polygon[j-1],c=polygon[j];
      const p=anchor(a[0],a[1]),q=anchor(c[0],c[1]);
      b.beam(p,q,.095,steel);
      b.beam(p.clone().lerp(point,.034),q.clone().lerp(point,.034),.043,ice,true);
      if(j<polygon.length-1)b.orb(q,.127,j===3?amber:ivory);
    }
    b.beam(anchor(-1.61,-.24),anchor(1.61,-.24),.09,steel);
  }
  return progress;
}

function station(root:T.Group,b:Builder) {
  const x=stationX,z=stationZ;
  b.box(x,.219,z,5.45,.48,2.70,steel);
  for(const side of [-1,1]) {
    b.box(x,.634,z+side*1.062,5.46,.32,.586,wood);
    b.box(x,.755,z+side*1.322,5.44,.049,.09,brass);
    for(let j=0;j<21;j++){
      b.box(x+(j-10)*.26,.812,z+side*1.065,.25,.041,.583,j%2?oak:wood);
      if(side===1)b.orb(new V(x+(j-10)*.26,.611,z+1.361),.036,ivory);
    }
  }
  for(let j=0;j<4;j++){
    const d=z+1.756-.162*j;
    b.box(x+.74,.099+.099*j,d,1.648,.198*(1+j),.187,oak);
    b.box(x+.74,.197+.198*j,d,1.664,.028,.192,brass);
  }
  for(const side of [-1,1]){
    const xx=x+(side>0?.81:-2.48);
    b.box(xx,1.921,z-1.12,.212,3.62,.225,steel);
    for(const y of [1.1,2.8,3.55])b.box(xx,y,z-1.12,.298,.121,.232,brass);
    b.part("cone",new V(x+side*2.43,4.57,z-1.12),new Q(),.612,.659,.61,side>0?red:burgundy);
    b.orb(new V(x+side*2.43,4.92,z-1.12),.094,amber);
    b.beam(new V(xx,2.635,z-1.12),new V(xx-side*.85,3.385,z-1.12),.066,brass);
    b.box(x+side*2.48,.953,z+1.19,.214,1.705,.212,steel);
    b.box(x+side*2.48,1.72,z+1.19,.306,.089,.306,brass);
    b.orb(new V(x+side*2.48,1.928,z+1.19),.164,ivory);
  }
  b.box(x,4.226,z-1.12,5.202,.138,.386,brass);
  b.box(x,4.265,z-1.11,5.208,.105,.41,0xdbf5ff);
  b.box(x,3.787,z-1.12,4.824,.918,.237,burgundy);
  for(let j=0;j<21;j++)for(const y of [3.361,4.192])b.orb(new V(x+(j-10)*.22,y,z-.972),.035,amber);
  const canvas=document.createElement("canvas");
  canvas.width=1024;canvas.height=180;
  const ctx=canvas.getContext("2d")!;
  ctx.fillStyle="#0c3f49";ctx.fillRect(0,0,1024,180);
  ctx.textAlign="center";ctx.fillStyle="#fff3cd";
  ctx.font='bold 95px "PingFang SC",sans-serif';ctx.fillText("冰 峰 飞 车",512,106);
  ctx.font='bold 32px Georgia,serif';ctx.fillText("G L A C I E R    E X P R E S S",512,155);
  ctx.fillStyle="#f4c263";ctx.font="86px serif";ctx.fillText("✦",120,120);ctx.fillText("✦",904,120);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const sign=new T.Mesh(new T.PlaneGeometry(4.556,.801),new T.MeshBasicMaterial({map,toneMapped:false}));
  sign.position.set(x,3.777,z-.995);root.add(sign);
}



function glacier(root:T.Group,b:Builder) {
  let seed=347;
  const random=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  // Continue the original snow mesh beyond its hard western and northern
  // edges so both the bird's-eye camera and the first drop see rolling snow.
  const snow=new T.PlaneGeometry(348,348,126,126).rotateX(-Math.PI/2);
  const attr=snow.attributes.position,shade:number[]=[];
  const drift=new T.Color(0x9fa8cd),bright=new T.Color(0xd5d5e3);
  for(let i=0;i<attr.count;i++){
    const x=attr.getX(i),z=attr.getZ(i);
    const base=.51+.29*Math.sin(x*.23+z*.35)*Math.cos(z*.39)+.11*Math.sin(x*.7-z*.57);
    const edge=T.MathUtils.smoothstep(Math.max(Math.abs(x),Math.abs(z)),78,112);
    const valley=T.MathUtils.smoothstep(-x,30,51)*T.MathUtils.smoothstep(-z,23,46);
    const ripple=.5+.22*Math.sin(x*.74+z*.57)+.27*Math.cos(z*.61-x*.44);
    const ridge=6+3.1*Math.sin(x*.117+z*.073)+1.92*Math.cos(z*.143-x*.213)+.76*ripple;
    const y=-.108+edge*ridge+valley*(.015+.174*ripple);
    attr.setY(i,y);
    const tint=drift.clone().lerp(bright,base).multiplyScalar(1-.31*valley*(1-ripple));
    tint.lerp(new T.Color(0x526683),edge*.74);
    shade.push(...tint.toArray());
  }
  snow.setAttribute("color",new T.Float32BufferAttribute(shade,3));
  snow.computeVertexNormals();
  root.add(new T.Mesh(snow,new T.MeshStandardMaterial({vertexColors:true,roughness:.94})));

  const vertices:number[]=[],colors:number[]=[];
  const frost=new T.Color(0xd2eeff),shadow=new T.Color(0x224d70),stone=new T.Color(0x376880);
  function peak(x:number,z:number,radius:number,h:number,lean:number) {
    const rows:T.Vector3[][]=[],n=26;
    const cuts=Array.from({length:n},()=>random()*.36+.64);
    for(let j=0;j<=12;j++){
      const ring:T.Vector3[]=[];
      const height=j/12;
      for(let i=0;i<n;i++){
        const a=tau*i/n+.13*height;
        const r=cuts[i]*radius*(1-height)**.79*(.86+random()*.21);
        ring.push(new V(x+height*lean+Math.cos(a)*r,h*height-.16+.053*h*(1-height)*(random()-.5),z+Math.sin(a)*r));
      }
      rows.push(ring);
    }
    const normal=new V(),edge=new V();
    function face(a:T.Vector3,c:T.Vector3,d:T.Vector3) {
      normal.crossVectors(edge.subVectors(c,a),new V().subVectors(d,a)).normalize();
      const exposure=T.MathUtils.clamp(.59+.37*normal.y+.18*normal.z-.21*normal.x,.25,1.10);
      for(const p of [a,c,d]){
        const col=shadow.clone().lerp(stone,random());
        col.lerp(frost,T.MathUtils.smoothstep(p.y/h+.48*normal.y+.06*random(),.44,.73));
        vertices.push(...p.toArray());
        colors.push(...col.multiplyScalar(exposure).toArray());
      }
    }
    for(let j=0;j<12;j++)for(let i=0;i<n;i++) {
      const k=(i+1)%n,r=rows[j],s=rows[j+1];
      face(r[i],s[i],r[k]);
      if(j!==11)face(s[i],s[k],r[k]);
    }
  }
  peak(-44,-50,8.42,24.5,-1.1);
  peak(-48.2,-51,6.02,17.88,-1.9);
  peak(-41.6,-48.2,5.74,14.83,1.76);
  peak(-61.5,-51,4.25,13.88,-.92);
  peak(-77.8,-44,6.71,15.67,-.647);
  peak(-33.4,-75.6,11,17.92,1.67);
  peak(-52.62,-77.01,8.8,26,-.6);
  peak(-19.5,-72.54,9.6,16,1.2);
  const mountain=new T.BufferGeometry();
  mountain.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  mountain.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  mountain.computeVertexNormals();
  root.add(new T.Mesh(mountain,new T.MeshStandardMaterial({vertexColors:true,roughness:.72})));
  // Frosted spires and snow-laden trees beneath the upper helix.
  const rotation=new Q();
  for(let i=0;i<68;i++){
    const a=i*2.4,r=4+3.5*random(),h=1.7+random()*5.9;
    const x=-44+r*Math.cos(a),z=-50+r*Math.sin(a);
    rotation.setFromEuler(new T.Euler(.27*Math.sin(a),a,-.37*Math.cos(a)));
    b.part("cone",new V(x,h*.44,z),rotation,.77,h,.86,i%4===0?ice:0x57b4d8,i%9===0);
  }
  for(let i=0;i<158;i++){
    const a=i*2.39996, r=8+14*random();
    const x=-51+Math.cos(a)*r*1.23,z=-49+Math.sin(a)*r;
    const h=1.15+random()*1.25;
    b.beam(new V(x,0,z),new V(x,h*.39,z),.076,wood);
    for(let k=0;k<3;k++){
      const w=h*(.52-k*.091),y=h*(.39+.186*k);
      b.part("cone",new V(x,y,z),rotation.identity(),w,h*.487,w,0x143e45);
      b.part("cone",new V(x,y+.05*h,z),rotation,w*.816,h*.431,w*.816,0xe5f3ff);
    }
  }
}

function trainCar(root:T.Group,engine:boolean) {
  const car=new T.Group();root.add(car);
  const b=workshop(car);
  const coat=engine?red:steel;
  b.box(0,.245,0,1.414,.178,1.91,iron);
  b.box(0,.342,0,1.448,.082,1.963,brass);
  b.box(0,.447,0,1.413,.164,1.93,coat);
  b.box(0,.544,0,1.434,.039,1.932,oak);
  for(const side of [-1,1])b.box(.715*side,.544,0,.04,.039,1.93,ice,true);
  for(const side of [-1,1]){
    for(const z of [-.583,.583]){
      const x=.562*side;
      b.beam(new V(x-.115,.18,z),new V(x+.115,.18,z),.125,iron);
      b.beam(new V(x-.085,-.162,z),new V(x+.085,-.162,z),.098,steel);
      b.box(x+side*.116,.064,z,.067,.439,.196,brass);
    }
    b.box(.675*side,.675,0,.079,.38,1.879,coat);
    b.box(.676*side,.876,0,.10,.039,1.93,brass);
    b.box(.701*side,.704,0,.041,.104,1.785,burgundy);
    for(let i=0;i<7;i++)b.orb(new V(.727*side,.69,-.787+i*.26),.031,amber);
  }
  b.box(0,.66,.907,1.374,.478,.145,coat);
  b.box(0,.818,.972,1.411,.039,.076,brass);
  b.box(0,.906,.909,1.389,.036,.101,brass);
  for(const s of [-1,1]){
    b.beam(new V(.457*s,.71,.954),new V(.457*s,.71,1.035),.125,brass);
    b.orb(new V(.457*s,.71,1.045),.081,ivory);
    b.beam(new V(.39*s,.576,1),new V(0,.72,1),.019,brass);
  }
  for(let i=0;i<4;i++) {
    const d=new V(Math.cos(i*Math.PI/4),Math.sin(i*Math.PI/4),0).multiplyScalar(i%2?.097:.145);
    const center=new V(0,.755,1.011);
    b.beam(center.clone().sub(d),center.add(d),.017,ivory,true);
  }
  if(engine) {
    b.box(0,.632,-.312,1.071,.256,.633,iron);
    b.box(0,seatLevel-.058,-.29,1.168,.116,.701,0x2e6769);
    b.box(0,.926,-.715,1.248,.672,.137,burgundy);
    b.box(0,1.246,-.721,1.26,.044,.164,brass);
    b.box(0,.924,-.79,1.153,.485,.036,steel);
    for(const side of [-1,1]) {
      b.box(.511*side,.926,-.814,.027,.409,.03,brass);
      for(const height of [.72,1.135])b.box(.26*side,height,-.811,.51,.027,.027,brass);
    }
    for(let i=0;i<4;i++){
      const p=new V(0,.934,-.84);
      const v=new V(Math.cos(i*Math.PI/4),Math.sin(i*Math.PI/4),0).multiplyScalar(i%2?.114:.177);
      b.beam(p.clone().sub(v),p.add(v),.015,amber,true);
    }
    b.box(0,.996,-.628,1.124,.472,.088,0x215452);
    for(const side of [-1,1]){
      b.beam(new V(side*.584,.693,.054),new V(side*.584,1.078,.623),.034,brass);
      b.beam(new V(side*.588,.76,-.475),new V(side*.588,.902,.024),.047,iron);
    }
    b.beam(new V(-.58,1.078,.623),new V(.58,1.078,.623),.041,iron);
    b.beam(new V(-.515,1.08,.623),new V(.515,1.08,.623),.052,0x722522);
  } else {
    b.box(0,.728,-.881,1.321,.42,.127,steel);
    for(const [x,z,size,c] of [[-.233,-.34,.61,red],[.304,-.387,.42,0x337359],
      [-.311,.345,.44,0x218781],[.237,.247,.512,burgundy],[.026,-.188,.379,oak]]){
      const y=.533+size*.5+(c===oak?.59:0);
      b.box(x,y,z,size,size,size,c);
      b.box(x,y,z,.069,size+.023,size+.021,brass);
      b.box(x,y,z,size+.024,size+.024,.061,brass);
      b.orb(new V(x,y+.5*size+.024,z),.063,ivory);
    }
  }
  b.bake();
  return car;
}

export function createWinterCoaster(scene:T.Scene) {
  const root=new T.Group();
  root.name="Glacier Express";
  scene.add(root);
  const blocks:number[][]=[];
  const track=route();
  const structure=workshop(root);
  const signal=buildRails(root,structure,track,blocks);
  station(root,structure);
  glacier(root,structure);
  structure.bake();
  const engine=trainCar(root,true),tender=trainCar(root,false);
  const link=new T.Mesh(new T.CylinderGeometry(.065,.065,1,8),new T.MeshStandardMaterial({color:steel}));
  root.add(link);
  const a=new V(),b=new V(),look=new V(),eye=new V(),axis=new V();
  const bank=new Q(),lens=new Q(),pivot=new V();
  let firstPerson=false;
  function arrange(distance:number){
    track.frame(distance,engine.position,engine.quaternion);
    track.frame(distance-2.41,tender.position,tender.quaternion);
    a.set(0,.249,-.815).applyQuaternion(engine.quaternion).add(engine.position);
    b.set(0,.249,.815).applyQuaternion(tender.quaternion).add(tender.position);
    link.position.lerpVectors(a,b,.5);
    link.scale.y=a.distanceTo(b);
    link.quaternion.setFromUnitVectors(up,a.sub(b).normalize());
  }
  arrange(0);

  let moving=false;
  function tick(seconds:number,elapsed:number|null,passenger:T.Group,camera:T.PerspectiveCamera,view:number) {
    if(elapsed===null) {
      if(moving){
        arrange(0);
        moving=false;
        if(firstPerson)passenger.visible=true;
        firstPerson=false;
        camera.up.copy(up);
      }
      signal.value=(seconds*.035)%1;
      return;
    }
    moving=true;
    const distance=track.travel(elapsed);
    signal.value=distance/track.length;
    arrange(distance);
    const kind=passenger.userData.avatarMotion.id;
    const size=kind==="reindeer"?.767:kind==="snowman"?.742:.846;
    passenger.scale.setScalar(size);
    seatAvatar(passenger,0,"wheel");
    // Rotate the seat-to-hip vector together with the vehicle, not about world Y.
    passenger.position.set(0,seatLevel+passenger.position.y,-.011)
      .applyQuaternion(engine.quaternion).add(engine.position);
    passenger.quaternion.copy(engine.quaternion);
    firstPerson=view===1;
    passenger.visible=!firstPerson;
    camera.up.copy(up);
    if(view===2) {
      const arc=.31*Math.sin(elapsed*.225);
      const range=Math.max(84,Math.min(131,71/camera.aspect));
      look.set(-36,7,-41).lerp(engine.position,.106);
      eye.set(Math.sin(arc)*.74,.69,Math.cos(arc)*.74).normalize().multiplyScalar(range).add(look);
    }else if(view===1) {
      const eyeHeight=kind==="snowman"?1.08:kind==="reindeer"?.58:kind==="gingerbread"?.71:.792;
      eye.set(0,eyeHeight+seatLevel,kind==="reindeer"?.47:.21)
        .applyQuaternion(engine.quaternion).add(engine.position);
      track.frame(distance+2.46,pivot,lens);
      look.set(0,eyeHeight+seatLevel-.13,.116).applyQuaternion(lens).add(pivot);
      camera.up.applyQuaternion(engine.quaternion);
    }else{
      // Reveal the rider at departure. Arc to an over-shoulder angle on the
      // lift and follow the actual track behind the train through the arches.
      const chase=T.MathUtils.smoothstep(elapsed,2.1,6.7);
      const orbit=.41+2.59*chase;
      const brake=T.MathUtils.smoothstep(elapsed,track.duration-4.18,track.duration-1.72);
      const r=T.MathUtils.lerp(Math.max(3.25,Math.min(4.56,2.06/camera.aspect)),2.48,brake);
      track.frame(distance+Math.cos(orbit)*r,pivot,lens);
      eye.set(Math.sin(orbit)*r+.1*brake,1.644+.81*chase-.63*brake,0).applyQuaternion(lens).add(pivot);
      look.set(0,seatLevel+.493+.392*chase-.29*brake,.011+chase*1.10-.87*brake).applyQuaternion(engine.quaternion).add(engine.position);
      bank.copy(engine.quaternion).slerp(lens,.42);
      camera.up.lerp(axis.copy(up).applyQuaternion(bank),.70).normalize();
    }
    camera.position.copy(eye);
    camera.lookAt(look);
    camera.updateMatrixWorld();
  }
  return {duration:track.duration,speedAt:track.speedAt,tick,blocks};
}
