"use client";

import * as T from "three";
import {useEffect,useRef,useState} from "react";
import { buildAvatar,disposeAvatar,poseAvatar } from "./market-avatar";
import { dress } from "./cinema-park";
import type {AvatarId} from "./market-scene";

export default function TailorPreview({id,cape}:{id:AvatarId;cape:number}) {
  const host=useRef<HTMLDivElement>(null);
  const [zoom,setZoom]=useState(false);
  const magnify=useRef(false);
  const angle=useRef(cape?Math.PI-.35:-.28);
  const currentCape=useRef(cape);
  useEffect(()=>{currentCape.current=cape},[cape]);
  useEffect(()=>{
    const box=host.current;
    if(!box)return;
    const scene=new T.Scene();
    const actor=buildAvatar(id,"");
    const fit=dress(actor,id);
    const key=new T.DirectionalLight(0xffeee0,2.14);
    const edge=new T.DirectionalLight(0xffc686,2.38);
    const cool=new T.DirectionalLight(0xc4daff,.68);
    key.position.set(4,5,4);edge.position.set(-1,3,-2);cool.position.set(-4,.7,2);
    scene.add(actor,key,edge,cool,new T.HemisphereLight(0xfff5ee,0xbaa5a1,1.53));
    const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
    renderer.setPixelRatio(Math.min(2,Math.max(1.5,devicePixelRatio)));
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.12;
    const camera=new T.OrthographicCamera(-1,1,1,-1,.05,15);
    let aspect=1;
    const resize=()=>{
      aspect=box.clientWidth/Math.max(1,box.clientHeight);
      renderer.setSize(box.clientWidth,box.clientHeight,false);
    };
    const observer=new ResizeObserver(resize);
    observer.observe(box);
    resize();
    box.appendChild(renderer.domElement);
    let frame=0,last=0,focus=0;
    const animate=(now:number)=>{
      frame=requestAnimationFrame(animate);
      if(now-last<32)return;
      const dt=Math.min(.08,(now-last)/1000);
      last=now;
      focus=T.MathUtils.damp(focus,Number(magnify.current),9,dt);
      const animal=id==="reindeer";
      const half=T.MathUtils.lerp(Math.max(1.09,(animal?.96:.71)/aspect),animal?.78:.58,focus);
      camera.position.set(0,T.MathUtils.lerp(animal?.81:1,animal?1.11:id==="gingerbread"?1.02:1.409,focus),5);
      camera.top=half;camera.bottom=-half;camera.left=-half*aspect;camera.right=half*aspect;
      camera.updateProjectionMatrix();
      actor.rotation.y=angle.current;
      fit(currentCape.current,now/1000,false);
      poseAvatar(actor,0,dt);
      renderer.render(scene,camera);
    };
    frame=requestAnimationFrame(animate);
    return ()=>{
      cancelAnimationFrame(frame);observer.disconnect();
      disposeAvatar(actor);
      actor.traverse(child=>{
        if(child instanceof T.Mesh && !(child instanceof T.SkinnedMesh)){
          child.geometry.dispose();child.material.dispose();
        }
      });
      renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();
    };
  },[id]);
  const drag=useRef(0);
  return <div className="turntable">
    <div ref={host} role="img" aria-label="角色全身，可左右拖动旋转"
      onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);drag.current=e.clientX}}
      onPointerMove={e=>{
        if(!e.currentTarget.hasPointerCapture(e.pointerId))return;
        angle.current+=(e.clientX-drag.current)*.016;drag.current=e.clientX;
      }}/>
    <div className="angles">
      <button onClick={()=>{angle.current=0}}>正面</button>
      <button onClick={()=>{angle.current=Math.PI}}>背面</button>
      <button onClick={()=>{magnify.current=!zoom;setZoom(!zoom)}}>{zoom?"看全身":"看细节"}</button>
    </div>
  </div>;
}
