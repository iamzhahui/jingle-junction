import * as T from "three";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {citizens, roundabout,stars} from "./town";
import {buildAvatar,poseAvatar} from "./market-avatar";

// Reflect only the illuminated hero objects. The half-resolution pass excludes the
// road itself and uses its own layer, so no recursive render or ground clipping.
export function createIce(renderer:T.WebGLRenderer,scene:T.Scene,mobile:boolean){
 const rt=new T.WebGLRenderTarget(mobile?256:640,mobile?192:384,{minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true});
 const eye=new T.PerspectiveCamera(),matrix=new T.Matrix4(),look=new T.Vector3();
 eye.layers.set(3);
 let frame=0;
 const render=(camera:T.PerspectiveCamera)=>{
   if(frame++%(mobile?5:3)!==0)return;
   eye.projectionMatrix.copy(camera.projectionMatrix);
   eye.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
   eye.position.copy(camera.position);eye.position.y*=-1;
   camera.getWorldDirection(look);look.y*=-1;
   eye.lookAt(look.add(eye.position));
   eye.updateMatrixWorld();
   matrix.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse);
   renderer.setRenderTarget(rt);
   renderer.render(scene,eye);
   renderer.setRenderTarget(null);
 };
 return {render,matrix,texture:rt.texture,dispose:()=>rt.dispose()};
}

export function wetStone(map:T.Texture,ice:ReturnType<typeof createIce>) {
 const ground=new T.MeshStandardMaterial({map,color:0x807c8b,roughness:.38,metalness:.18,bumpMap:map,bumpScale:.083});
 ground.onBeforeCompile=shader=>{
   shader.vertexShader="varying vec3 pavingPos;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n pavingPos=(modelMatrix*vec4(position,1.)).xyz;");
   shader.uniforms.iceFrame={value:ice.texture};
   shader.uniforms.iceProjection={value:ice.matrix};
   shader.fragmentShader="uniform sampler2D iceFrame; uniform mat4 iceProjection; varying vec3 pavingPos;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
   vec3 eye=normalize(cameraPosition-pavingPos);
   vec3 reflectRay=reflect(-eye,inverseTransformDirection(normal,viewMatrix));
   vec2 hit=pavingPos.xz+reflectRay.xz*3.2/max(.08,reflectRay.y);
   float frost=smoothstep(3.73,4.8,abs(pavingPos.x)+0.31*sin(3.*pavingPos.z)+diffuseColor.r*2.)*smoothstep(15.,16.,abs(pavingPos.z));
   vec2 lamp=vec2(abs(hit.x)-4.51,abs(hit.y)-19.);
   lamp.y -= 6.*clamp(floor(.5+lamp.y/6.),0.,3.);
   vec2 ring=vec2(length(hit)-15.6,sin(9.*atan(hit.y,hit.x)-1.131)*1.6);
   float streak=1./(1.+5.*min(dot(lamp,lamp),dot(ring,ring)));
   float sheen=pow(1.-max(eye.y,0.),3.);
   vec3 ice = vec3(.075,.115,.19)*sheen+vec3(1.,.42,.105)*streak*(.25+sheen)*2.;
   vec4 mirror=iceProjection*vec4(pavingPos,1.);
   vec2 probe=mirror.xy/mirror.w*.5+.5;
   vec2 wave=inverseTransformDirection(normal,viewMatrix).xz;
   float pattern=texture2D(map,vMapUv).r;
   float amount=smoothstep(.03,.24,pattern)*(.16+sheen*.65);
   vec3 gleam=texture2D(iceFrame,probe+wave*.045+vec2(0.,pattern*.011),1.75).rgb;
   outgoingLight = mix(outgoingLight+ice*.62+gleam*amount,vec3(.28,.37,.56),frost*.84);
   #include <opaque_fragment>`);
 };
 return ground;
}
export function street(scene:T.Scene,targets:T.Object3D[],actors:Map<string,T.Group>,renderer:T.WebGLRenderer){
 const stamp=document.createElement("canvas"); stamp.width=stamp.height=128;
 const c=stamp.getContext("2d")!,grad=c.createRadialGradient(64,64,0,64,64,64);
 grad.addColorStop(0,"white");grad.addColorStop(.18,"rgba(255,255,255,.62)");grad.addColorStop(.52,"rgba(255,255,255,.18)");grad.addColorStop(1,"rgba(255,255,255,0)");c.fillStyle=grad;c.fillRect(0,0,128,128);
 const map=new T.CanvasTexture(stamp),shadow=new T.MeshBasicMaterial({map,transparent:true,opacity:.85,depthWrite:false,color:0x08081c});
 const disc=new T.PlaneGeometry(1,1);
 function print(x:number,z:number,w:number,d:number){
   const q=new T.Mesh(disc,shadow);q.rotation.x=-Math.PI/2;q.position.set(x,.048,z);q.scale.set(w,d,1);scene.add(q);return q;
 }
 print(0,0,13,13);print(roundabout.x,roundabout.z,12,12);
 const halo=new T.SpriteMaterial({map,color:0xffac4e,blending:T.AdditiveBlending,depthWrite:false,opacity:.5});

 for(const z of [19,25,32,39,-19,-25,-31,-35])for(const x of [-4.51,4.51]){
   const s=new T.Sprite(halo);s.position.set(x,3.21,z+.17);s.scale.setScalar(2.8);scene.add(s);s.layers.enable(3);
 }
 for(const [x,z] of [[-4,23],[4,22],[0,30],[0,15]]){
   const light=new T.PointLight(0xff963b,28,9,2);light.position.set(x,3.15,z);scene.add(light);
 }
 // Local front wall faces into the boulevard.
 const hit=new T.Mesh(new T.BoxGeometry(7.45,5,5.2),shadow);
 hit.visible=false; hit.position.set(-7.35,2.5,22);hit.rotation.y=Math.PI/2;hit.userData.vendorIndex=0;scene.add(hit);targets.push(hit);
 let live=true;
 void new GLTFLoader().loadAsync("/cinema/chalet.glb").then(({scene:model})=>{
   if(!live)return;
   model.position.set(-7.35,0,22);model.rotation.y=Math.PI/2;
   model.traverse(n=>{if(n instanceof T.Mesh){n.castShadow=true;n.receiveShadow=true;n.layers.enable(3)}});
   scene.add(model);renderer.shadowMap.needsUpdate=true;
 }).catch(e=>console.error("Chalet",e));
 const locals=citizens.map(({name,look,x,z},i)=>{
   const actor=buildAvatar(look,name);actor.position.set(x,0,z);scene.add(actor);actors.set("resident"+i,actor);
   const tag=new T.Mesh(new T.OctahedronGeometry(.145),new T.MeshBasicMaterial({color:0xffdb66,toneMapped:false}));
   tag.scale.y=1.58;scene.add(tag);tag.position.set(x,2.7,z);
   return {actor,tag};
 });
 const shades=new Map<T.Group,T.Mesh>();
 return {dispose(){live=false;map.dispose()},tick(time:number,hero:T.Group,quest?:number){
   for (const actor of actors.values()){
     if(!shades.has(actor))shades.set(actor,print(0,0,1.62,.86));
     const q=shades.get(actor)!;
     q.visible=actor.position.y<.4;q.position.x=actor.position.x;q.position.z=actor.position.z;
   }
   for (const [actor,q] of shades)if(!actor.parent){scene.remove(q);shades.delete(actor)}
   locals.forEach(({actor,tag},i)=>{
     tag.visible=i===quest;tag.rotation.y=time*1.6;tag.position.y=2.62+.09*Math.sin(time*2.8);
     actor.rotation.y=Math.atan2(hero.position.x-actor.position.x,hero.position.z-actor.position.z);
     poseAvatar(actor,0,.016,null,actor.position.distanceTo(hero.position)<3?.44+.3*Math.sin(time*3):0);
   });
 }};
}

/** The coins have world-space contact volumes, independent of the camera. */
export function starWalk(scene:T.Scene) {
 const outline=new T.Shape();
 for(let i=0;i<10;i++){
   const r=i%2?.162:.342,x=Math.sin(i*Math.PI/5)*r,y=Math.cos(i*Math.PI/5)*r;
   if(i===0)outline.moveTo(x,y);else outline.lineTo(x,y);
 }
 outline.closePath();
 const token=new T.ExtrudeGeometry(outline,{depth:.064,bevelSize:.02,bevelThickness:.019,bevelSegments:2});
 const gilt=new T.MeshStandardMaterial({color:0xffc361,metalness:.45,roughness:.28,emissive:0xf28518,emissiveIntensity:.9});
 const trim=new T.TorusGeometry(.43,.013,6,48);
 const light=new T.MeshBasicMaterial({color:new T.Color(4,2,.68)});
 const tokens=stars.map(({x,z})=>{
   const piece=new T.Group();
   piece.position.set(x,1,z);
   piece.add(new T.Mesh(token,gilt),new T.Mesh(trim,light));
   scene.add(piece);return piece;
 });
 const held=new Set<number>();
 return (seconds:number,pos:T.Vector3,found:number[],collect:(i:number)=>void,playing:boolean)=>{
   tokens.forEach((piece,i)=>{
     piece.visible=!held.has(i)&&!found.includes(i);
     if(!piece.visible)return;
     piece.position.y=1.14+.09*Math.sin(seconds*2+i);
     piece.rotation.y=.77*Math.sin(seconds*1.8+i);
     if(playing&&piece.position.distanceToSquared(pos)<2.9){
       held.add(i);collect(i);
     }
   });
 };
}
