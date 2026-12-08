"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { buildAvatar, disposeAvatar, poseAvatar } from "./market-avatar";
import type { AvatarId } from "./market-scene";

export default function MarketCabinAvatar({ avatar, seated }: { avatar: AvatarId; seated: boolean }) {
  const mount = useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const host=mount.current;
    if (!host) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer=new THREE.WebGLRenderer({alpha:true,antialias:true}); }
    catch { return; }
    renderer.setSize(104,125);
    renderer.setPixelRatio(Math.min(1.5,window.devicePixelRatio));
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.15;
    host.appendChild(renderer.domElement);
    const scene=new THREE.Scene();
    const actor=buildAvatar(avatar,"");
    scene.add(actor,new THREE.HemisphereLight(0xfff0d5,0xb18c96,2.3));
    const light=new THREE.DirectionalLight(0xffe7bf,2.6);
    light.position.set(2,5,5);
    scene.add(light);
    const camera=new THREE.PerspectiveCamera(38,104/125,.1,15);
    camera.position.set(1.05,1.10,3.4);
    camera.lookAt(0,.89,0);
    let frame=0;
    let rendered=0;
    const draw=()=>{
      poseAvatar(actor,0,.11,seated?"rest":null);
      renderer.render(scene,camera);
      if (actor.userData.avatarMotion.skin && ++rendered >= 8) return;
      frame=requestAnimationFrame(draw);
    };
    draw();
    return ()=>{
      cancelAnimationFrame(frame);
      disposeAvatar(actor);
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  },[avatar,seated]);
  return <div className="cabin-avatar" ref={mount} aria-hidden="true" />;
}
