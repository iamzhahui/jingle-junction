import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

type Pos = [number, number, number];
type Serving = { mesh: THREE.Mesh; pivot: THREE.Vector3; liquid: boolean };
const tau = Math.PI * 2;
const cream=0xffebc5, pearl=0xfff7e9, cherry=0xc42531, holly=0x21543c, leaf=0x60943c;
const gold=0xe8ac49, maple=0xb76525, cacao=0x55271e, toasted=0x8a431a, honey=0xffc354;
const pastry=0xd78334, spice=0x442822, silver=0xe7e5d7, berry=0xb72843;

/**
 * Table origin is passed in the room's local frame. Model in centimetres and
 * compensate only the two compressed axes of the small dining rooms.
 */
export function tableService(space:THREE.Group,scale:number) {
  const pivot=new THREE.Group(), tray=new THREE.Group();
  pivot.name="Table service";
  pivot.scale.set(.01/scale,.01,.01/scale);
  space.add(pivot);pivot.add(tray);

  const ceramic=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.42});
  const plated=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.29,metalness:.53});
  const edible=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.61});
  const cube=new THREE.BoxGeometry();
  const soft=new RoundedBoxGeometry(1,1,1,2,.13);
  const bead=new THREE.SphereGeometry(1,9,6);
  const sphere=new THREE.SphereGeometry(1,18,12);
  const cylinder=new THREE.CylinderGeometry(1,1,1,32);
  const hoop=new THREE.TorusGeometry(1,.04,6,42);
  const q=new THREE.Quaternion(),e=new THREE.Euler(),v=new THREE.Vector3(),n=new THREE.Vector3();
  const matrix=new THREE.Matrix4(),normal=new THREE.Matrix3(),rgb=new THREE.Color();

  // The cutlery and plate each take one draw; each movable portion gets one
  // more, including every seed, pleat, garnish and detail on that portion.
  let positions:number[]=[],normals:number[]=[],colors:number[]=[],indices:number[]=[];
  let frame=new THREE.Matrix4();
  function local(x:number,y:number,z:number,yaw:number,build:()=>void){
    const old=frame;
    frame=frame.clone().multiply(new THREE.Matrix4().makeRotationY(yaw).setPosition(x,y,z));
    build();
    frame=old;
  }
  function piece(shape:THREE.BufferGeometry,c:number,x=0,y=0,z=0,w=1,h=1,d=1,rot?:Pos){
    q.setFromEuler(rot?e.set(...rot):e.set(0,0,0));
    matrix.compose(v.set(x,y,z),q,n.set(w,h,d)).premultiply(frame);
    normal.getNormalMatrix(matrix);
    rgb.setHex(c);
    const p=shape.getAttribute("position"),norm=shape.getAttribute("normal");
    const start=positions.length/3;
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).applyMatrix4(matrix);
      n.fromBufferAttribute(norm,i).applyNormalMatrix(normal);
      positions.push(v.x,v.y,v.z);normals.push(n.x,n.y,n.z);colors.push(rgb.r,rgb.g,rgb.b);
    }
    const index=shape.index;
    if(index)for(let i=0;i<index.count;i++)indices.push(start+index.getX(i));
    else for(let i=0;i<p.count;i++)indices.push(start+i);
  }
  function batch(material:THREE.Material){
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute("normal",new THREE.Float32BufferAttribute(normals,3));
    geometry.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
    geometry.setIndex(indices);
    positions=[];normals=[];colors=[];indices=[];
    const mesh=new THREE.Mesh(geometry,material);
    mesh.castShadow=true;mesh.receiveShadow=true;tray.add(mesh);
    return mesh;
  }
  function block(c:number,x:number,y:number,z:number,w:number,h:number,d:number,rot?:Pos,rounded=false){
    piece(rounded?soft:cube,c,x,y,z,w,h,d,rot);
  }
  function oval(c:number,x:number,y:number,z:number,rx:number,ry=rx,rz=rx,rot?:Pos){
    piece(rx>1.65?sphere:bead,c,x,y,z,rx,ry,rz,rot);
  }
  function disk(c:number,x:number,y:number,z:number,r:number,h:number,rot?:Pos){
    piece(cylinder,c,x,y,z,r,h,r,rot);
  }
  function rim(c:number,x:number,y:number,z:number,r:number,thickness=.16){
    if(Math.abs(thickness-r*.04)<.01)piece(hoop,c,x,y,z,r,r,r,[Math.PI/2,0,0]);
    else {
      const g=new THREE.TorusGeometry(r,thickness,6,44);
      piece(g,c,x,y,z,1,1,1,[Math.PI/2,0,0]);g.dispose();
    }
  }
  function curve(c:number,r:number,path:Pos[],closed=false){
    const line=new THREE.CatmullRomCurve3(path.map(p=>new THREE.Vector3(...p)),closed);
    const g=new THREE.TubeGeometry(line,Math.max(path.length*3,12),r,7,closed);
    piece(g,c);g.dispose();
  }
  function lathe(c:number,profile:[number,number][]){
    const g=new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),44);
    piece(g,c);g.dispose();
  }

  const portions:Serving[]=[];
  function bite(x:number,y:number,z:number,build:()=>void,liquid=false){
    build();
    const mesh=batch(edible);
    mesh.geometry.translate(-x,-y,-z);
    mesh.position.set(x,y,z);
    portions.push({mesh,pivot:mesh.position.clone(),liquid});
  }
  function crockery(mug:boolean,bowl:boolean,gift:boolean,cupColor:number){
    // Walnut tray, routed lip and a linen napkin.
    block(0x593022,0,1,0,70,1.95,49,undefined,true);
    block(0x93502e,0,2,0,68,.46,47,undefined,true);
    for(const s of [-1,1]){
      block(cacao,0,2.48,s*23.62,66,1.46,1.2,undefined,true);
      block(cacao,s*34.07,2.46,0,1.35,1.46,45,undefined,true);
      block(0x71351f,s*32.16,2.26,0,.64,.08,40);
    }
    block(cherry,0,2.385,0,43,.31,45);
    for(const s of [-1,1]){
      block(cream,s*19.81,2.55,0,.23,.05,44.9);
      block(gold,s*19.17,2.55,0,.19,.05,44.9);
    }
    if(gift){
      block(0xffe8be,0,2.62,0,30,.14,30,[0,.12,0]);
    }else{
      lathe(pearl,[[0,2.61],[13,2.61],[16,3.10],[19,4.63],[18.78,5.15],[15,3.72],[13,3.55],[0,3.55]]);
      rim(gold,0,5.10,0,18.73,.226);
      rim(holly,0,4.64,0,17.36,.163);
      if(mug){
        lathe(cupColor,[[0,3.58],[7,3.58],[8.42,4.41],[9.57,18.17],[9.35,18.54],[8.87,18.54],[8.67,17.88],[7.58,5.19],[0,5.19]]);
        rim(gold,0,18.48,0,9.306,.314);
        rim(gold,0,5.053,0,8.41,.24);
        curve(cupColor,1.103,[[8.57,15.52,0],[13.72,15.94,0],[15.37,12.31,0],[13.64,8.45,0],[8.03,7.27,0]]);
        for(let j=0;j<8;j++)local(0,0,0,j*tau/8,()=>{
          for(let k=0;k<3;k++)block(cream,0,11.46,9.068,.284,4.18,.22,[-.081,0,k*Math.PI/3]);
          oval(cherry,0,11.46,9.26,.386);
        });
      }else if(bowl){
        lathe(holly,[[0,3.56],[7.65,3.56],[10.91,5.2],[13.48,8.54],[14.37,12.53],
          [14.14,12.78],[13.63,12.62],[12.81,8.69],[10.44,5.74],[7.58,4.27],[0,4.27]]);
        rim(gold,0,12.66,0,14.08,.283);
        rim(gold,0,8.47,0,13.42,.136);
      }
      block(cream,25.55,2.46,0,8.02,.45,29,[0,-.056,0]);
      block(holly,25.54,2.705,7.4,8.18,.16,2.48,[0,-.056,0]);
    }
    batch(ceramic);

    for(const s of [-1,1]){
      block(gold,0,3.25,s*23.63,63,.155,.37);
      for(const end of [-1,1])oval(gold,s*34,3.27,end*19,.41,.18,.41);
    }
    if(!gift){
      block(silver,25.6,3.39,3,1.214,.66,19,undefined,true);
      if(bowl||mug){
        oval(silver,25.6,3.46,-8.74,2.71,.51,4.02);
      }else{
        block(silver,25.19,3.39,-7.33,2.11,.58,11,undefined,true);
        block(silver,-25.31,3.04,4.21,1.21,.47,17.915,undefined,true);
        block(silver,-25.31,3.052,-5.66,3.633,.491,3.416,undefined,true);
        for(let n=0;n<4;n++)block(silver,-26.865+n*1.032,3.08,-9.928,.477,.417,6);
      }
    }
    batch(plated);
  }
  function herb(x:number,y:number,z:number){
    for(let j=0;j<3;j++){
      const a=j*tau/3;
      oval(j===1?holly:leaf,x+Math.sin(a)*.83,y+.18,z+Math.cos(a)*.83,.60,.312,1.105,[.24,a,0]);
    }
  }
  function cherryBerry(x:number,y:number,z:number){
    oval(cherry,x,y,z,1.723,1.64,1.72);
    herb(x,y+1.428,z);
  }
  function soup(){
    bite(0,4.2,0,()=>{
      lathe(0xe7bd82,[[0,4.28],[7.49,4.28],[10.28,5.81],[12.62,8.79],[13.21,11.71],[0,11.71]]);
    },true);
    for(let group=0;group<3;group++)bite(0,11.68,0,()=>{
      local(0,11.71,0,group*tau/3,()=>{
        oval(cream,0,.116,7.33,3.749,.185,2.19);
        oval(toasted,0,.233,7.33,2.48,.51,1.503);
        block(0xe9c899,.093,.41,5.52,1.59,.664,2.139,[0,.06,0],true);
        for(let i=0;i<5;i++)oval(greenTint(i),3.78+Math.sin(i*8),.225,2.38+i*1.23,.19,.155,.591,[0,1.243*i,0]);
        for(let i=0;i<2;i++)block(maple,-4+i*2,.679,6.83,1.643,1.28,1.658,[.05,.471+i,.23],true);
        herb(-.19,.141,1.435);
      });
    });
  }
  function greenTint(i:number){return i%2?leaf:holly;}
  function cocoa(){
    bite(0,5.22,0,()=>{
      disk(cacao,0,11.207,0,7.91,11.959);
      disk(0x66341f,0,17.12,0,8.811,.51);
      rim(0xc77c43,0,17.385,0,8.279,.31);
    },true);
    bite(0,17.36,0,()=>{
      for(let i=0;i<3;i++)disk(cream,.27*i,17.87+i*1.02,-.17*i,5.62-i*1.3,1.78);
      curve(pearl,.92,Array.from({length:29},(_,i):Pos=>{
        const u=i/28,r=5.4*(1-u);
        return [Math.sin(u*tau*3)*r,18.37+u*4.48,Math.cos(u*tau*3)*r];
      }));
      for(let i=0;i<12;i++)oval(0x8e4525,Math.sin(i*11)*3.81,19.64+(i%3)*.57,Math.cos(i*11)*3.81,.292);
      for(const s of [-1,1])block(pearl,s*5.32,18.34,3.311,2.26,2.14,2.32,[.4,s*.53,.27],true);
      cylinderStick(-5.1,20,-3.1);
    });
  }
  function cylinderStick(x:number,y:number,z:number){
    disk(toasted,x,y,z,1,13.6,[.24,0,.376]);
    disk(spice,x-2.48,y+6.11,z+1.49,.58,.28,[.24,0,.376]);
  }
  function chickenRice(){
    bite(-4,3.63,0,()=>{
      oval(pearl,-4,3.65,0,9.46,7.92,10.12);
      for(let j=0;j<100;j++){
        const a=2.4*j,y=(j+.5)/100,r=Math.sqrt(1-y*y);
        oval(j%4?cream:pearl,-4+9.39*r*Math.cos(a),3.73+7.93*y,10.18*r*Math.sin(a),.675,.331,.358,[a,y*4,.6*a]);
      }
    });
    for(let j=0;j<5;j++){
      const z=(j-2)*3.321;
      bite(6.72,4,z,()=>{
        block(0xd69547,6.646,6.141,z,11.061,4.716,3.36,[.094,.02,-.339],true);
        block(cream,6.765,5.55,z+.428,10.63,4.07,2.96,[.094,.02,-.339],true);
        for(let i=0;i<5;i++){
          const x=3.45+i*1.46;
          block(greenTint(i),x,10.763-.349*x,z,2,.479,.63,[.1,i*2,-.2]);
        }
      });
    }
    bite(-5,4,-10,()=>{
      for(let i=0;i<4;i++)disk(leaf,-6.4+3.21*i,5.2,-10.31,2.54,.778,[.096,.1,.386]);
      cherryBerry(-8.12,5.31,9.24);
    });
  }
  function roast(){
    bite(0,3.59,0,()=>{
      oval(toasted,0,7.2,-1,8.65,5.716,10.306);
      for(const s of [-1,1]){
        oval(0xc9681f,s*3.23,8.71,-1.2,5.19,5.72,8.934,[.11,s*.093,0]);
        oval(maple,s*7.51,7.42,-4.63,2.411,2.265,5.02,[.17,-s*.377,0]);
      }
      for(let i=0;i<12;i++)block(holly,2*Math.cos(i),13.64+.171*(i%3),i*.76-5,.302,.31,1.12,[0,i*.79,0]);
      herb(0,13.64,0);
    });
    for(const s of [-1,1])bite(s*8,3.87,4.82,()=>{
      oval(0xcf732a,s*7.03,6.62,5.113,3.95,3.237,5.458,[.205,-s*.377,0]);
      oval(cream,s*4.79,6.17,10.85,1.116,1.121,3.629,[.158,-s*.377,0]);
      for(let j=0;j<2;j++)oval(pearl,s*(3.62+j*1.556),5.93,13.022+j*.74,1.235);
      cherryBerry(s*11.214,5.63,-3.7);
      herb(s*12.18,4.731,2.841);
    });
  }
  function dumplings(){
    for(let j=0;j<6;j++){
      const a=j*tau/6;
      bite(9.75*Math.sin(a),3.61,9.75*Math.cos(a),()=>{
        local(0,0,0,a,()=>{
          oval(0xe8b777,0,4.082,9.75,4.87,1.122,3.023);
          oval(cream,0,5.551,9.75,5.03,2.53,3.093);
          for(let i=-4;i<=4;i++){
            oval(pearl,i*1.026,8.042-.124*i*i,9.37+i*i*.066,.846,1.081,.72,[.148,.439,-.108*i]);
          }
          herb(3.23,5.441,12.52);
        });
      });
    }
    bite(0,3.6,0,()=>{
      disk(holly,0,4.927,0,4.4,2.66);
      disk(spice,0,6.269,0,3.956,.065);
      rim(gold,0,6.281,0,4.069,.173);herb(.69,6.31,0);
      for(let i=-1;i<=1;i++)oval(cherry,-1.171+i*.318,6.42,i*1.4,.311,.127,.662);
    });
  }
  function waffle(){
    for(let j=0;j<3;j++)bite(0,3.591+2.047*j,0,()=>{
      local(0,3.591+2.047*j,0,(j-1)*.166,()=>{
        block(pastry,0,.846,0,19.987,1.661,19.987,undefined,true);
        for(let n=-3;n<=3;n++){
          block(honey,0,1.737,n*3.107,19.724,.664,.598);
          block(honey,n*3.107,1.737,0,.598,.664,19.724);
        }
        if(j===2){
          oval(0xc67823,0,2.117,0,7,.242,5.161);
          block(0xffdf7f,.84,2.927,.674,5.078,1.674,4.703,[0,.257,0],true);
          cherryBerry(-5.45,3.18,6.46);cherryBerry(-7.55,3.18,3.843);
          for(let i=0;i<3;i++)oval(0x422853,6.54+Math.cos(i*2)*1.214,2.658,-6.166+Math.sin(i*2)*1.23,1.026);
        }
      });
    });
  }
  function gingerbread(){
    const outline=new THREE.Shape();
    outline.moveTo(0,13.75);
    outline.bezierCurveTo(5.66,13.75,6.51,8.12,3.93,5.11);
    outline.bezierCurveTo(7.12,5.54,9.77,8.95,11.36,5.81);
    outline.bezierCurveTo(13.19,2.62,9.04,.33,5.5,-1.16);
    outline.lineTo(5.64,-4.57);outline.lineTo(8.072,-9.29);
    outline.bezierCurveTo(9.8,-12.88,4.193,-14.21,2.119,-11.22);
    outline.quadraticCurveTo(0,-7.58,-2.119,-11.22);
    outline.bezierCurveTo(-4.193,-14.21,-9.8,-12.88,-8.072,-9.29);
    outline.lineTo(-5.64,-4.57);outline.lineTo(-5.5,-1.16);
    outline.bezierCurveTo(-9.04,.33,-13.19,2.62,-11.36,5.81);
    outline.bezierCurveTo(-9.77,8.95,-7.12,5.54,-3.93,5.11);
    outline.bezierCurveTo(-6.51,8.12,-5.66,13.75,0,13.75);
    const biscuit=new THREE.ExtrudeGeometry(outline,{depth:1.55,bevelSegments:2,bevelSize:.37,bevelThickness:.26,curveSegments:7});
    for(let i=0;i<2;i++)bite(0,3.76+i*2.156,0,()=>{
      local(0,3.92+i*2.156,0,i?-.24:.32,()=>{
        piece(biscuit,maple,0,0,0,1,1,1,[-Math.PI/2,0,0]);
        for(const s of [-1,1]){
          oval(cacao,s*1.912,1.912,-9.841,.603);
          oval(pearl,s*1.912-.17,2.462,-9.921,.175);
          oval(0xf7836f,s*3.322,1.891,-8.267,.894,.31,.695);
          curve(cream,.371,[[s*8.511,1.88,-6.679],[s*8.117,1.885,-5.016],[s*9.463,1.885,-3.518],[s*9.271,1.885,-2.327]]);
          curve(pearl,.404,[[s*3.352,1.885,10.124],[s*4.653,1.885,8.234],[s*6.46,1.885,8.352],[s*7.081,1.885,6.695]]);
          oval(cherry,s*1.524,2.037,-4.114,1.796,.72,1.282,[0,-s*.34,0]);
        }
        oval(berry,0,2.12,-4.114,.997);
        curve(cream,.257,[[-1.774,1.939,-8.198],[0,1.939,-7.315],[1.774,1.939,-8.198]]);
        for(let n=0;n<3;n++)oval(n%2?cherry:holly,0,2.128,n*2.411-.944,.777,.496,.777);
      });
    });
    biscuit.dispose();
  }
  function pretzel(){
    for(let j=0;j<2;j++)bite(0,3.66+j*4.27,0,()=>{
      local(0,3.73+j*4.27,0,j*.39-.259,()=>{
        curve(0xc36d26,2.194,[[-8,4.771,5.23],[1.321,2.149,-1.06],[8,2.18,-7.08],[12.11,2.18,-.622],[8.433,2.18,6.202],
          [0,2.18,9.818],[-8.433,2.18,6.202],[-12.11,2.18,-.622],[-8,2.18,-7.08],[-2.03,5.761,-1.697],[8,4.771,5.23]]);
        for(let k=0;k<18;k++){
          const a=k*.235-2;
          block(pearl,11.56*Math.sin(a),4.31,10.391*Math.cos(a)-.66,.69,.52,.51,[a,3*a,0]);
        }
      });
    });
  }
  function candyApple(){
    for(let j=0;j<3;j++){
      const x=7.716*Math.sin(j*tau/3),z=7.716*Math.cos(j*tau/3);
      bite(x,3.7,z,()=>{
        oval(j===2?0xc72c21:berry,x,9.954,z,6.258,6.41,6.292);
        disk(0xd79656,x,19.128,z,.434,10.43);
        for(let i=0;i<14;i++){
          const a=i*tau/14;
          oval(i%3?cream:honey,x+Math.sin(a)*5.28,6.672+.403*Math.sin(i*4),z+Math.cos(a)*5.282,.614);
        }
        for(const s of [-1,1])oval(holly,x+1.723*s,18,z,2,.875,.783,[0,0,s*.257]);
      });
    }
  }
  function snacks(nuts:boolean){
    const count=nuts?11:7;
    for(let j=0;j<count;j++){
      const r=nuts?(j<8?10.263:4.254):(j<6?9.71:0);
      const a=j*tau/(nuts?(j<8?8:3):6);
      const x=Math.sin(a)*r,z=Math.cos(a)*r;
      bite(x,3.64,z,()=>{
        if(nuts){
          oval(0x743316,x,7.102,z,3.91,3.81,3.763);
          oval(0xcc7e32,x,5.043,z,3.56,1.222,3.488);
          oval(gold,x,10.757,z,2.274,.517,.476,[0,a,0]);
          oval(gold,x,10.766,z,1.612,.558,.429,[0,a+1.52,0]);
        }else{
          disk(pastry,x,4.291,z,4.551,1.341);
          disk(berry,x,5.17,z,4.097,.561);
          disk(0xe8ab63,x,6.139,z,4.522,1.415);
          for(let i=0;i<12;i++)oval(cream,x+3.593*Math.sin(i*tau/12),6.791,z+3.593*Math.cos(i*tau/12),1.006,.426,1.006);
          oval(cherry,x,6.871,z,2.181,.74,2.177);
        }
      });
    }
  }
  function sausage(){
    bite(0,3.67,0,()=>{
      for(const s of [-1,1]){
        oval(pastry,3.81*s,6.691,0,3.708,3.452,12.012);
        oval(cream,2.952*s,8.27,0,2.937,2.37,11.17);
        for(let k=0;k<14;k++)oval(pearl,s*(4.112+.682*Math.cos(3*k)),10.144,-8.666+k*1.276,.226,.166,.498,[0,.341*k,0]);
      }
      herb(-8.796,4.121,2.255);
      cherryBerry(9.014,5.352,3.51);
    });
    bite(0,8.384,0,()=>{
      oval(0xae4122,0,9.151,0,3.323,3.013,13.799);
      for(let i=-2;i<=2;i++)block(toasted,0,12.136,3.104*i,.512,.23,3.987,[0,1.21,0]);
      curve(0xffcc27,.487,Array.from({length:22},(_,j):Pos=>{
        const z=(j-10.5)*.961;
        return [Math.sin(1.61*j)*2.1,12.382-.0111*z*z,z];
      }));
    });
  }
  function marshmallows(){
    for(let i=-1;i<=1;i++){
      const x=i*8.101;
      bite(x,3.688,0,()=>{
        disk(0xc88e46,x,6.831,1.313,.369,25.723,[Math.PI/2,0,0]);
        for(let j=0;j<3;j++){
          const z=-7.676+j*5.672;
          disk(j===0?0xf5bb82:cream,x,6.831,z,3.385,4.912,[Math.PI/2,0,0]);
          for(const side of [-1,1])oval(j===0?maple:pearl,x,6.831,z+side*2.417,3.312,3.312,.474);
          for(let k=0;k<8;k++)oval(toasted,x+3.272*Math.sin(k*2.431),6.831+3.273*Math.cos(k*2.431),z+.931*Math.sin(k*1.41),.276,.237,.36);
        }
      });
    }
  }
  function jacketPotato(){
    bite(0,3.671,0,()=>{
      oval(toasted,0,8.106,0,12.121,5.84,9.417);
      oval(honey,0,11.645,0,11.596,3.127,8.43);
      cherryBerry(6.974,5.869,9.044);
      herb(-7.811,4.329,9.371);
    });
    bite(0,12.302,0,()=>{
      for(let j=0;j<31;j++){
        const r=Math.sqrt(j/31),x=9.16*r*Math.sin(2.4*j),z=6.368*r*Math.cos(2.4*j);
        const h=15.113-1.288*r*r;
        oval(j%4?cream:honey,x,h,z,1.832,.934,1.639);
        block(j%3?leaf:cherry,x,h+.907,z,1.736,.434,.792,[0,j*.78,0]);
      }
    });
  }
  function cider(){
    bite(0,5.22,0,()=>{
      disk(0xc8641d,0,11.21,0,7.921,11.946);
      disk(0xf59933,0,17.128,0,8.741,.51);
      rim(honey,0,17.424,0,8.286,.287);
    },true);
    bite(0,17.36,0,()=>{
      for(let i=0;i<2;i++){
        disk(0xf0782e,.531+2*i,17.916+.424*i,1.861-i*3.012,3.716,.626);
        disk(cream,.531+2*i,18.237+.424*i,1.861-i*3.012,3.183,.118);
        for(let j=0;j<3;j++)block(honey,.531+2*i,18.303+.424*i,1.861-i*3.012,.319,.068,6.054,[0,j*Math.PI/3,0]);
      }
      cylinderStick(-4.486,20.271,-.915);
      herb(-3.059,17.55,3.379);
    });
  }
  function treeCake(){
    bite(0,3.648,0,()=>{
      disk(maple,0,5.413,0,9.148,3.544);
      rim(berry,0,6.261,0,9.209,.23);
      rim(gold,0,4.717,0,9.209,.23);
    });
    for(let j=0;j<4;j++){
      const r=10.63-j*1.876,y=7.176+j*4.014;
      bite(0,y,0,()=>{
        lathe(j%2?0x35623b:holly,[[0,y],[r,y+.403],[r-3.581,y+5.184],[0,y+5.184]]);
        rim(pearl,0,y+.626,0,r-.123,.291);
        for(let k=0;k<8;k++)oval(k%2?cherry:gold,(r-.696)*Math.sin(k*tau/8+j),y+1.601,(r-.696)*Math.cos(k*tau/8+j),.659);
        if(j===3)for(let k=0;k<3;k++)block(gold,0,y+7.119,0,.933,6.137,1.038,[0,0,k*Math.PI/3]);
      });
    }
  }
  function parcel(item:string){
    const c=item.includes("玩具")?0x296059:item.includes("书")?0x324976:cherry;
    bite(0,2.71,0,()=>{
      block(c,0,11.11,0,28,16.761,24);
      block(c,0,20.792,0,29.15,3.077,25.15);
      for(const a of [0,Math.PI/2])local(0,0,0,a,()=>{
        block(gold,0,12.719,0,3.821,20.024,a?29.23:25.25);
      });
      for(const s of [-1,1]){
        curve(gold,1.069,[[0,23.741,0],[s*5.73,28.47,-1],[s*9.86,27.193,.03],[s*8.5,24.154,1],[0,23.352,.128]]);
        block(gold,s*3.2,22.82,5.34,2.71,.343,11.887,[0,.483*s,0]);
      }
      oval(honey,0,24.411,0,2.055,1.741,2.056);
    });
  }

  const smokeSize=32;
  const pixels=new Uint8Array(smokeSize*smokeSize*4);
  for(let i=0;i<pixels.length/4;i++){
    const r=Math.hypot(i%smokeSize-15.5,Math.floor(i/smokeSize)-15.5)/16;
    pixels.set([255,255,255,255*Math.max(0,1-r*r)**3],i*4);
  }
  const vapor=new THREE.DataTexture(pixels,smokeSize,smokeSize);
  vapor.needsUpdate=true;
  const vaporGeometry=new THREE.BufferGeometry();
  const puffs=new THREE.BufferAttribute(new Float32Array(53*3),3);
  vaporGeometry.setAttribute("position",puffs);
  const vaporMaterial=new THREE.PointsMaterial({map:vapor,color:0xffedd6,size:.179,
    transparent:true,depthWrite:false,opacity:.079});
  const steam=new THREE.Points(vaporGeometry,vaporMaterial);
  steam.frustumCulled=false;
  let elapsed=0,eaten=0,steamY=0;
  function clear(){
    for(const child of [...tray.children]){
      if(child instanceof THREE.Mesh)child.geometry.dispose();
      tray.remove(child);
    }
    portions.length=0;elapsed=0;eaten=0;steamY=0;
  }
  function serve(item:string,x:number,y:number,z:number){
    clear();
    pivot.position.set(x,y,z);
    const mug=/可可|咖啡|热巧|苹果酒|苹果汁|热茶|牛奶/.test(item);
    const bowl=/汤|羹/.test(item);
    const dish=mug?(/苹果/.test(item)?cider:cocoa):bowl?soup:
      /香肠/.test(item)?sausage:/棉花糖/.test(item)?marshmallows:/焗土豆/.test(item)?jacketPotato:
      /树蛋糕/.test(item)?treeCake:/葱油|鸡饭|鸡肉饭/.test(item)?chickenRice:
      /饺/.test(item)?dumplings:/烤鸡|火鸡/.test(item)?roast:
      /姜饼/.test(item)?gingerbread:/栗|坚果/.test(item)?()=>snacks(true):
      /松饼|华夫/.test(item)?waffle:/苹果/.test(item)?candyApple:
      /椒盐|卷饼/.test(item)?pretzel:/饼干|酥饼|果酱|曲奇/.test(item)?()=>snacks(false):null;
    crockery(mug,bowl,!dish,/苹果/.test(item)?cherry:holly);
    if(dish){
      dish();
      if(!/糖苹果|饼干|酥饼|果酱|曲奇|蛋糕/.test(item)){
        steamY=mug?22:bowl?12:13;
        tray.add(steam);
      }
    }else parcel(item);
    tick(0,false);
  }
  function tick(dt:number,eating:boolean){
    if(!portions.length)return;
    elapsed+=Math.max(0,dt);
    if(eating)eaten=Math.min(1,eaten+Math.max(0,dt)*.5);
    const t=Math.min(1,elapsed/.48),drop=(1-t)**3;
    tray.position.set(0,19*drop+Math.sin(t*Math.PI*3)*(1-t)*.73,-11*drop);
    tray.rotation.y=-.108*drop;
    const count=portions.length;
    for(let i=0;i<count;i++){
      const piece=portions[i];
      // Serve from the top of the pile down. Leave empty crockery on the tray.
      const fraction=piece.liquid?eaten:THREE.MathUtils.clamp(eaten*count-(count-i-1),0,1);
      const remain=1-fraction*fraction*(3-2*fraction);
      piece.mesh.visible=remain>.001;
      if(piece.liquid){
        piece.mesh.scale.set(.77+.23*remain,remain,.77+.23*remain);
      }else{
        piece.mesh.scale.setScalar(remain);
        piece.mesh.position.copy(piece.pivot);
        if(portions[0].liquid) {
          const base=portions[0];
          const level=base.mesh.scale.y;
          piece.mesh.position.y=base.pivot.y+(piece.pivot.y-base.pivot.y)*level;
          piece.mesh.scale.x*=base.mesh.scale.x;
          piece.mesh.scale.z*=base.mesh.scale.z;
        }else piece.mesh.position.y+=Math.sin(fraction*Math.PI)*4.16;
      }
    }
    if(steamY){
      steam.visible=eaten<.99;
      vaporMaterial.opacity=.079*(1-eaten);
      for(let j=0;j<puffs.count;j++){
        const u=(j/27+elapsed*.47)%1;
        const k=j%3;
        puffs.setXYZ(j,(k-1)*4.11+Math.sin(u*8+elapsed*2+k)*u*5.1,steamY+u*22,
          1.79*Math.sin(u*9+k)+Math.cos(k*3)*2.7);
      }
      puffs.needsUpdate=true;
    }
  }
  function dispose(){
    clear();pivot.removeFromParent();
    for(const asset of [cube,soft,bead,sphere,cylinder,hoop,ceramic,plated,edible,vapor,vaporMaterial,vaporGeometry])asset.dispose();
  }
  return {serve,tick,clear,dispose};
}
