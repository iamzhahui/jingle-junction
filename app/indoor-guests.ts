import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { buildAvatar, disposeAvatar, poseAvatar } from "./market-avatar";
import type { AvatarSkin, CastId } from "./market-avatar-skin";
import type { AvatarId } from "./market-scene";
import type { InteriorId } from "./interior-world";
import { seller } from "./kiosk-life";

type Action = "dine" | "sip" | "book" | "screen" | "pay" | "browse" | "parcel" | "warm";
type Mark = readonly [x:number, z:number, lookX:number, lookZ:number];
type Cue = {act:Action; marks:Mark[]; seat?:number};
const seated = (act:Action,x:number,z:number,yaw:number,seat=.583):Cue => ({
  act,seat,marks:[[x,z,x+Math.sin(yaw),z+Math.cos(yaw)]],
});
const walk = (act:Action,...marks:Mark[]):Cue=>({act,marks});
const pay = (side:number,z=-2.65)=>walk("pay",[side*1.84,z,side*1.17,-3.73]);

// Blocking uses the same unscaled coordinates as furnish(). The centre carpet
// remains open. Each shopper follows their own short route between displays.
function cast(id:InteriorId):Cue[] {
  switch(id) {
    case "restaurant":return [
      seated("dine",-4.91,-1.945,Math.PI/2),
      seated("sip",-2.19,-1.945,-Math.PI/2),
      seated("dine",4.91,-1.945,-Math.PI/2),
      seated("sip",-4.91,2.37,Math.PI/2),
      walk("browse",[2.36,.44,3.4,2.27],[4.69,.68,4,2.27]),
    ];
    case "cocoa":return [
      seated("sip",4.91,1.881,-Math.PI/2),
      seated("dine",2.21,1.881,Math.PI/2),
      seated("book",-3.504,.45,0),
      walk("warm",[-3.47,-1.48,-3.6,-2.8]),
      walk("browse",[2.42,-.74,3.4,-2.7],[4.62,-.34,3.87,-2.7]),
    ];
    case "reading":return [
      seated("book",-3.529,.45,0),seated("book",3.529,.45,0),
      seated("sip",3.529,3.04,Math.PI),
      walk("warm",[-4.57,-1.28,-3.69,-2.96],[-2.35,-1.18,-3.53,-2.96]),
      walk("book",[2.58,-1.49,3.2,-2.85],[4.52,-1.25,4.15,-2.88]),
    ];
    case "lodge":return [
      seated("sip",-3.601,-.19,0),seated("dine",-3.601,2.41,Math.PI),
      seated("book",3.566,.45,0),
      walk("warm",[2.6,-1.18,3.62,-2.88],[4.63,-1.11,3.86,-2.95]),
      walk("browse",[-4.68,-1.59,-4.23,-2.81],[-2.27,-1.57,-2.79,-2.9]),
    ];
    case "cinema":
      // Dedicated, unnumbered front row. The 12 bookable chairs stay vacant.
      return [-3.87,-2.42,2.42,3.87].map((x,i)=>
        seated(i===1 || i===3 ? "screen" : "dine",x,-3.69,Math.PI+x*.086,.704));
    case "vintage":return [
      pay(1),
      walk("browse",[-4.58,-1.51,-3.46,-2.74],[-2.54,-1.52,-3.46,-2.74]),
      walk("parcel",[-2.44,.14,-3.69,.53],[-2.38,1.67,-3.74,1.59],[-2.52,3.36,-3.78,2.13]),
      walk("browse",[2.95,-.42,3.38,1.82],[4.86,-.45,4.28,-2.1],[4.98,1.62,3.4,1.82]),
    ];
    case "workshop":return [
      pay(1),walk("parcel",[-4.43,-.79,-3.8,-2.24],[-2.64,-.86,-3.2,-2.24]),
      walk("browse",[3.5,-.84,3.33,-2.21],[4.72,-.83,4.16,-2.27]),
      walk("browse",[-2.41,.75,-3.54,1.32],[-2.34,2.86,-3.52,2.56]),
      walk("parcel",[2.29,2.91,3.14,3.45],[2.36,.85,3.51,1.2]),
    ];
    case "bakery":return [
      walk("pay",[-1.765,-2.64,-1.18,-3.71]),walk("warm",[4.62,-1.42,3.68,-2.8],[2.95,-1.21,3.56,-2.8]),
      walk("parcel",[-2.34,.05,-3.64,.47],[-2.3,1.7,-3.64,1.71],[-2.4,3.47,-3.68,2.46]),
      walk("browse",[2.39,3.44,3.7,2.52],[2.27,1.54,3.63,1.67],[2.35,.02,3.65,.52]),
    ];
    case "toyshop":return [
      pay(-1),walk("browse",[-2.99,-1.62,-3.59,.53],[-4.72,-1.59,-3.49,.49]),
      walk("parcel",[-5.09,2.57,-3.7,3.12],[-4.91,4.13,-3.8,3],[-3.42,4.24,-3.64,3.24]),
      walk("browse",[2.18,-1.65,3.79,-1.72],[2.31,.08,3.52,-1.61],[4.49,.13,4.15,2.16]),
      walk("parcel",[4.47,3.68,4.09,2.13],[2.59,3.62,2.95,2.14]),
    ];
    default:return [];
  }
}

const merchant: Partial<Record<InteriorId,CastId>>={
  restaurant:"walker",vintage:"john",workshop:"elf",bakery:"nora",reading:"mia",toyshop:"santa",cocoa:"nora",lodge:"john",
};

// Composite the pieces of each hand prop into one coloured draw call.
function model(mat:T.Material) {
  const parts:T.BufferGeometry[]=[];
  function paint(g:T.BufferGeometry,tint:number,x:number,y:number,z:number) {
    g.translate(x,y,z);
    const c=new T.Color(tint);
    const a=new Float32Array(g.getAttribute("position").count*3);
    for(let i=0;i<a.length;i+=3){a[i]=c.r;a[i+1]=c.g;a[i+2]=c.b;}
    g.setAttribute("color",new T.BufferAttribute(a,3));
    parts.push(g);
  }
  function box(color:number,x:number,y:number,z:number,w:number,h:number,d:number,angle=0) {
    paint(new T.BoxGeometry(w,h,d).rotateY(angle),color,x,y,z);
  }
  function finish() {
    const geometry=mergeGeometries(parts)!;
    parts.forEach(g=>g.dispose());
    return new T.Mesh(geometry,mat);
  }
  return {paint,box,finish};
}

const ivory=0xffe5b7,gold=0xe9ac43,berry=0xb53041,pine=0x115641;
function prop(act:Action,index:number,mat:T.Material) {
  const {box,paint,finish}=model(mat);
  if(act==="sip"){
    paint(new T.CylinderGeometry(.087,.072,.143,16),index%2 ? berry : pine,0,0,0);
    paint(new T.CylinderGeometry(.077,.077,.006,16),0x431e16,0,.071,0);
    paint(new T.TorusGeometry(.084,.006,5,16).rotateX(Math.PI/2),gold,0,.072,0);
    paint(new T.TorusGeometry(.046,.012,6,12),ivory,.094,0,0);
    box(ivory,0,0,.082,.013,.08,.01);box(ivory,0,0,.082,.064,.013,.01);
  } else if(act==="book") {
    for(const s of [-1,1]) {
      const a=-s*.32;
      box(index%2 ? pine : berry,s*.109,0,-.034,.24,.301,.026,a);
      box(ivory,s*.115,0,-.059,.216,.268,.028,a);
      for(let j=0;j<6;j++)box(0x855039,s*.121,.081-.03*j,-.072,.15,.007,.007,a);
    }
    box(gold,0,0,-.084,.013,.31,.012);
  } else if(act==="parcel"){
    box(index%2?pine:berry,0,0,0,.316,.222,.237);
    box(gold,0,0,0,.043,.229,.245);
    box(gold,0,0,0,.324,.229,.037);
    for(const s of [-1,1])paint(new T.TorusGeometry(.035,.008,5,12).scale(1.28,.74,1),ivory,s*.043,.14,0);
  } else if(act==="dine"){
    // A crescent bun in the raised mitten.
    paint(new T.TorusGeometry(.064,.037,8,14,3.9).rotateZ(-.38),0xda7c25,0,0,0);
    for(const a of [.3,1,1.7,2.4])
      paint(new T.TorusGeometry(.038,.005,4,9).rotateX(Math.PI/2).rotateZ(a),0xffc46b,.064*Math.cos(a),.064*Math.sin(a),0);
  } else if(act==="pay"){
    box(0xa23d2d,0,0,0,.14,.091,.032);
    box(gold,0,.016,0,.148,.025,.036);
  } else return;
  return finish();
}

function frontRow(mat:T.Material) {
  const {box,paint,finish}=model(mat);
  box(0x311930,0,.276,0,.98,.54,.85);
  box(berry,0,.594,-.08,.988,.215,.89);
  box(0x781b34,0,.78,.368,1.058,.612,.234);
  box(0xb5243d,0,1.072,.211,.966,.134,.156);
  for(const s of [-1,1]) {
    box(0x851931,s*.539,.58,0,.136,.512,.98);
    box(0x50291f,s*.539,.864,0,.162,.078,.98);
    paint(new T.CylinderGeometry(.046,.046,.032,10).rotateX(Math.PI/2),gold,s*.434,1.005,.496);
  }
  return finish();
}

// Solve the two-link arm in the puppet's local coordinates. Keep the elbow
// outside the coat, even when both hands are moving towards the same prop.
const shoulder=new T.Vector3(),dir=new T.Vector3(),elbow=new T.Vector3(),fore=new T.Vector3();
const pole=new T.Vector3(),rest=new T.Vector3(),inverse=new T.Quaternion();
function reach(rig:AvatarSkin["rig"],i:number,x:number,y:number,z:number) {
  const {upper,lower,tip,length1:a,length2:b}=rig.arms[i];
  inverse.copy(rig.spine.quaternion).invert();
  shoulder.copy(upper.position);
  dir.set(x,y,z).sub(rig.spine.position).applyQuaternion(inverse).sub(shoulder);
  const span=T.MathUtils.clamp(dir.length(),Math.abs(a-b)+.002,a+b-.001);
  dir.normalize();
  pole.set(i ? 1 : -1,-1,-.4);
  pole.addScaledVector(dir,-pole.dot(dir)).normalize();
  const along=(a*a-b*b+span*span)/(2*span);
  elbow.copy(dir).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)));
  fore.copy(dir).multiplyScalar(span).sub(elbow);
  upper.quaternion.setFromUnitVectors(rest.copy(lower.position).normalize(),elbow.normalize());
  fore.applyQuaternion(inverse.copy(upper.quaternion).invert());
  lower.quaternion.setFromUnitVectors(rest.copy(tip.position).normalize(),fore.normalize());
}

function perform(skin:AvatarSkin,act:Action,item:T.Mesh|undefined,t:number,idle:number) {
  const {rig}=skin;
  const {head,spine}=rig;
  const lift=T.MathUtils.smoothstep(Math.sin(t*1.21),-.26,.79);
  const glance=Math.sin(t*1.38);
  const breathe=.012*Math.sin(t*3.6);
  head.rotation.y+=idle*(.14*glance+.067*Math.sin(t*.79));
  head.rotation.z+=idle*.045*Math.sin(t*1.14);
  spine.rotation.x+=idle*(.037+.021*glance);
  if(act==="dine"&&item) {
    const bite=.5-.5*Math.cos(t*1.39);
    const x=.229-.143*lift, y=.879+.328*lift+breathe, z=.365-.056*lift;
    item.position.set(x,y,z);
    item.rotation.set(-.15,bite*.4,.32+.6*lift);
    reach(rig,1,x+.058,y-.071,z-.033);
    reach(rig,0,-.24,.888,.312);
    head.rotation.x+=.16+.13*lift+.029*Math.sin(11*t)*lift;
    head.rotation.y+=.089*lift;
  } else if(act==="sip"&&item) {
    const y=.857+.307*lift+breathe;
    const z=.334-.042*lift;
    item.position.set(.02,y,z);
    item.rotation.x=-.56*lift;
    reach(rig,1,.168,y-.033,z);
    reach(rig,0,-.117,y-.06,z);
    head.rotation.x+=.23-.139*lift;
    head.rotation.y*=1-.79*lift;
  } else if(act==="book"&&item) {
    item.position.set(0,.951+breathe,.352);
    item.rotation.x=-.46;
    item.rotation.y=.083*glance;
    head.rotation.x+=.54+.051*Math.sin(t*1.32);
    head.rotation.y=.079*Math.sin(t*3.27);
    for(const i of [0,1])reach(rig,i,i?.235:-.235,.885+breathe,.301);
  } else if(act==="parcel"&&item){
    item.position.set(0,.884+breathe,.335);
    item.rotation.z=.019*glance;
    for(const i of [0,1])reach(rig,i,i?.206:-.206,.839+breathe,.318);
    head.rotation.x+=idle*(.18+.16*lift);
  } else if(act==="screen"){
    // Hands come together briefly on an applause beat.
    const gap=.16-.097*lift*(.5+.5*Math.cos(t*13));
    for(const i of [0,1])reach(rig,i,i?gap:-gap,.829+.202*lift,.329);
    head.rotation.x-=.24+.054*Math.sin(1.76*t);
    head.rotation.y*=.48;
  } else if(act==="pay"&&item) {
    const y=.80+lift*.496,z=.236+lift*.076;
    item.position.set(.182,y,z);
    item.rotation.x=-1.13*lift;
    reach(rig,1,.183,y-.04,z-.051);
    head.rotation.x+=.09+.107*Math.sin(t*3.2);
  } else if(act==="warm"){
    for(const i of [0,1]){
      const side=i?1:-1;
      reach(rig,i,.085*side,.977+.047*Math.sin(t*8)*side,.322);
    }
    head.rotation.x+=.18;
  }
}

export function guests(room:T.Group,id:InteriorId,avatar:AvatarId,blocks:number[][],scale:number) {
  const cues=cast(id);
  const owner=merchant[id];
  const host=seller(id==="cocoa"?0:3,avatar,owner);
  const types:CastId[]=["walker","mia","elf","nora","john","visitor","santa"];
  const eligible=types.filter(c=>c!==avatar&&c!==host);
  const seed=[...id].reduce((sum,c)=>sum+c.charCodeAt(0),0);
  const set=new T.Group();
  set.name="Patrons";
  const materials=new T.MeshStandardMaterial({vertexColors:true,roughness:.68});
  const shadowMat=new T.MeshBasicMaterial({color:0x210f0a,transparent:true,opacity:.29,depthWrite:false});
  const shadowGeo=new T.CircleGeometry(.351,24).rotateX(-Math.PI/2);
  const fixed=blocks.slice();
  const drawn:T.BufferGeometry[]=[];
  const added:number[][]=[];
  room.add(set);
  function obstacle(x:number,z:number,halfX:number,halfZ:number) {
    const bounds=[x,z,halfX,halfZ];
    blocks.push(bounds);added.push(bounds);
    return bounds;
  }
  const patrons=cues.map(({act,marks,seat},i)=>{
    const [x,z,lookX,lookZ]=marks[0];
    const kind=eligible[(seed+i)%eligible.length];
    const actor=buildAvatar(kind,"");
    const height=seat ? .836+(i%3)*.018 : .89+.022*(i%3);
    // Cancel the parent's nonuniform floor scale before rotating the skeleton.
    // This keeps gloves, feet and the head circular during a turn.
    const root=new T.Group();
    root.name="Guest "+kind+" "+act;
    root.position.set(x,seat ? seat+.073-.599*height : .012,z);
    root.scale.set(height/scale,height,height/scale);
    root.add(actor);set.add(root);
    actor.rotation.y=Math.atan2(lookX-x,lookZ-z);
    const motion=actor.userData.avatarMotion;
    motion.seat=seat ? 1 : 0;
    motion.phase=.211*i;
    actor.userData.capeVisible=true;
    const item=prop(act,i,materials);
    if(item){
      actor.add(item);item.visible=false;
      drawn.push(item.geometry);
    }
    if(id==="cinema"){
      const chair=frontRow(materials);
      chair.position.set(x,0,z+.145);
      chair.rotation.y=actor.rotation.y-Math.PI;
      set.add(chair);
      drawn.push(chair.geometry);
      obstacle(x,z+.14,.683,.60);
    }
    if(!seat){
      const shadow=new T.Mesh(shadowGeo,shadowMat);
      shadow.position.y=.035;
      root.add(shadow);
    }
    const half=.307*height/scale;
    const block=obstacle(x,z,half,half);
    return {actor,root,act,marks,item,block,half,seat,height,
      phase:seed*.137+i*2.362,direction:1,next:1,dwell:(i%2?.28:1.49)+i*.137,
      speed:.665+i*.049,stopped:0};
  });

  function tick(dt:number,seconds:number,player:T.Vector3) {
    for(const guest of patrons){
      const {root,actor,marks,act,block,half,height}=guest;
      const p=root.position;
      const t=seconds+guest.phase;
      let travel=0;
      if(marks.length>1) {
        guest.dwell-=dt;
        const [x,z,lookX,lookZ]=marks[guest.next-guest.direction];
        const [tx,tz]=marks[guest.next];
        const dist=Math.hypot(tx-p.x,tz-p.z);
        const walking=guest.dwell<=0;
        const yaw=walking ? Math.atan2(tx-p.x,tz-p.z) : Math.atan2(lookX-x,lookZ-z);
        const turn=yaw-actor.rotation.y;
        actor.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*8.8));
        if(walking&&Math.cos(turn)>.66){
          const amount=Math.min(dist,guest.speed*dt/scale);
          const nx=p.x+(tx-p.x)*amount/Math.max(.0001,dist);
          const nz=p.z+(tz-p.z)*amount/Math.max(.0001,dist);
          const blocked=(b:number[])=>b!==block&&Math.abs(nx-b[0])<b[2]+half&&Math.abs(nz-b[1])<b[3]+half;
          const avoid=avatar==="reindeer"?.66:.445;
          if(fixed.some(blocked)||added.some(blocked)||
             (Math.abs(nx-player.x)<half+avoid/scale && Math.abs(nz-player.z)<half+avoid/scale)){
            guest.stopped+=dt;
            if(guest.stopped>1.8) {
              guest.next-=guest.direction;
              guest.direction*=-1;
              guest.stopped=0;
              guest.dwell=.45;
            }
          }else{
            guest.stopped=0;
            p.x=block[0]=nx;p.z=block[1]=nz;
            travel=1.23*amount*scale/height;
            if(dist<=amount+.001) {
              if(guest.next===marks.length-1||guest.next===0) guest.direction*=-1;
              guest.next+=guest.direction;
              guest.dwell=2.4+.81*Math.sin(t);
            }
          }
        }
      }
      const motion=actor.userData.avatarMotion;
      const inspect=act==="browse" && !travel ? .42+.34*Math.sin(t*1.96) : 0;
      poseAvatar(actor,travel,dt,guest.seat?"rest":null,inspect);
      const skin=motion.skin as AvatarSkin|undefined;
      if(skin) {
        if(guest.item)guest.item.visible=true;
        perform(skin,act,guest.item,t,1-motion.effort);
      }
    }
  }
  function dispose(){
    for(const g of patrons)disposeAvatar(g.actor);
    for(const block of added){
      const index=blocks.indexOf(block);
      if(index!==-1)blocks.splice(index,1);
    }
    for(const g of drawn)g.dispose();
    shadowGeo.dispose();shadowMat.dispose();materials.dispose();
    set.removeFromParent();
  }
  return {tick,dispose};
}
