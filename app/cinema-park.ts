import * as T from "three";
import { batchMarketScenery } from "./market-rendering";
import { roundabout, outfits } from "./town";
import { seatAvatar, saddleGrip } from "./market-avatar";
import type { AvatarId } from "./market-scene";

const tau=Math.PI*2;
export function buildPark(scene:T.Scene){
 const root=new T.Group(),rotor=new T.Group(),lights=new T.Group();
 const gold=new T.MeshStandardMaterial({color:0xf5b858,metalness:.43,roughness:.28,emissive:0x603108}),
 ivory=new T.MeshStandardMaterial({color:0xffe7b9}),red=new T.MeshStandardMaterial({color:0x9f1f31}),
 navy=new T.MeshStandardMaterial({color:0x0f3344}),dark=new T.MeshStandardMaterial({color:0x3c1c18}),
 lit=new T.MeshBasicMaterial({color:new T.Color(4,2.35,.74)}),snow=new T.MeshStandardMaterial({color:0xe1efff});
 const put=(g:T.Object3D,geo:T.BufferGeometry,m:T.Material,x:number,y:number,z:number)=>{
   const mesh=new T.Mesh(geo,m); mesh.position.set(x,y,z);g.add(mesh);return mesh;
 };
 const ball=(g:T.Object3D,m:T.Material,x:number,y:number,z:number,a:number,b=a,c=a)=>{
   const q=put(g,new T.SphereGeometry(1,12,8),m,x,y,z);q.scale.set(a,b,c);return q;
 };
 const drum=(g:T.Object3D,m:T.Material,r:number,y:number,h:number,x=0,z=0)=>put(g,new T.CylinderGeometry(r,r,h,r>.5?64:10),m,x,y,z);
 const pipe=(g:T.Object3D,m:T.Material,points:number[][],r:number)=>put(g,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),12,r,6),m,0,0,0);
 for(const [r,y,h,m] of [[4.28,.07,.2,navy],[4.12,.19,.08,gold],[4,.27,.15,red],[3.98,.37,.07,ivory],[1.08,2.31,4,navy],[1.23,.54,.22,gold],[1.31,4,.18,gold],[4.25,4.48,.32,navy],[4.3,4.3,.08,gold],[4.31,4.68,.1,gold]] as const)drum(root,m,r,y,h);
 for(let i=0;i<24;i++){
   const a=i*tau/24,s=Math.sin(a),c=Math.cos(a);
   put(root,new T.CylinderGeometry(.36,4.35,1.63,4,1,true,a,tau/24),i%2?red:ivory,0,5.52,0);
   pipe(root,gold,[[s*4.34,4.71,c*4.34],[s*2.4,5.53,c*2.4],[s*.34,6.35,c*.34]],.045);
   ball(root,gold,4.21*s,4.38,4.21*c,.56,.39,.14).rotation.y=a;
   ball(root,red,4.29*s,4.38,4.29*c,.46,.31,.11).rotation.y=a;
   ball(root,lit,4.39*s,4.38,4.39*c,.085);
   if(i%2===0) {
     drum(root,gold,.066,2.2,3.68,s*1.08,c*1.08);
     ball(root,ivory,s*1.075,2.25,c*1.075,.23,1.28,.11).rotation.y=a;
   }
   ball(root,snow,4.16*s,4.75,4.16*c,.65,.13,.24).rotation.y=a;
   for(let j=0;j<6;j++) {
     const r=.56+j*.63;
     ball(lights,lit,r*s,6.32-(r-.4)*.41,r*c,.067);
     const b=a+j*tau/144;
     ball(lights,lit,4.32*Math.sin(b),4.68,4.32*Math.cos(b),.055);
   }
 }
 drum(root,red,.42,6.34,.18);drum(root,gold,.065,6.88,1.1);
 ball(root,lit,0,7.48,0,.14);
 put(root,new T.BoxGeometry(1.28,.56,.05),red,.65,7.06,0);
 function sleigh(){
   const bed=new T.Group();
   const board=(m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number)=>put(bed,new T.BoxGeometry(w,h,d),m,x,y,z);
   board(dark,0,-.112,0,1.676,.166,.966);
   board(gold,0,-.046,0,1.69,.036,1.016);
   board(red,0,.015,0,1.616,.093,.98);
   board(navy,0,.095,0,1.445,.071,.917);
   board(red,-.74,.308,0,.097,.493,1.012);
   board(gold,-.74,.567,0,.106,.049,1.041);
   for(const side of [-1,1]){
     const z=side*.475;
     board(red,0,.109,z,1.643,.243,.089);
     board(gold,0,.042,z+side*.046,1.64,.026,.014);
     pipe(bed,gold,[[-.738,.553,z],[-.56,.337,z],[-.29,.23,z],[.505,.23,z],[.764,.368,z]],.029);
     ball(bed,red,-.598,.219,z,.204,.185,.045);
     ball(bed,red,.663,.185,z,.17,.155,.051);
     ball(bed,lit,.766,.364,z,.067);
     ball(bed,gold,-.742,.568,z,.052);
     for(let i=-3;i<=3;i++){
       board(gold,i*.175,.132,z+side*.052,.061,.061,.015).rotation.z=Math.PI/4;
     }
     for(const x of [-.54,.55]){
       board(navy,x,-.265,z*.72,.089,.204,.086);
     }
     pipe(bed,gold,[[-.92,-.325,.72*z],[-.68,-.358,.72*z],[.5,-.358,.72*z],[.887,-.31,.72*z],[.977,-.153,.72*z],[.888,-.092,.72*z]],.048);
   }
   batchMarketScenery(bed,[...bed.children],new Set(),new Set());
   return bed;
 }
 const sled=sleigh();
 const mounts:{horse:T.Group;pole:T.Mesh;support:T.Group;grip:T.Group;carriage:T.Group;irons:T.Group}[]=[];

 for(let i=0;i<8;i++){
   const a=i*tau/8,peg=new T.Group(),h=new T.Group();
   peg.position.set(Math.sin(a)*2.96,0,Math.cos(a)*2.96);peg.rotation.y=a;
   const support=new T.Group();
   const pole=drum(peg,gold,.039,2.34,3.9,.582);
   rotor.add(peg);peg.add(support);support.add(h);
   const grip=new T.Group();
   drum(grip,gold,.023,0,.52).rotation.x=Math.PI/2;
   for(const k of [-1,1])ball(grip,ivory,0,0,k*.255,.04);
   drum(grip,gold,.026,0,.285,.144).rotation.z=Math.PI/2;
   const carriage=i===0?sled:sled.clone();
   support.add(grip,carriage);
   const irons=new T.Group();
   for(const s of [-1,1]){
     pipe(h,dark,[[-.033,.324,s*.127],[-.034,.238,s*.239],[-.023,.175,s*.284]],.023);
     put(irons,new T.BoxGeometry(.187,.022,.269),gold,.065,0,s*.388).rotation.z=-.198;
     pipe(irons,gold,[[.057,.013,s*.514],[.057,.092,s*.514],[.032,.166,s*.482],
        [.005,.187,s*.399],[-.023,.167,s*.285],[-.028,.013,s*.259]],.013);
   }
   batchMarketScenery(irons,[...irons.children],new Set(),new Set());
   support.add(irons);
   mounts.push({horse:h,pole,support,grip,carriage,irons});
   const coat=i%3===1?dark:ivory,saddle=i%2?navy:red;
   ball(h,coat,0,0,0,.69,.29,.24);
   ball(h,coat,.49,.28,0,.23,.48,.19).rotation.z=-.48;
   ball(h,coat,.76,.61,0,.31,.17,.165).rotation.z=-.45;
   ball(h,dark,.98,.5,0,.12,.11,.14);
   for(const k of [-1,1]){
     ball(h,coat,.58,.825,k*.09,.054,.14,.046).rotation.z=.29;
     ball(h,navy,.76,.68,k*.149,.039);
     ball(h,gold,.73,.687,k*.17,.012);
     pipe(h,gold,[[.94,.56,.15*k],[.62,.46,.21*k],[.236,.312,.187*k]],.016);
     for(const f of [-1,1]){
       const x=f*.44,foot=x+f*.29+k*.14;
       pipe(h,coat,[[x,.02,k*.135],[x+f*.23,-.26,k*.155],[foot,-.62+k*f*.14,k*.16]],.086);
       ball(h,dark,foot,-.63+k*f*.14,k*.16,.108,.082,.101);
     }
   }
   for(let j=0;j<9;j++)ball(h,gold,.23+j*.041,.25+j*.061,0,.108,.121,.135);
   pipe(h,gold,[[-.46,.13,0],[-.79,.06,0],[-.96,-.25,0],[-1.14,-.36,0]],.094);
   ball(h,gold,-.106,.21,0,.331,.14,.259);
   ball(h,saddle,-.106,.242,0,.322,.124,.248);
   ball(h,saddle,-.106,.337,0,.246,.032,.165);
 }
 // Bake only static pieces, before positioning the assembly.
 batchMarketScenery(root,[...root.children],new Set(),new Set());
 batchMarketScenery(lights,[...lights.children],new Set(),new Set());
 // Share eight rigid horse meshes with independently phased vertical movement.
 for (const {horse} of mounts) {
   const parent=horse.parent!;parent.remove(horse);
   batchMarketScenery(horse,[...horse.children],new Set(),new Set());
   parent.add(horse);
 }
 root.add(rotor,lights);root.position.set(roundabout.x,0,roundabout.z);scene.add(root);
 const glow=new T.PointLight(0xffa139,24,10);glow.position.set(0,3.75,0);root.add(glow);
 const saddleY=.369,seatX=-.106;
 const passengerPoint=new T.Vector3();
 return (seconds:number,festival:boolean,passenger?:T.Group,slot=0)=>{
   rotor.rotation.y=seconds*tau/12; lights.visible=festival;
   glow.intensity=festival?66+Math.sin(seconds*3)*9:26;
   const selected=T.MathUtils.euclideanModulo(Math.floor(slot),mounts.length);
   const id:AvatarId=passenger?.userData.avatarMotion?.id??"visitor";
   const carriageRide=id==="snowman"||id==="reindeer";
   const size=carriageRide ? (id==="reindeer"?.815:.893) : id==="gingerbread"?1.115:1;
   mounts.forEach(({horse,pole,support,grip,carriage,irons},i)=>{
     const occupied=!!passenger&&i===selected;
     const sledRide=occupied&&carriageRide;
     support.position.y=1.338+(sledRide?.113:.197)*Math.sin(seconds*2.62+i*Math.PI/2);
     pole.position.x=sledRide?-.739:.582;
     horse.visible=grip.visible=irons.visible=!sledRide;
     irons.position.y=occupied&&id==="gingerbread"?.132:.018;
     carriage.visible=sledRide;
     const bar=saddleGrip(occupied?id:"visitor");
     grip.position.set(seatX+bar.forward*(occupied?size:1),saddleY+bar.height*(occupied?size:1),0);
     if(!occupied||!passenger)return;
     passenger.scale.setScalar(size);
     passengerPoint.set(sledRide?0:seatX,sledRide?.13:saddleY,0);
     support.localToWorld(passengerPoint);
     if(passenger.parent)passenger.parent.worldToLocal(passengerPoint);
     passenger.position.copy(passengerPoint);
     seatAvatar(passenger,passengerPoint.y,"carousel");
     passenger.rotation.set(0,rotor.rotation.y+i*tau/8+Math.PI/2,0);
   });
 };
}

// Gold couching and embroidered hems follow the same animated fabric UVs.
function embroidery(color:string,pattern:number){
 const canvas=document.createElement("canvas");
 canvas.width=canvas.height=512;
 const ctx=canvas.getContext("2d")!;
 ctx.fillStyle=color;ctx.fillRect(0,0,512,512);
 ctx.strokeStyle="#f7cc78";ctx.lineCap="round";ctx.lineJoin="round";
 const line=(width:number,...points:[number,number][])=>{
   ctx.lineWidth=width;ctx.beginPath();points.forEach(([x,y])=>ctx.lineTo(x,y));ctx.stroke();
 };
 for(const i of [7,15,43,50])line(i===15?5:2,[0,512-i],[512,512-i]);
 for(const x of [7,17,495,505])line(3,[x,0],[x,512]);
 for(let i=0;i<16;i++){
   const x=32*i;
   line(3,[x,482],[x+9,474],[x+22,490],[x+32,482]);
   line(2,[x+11,482],[x+16,487],[x+21,482]);
 }
 ctx.save();ctx.translate(256,186);
 const count=[6,6,8,8,10][pattern];
 for(let i=0;i<count;i++){
   ctx.rotate(2*Math.PI/count);
   line(4,[0,-9],[0,-69]);
   line(3,[-14,-58],[0,-40],[14,-58]);
   line(3,[-10,-39],[0,-27],[10,-39]);
   line(3,[0,-65],[6,-74],[0,-82],[-6,-74],[0,-65]);
   line(2,[0,-14],[14,-20],[19,-15]);
 }
 ctx.restore();
 ctx.fillStyle="#ffe2a7";
 for(let i=0;i<7;i++){
   const x=76+i*60;
   ctx.beginPath();ctx.moveTo(x,413);ctx.lineTo(x+5,427);ctx.lineTo(x,441);ctx.lineTo(x-5,427);ctx.fill();
 }
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}
export function dress(root:T.Group,id:AvatarId){
 const cloth=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.86});
 const geo=new T.PlaneGeometry(1,1,30,22);
 const pos=geo.attributes.position,base=pos.clone();
 const cape=new T.Mesh(geo,cloth);
 cape.visible=false;root.add(cape);
 const snow=id==="snowman",deer=id==="reindeer",cookie=id==="gingerbread";
 const size=snow?.46:id==="santa"?.349:deer?.426:cookie?.214:.266;
 const height=snow?1.02:deer?.97:cookie?.87:1.084;
 let current=-1;
 cloth.addEventListener("dispose",()=>cloth.map?.dispose());
 return (index:number,time:number,hidden:boolean)=>{
   cape.visible=index>0&&!hidden;root.userData.capeVisible=cape.visible;if(!cape.visible)return;
   if(current!==index){
     cloth.map?.dispose();cloth.map=embroidery(outfits[index].color,index);cloth.needsUpdate=true;current=index;
   }
   for(let i=0;i<base.count;i++){
     const x=base.getX(i),t=.5-base.getY(i),w=.74+.47*t;
     const bag=id==="visitor"?.092*Math.sin(Math.min(1,t*1.57)*Math.PI*.75):0;
     const wrap=x*(3.12-t*.94);
     pos.setXYZ(i,Math.sin(wrap)*w*size*1.31,
       height-t*(cookie?.58:.76)+.035*t*Math.cos(time*3+x*9)-.038*x*x,
       -Math.cos(wrap)*(size+bag)-.016-t*.215+t*.032*Math.cos(x*28+time*2.6));
   }
   pos.needsUpdate=true;geo.computeVertexNormals();
 };
}
