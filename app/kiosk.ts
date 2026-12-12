import * as THREE from "three";
import { EXTRA_STALLS } from "../lib/market-stalls";

const signs=["Cocoa & Cider","Handmade Gifts","Gingerbread Bakery","Winter Knits",
  "Christmas Ornaments","Pretzels & Roasts","Toy Workshop","Candy Apples","Winter Storybooks",
  "Pine Candles","Snow Globes","Roasted Chestnuts",...EXTRA_STALLS.map(s=>s.en)];
const lacquers=[0x52312d,0x285d49,0x932133,0x1f5866,0x74162a,0x914623,0x254736,
  0x9e2b30,0x233652,0x43583a,0x305570,0x744029,0x803b22,0x51334c,0xa32933,0x22605e,0x1f4939,0x6c2723];
const oak=0xbb7742, cherry=0xbe2932, green=0x164831, pine=0x2e6739, gold=0xf3b750;
const dark=0x39201b, walnut=0x73371c, cream=0xffedc9, white=0xfff8e8, ice=0xe5f1ff, ink=0x21171c, sky=0x5189a9;
const tau=Math.PI*2;
type P=[number,number,number];
type Finish="timber"|"enamel"|"metal"|"glow"|"glass";

function texture(width:number,height:number,paint:(ctx:CanvasRenderingContext2D)=>void){
  const canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;
  paint(canvas.getContext("2d")!);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  return map;
}

// The cookie is a single die-cut, bevelled gingerbread biscuit. Arms, legs and
// the rounded temples share one outline so the piping follows a real edge.
function biscuit(){
  const shape=new THREE.Shape();
  shape.moveTo(0,.305);
  shape.bezierCurveTo(.064,.305,.079,.246,.042,.206);
  shape.bezierCurveTo(.065,.205,.096,.232,.118,.212);
  shape.bezierCurveTo(.147,.185,.121,.169,.073,.148);
  shape.quadraticCurveTo(.048,.137,.064,.099);
  shape.lineTo(.094,.046);
  shape.bezierCurveTo(.114,.001,.061,-.012,.038,.017);
  shape.lineTo(.012,.057);
  shape.quadraticCurveTo(0,.072,-.012,.057);
  shape.lineTo(-.038,.017);
  shape.bezierCurveTo(-.061,-.012,-.114,.001,-.094,.046);
  shape.lineTo(-.064,.099);
  shape.quadraticCurveTo(-.048,.137,-.073,.148);
  shape.bezierCurveTo(-.121,.169,-.147,.185,-.118,.212);
  shape.bezierCurveTo(-.096,.232,-.065,.205,-.042,.206);
  shape.bezierCurveTo(-.079,.246,-.064,.305,0,.305);
  return new THREE.ExtrudeGeometry(shape,{depth:.029,bevelSize:.005,bevelThickness:.004,bevelSegments:2,curveSegments:6});
}

export function kiosk(room:THREE.Group,index:number,name:string,
  block:(x:number,z:number,hx:number,hz:number)=>void,exitHits:THREE.Object3D[]):(time:number)=>void {
  const primary=lacquers[index]??green;
  const secondary=[3,6,8,10,15,16,1].includes(index)?cherry:green;
  const grain=texture(256,128,c=>{
    c.fillStyle="#fff6e9";c.fillRect(0,0,256,128);
    for(let i=0;i<100;i++){
      c.strokeStyle="rgba(91,47,20,"+(.02+.085*(i%7)/7)+")";
      c.beginPath();
      for(let x=0;x<=256;x+=4)c.lineTo(x,i*1.305+Math.sin(x*.04+i)*1.33+Math.sin(i*.31+x*.017)*3.2);
      c.stroke();
    }
  });
  const materials={
    timber:new THREE.MeshStandardMaterial({map:grain,roughness:.61}),
    enamel:new THREE.MeshStandardMaterial({roughness:.43}),
    metal:new THREE.MeshStandardMaterial({roughness:.25,metalness:.49}),
    glow:new THREE.MeshStandardMaterial({emissive:0xffb950,emissiveIntensity:1.7}),
    glass:new THREE.MeshStandardMaterial({roughness:.14,transparent:true,opacity:.21,depthWrite:false}),
  };
  const geometries=new Map<string,THREE.BufferGeometry>();
  function geometry(key:string,create:()=>THREE.BufferGeometry){
    if(!geometries.has(key))geometries.set(key,create());
    return geometries.get(key)!;
  }
  const box=new THREE.BoxGeometry(), sphere=new THREE.SphereGeometry(.5,12,7);
  const tube=new THREE.CylinderGeometry(.5,.5,1,16),cone=new THREE.ConeGeometry(.5,1,14);
  const hoop=new THREE.TorusGeometry(.45,.05,6,24);
  const bead=new THREE.SphereGeometry(.5,7,4);
  const flared=new THREE.CylinderGeometry(.3,.5,1,14);
  const batches=new Map<THREE.BufferGeometry,Map<Finish,{poses:THREE.Matrix4[],colors:THREE.Color[]}>>();
  let frame=new THREE.Matrix4();
  function at(x:number,y:number,z:number,scale:number,yaw:number,build:()=>void){
    const old=frame;
    const placement=new THREE.Matrix4().makeRotationY(yaw).scale(new THREE.Vector3(scale,scale,scale)).setPosition(x,y,z);
    frame=frame.clone().multiply(placement);build();frame=old;
  }
  const v=new THREE.Vector3(),e=new THREE.Euler(),q=new THREE.Quaternion(),size=new THREE.Vector3();
  function piece(shape:THREE.BufferGeometry,c:number,m:Finish,x:number,y:number,z:number,w:number,h:number,d:number,rot?:P){
    if(!batches.has(shape))batches.set(shape,new Map());
    const entries=batches.get(shape)!;
    if(!entries.has(m))entries.set(m,{poses:[],colors:[]});
    const batch=entries.get(m)!;
    q.setFromEuler(rot?e.set(...rot):e.set(0,0,0));
    batch.poses.push(new THREE.Matrix4().compose(v.set(x,y,z),q,size.set(w,h,d)).premultiply(frame));
    batch.colors.push(new THREE.Color(c));
  }
  function plank(x:number,y:number,z:number,w:number,h:number,d:number,c:number,m:Finish="timber",rot?:P){
    piece(box,c,m,x,y,z,w,h,d,rot);
  }
  function bulb(x:number,y:number,z:number,r:number,c:number,m:Finish="enamel",sy=1,sz=1){
    piece(r<=.03?bead:sphere,c,m,x,y,z,2*r,2*r*sy,2*r*sz);
  }
  function cylinder(x:number,y:number,z:number,r:number,h:number,c:number,m:Finish="enamel",rot?:P){
    piece(tube,c,m,x,y,z,r*2,h,r*2,rot);
  }
  function ring(x:number,y:number,z:number,r:number,c:number,m:Finish="metal",flat=false){
    piece(hoop,c,m,x,y,z,2*r,2*r,2*r,flat?[Math.PI/2,0,0]:undefined);
  }
  function piping(key:string,path:P[],r:number,c:number,m:Finish="enamel"){
    const g=geometry(key,()=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path.map(p=>new THREE.Vector3(...p))),path.length*3,r,6,false));
    piece(g,c,m,0,0,0,1,1,1);
  }
  function star(x:number,y:number,z:number,r:number,c:number,m:Finish="metal"){
    const g=geometry("star",()=>{
      const s=new THREE.Shape();
      for(let i=0;i<10;i++){
        const radius=i%2===0?1:.462;
        const a=i*tau/10;
        if(i===0)s.moveTo(0,1);else s.lineTo(radius*Math.sin(a),radius*Math.cos(a));
      }
      s.closePath();
      return new THREE.ExtrudeGeometry(s,{depth:.17,bevelSegments:1,bevelSize:.032,bevelThickness:.03});
    });
    piece(g,c,m,x,y,z,r,r,r);
  }
  function bow(x:number,y:number,z:number,r:number,c:number){
    for(const s of [-1,1]){
      piece(sphere,c,"enamel",x+s*r*.66,y+.14*r,z,r*1.45,r*.93,r*.62,[0,0,s*.23]);
      plank(x+s*r*.48,y-r*.65,z-r*.08,r*.42,r*1.32,r*.17,c,"enamel",[0,0,s*.48]);
    }
    bulb(x,y,z+.27*r,r*.423,c);
  }
  function cookie(variant:number){
    piece(geometry("biscuit",biscuit),0xb35a26,"enamel",0,0,-.014,1,1,1);
    for(const s of [-1,1]){
      bulb(s*.023,.261,.022,.0066,dark);
      bulb(s*.022,.263,.028,.0023,white);
      bulb(s*.037,.244,.021,.0085,0xe27a5d,"enamel",.71,.37);
      piping("cuff"+s,[[s*.091,.214,.021],[s*.088,.197,.021],[s*.099,.189,.021],[s*.097,.168,.021]],.0039,cream);
      piping("sock"+s,[[s*.04,.032,.021],[s*.052,.048,.021],[s*.068,.044,.021],[s*.084,.057,.021]],.0041,cream);
    }
    piping("smile",[[-.021,.244,.022],[0,.231,.022],[.021,.244,.022]],.0034,white);
    piping("waist",[[-.052,.108,.021],[-.027,.102,.021],[0,.108,.021],[.027,.102,.021],[.052,.108,.021]],.0037,cream);
    bow(0,.196,.026,.029,variant%2?cherry:green);
    for(let i=0;i<2;i++)bulb(0,.132+i*.025,.022,.008,i?cherry:green);
    if(variant%3===1){
      piece(cone,cherry,"enamel",.005,.313,0,.126,.083,.056,[0,0,-.21]);
      bulb(.016,.355,0,.015,cream);
      bulb(0,.289,.018,.057,cream,"enamel",.18,.18);
    }
  }
  function littleHouse(){
    plank(0,.075,0,.203,.15,.163,primary);
    for(const s of [-1,1]){
      plank(.065*s,.188,0,.176,.034,.201,walnut,"timber",[0,0,-s*.556]);
      plank(.065*s,.205,0,.176,.017,.209,ice,"enamel",[0,0,-s*.556]);
      plank(s*.065,.092,.087,.039,.051,.012,cream,"glow");
    }
    plank(0,.052,.087,.045,.104,.012,oak);
    plank(0,.158,0,.123,.095,.151,primary);
    plank(.08,.231,-.045,.033,.102,.042,walnut);
    star(0,.17,.083,.029,gold);
  }
  function ribbonGift(c:number){
    plank(0,.101,0,.226,.204,.213,c,"enamel");
    plank(0,.193,0,.245,.041,.234,c,"enamel");
    plank(0,.109,0,.037,.22,.238,gold,"metal");
    plank(0,.109,0,.249,.22,.038,gold,"metal");
    bow(0,.231,.029,.058,gold);
  }
  function lantern(){
    cylinder(0,.023,0,.106,.045,dark,"metal");
    cylinder(0,.14,0,.069,.194,cream,"glow");
    for(const s of [-1,1])for(const t of [-1,1])cylinder(s*.067,.14,t*.067,.009,.2,gold,"metal");
    piece(cone,gold,"metal",0,.275,0,.263,.11,.263);
    ring(0,.344,0,.045,gold);
    star(0,.14,.092,.063,walnut);
  }
  function candyJar(){
    cylinder(0,.076,0,.098,.152,primary);
    cylinder(0,.144,0,.105,.027,gold,"metal");
    star(0,.072,.1,.036,cream,"enamel");
    for(let k=-1;k<=1;k++){
      const h=.288-.033*Math.abs(k);
      const x=.057*k;
      cylinder(x,h/2+.075,0,.014,h-.15,cream);
      for(let j=0;j<4;j++)cylinder(x,.176+j*.024,0,.015,.012,cherry,"enamel",[.27,0,.263]);
      at(x,h,0,1,k<0?Math.PI:0,()=>{
        piping("candy",[[0,0,0],[.01,.029,0],[.04,.033,0],[.054,.005,0]],.014,cream);
        bulb(.022,.033,0,.015,cherry);
      });
    }
  }
  function packet(c:number){
    plank(0,.123,0,.19,.246,.148,c);
    plank(0,.215,0,.213,.054,.155,walnut);
    cylinder(0,.117,.08,.058,.009,cream,"enamel",[Math.PI/2,0,0]);
    star(0,.117,.088,.045,primary,"enamel");
    bow(0,.212,.089,.039,cherry);
  }
  function pineBough(){
    cylinder(0,.044,0,.062,.088,walnut,"timber");
    for(let i=0;i<3;i++){
      const w=.228-.042*i;
      piece(cone,i%2?green:pine,"enamel",0,.157+i*.061,0,w,.165,w);
      bulb((i%2-.5)*.072,.139+i*.063,w*.295,.015,cherry);
    }
    star(0,.37,0,.039,gold);
  }
  const food=[2,5,7,11,12,14].includes(index);
  function stock(variant:number,side:number){
    // Alternate raw ingredients, gift wrapping and finished pieces on the wall.
    const layout=(variant+(side>0?3:0))%9;
    if(index===2 && (layout===2 || layout===4 || layout===7))candyJar();
    else if(layout===8)pineBough();
    else if(layout===0 || layout===5){
      if(food)packet(layout===0?oak:cream);
      else ribbonGift(layout===0?secondary:cream);
    }else if(layout===3 && index!==13)lantern();
    else product(variant);
  }
  function product(variant:number){
    const tint=[primary,secondary,0xa5272c,0x315f74,gold][variant%5];
    switch(index){
      case 1:
        ribbonGift(tint);
        break;
      case 2:
        cookie(variant);
        break;
      case 3:
        bulb(0,.073,0,.123,tint,"enamel",1.31,.85);
        cylinder(0,.051,0,.129,.094,cream);
        for(let j=0;j<24;j++){
          const a=tau*j/24;
          cylinder(Math.sin(a)*.125,.058,Math.cos(a)*.125,.007,.084,tint);
        }
        bulb(0,.253,0,.049,cream);
        star(0,.15,.094,.043,gold);
        break;
      case 4:
        bulb(0,.139,0,.136,tint,"metal");
        cylinder(0,.277,0,.036,.035,gold,"metal");
        ring(0,.306,0,.024,gold);
        star(0,.136,.135,.068,cream,"enamel");
        for(let j=0;j<12;j++)bulb(.109*Math.sin(j*tau/12),.06,.109*Math.cos(j*tau/12),.009,gold,"metal");
        break;
      case 5:
        piping("pretzel",[[-.105,.072,.018],[.023,.168,0],[.098,.214,.01],[.137,.13,0],[.096,.057,0],
          [0,.029,0],[-.096,.057,0],[-.137,.13,0],[-.098,.214,.01],[-.023,.168,.041],[.105,.072,.036]],.025,0xcf7224);
        for(let j=-3;j<=3;j++)plank(j*.032,.032+j*j*.0036,.024,.009,.009,.007,cream,"enamel",[0,0,.83*j]);
        break;
      case 6:
        plank(0,.081,0,.307,.042,.142,tint);
        plank(-.084,.165,0,.122,.148,.134,oak);
        plank(-.084,.24,0,.149,.028,.173,cherry);
        plank(-.084,.18,0,.073,.058,.142,sky);
        cylinder(.065,.136,0,.055,.157,secondary,"enamel",[0,0,Math.PI/2]);
        cylinder(.104,.205,0,.019,.069,dark);
        cylinder(.104,.235,0,.03,.025,gold,"metal");
        for(const side of [-1,1])for(let j=-1;j<=1;j++){
          cylinder(j*.102,.044,side*.079,.042,.025,ink,"enamel",[Math.PI/2,0,0]);
          cylinder(j*.102,.044,side*.095,.022,.012,gold,"metal",[Math.PI/2,0,0]);
        }
        break;
      case 7:
        cylinder(0,.012,0,.131,.024,cream);
        bulb(0,.121,0,.114,cherry,"enamel",.95);
        cylinder(0,.283,0,.012,.198,oak,"timber");
        bow(0,.243,.023,.041,secondary);
        for(let j=0;j<17;j++)bulb(Math.sin(j*tau/17)*.096,.067+.012*Math.sin(j*9),Math.cos(j*tau/17)*.096,.013,cream);
        break;
      case 8:
        for(let j=-1;j<=1;j++){
          const h=.29+.031*Math.sin(j*4+variant);
          plank(j*.091,h/2,0,.083,h,.202,[primary,secondary,walnut][j+1],"enamel");
          for(const y of [.041,h-.047])plank(j*.091,y,.105,.082,.011,.011,gold,"metal");
          star(j*.091,h*.642,.109,.022,gold);
        }
        break;
      case 9:
        cylinder(0,.021,0,.121,.039,gold,"metal");
        cylinder(0,.143,0,.084,.229,variant%2?cream:tint);
        cylinder(0,.266,0,.005,.027,ink);
        bulb(0,.303,0,.019,cream,"glow",1.91);
        bow(0,.102,.081,.045,variant%2?cherry:cream);
        break;
      case 10:
        cylinder(0,.038,0,.126,.076,walnut,"timber");
        cylinder(0,.075,0,.13,.019,gold,"metal");
        bulb(0,.105,0,.104,ice,"enamel",.276);
        at(0,.113,0,.561,0,littleHouse);
        for(let i=0;i<8;i++)bulb(.091*Math.sin(i*3.16),.132+i*.021,.057*Math.cos(i*4),.005,white);
        bulb(0,.203,0,.154,0x9ddcff,"glass");
        break;
      case 11:
        piece(flared,oak,"timber",0,.083,0,.253,.164,.253,[Math.PI,0,0]);
        cylinder(0,.163,0,.132,.027,cream);
        for(let i=0;i<10;i++){
          const x=.085*Math.cos(i*2.399)*Math.sqrt(i/10),z=.085*Math.sin(i*2.399)*Math.sqrt(i/10);
          const y=.239-i*.0067;
          bulb(x,y,z,.041,walnut);
          piece(cone,oak,"timber",x,y+.027,z,.055,.045,.055);
        }
        star(0,.095,.112,.031,cherry);
        break;
      case 12:
        cylinder(0,.012,0,.147,.024,white);
        for(let j=0;j<3;j++)plank(0,.045+.038*j,0,.197,.037,.197,0xd88626,"enamel",[0,.167-j*.083,0]);
        for(let k=-2;k<=2;k++){
          plank(k*.041,.145,0,.009,.017,.193,gold,"enamel");
          plank(0,.145,k*.041,.193,.017,.009,gold,"enamel");
        }
        bulb(0,.178,0,.052,cream,"enamel",.63);
        bulb(.022,.216,0,.024,cherry);
        break;
      case 13:
        lantern();
        break;
      case 14:
        cylinder(0,.016,0,.137,.032,0xd58840);
        cylinder(0,.036,0,.127,.014,cherry);
        cylinder(0,.064,0,.141,.045,0xefbd76);
        for(let j=0;j<14;j++){
          const a=j*tau/14;
          bulb(Math.cos(a)*.109,.086,Math.sin(a)*.109,.032,cream,"enamel",.497);
        }
        bulb(0,.085,0,.068,cherry,"enamel",.353);
        break;
      case 15:
        littleHouse();
        break;
      case 16:
        ring(0,.146,0,.133,pine,"enamel");
        for(let j=0;j<19;j++){
          const a=tau*j/19,x=.117*Math.cos(a),y=.146+.117*Math.sin(a);
          piece(bead,j%2?green:pine,"enamel",x,y,0,.084,.063,.053,[0,0,a+.92]);
          if(j%3===0)bulb(x,y,.031,.016,cherry);
        }
        bow(0,.257,.044,.057,cherry);
        break;
      case 17:
        bulb(0,.049,0,.032,walnut);
        piece(flared,gold,"metal",0,.132,0,.245,.17,.245);
        ring(0,.062,0,.134,gold,"metal",true);
        bulb(0,.207,0,.076,gold,"metal");
        ring(0,.295,0,.043,gold);
        bow(0,.245,.071,.048,tint);
        break;
    }
  }
  // Back wall, exposed rafters, pine-board floor and carved threshold.
  const stain=[0x83432c,0x954f2b,0x8c4525,0x9c522e,0xac6136];
  plank(0,-.065,0,3.6,.079,3,dark);
  for(let j=0;j<18;j++){
    plank((j-8.5)*.2,-.015,0,.196,.03,3,stain[(j*3)%5]);
  }
  plank(0,.003,1.458,3.6,.014,.079,dark);
  plank(0,.015,1.419,3.6,.012,.023,gold,"metal");
  plank(0,.008,.48,2.757,.013,1.44,primary,"enamel");
  for(const side of [-1,1])for(const i of [0,1]){
    plank(side*(1.321-.043*i),.016,.48,.014,.005,1.321-.085*i,gold,"enamel");
    plank(0,.016,.48+side*(.659-.043*i),2.642-.085*i,.005,.014,gold,"enamel");
  }
  for(let j=-5;j<=5;j++)plank(j*.191,.018,1.036,.058,.006,.058,cream,"enamel",[0,Math.PI/4,0]);
  const threshold=new THREE.Mesh(new THREE.BoxGeometry(1.72,.063,.29),materials.timber);
  threshold.position.set(0,.028,1.346);threshold.visible=false;
  room.add(threshold);exitHits.push(threshold);
  plank(0,1.425,-1.49,3.6,2.85,.02,dark);
  for(let j=0;j<18;j++)plank(0,(j+.5)*.157,-1.454,3.562,.154,.062,stain[(j*7)%5]);
  for(const y of [.153,.789,2.772])plank(0,y,-1.411,3.6,.107,.087,dark);
  for(const s of [-1,1]){
    // Open side windows. Low wings keep the entrance and both customers visible.
    plank(1.754*s,.43,-.027,.087,.86,2.942,primary);
    for(let i=0;i<9;i++)plank(1.703*s,.409,-1.327+i*.316,.028,.7,.288,stain[i%5]);
    plank(s*1.684,.857,-.452,.202,.077,2.014,walnut);
    for(const z of [-1.38,.477]){
      plank(1.712*s,1.445,z,.132,2.89,.138,dark);
      plank(1.641*s,1.442,z,.023,2.88,.048,oak);
    }
    plank(s*1.721,2.796,-.455,.144,.167,1.978,dark);
    plank(s*1.71,1.787,-.394,.062,1.828,.044,oak);
    plank(s*1.71,2.212,-.447,.057,.044,1.8,oak);
    plank(s*1.641,.371,.967,.298,.74,1.002,primary);
    plank(s*1.619,.761,.967,.357,.065,1.032,walnut);
    plank(s*1.616,.721,.967,.361,.018,1.038,gold,"metal");
    block(s*1.616,.967,.183,.519);
    // Keep the visitor side cabinet clear at shoulder height.
    for(let j=0;j<2;j++)at(s*1.606,.794,.762+j*.408,.79,-s*.864,()=>j===1?(food?packet(oak):ribbonGift(secondary)):product(10+j));
    const x=s*1.102;
    for(const t of [-1,1])plank(x+t*.475,1.487,-1.335,.057,1.579,.16,walnut);
    for(let i=0;i<3;i++){
      const h=.788+.507*i;
      plank(x,h,-1.259,1.008,.071,.313,walnut);
      plank(x,h,-1.096,1.009,.019,.016,gold,"metal");
      for(let j=-1;j<=1;j++)at(x+j*.291,h+.037,-1.266,.832,.099*-j,()=>stock(i*3+j+1,s));
    }
    plank(x,2.259,-1.273,1.017,.112,.318,dark);
    // A small pendant suspended from each rear bracket.
    cylinder(s*1.405,2.56,-.434,.013,.552,dark);
    at(s*1.405,1.964,-.434,1.01,0,lantern);
  }
  plank(0,2.849,-1.123,3.6,.098,.744,walnut);
  for(const s of [-1,1]){
    for(let j=0;j<11;j++){
      const x=s*(.181+j*.102),y=2.226-.108*Math.sin(j*Math.PI/10);
      bulb(x,y,-1.031,.066,j%2?green:pine,"enamel",.777);
      bulb(x,y-.025,-.968,j%3===1?.023:.015,j%3===1?cherry:cream,j%3===1?"metal":"glow");
    }
    bow(s*1.184,2.209,-.992,.097,cherry);
    for(let i=0;i<6;i++){
      const z=.555+i*.164;
      plank(s*1.626,.36,z,.303,.521,.148,walnut);
    }
    for(const y of [.051,.682])plank(s*1.611,y,.969,.311,.044,1.016,oak);
    plank(s*1.612,.448,1.456,.297,.589,.026,walnut);
    plank(s*1.612,.427,1.472,.257,.482,.009,gold,"metal");
    plank(s*1.612,.427,1.479,.24,.465,.004,primary);
    star(s*1.612,.426,1.483,.077,gold);
  }
  const board=texture(1380,270,ctx=>{
    ctx.fillStyle="#"+primary.toString(16).padStart(6,"0");ctx.fillRect(0,0,1380,270);
    ctx.strokeStyle="#eeb463";ctx.lineWidth=5;ctx.strokeRect(10,10,1360,250);
    ctx.lineWidth=2;ctx.strokeRect(18,18,1344,234);
    ctx.textAlign="center";
    ctx.fillStyle="#fff0cd";
    ctx.font="600 112px 'Songti SC', Georgia, serif";
    ctx.fillText(name,690,148,1110);
    ctx.font="italic 57px Georgia, serif";ctx.fillStyle="#ffcd82";
    ctx.fillText(name===signs[index]?"Jingle Junction":signs[index]??"Jingle Junction",690,218,1160);
  });
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(2.114,.414),
    new THREE.MeshStandardMaterial({map:board,emissiveMap:board,emissive:0xffffff,emissiveIntensity:.42}));
  sign.position.set(0,2.461,-1.076);room.add(sign);
  plank(0,2.461,-1.147,2.212,.503,.119,dark);
  for(const side of [-1,1])star(side*.881,2.46,-1.067,.077,gold);
  for(let j=-18;j<=18;j++){
    const x=j*.089,y=2.741+.099*Math.abs(Math.sin(j*Math.PI/12));
    bulb(x,y,-.988,.068,j%2?green:pine,"enamel",.771);
    bulb(x,y-.032,-.927,j%4===0?.041:.023,j%4===0?cherry:cream,j%4===0?"metal":"glow");
  }
  // A low central counter leaves a clean eye-line to the proprietor.
  block(0,-.47,1.637,.22);
  plank(0,.37,-.47,3.214,.74,.391,primary);
  for(let j=-2;j<=2;j++){
    const x=j*.619;
    plank(x,.417,-.271,.594,.572,.032,walnut);
    plank(x,.417,-.249,.551,.529,.019,gold,"metal");
    plank(x,.417,-.237,.532,.511,.01,primary);
    star(x,.42,-.227,j===0?.139:.091,gold,j===0?"glow":"metal");
  }
  plank(0,.054,-.467,3.261,.107,.441,dark);
  plank(0,.775,-.47,3.274,.09,.44,oak);
  plank(0,.739,-.247,3.276,.017,.013,gold,"metal");
  for(const s of [-1,1]){
    plank(s*.733,.835,-.453,.945,.029,.376,walnut);
    plank(s*.733,.853,-.453,.922,.012,.355,cream,"enamel");
    for(let j=-1;j<=1;j++)at(s*.733+j*.305,.86,-.454,.925,-.093*j,()=>{
      if(index===2 && j===s)candyJar();
      else product(j+4+(s>0?3:0));
    });
  }
  plank(-1.394,.865,-.47,.287,.09,.284,dark);
  plank(-1.394,.963,-.514,.277,.152,.182,gold,"metal");
  plank(-1.394,.986,-.414,.207,.073,.019,ink,"enamel");
  for(let j=-2;j<=2;j++)cylinder(-1.394+j*.047,.93,-.36,.016,.042,cream);
  // A hand bell on the other end of the till.
  cylinder(1.407,.838,-.42,.099,.035,dark);
  bulb(1.407,.871,-.42,.086,gold,"metal",.69);
  cylinder(1.407,.941,-.42,.018,.039,gold,"metal");
  const batchGroup=new THREE.Group();room.add(batchGroup);
  for(const [shape,surfaces] of batches)for(const [finish,batch] of surfaces){
    const mesh=new THREE.InstancedMesh(shape,materials[finish],batch.poses.length);
    batch.poses.forEach((pose,i)=>{
      mesh.setMatrixAt(i,pose);mesh.setColorAt(i,batch.colors[i]);
    });
    mesh.castShadow=finish!=="glow"&&finish!=="glass";
    mesh.receiveShadow=true;
    mesh.name="Kiosk "+finish;
    batchGroup.add(mesh);
  }
  return time=>{materials.glow.emissiveIntensity=1.56+.122*Math.sin(time*2.4+index);};
}
