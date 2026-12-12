import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { CABINS, type CabinId } from "../lib/market-cabins";

type Place = CabinId | "cocoa" | "lodge";
type Finish = "wood" | "paint" | "brass" | "light" | "felt";
type Point = [number, number, number];
type Block = (x:number,z:number,halfX:number,halfZ:number)=>void;
type Tick = (seconds:number)=>void;

const finishes: Record<Place, [number, number, string]> = {
  restaurant: [0x1c5142,0x952b2b,"M A I S O N   D E   M O N T A G N E"],
  vintage: [0x2d5258,0x95422f,"A N T I Q U I T É S   •   H O R L O G E R I E"],
  cinema: [0x781b34,0x16132f,"A   L I G H T   I N   T H E   S N O W"],
  workshop: [0x1f5e56,0xad2e28,"P A P E T E R I E   •   P O S T E   D E   N O Ë L"],
  reading: [0x253955,0x963831,"B I B L I O T H È Q U E   D ' H I V E R"],
  bakery: [0xa13730,0x427362,"B O U L A N G E R I E   •   P Â T I S S E R I E"],
  toyshop: [0x23624f,0xa52330,"F A B R I Q U E   D E   J O U E T S"],
  cocoa: [0x762433,0x375748,"C H O C O L A T   C H A U D"],
  lodge: [0x2a4758,0xa0312a,"C H A L E T   D E   S K I"],
};
const walnut=0x733c23, mahogany=0x42231e, oak=0xbd7944, cherry=0xae2931, pine=0x14513c;
const brass=0xf1b856, pearl=0xffe6bf, white=0xfff3dd, ink=0x291e24, apricot=0xf4a544;
const tau=Math.PI*2;

function canvasMap(w:number,h:number,paint:(ctx:CanvasRenderingContext2D)=>void) {
  const canvas=document.createElement("canvas");
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext("2d")!;
  paint(ctx);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  return {ctx,map};
}

/** Group repeated parts by geometry and finish. Nested frames can be animated independently. */
export function furnish(room:THREE.Group,id:Place,addBlock:Block):Tick {
  const [main,accent,subtitle]=finishes[id];
  const title=id==="lodge"?"ALPINE LODGE":id==="cocoa"?"CAFÉ NOËL":CABINS.find(c=>c.id===id)!.sign;
  const tick:Tick[]=[];
  let seed=47;
  function random() {
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  }
  const grain=canvasMap(256,256,ctx=>{
    ctx.fillStyle="#faf4e9";ctx.fillRect(0,0,256,256);
    for(let i=0;i<195;i++) {
      ctx.beginPath();
      const y=256*random(), x=256*random(), p=random()*12;
      ctx.strokeStyle="rgba(74,27,19,"+(.085*random()+.013)+")";
      ctx.lineWidth=.25+random()*1.9;
      for(let u=0;u<=256;u+=4)ctx.lineTo(u,y+Math.cos(p+u*.029)+Math.exp(-((u-x)**2)/1300)*Math.cos(p)*5);
      ctx.stroke();
    }
  }).map;
  const materials: Record<Finish,THREE.MeshStandardMaterial>={
    wood:new THREE.MeshStandardMaterial({roughness:.53,map:grain}),
    paint:new THREE.MeshStandardMaterial({roughness:.48}),
    felt:new THREE.MeshStandardMaterial({roughness:.93}),
    brass:new THREE.MeshStandardMaterial({roughness:.27,metalness:.54}),
    light:new THREE.MeshStandardMaterial({roughness:.25,emissive:0xffb244,emissiveIntensity:1.45}),
  };
  for(const [key,m] of Object.entries(materials))m.name="Interior "+key;
  const shapes={
    box:new THREE.BoxGeometry(),
    cushion:new RoundedBoxGeometry(1,1,1,2,.125),
    ball:new THREE.SphereGeometry(.5,12,8),
    cylinder:new THREE.CylinderGeometry(.5,.5,1,20),
    taper:new THREE.CylinderGeometry(.29,.5,1,16),
    cone:new THREE.ConeGeometry(.5,1,15),
    ring:new THREE.TorusGeometry(.46,.04,7,24),
  };
  type Shape=keyof typeof shapes;
  type Batch={shape:Shape,finish:Finish,matrices:THREE.Matrix4[],colors:THREE.Color[]};
  const batches=new Map<THREE.Group,Map<string,Batch>>();
  let origin=room;
  let frame=new THREE.Matrix4();
  function local(x:number,y:number,z:number,rotation:number,draw:()=>void){
    const previous=frame;
    frame=frame.clone().multiply(new THREE.Matrix4().makeRotationY(rotation).setPosition(x,y,z));
    draw();
    frame=previous;
  }
  function animate(x:number,y:number,z:number,draw:()=>void,move:(group:THREE.Group,t:number)=>void){
    const prev=origin, previous=frame;
    const anchor=new THREE.Group();
    frame.clone().multiply(new THREE.Matrix4().makeTranslation(x,y,z)).decompose(anchor.position,anchor.quaternion,anchor.scale);
    prev.add(anchor);
    origin=new THREE.Group();
    anchor.add(origin);
    frame=new THREE.Matrix4();
    draw();
    const animated=origin;
    tick.push(t=>move(animated,t));
    origin=prev;frame=previous;
  }
  const v3=new THREE.Vector3(),quat=new THREE.Quaternion(),size=new THREE.Vector3(),euler=new THREE.Euler();
  function add(shape:Shape,x:number,y:number,z:number,w:number,h:number,d:number,c:number,
               finish:Finish="paint",rot?:Point|THREE.Quaternion){
    if(!batches.has(origin))batches.set(origin,new Map());
    const group=batches.get(origin)!;
    const key=shape+finish;
    if(!group.has(key))group.set(key,{shape,finish,matrices:[],colors:[]});
    const batch=group.get(key)!;
    if(rot instanceof THREE.Quaternion)quat.copy(rot);
    else if(rot)quat.setFromEuler(euler.set(...rot));
    else quat.identity();
    batch.matrices.push(new THREE.Matrix4().compose(v3.set(x,y,z),quat,size.set(w,h,d)).premultiply(frame));
    batch.colors.push(new THREE.Color(c));
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,c:number,m:Finish="wood",rot?:Point){
    add("box",x,y,z,w,h,d,c,m,rot);
  }
  const contact: THREE.Matrix4[]=[];
  function block(x:number,z:number,w:number,d:number){
    // All floor furniture is axis-aligned or quarter-turned.
    const p=new THREE.Vector3(x,0,z).applyMatrix4(frame);
    contact.push(frame.clone().multiply(new THREE.Matrix4().makeTranslation(x,.037,z))
      .multiply(new THREE.Matrix4().makeScale(w+.85,1,d+.85)));
    if(Math.abs(frame.elements[0])<.5)addBlock(p.x,p.z,d/2,w/2);
    else addBlock(p.x,p.z,w/2,d/2);
  }
  function ball(x:number,y:number,z:number,r:number,c:number,m:Finish="paint",sy=1,sz=1){
    add("ball",x,y,z,r*2,2*r*sy,2*r*sz,c,m);
  }
  function cyl(x:number,y:number,z:number,r:number,h:number,c:number,m:Finish="paint",rot?:Point){
    add("cylinder",x,y,z,2*r,h,2*r,c,m,rot);
  }
  function rod(a:Point,b:Point,r:number,c:number,m:Finish="brass"){
    const d=new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
    const h=d.length();
    add("cylinder",(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,2*r,h,2*r,c,m,
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));
  }
  function ring(x:number,y:number,z:number,r:number,c:number,m:Finish="brass",flat=false) {
    add("ring",x,y,z,2*r,2*r,2*r,c,m,flat?[Math.PI/2,0,0]:undefined);
  }
  function art(x:number,y:number,z:number,w:number,h:number,map:THREE.CanvasTexture,glow=.25){
    const material=new THREE.MeshStandardMaterial({map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:glow,roughness:.8});
    material.name="Interior artwork";
    const plane=new THREE.Mesh(new THREE.PlaneGeometry(w,h),material);
    frame.clone().multiply(new THREE.Matrix4().makeTranslation(x,y,z)).decompose(plane.position,plane.quaternion,plane.scale);
    origin.add(plane);
  }
  function rug(x:number,z:number,w:number,d:number,c:number,y=.009){
    box(x,y,z,w,.012,d,c,"felt");
    for(const side of [-1,1]){
      for(const inset of [.06,.135]){
        box(x+side*(w*.5-inset),y+.007,z,.025,.005,d-2*inset,brass,"felt");
        box(x,y+.007,z+side*(d*.5-inset),w-2*inset,.005,.025,brass,"felt");
      }
      for(let j=1;j<w*11;j++)box(x-w/2+j/11,y,z+side*(d*.5+.04),.046,.01,.08,pearl,"felt");
    }
    for(let i=0;i<Math.floor(d);i++)for(const s of [-1,1]){
      box(x+s*(w*.5-.24),y+.009,z+(i-(Math.floor(d)-1)/2)*.87,.113,.005,.113,brass,"felt",[0,Math.PI/4,0]);
    }
  }
  function star(x:number,y:number,z:number,r:number){
    for(let i=0;i<4;i++)box(x,y,z,.039,.34*r,.044,brass,"light",[0,0,i*Math.PI/4]);
    ball(x,y,z,.051*r,brass,"light");
  }
  function lamp(x:number,y:number,z:number){
    cyl(x,y+.035,z,.142,.07,brass,"brass");
    cyl(x,y+.27,z,.025,.42,brass,"brass");
    ball(x,y+.19,z,.07,brass,"brass",1.4);
    add("taper",x,y+.561,z,.43,.3,.43,pearl,"light");
    ring(x,y+.42,z,.222,brass,"brass",true);
    ball(x,y+.74,z,.027,brass,"brass");
  }

  function gift(x:number,y:number,z:number,w:number,c:number,h=w*.86){
    box(x,y+h/2,z,w,h,w,c,"paint");
    box(x,y+h-.025,z,w+.027,.058,w+.027,c,"paint");
    const ribbon=c===pearl?cherry:brass;
    for(const turn of [0,Math.PI/2])local(x,y,z,turn,()=>{
      box(0,h/2+.01,0,w*.16,h+.024,w+.033,ribbon,"brass");
    });
    for(const s of [-1,1]){
      add("ring",x+s*.128*w,y+h+.078*w,z,.33*w,.201*w,.34*w,ribbon,"brass",[0,0,s*.38]);
    }
    ball(x,y+h+.025,z,w*.058,ribbon,"brass");
  }
  function cup(x:number,y:number,z:number,c:number,cocoa=false){
    cyl(x,y+.014,z,.143,.026,pearl);
    cyl(x,y+.096,z,.087,.156,c);
    ring(x+.087,y+.107,z,.057,c,"paint");
    cyl(x,y+.177,z,.077,.01,0x472514);
    ring(x,y+.174,z,.092,brass,"brass",true);
    if(cocoa) {
      for(let k=0;k<3;k++)box(x+Math.cos(k*2)*.037,y+.198,z+Math.sin(k*2)*.036,.046,.045,.041,white,"paint",[.12,.3*k,.07]);
      rod([x-.042,y+.17,z],[x-.077,y+.328,z],.009,walnut,"wood");
    }
  }
  function mugSteam(x:number,y:number,z:number) {
    const points:THREE.Vector3[]=[];
    for(let i=0;i<19;i++)points.push(new THREE.Vector3());
    const geometry=new THREE.BufferGeometry().setFromPoints(points);
    const material=new THREE.PointsMaterial({color:0xffecd6,transparent:true,opacity:.29,depthWrite:false,size:.038});
    const steam=new THREE.Points(geometry,material);
    frame.clone().multiply(new THREE.Matrix4().makeTranslation(x,y,z)).decompose(steam.position,steam.quaternion,steam.scale);
    steam.frustumCulled=false;
    origin.add(steam);
    tick.push(t=>{
      const attr=geometry.getAttribute("position");
      for(let i=0;i<points.length;i++){
        const u=(t*.49+i/19)%1;
        attr.setXYZ(i,Math.sin(9*u+t*2)*(.015+u*.043)+u*u*.078,.41*u,Math.sin(t+u*12)*.018);
      }
      attr.needsUpdate=true;
    });
  }
  function table(x:number,z:number,w:number,d:number,h=.89){
    block(x,z,w,d);
    box(x,h-.066,z,w,.132,d,walnut);
    box(x,h-.118,z,w+.013,.028,d+.013,oak);
    for(const s of [-1,1])for(const k of [-1,1]){
      const px=x+s*(w/2-.135),pz=z+k*(d/2-.125);
      cyl(px,h/2-.052,pz,.065,h-.106,mahogany,"wood");
      for(const n of [.084,h-.213])ball(px,n,pz,.091,oak,"wood",.8);
      cyl(px,.04,pz,.085,.08,brass,"brass");
    }
  }
  function plinth(x:number,z:number,r:number,h:number,c:number){
    block(x,z,r*2,r*2);
    cyl(x,h/2,z,r*.91,h,c);
    for(const y of [.05,h-.05])cyl(x,y,z,r,.10,walnut,"wood");
    for(const y of [.12,h-.12])cyl(x,y,z,r*.93,.031,brass,"brass");
  }
  function bread(x:number,y:number,z:number,r:number,pastry=false){
    ball(x,y+r*.48,z,r,pastry?0xb86a32:0xd88233,"paint",.54,.79);
    if(pastry){
      ball(x,y+r*.8,z,r*.84,pearl,"paint",.31,.74);
      for(let i=0;i<3;i++)ball(x+.38*r*Math.cos(i*2),y+r*1.17,z+.36*r*Math.sin(i*2),.19*r,cherry);
    }else{
      for(let i=-1;i<=1;i++)add("ball",x+.42*r*i,y+r*(1-.095*i*i),z,.18*r,.086*r,.79*r,0xffdb8b,"paint",[0,.42,-i*.25]);
    }
  }
  function gingerbread(x:number,y:number,z:number){
    ball(x,y+.321,z,.098,0xc27639,"paint",1,.37);
    ball(x,y+.185,z,.083,0xc27639,"paint",1.31,.48);
    for(const side of [-1,1]){
      ball(x+side*.036,y+.34,z+.034,.012,ink);
      rod([x+side*.047,y+.233,z],[x+side*.143,y+.267,z],.033,0xc27639,"paint");
      rod([x+side*.034,y+.147,z],[x+side*.081,y+.017,z],.039,0xc27639,"paint");
      ball(x+side*.032,y+.249,z+.037,.027,cherry,"paint",.81);
    }
    for(const h of [.153,.192])ball(x,y+h,z+.042,.013,white);
    for(let j=-2;j<=2;j++)ball(x+j*.014,y+.298+j*j*.003,z+.035,.008,white);
  }
  function bottle(x:number,y:number,z:number,c:number){
    cyl(x,y+.14,z,.084,.28,c);
    ball(x,y+.267,z,.084,c);
    cyl(x,y+.354,z,.031,.128,c);
    cyl(x,y+.421,z,.034,.048,brass,"brass");
    cyl(x,y+.133,z,.085,.124,pearl);
  }
  function copperPot(x:number,y:number,z:number){
    ball(x,y+.215,z,.245,0xcc7439,"brass",.88);
    cyl(x,y+.416,z,.162,.043,brass,"brass");
    ball(x,y+.47,z,.054,mahogany,"wood");
    ring(x+.22,y+.263,z,.127,brass);
    rod([x-.15,y+.227,z],[x-.344,y+.314,z],.051,brass);
    rod([x-.344,y+.314,z],[x-.386,y+.432,z],.051,brass);
  }
  function bell(x:number,y:number,z:number,r=.175) {
    add("taper",x,y+1.04*r,z,1.76*r,1.46*r,1.76*r,brass,"brass");
    ring(x,y+.346*r,z,r,brass,"brass",true);
    ball(x,y+.225*r,z,r*.219,brass,"brass");
    ring(x,y+r*2,z,r*.286,brass);
    ball(x,y+1.66*r,z,r*.534,brass,"brass",.51);
  }
  function bear(x:number,y:number,z:number,r:number,c:number){
    for(const side of [-1,1]){
      ball(x+side*r*.766,y+2.31*r,z,r*.38,c,"felt");
      ball(x+side*r*.71,y+.937*r,z,r*.348,c,"felt",1.31);
      ball(x+side*r*.536,y+.366*r,z+r*.263,r*.404,c,"felt",.91,1.34);
    }
    ball(x,y+.816*r,z,r*.733,c,"felt",1.07);
    ball(x,y+1.89*r,z,r*.948,c,"felt",.906);
    cyl(x,y+1.238*r,z,.734*r,.275*r,cherry,"felt");
    ball(x,y+1.698*r,z+.738*r,.433*r,pearl,"felt",.78,.71);
    for(const side of [-1,1])ball(x+side*.35*r,y+2.013*r,z+.86*r,.081*r,ink);
    ball(x,y+1.815*r,z+1.055*r,.11*r,mahogany);
  }
  function book(x:number,y:number,z:number,w:number,h:number,c:number){
    box(x,y+h/2,z,w,h,.282,c,"felt");
    for(const n of [.06,h-.052])box(x,y+n,z+.146,w*.92,.014,.014,brass,"brass");
    box(x,y+h*.68,z+.146,w*.63,h*.18,.013,oak,"paint");
  }
  function engine(x:number,y:number,z:number){
    box(x,y+.139,z,.81,.089,.337,cherry,"paint");
    cyl(x+.105,y+.311,z,.141,.48,pine,"paint",[0,0,Math.PI/2]);
    box(x-.207,y+.366,z,.278,.403,.31,cherry,"paint");
    box(x-.207,y+.571,z,.35,.06,.388,ink,"paint");
    box(x-.204,y+.429,z,.153,.126,.325,apricot,"light");
    cyl(x+.23,y+.485,z,.046,.16,ink);
    cyl(x+.23,y+.575,z,.063,.039,brass,"brass");
    ball(x+.363,y+.296,z,.066,pearl,"light");
    for(const side of [-1,1])for(const dx of [-.277,0,.277]){
      cyl(x+dx,y+.102,z+side*.178,.105,.047,ink,"paint",[Math.PI/2,0,0]);
      cyl(x+dx,y+.102,z+side*.211,.051,.022,brass,"brass",[Math.PI/2,0,0]);
    }
  }
  const bookColors=[0x293351,0x934637,pine,0x57798d,0x772838,0x9d652b];
  function shelf(x:number,z:number,w:number,levels:number) {
    const h=.29+levels*.656;
    block(x,z,w+.11,.72);
    box(x,h/2,z-.26,w,h,.12,mahogany);
    for(const side of [-1,1]){
      box(x+side*(w/2-.063),h/2,z,.126,h,.57,walnut);
      box(x+side*(w/2-.063),h/2,z+.301,.062,h,.04,oak);
    }
    for(let j=0;j<=levels;j++){
      const y=.195+j*.656;
      box(x,y,z,w,.08,.632,walnut);
      box(x,y,z+.317,w,.027,.017,brass,"brass");
      if(j===levels)continue;
      if(id==="reading"){
        let cursor=-w/2+.141;
        while(cursor<w/2-.32){
          const width=.081+random()*.095;
          book(x+cursor+width/2,y+.04,z+.09,width,.385+random()*.177,bookColors[Math.floor(random()*6)]);
          cursor+=width+.013;
        }
      }else{
        const n=Math.floor((w-.27)/.55);
        for(let i=0;i<n;i++){
          const u=x+(i-(n-1)/2)*(w-.27)/n, v=y+.042;
          const k=i+3*j, c=[main,accent,oak,pearl,cherry][k%5];
          if(id==="bakery"){
            if(k%3===0)gingerbread(u,v,z);
            else {
              bread(u,v,z,.208,k%2===0);
              if(k%2===1)bread(u,v+.19,z,.182);
            }
          }else if(id==="vintage"){
            if(k%2)bell(u,v,z,.204);
            else{cyl(u,v+.061,z,.17,.123,brass,"brass");ball(u,v+.282,z,.176,c);star(u,v+.28,z+.176,.45);}
          }else if(id==="workshop"){
            gift(u,v,z,.365,c);
          }else if(id==="toyshop"){
            if(k%2)bear(u,v,z,.185,k%4===1?oak:pearl);else gift(u,v,z,.393,c);
          }else if(id==="cocoa"&&k%2===0)copperPot(u,v,z);
          else{
            bottle(u-.131,v,z,c);
            bottle(u+.117,v,z,pine);
          }
        }
      }
    }
    box(x,h-.07,z,w+.11,.139,.716,walnut);
    box(x,h+.015,z,w+.065,.045,.69,oak);
    for(let k=0;k<15;k++){
      const y=h+.05-.153*Math.abs(Math.sin(k*Math.PI/7));
      ball(x+(k-7)*w/15,y,z+.322,.116,pine,"felt",.78);
      ball(x+(k-7)*w/15,y,z+.422,k%3===0?.058:.031,k%3===0?accent:pearl,k%3===0?"brass":"light");
    }
  }
  // Twin hand-lettered panels behind the proprietor. One map is shared by
  // the matching pair, with three lines of stock from each shop.
  function panels(){
    const lettering:Record<Place,[string,string,string]>={
      restaurant:["Poulet rôti","Velouté","Raviolis"],
      vintage:["Carillons","Boîtes à musique","Boules de Noël"],
      workshop:["Papier","Rubans","Cartes de vœux"],
      reading:["Contes","Poésie","Romans"],
      cinema:["Étoiles","Neige","Lumières"],
      bakery:["Pain d’épices","Sablés","Brioches"],
      cocoa:["Chocolat noir","Praliné","Guimauves"],
      toyshop:["Petits trains","Oursons","Étoiles"],
      lodge:["Piste verte","Chalet","Retour ski"],
    };
    const artboard=canvasMap(384,448,ctx=>{
      ctx.fillStyle="#182e2b";
      ctx.fillRect(0,0,384,448);
      ctx.lineWidth=3;ctx.strokeStyle="#eeb967";
      ctx.strokeRect(9,9,366,430);
      ctx.beginPath();ctx.arc(192,103,56,0,tau);ctx.stroke();
      for(const line of [0,1,2,3]){
        const a=line*Math.PI/4,b=line%2===0?40:29;
        ctx.beginPath();ctx.moveTo(192-Math.sin(a)*b,103-Math.cos(a)*b);
        ctx.lineTo(192+Math.sin(a)*b,103+Math.cos(a)*b);ctx.stroke();
      }
      ctx.fillStyle="#ffe5b7";ctx.font="italic 39px Georgia, serif";ctx.textAlign="center";
      lettering[id].forEach((text,j)=>ctx.fillText(text,192,231+j*64,322));
      for(const x of [70,314]){
        ctx.beginPath();ctx.moveTo(x,90);ctx.lineTo(x,122);ctx.stroke();
        ctx.beginPath();ctx.moveTo(x-16,106);ctx.lineTo(x+16,106);ctx.stroke();
      }
    });
    for(const side of [-1,1]){
      const x=side*1.527;
      box(x,2.119,-5.831,1.185,1.381,.09,mahogany);
      box(x,2.119,-5.772,1.12,1.314,.042,brass,"brass");
      art(x,2.119,-5.739,1.079,1.262,artboard.map,.31);
      const c=id==="workshop"?accent:pine;
      for(let j=-4;j<=4;j++){
        ball(x+j*.125,2.777+.007*j*j,-5.666,.103,c,"felt",.81);
        if(j%2===0)ball(x+j*.125,2.747+.007*j*j,-5.579,.047,cherry,"brass");
      }
    }
  }
  function serviceDesk(){
    const w=id==="cinema"?2.45:3.72;
    local(0,0,-3.7,0,()=>{
      block(0,0,w,.7);
      box(0,.515,0,w-.13,1.03,.589,main,"paint");
      box(0,.089,0,w-.04,.171,.668,mahogany);
      box(0,.973,0,w-.078,.077,.626,brass,"brass");
      box(0,1.054,0,w,.096,.7,walnut);
      for(let j=-1;j<=1;j++){
        const x=w*.30*j;
        box(x,.554,.301,w*.275,.652,.036,walnut);
        box(x,.554,.324,w*.254,.602,.026,brass,"brass");
        box(x,.554,.347,w*.251,.578,.026,main,"paint");
        star(x,.561,.371,1.04);
      }
      lamp(-w*.395,1.102,0);
      const x=w*.343;
      box(x,1.17,0,.443,.134,.362,mahogany);
      add("cushion",x,1.306,-.074,.43,.25,.216,brass,"brass");
      box(x,1.359,.042,.336,.092,.021,ink,"paint");
      for(let j=0;j<5;j++)cyl(x+(j-2)*.064,1.268,.104,.022,.053,pearl);
      if(id==="bakery"||id==="restaurant"){
        cyl(-.463,1.133,0,.231,.061,brass,"brass");
        if(id==="bakery")gingerbread(-.463,1.164,0);
        else bread(-.463,1.164,0,.177,true);
      }else if(id==="cocoa")cup(-.42,1.102,0,pearl,true);
      else if(id==="toyshop")bear(-.43,1.102,0,.214,oak);
      else if(id==="workshop")gift(-.43,1.102,0,.348,accent);
      else bell(-.437,1.102,0,.141);
    });
    if(id==="cinema")return;
    panels();
    const board=canvasMap(1536,384,ctx=>{
      ctx.fillStyle="#"+main.toString(16).padStart(6,"0");ctx.fillRect(0,0,1536,384);
      ctx.strokeStyle="#eeb565";ctx.lineWidth=6;ctx.strokeRect(16,16,1504,352);
      ctx.lineWidth=2;ctx.strokeRect(29,29,1478,326);
      ctx.fillStyle="#ffdfa3";ctx.textAlign="center";
      ctx.font="bold 128px Georgia, serif";ctx.fillText(title,768,208,1300);
      ctx.font="34px Georgia, serif";ctx.fillText(subtitle,768,290,1260);
    });
    box(0,3.534,-5.82,4.51,1.161,.163,mahogany);
    art(0,3.534,-5.732,4.45,1.112,board.map,.56);
    for(const s of [-1,1])shelf(s*3.95,-5.38,2.834,5);
    for(let j=-7;j<=7;j++){
      const y=4.25+.238*(j/7)**2;
      ball(j*.31,y,-5.677,.068,pearl,"light");
      if(j<7)rod([j*.31,y,-5.677],[(j+1)*.31,4.25+.238*((j+1)/7)**2,-5.677],.008,ink,"paint");
    }
  }
  function armchair(x:number,z:number,yaw:number,c:number){
    local(x,0,z,yaw,()=>{
      block(0,0,1.25,1.12);
      box(0,.26,0,1.05,.16,.97,mahogany);
      for(const s of [-1,1]){
        for(const v of [-1,1])cyl(.437*s,.116,.366*v,.061,.232,walnut,"wood");
        add("cushion",s*.512,.59,0,.23,.63,1.068,c,"felt");
        for(let j=0;j<4;j++)ball(s*.512,.378+j*.134,.54,.014,brass,"brass");
      }
      add("cushion",0,.445,.067,.878,.276,.948,c,"felt");
      add("cushion",0,.862,-.399,1.04,1.105,.294,c,"felt",[-.074,0,0]);
      for(let i=-1;i<=1;i++)for(let j=0;j<2;j++)ball(.235*i,.958+j*.213,-.261-j*.013,.027,brass,"brass");
      add("cushion",-.11,.819,-.093,.69,.452,.217,pearl,"felt",[-.27,0,.095]);
      box(-.11,.81,.023,.188,.195,.022,main,"felt",[-.27,0,.747]);
    });
  }
  function tableSetting(x:number,z:number,withRoast=false){
    table(x,z,1.821,1.375);
    box(x,.9,z,.521,.019,1.386,accent,"felt");
    for(const s of [-1,1]){
      armchair(x+s*1.478,z,-s*Math.PI/2,main);
      const xx=x+s*.572;
      cyl(xx,.924,z,.246,.048,pearl);
      ring(xx,.95,z,.217,brass,"brass",true);
      bread(xx,.952,z,.124,s===1&&!withRoast);
      cup(x+s*.421,.896,z+.412,white);
      for(const t of [-1,1])box(xx,.905,z+t*.293,.3,.018,.027,brass,"brass");
    }
    if(withRoast){
      cyl(x,.935,z,.233,.048,white);
      ball(x,1.063,z,.161,0xc36c2a,"paint",.91,1.19);
      for(const s of [-1,1])ball(x+s*.132,1.027,z+.106,.062,0xeb9a48,"paint",1.17);
    }else bottle(x,.91,z,pine);
    for(const side of [-1,1]){
      cyl(x+side*.104,1.068,z-.42,.037,.31,white);
      ball(x+side*.104,1.251,z-.42,.033,pearl,"light",1.6);
      cyl(x+side*.104,.948,z-.42,.071,.073,brass,"brass");
    }
  }
  function hearth(oven=false){
    const stone=oven?0x99483a:0x86574b;
    block(0,0,2.73,1.11);
    box(0,1.029,-.119,2.46,2.05,.657,stone,"paint");
    box(0,1.01,.235,1.705,1.556,.078,ink,"paint");
    for(const side of [-1,1])for(let i=0;i<7;i++){
      box(side*1.064,.247+i*.254,.183,.431,.246,.583,i%2?stone:0xae6d50,"paint");
    }
    box(0,.088,.072,2.739,.176,1.048,0x58393a,"paint");
    box(0,1.947,.04,2.661,.233,.911,mahogany);
    box(0,2.102,.04,2.733,.111,.971,oak);
    for(let j=-7;j<=7;j++){
      const t=j*.119;
      box(j*.118,1.737-.46*t*t,.364,.126,.294,.21,0xc28d68,"paint",[0,0,-.82*t]);
    }
    for(let j=-4;j<=4;j++)rod([j*.188,.181,.494],[j*.188,.472,.494],.019,brass);
    rod([-.813,.437,.494],[.813,.437,.494],.022,brass);
    for(let i=0;i<3;i++)cyl(0,.259+.083*i,.381,.079,1.27,walnut,"wood",[0,0,Math.PI/2+.14*(i-1)]);
    for(const s of [-1,1]){
      if(oven)bread(s*.741,2.157,0,.245);
      else bell(s*.86,2.157,0,.213);
    }
    const flame=new THREE.PointLight(0xff772c,2.85,3);
    flame.position.set(0,.682,.77).applyMatrix4(frame);
    origin.add(flame);
    tick.push(t=>{flame.intensity=2.68+.29*Math.sin(12*t)+.213*Math.sin(18*t);});
    for(let i=0;i<3;i++)animate(0,.377,.379,()=>{
      for(let j=-2;j<=2;j++){
        const x=j*.228+(i-1)*.118;
        const h=.313+random()*.461;
        add("cone",x,h*.45,0,.197,h,.161,0xff7225,"light",[0,0,(random()-.5)*.41]);
        ball(x,.079,.021,.114,apricot,"light",1.46);
      }
    },(g,t)=>{g.scale.y=.89+.192*Math.sin(t*7+i*2)+.1*Math.sin(t*12+i);});
  }
  function readingCorner(x:number,c:number){
    rug(x,1.81,3.353,4.761,c);
    for(const s of [-1,1])armchair(x,1.74+s*1.42,s===1?Math.PI:0,c);
    plinth(x,1.735,.524,.58,mahogany);
    cup(x+.207,.582,1.78,pearl,true);
    bookFlat(x-.181,.58,1.782);
    local(x+Math.sign(x)*1.1,0,1.73,0,()=>{
      block(0,0,.5,.5);
      cyl(0,.727,0,.035,1.45,brass,"brass");
      cyl(0,.058,0,.245,.116,walnut,"wood");
      add("taper",0,1.632,0,.64,.482,.64,pearl,"light");
      ring(0,1.392,0,.325,brass,"brass",true);
      ball(0,1.914,0,.052,brass,"brass");
    });
  }
  function bookFlat(x:number,y:number,z:number){
    for(const side of [-1,1]){
      box(x+side*.102,y+.047,z,.204,.047,.287,pearl,"paint",[0,0,side*.13]);
      for(let i=0;i<6;i++)box(x+side*.102,y+.074,z-.088+i*.033,.147,.005,.009,walnut,"paint",[0,0,side*.13]);
    }
  }
  function clock(){
    block(0,0,1.34,.778);
    box(0,1.48,0,1.012,2.91,.607,walnut);
    box(0,1.18,.317,.663,1.716,.059,mahogany);
    for(const side of [-1,1]){
      cyl(side*.432,1.25,.306,.057,1.88,oak,"wood");
      for(const y of [.378,2.07])ball(side*.432,y,.309,.084,brass,"brass",.71);
    }
    for(const y of [.15,2.184])box(0,y,0,1.293,.184,.767,mahogany);
    cyl(0,2.847,0,.661,.658,walnut,"wood",[Math.PI/2,0,0]);
    cyl(0,2.847,.343,.584,.071,pearl,"paint",[Math.PI/2,0,0]);
    ring(0,2.847,.395,.613,brass);
    for(let i=0;i<12;i++){
      const a=i*tau/12;
      box(.451*Math.sin(a),2.847+.451*Math.cos(a),.392,.035,.108,.022,ink,"paint",[0,0,-a]);
    }
    rod([0,2.847,.412],[-.25,3.033,.412],.024,ink);
    rod([0,2.847,.418],[.311,3.062,.418],.017,ink);
    ball(0,2.847,.425,.057,brass,"brass");
    animate(0,2.023,.367,()=>{
      cyl(0,-.646,0,.019,1.299,brass,"brass");
      ball(0,-1.26,0,.182,brass,"brass",1,.33);
    },(g,t)=>{g.rotation.z=.167*Math.cos(t*3.12);});
  }
  function wrappingStation(){
    table(0,0,2.51,1.117);
    for(const s of [-1,1])box(s*1.07,1.29,-.387,.073,.842,.073,walnut);
    rod([-1.166,1.593,-.387],[1.166,1.593,-.387],.031,brass);
    for(let j=0;j<6;j++){
      const x=.333*(j-2.5);
      const c=[cherry,pine,pearl,main,oak,0x2f4871][j];
      cyl(x,1.593,-.387,.143,.292,c,"felt",[0,0,Math.PI/2]);
      for(const side of [-1,1])cyl(x+side*.148,1.593,-.387,.156,.03,brass,"brass",[0,0,Math.PI/2]);
      box(x,1.294,-.257,.151,.464,.027,c,"felt");
    }
    gift(-.721,.89,.061,.518,main);
    gift(.744,.89,.141,.458,accent);
    for(let i=0;i<6;i++)box(0,.903+i*.014,.134,.595,.013,.385,i%2?pearl:white,"paint",[0,i*.052,0]);
    ball(0,.999,.142,.052,cherry,"paint",.25);
  }
  function trainSet(){
    plinth(0,0,1.385,.737,main);
    cyl(0,.742,0,1.341,.018,pearl);
    for(let j=0;j<37;j++){
      const a=j*tau/37;
      box(Math.sin(a)*1.031,.767,Math.cos(a)*1.031,.064,.039,.543,walnut,"wood",[0,a,0]);
    }
    for(const r of [.854,1.209]){
      add("ring",0,.808,0,r*2/.46*.5,r*2/.46*.5,.459,brass,"brass",[Math.PI/2,0,0]);
    }
    for(let j=0;j<4;j++){
      const r=.90-j*.181;
      add("cone",0,1.119+j*.279,0,r,.79,r,pine,"felt");
      add("cone",0,1.174+j*.279,0,r*.82,.701,r*.82,pearl);
    }
    star(0,2.389,0,1.1);
    animate(0,.823,0,()=>{
      engine(0,0,1.031);
      for(let k=1;k<=3;k++)local(0,0,0,-k*.915,()=>{
        box(0,.12,1.031,.665,.08,.366,oak);
        gift(0,.16,1.031,.303,[pearl,cherry,main][k-1]);
        for(const s of [-1,1])for(const t of [-1,1])cyl(.212*s,.088,1.031+t*.167,.089,.057,ink,"paint",[Math.PI/2,0,0]);
      });
    },(g,t)=>{g.rotation.y=t*.52;});
  }
  function skiRack(){
    block(0,0,2.798,.893);
    box(0,.165,0,2.798,.328,.882,walnut);
    for(const s of [-1,1])box(s*1.234,1.15,0,.128,2.152,.139,mahogany);
    box(0,2,0,2.72,.188,.145,oak);
    for(let j=0;j<5;j++)for(const s of [-1,1]){
      const x=(j-2)*.48+s*.087;
      const c=[cherry,pine,brass,main,accent][j];
      add("cushion",x,1.578,.136,.154,2.535,.079,c);
      ball(x,2.77,.16,.077,c,"paint",1.64,1.55);
      for(const y of [.572,2.43,2.531])box(x,y,.181,.153,.041,.021,pearl,"paint");
      for(const y of [1.221,1.621])box(x,y,.207,.12,.157,.12,ink,"paint");
    }
    for(const s of [-1,1]){
      rod([s*1.276,.326,.342],[s*1.231,2.161,.332],.016,brass);
      cyl(s*1.231,2.12,.332,.036,.222,ink);
      cyl(s*1.276,.47,.342,.087,.028,ink);
    }
  }
  function servingTray(){
    table(0,0,2.603,1.188);
    if(id==="bakery"){
      for(let j=-2;j<=2;j++)for(const s of [-1,1]){
        const x=j*.477,z=s*.273;
        cyl(x,.915,z,.236,.046,pearl);
        bread(x,.938,z,.19,(j+s)%3!==0);
      }
      for(const side of [-1,1])box(1.245*side,1.386,-.422,.064,.99,.064,oak);
      for(let i=-8;i<=8;i++)box(.157*i,1.758,.051,.157,.049,1.256,i%2?main:pearl,"felt",[.183,0,0]);
    }else if(id==="vintage"){
      for(let i=-2;i<=2;i++){
        if(i%2)bell(.482*i,.89,0,.222);
        else{
          cyl(.482*i,.972,0,.222,.165,walnut,"wood");
          ball(.482*i,1.245,0,.194,i===0?accent:main,"brass");
          star(.482*i,1.245,.191,.525);
        }
      }
    }else{
      copperPot(-.845,.89,-.021);
      for(let j=0;j<3;j++)cup(-.194+j*.467,.89,.168,j===1?main:pearl,true);
      mugSteam(.273,1.106,.168);
      bread(.684,.89,-.217,.164,true);
    }
  }
  function hangingStars(){
    for(const s of [-1,1])for(let i=0;i<4;i++){
      const x=s*(2.08+i*.768),z=.29+Math.cos(i*3.12)*.37;
      const h=3.452+.311*Math.cos(i*4.31);
      rod([x,4.777,z],[x,h,z],.006,brass);
      star(x,h,z,1.473);
      ring(x,h,z,.304,brass);
      ball(x,h-.358,z,.053,cherry,"brass");
    }
  }
  function movie(){
    // An in-world animated title card for the interactive short at the counter.
    const backdrop=canvasMap(1024,512,ctx=>{
      const sky=ctx.createLinearGradient(0,0,0,512);
      sky.addColorStop(0,"#11254e");sky.addColorStop(1,"#725a72");
      ctx.fillStyle=sky;ctx.fillRect(0,0,1024,512);
      ctx.fillStyle="#ffdf9d";ctx.beginPath();ctx.arc(818,99,47,0,tau);ctx.fill();
      for(let j=0;j<3;j++){
        ctx.fillStyle=["#354666","#192944","#0f1d36"][j];
        for(let i=-1;i<42;i++){
          const x=i*27,y=241+j*63+random()*107;
          ctx.beginPath();ctx.moveTo(x-79,512);ctx.lineTo(x,y);ctx.lineTo(x+79,512);ctx.fill();
        }
      }
      ctx.fillStyle="#d7e8ff";ctx.beginPath();ctx.ellipse(587,542,752,128,0,0,tau);ctx.fill();
      ctx.fillStyle="#ffe1a4";ctx.textAlign="center";
      ctx.font="27px Georgia, serif";ctx.fillText("S T A R L I G H T    P I C T U R E S",512,132);
      ctx.font="italic 83px Georgia, serif";ctx.fillText("A Light in the Snow",512,249);
      ctx.fillStyle="#12233b";ctx.fillRect(504,341,12,112);
      ctx.fillRect(477,297,66,53);ctx.beginPath();ctx.moveTo(468,297);ctx.lineTo(510,265);ctx.lineTo(552,297);ctx.fill();
      ctx.fillStyle="#ffe7a6";ctx.fillRect(485,302,50,42);
    });
    const still=backdrop.ctx.canvas;
    const screen=canvasMap(1024,512,ctx=>ctx.drawImage(still,0,0));
    backdrop.map.dispose();
    const snowflakes=Array.from({length:217},()=>[random()*1024,random()*512,1+random()*2]);
    let last=-1;
    tick.push(t=>{
      if(Math.floor(t*10)===last)return;
      last=Math.floor(t*10);
      const ctx=screen.ctx;
      ctx.drawImage(still,0,0);
      ctx.fillStyle="#fff8df";
      for(const [x,y,r] of snowflakes){
        ctx.beginPath();ctx.arc(x+Math.sin(x+t*.78)*14,(y+17*r*t)%512,r*.71,0,tau);ctx.fill();
      }
      const halo=ctx.createRadialGradient(510,322,5,510,322,107+Math.sin(t*5)*6);
      halo.addColorStop(0,"#fff4bb");halo.addColorStop(.25,"#ffcf7166");halo.addColorStop(1,"#ffc67900");
      ctx.fillStyle=halo;ctx.fillRect(374,194,276,274);
      screen.map.needsUpdate=true;
    });
    box(0,2.62,-5.832,7.061,3.721,.196,mahogany);
    box(0,2.62,-5.713,6.929,3.578,.068,brass,"brass");
    art(0,2.62,-5.658,6.811,3.404,screen.map,.71);
    for(const s of [-1,1]){
      block(s*4.331,-5.572,1.921,.488);
      for(let i=0;i<9;i++){
        const x=s*(3.54+i*.197);
        cyl(x,2.354,-5.572,.151,4.613,i%2?main:0x971d35,"felt");
        cyl(x,.311,-5.572,.152,.06,brass,"brass");
      }
      for(let j=0;j<3;j++){
        const z=-1.688+2.273*j;
        for(let k=0;k<2;k++)local(s*(2.304+k*1.466),0,z,0,()=>{
          block(0,0,1.337,1.187);
          box(0,.244,0,1.076,.432,.851,ink,"paint");
          add("cushion",0,.541,-.124,1.047,.277,.995,0xb8293e,"felt");
          add("cushion",0,1.02,.382,1.112,1.231,.322,main,"felt",[.096,0,0]);
          add("cushion",0,1.393,.164,.963,.35,.161,0xb8293e,"felt");
          box(0,1.292,.593,.313,.119,.036,brass,"brass");
          for(let i=0;i<k+1;i++)ball((i-k*.5)*.089,1.292,.622,.025,ink);
          for(const side of [-1,1]){
            add("cushion",side*.571,.578,-.071,.173,.531,.996,main,"felt");
            box(side*.571,.862,-.066,.171,.062,.968,walnut);
            ring(side*.571,.898,-.357,.074,brass,"brass",true);
          }
        });
      }
    }
  }
  serviceDesk();

  switch(id){
    case "cinema":
      movie();
      break;
    case "restaurant":
      tableSetting(-3.554,-1.945,true);
      tableSetting(3.554,-1.945);
      tableSetting(-3.554,2.37);
      local(3.631,0,2.27,0,servingTray);
      break;
    case "vintage":
      local(-3.46,0,-2.741,0,clock);
      local(3.721,0,-2.141,0,servingTray);
      local(-3.755,0,1.491,Math.PI/2,servingTray);
      plinth(3.385,1.832,.84,.786,main);
      animate(3.385,.786,1.832,()=>{
        cyl(0,.074,0,.638,.143,brass,"brass");
        cyl(0,.631,0,.07,1.192,brass,"brass");
        for(let i=0;i<6;i++){
          const a=i*tau/6,x=.487*Math.cos(a),z=.487*Math.sin(a);
          cyl(x,.731,z,.012,1.106,brass,"brass");
          bell(x,.513,z,.157);
        }
        add("cone",0,1.43,0,1.49,.596,1.49,accent);
        ring(0,1.148,0,.751,brass,"brass",true);
        ball(0,1.768,0,.081,brass,"brass");
      },(g,t)=>{g.rotation.y=t*.552;});
      break;
    case "toyshop":
      local(-3.591,0,.562,0,trainSet);
      plinth(3.787,-1.72,.885,.518,accent);
      bear(3.787,.518,-1.72,.764,oak);
      table(3.524,2.128,2.547,1.258);
      engine(2.984,.89,2.141);bear(4.028,.89,2.13,.279,pearl);
      gift(-3.784,0,3.114,.773,accent);gift(-3.784,.684,3.114,.455,main);
      break;
    case "workshop":
      hangingStars();
      for(const s of [-1,1]){
        local(3.555*s,0,-2.24,0,wrappingStation);
        local(3.536*s,0,1.711,-s*Math.PI/2,()=>shelf(0,0,2.592,3));
        for(let j=0;j<3;j++)gift(3.652*s+(j-1)*.807,0,3.649,.748,[main,accent,pearl][j]);
        gift(3.652*s,.665,3.649,.558,main);
      }
      break;
    case "reading":
      local(-3.61,0,-2.961,0,()=>hearth());
      shelf(3.577,-2.853,2.772,4);
      readingCorner(-3.529,main);readingCorner(3.529,accent);
      break;
    case "bakery":
      local(3.617,0,-2.81,0,()=>hearth(true));
      for(const s of [-1,1])local(s*3.628,0,1.434,-s*Math.PI/2,servingTray);
      local(-3.51,0,-2.664,0,servingTray);
      break;
    case "cocoa":
      local(3.643,0,-2.765,0,servingTray);
      local(-3.631,0,-2.808,0,()=>hearth());
      tableSetting(3.564,1.881);
      readingCorner(-3.504,accent);
      break;
    case "lodge":
      local(-3.646,0,-2.829,0,skiRack);
      local(3.655,0,-2.829,0,()=>hearth());
      readingCorner(3.566,accent);
      local(-3.601,0,1.11,0,servingTray);
      for(const s of [-1,1])armchair(-3.601,1.11+s*1.43,s===1?Math.PI:0,main);
      break;
  }
  // A single batch of feathered contact shadows grounds the furniture without
  // enabling expensive cube shadow maps on every chandelier and fire.
  const shade=canvasMap(128,128,ctx=>{
    const soft=ctx.createRadialGradient(64,64,8,64,64,64);
    soft.addColorStop(0,"rgba(32,13,15,.65)");
    soft.addColorStop(.55,"rgba(32,13,15,.48)");
    soft.addColorStop(1,"rgba(32,13,15,0)");
    ctx.fillStyle=soft;ctx.fillRect(0,0,128,128);
  });
  const shadows=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({map:shade.map,transparent:true,depthWrite:false}),contact.length);
  contact.forEach((matrix,i)=>shadows.setMatrixAt(i,matrix));
  shadows.name="Interior contact shadows";
  room.add(shadows);
  for(const [parent,group] of batches)for(const batch of group.values()){
    const mesh=new THREE.InstancedMesh(shapes[batch.shape],materials[batch.finish],batch.matrices.length);
    batch.matrices.forEach((matrix,i)=>{
      mesh.setMatrixAt(i,matrix);
      mesh.setColorAt(i,batch.colors[i]);
    });
    mesh.receiveShadow=true;
    mesh.castShadow=batch.finish!=="light";
    mesh.name="Interior "+batch.shape+" "+batch.finish;
    parent.add(mesh);
  }
  return seconds=>{ for(const update of tick)update(seconds); };
}
