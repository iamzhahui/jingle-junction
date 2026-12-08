"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { avatarGiftPoint, avatarSeatHeight, buildAvatar as makeAvatar, disposeAvatar, poseAvatar } from "./market-avatar";
import { CABINS, type CabinId } from "../lib/market-cabins";
import { RIDE_DURATION, type WheelStatus } from "../lib/ferris-wheel";
import { buildChristmasTree, buildFerrisWheel, buildFireworks, buildSkiHill, skiCenter, skiHeight, skiTerrainHeight, SKI_START_Z, SKI_END_Z, WHEEL_BOARD_Z } from "./market-attractions";

export type MarketActivity = "ski" | "slide" | "dance" | "wheel" | "rest";
export type NearbyTarget = { kind: Exclude<MarketActivity, "dance" | "rest"> | "bench" | "npc" | "vendor" | "tree" | "board"; index?: number } | { kind: "cabin"; cabin: CabinId };
export type GiftMotion = { id: string; peer: string; direction: "send" | "receive" };
export type WheelState = { status: WheelStatus; clockOffset: number };
const SKI_DURATION = 7;

export type AvatarId = "santa" | "elf" | "reindeer" | "snowman" | "gingerbread" | "visitor";
export type PlayerState = { id: string; name: string; avatar: AvatarId; x: number; y?: number; z: number; facing: number; pose?: string };

function mat(color: number, roughness = 0.92) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.02 });
}

function buildStall(scene: THREE.Scene, x: number, z: number, title: string, color: number, index: number, onClick: (index: number) => void, hitTargets: THREE.Object3D[], facing = 0) {
  const stall = new THREE.Group();
  stall.position.set(x, 0, z);
  stall.rotation.y = facing;
  const wood = mat(0x815b43);
  const darkWood = mat(0x624532);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.05, 1.25), wood);
  counter.position.y = 0.65;
  counter.castShadow = true;
  stall.add(counter);
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.45, 0.16), darkWood);
  back.position.set(0, 1.82, -0.48);
  stall.add(back);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.22, 1.85), darkWood);
  roof.position.set(0, 2.68, -0.1);
  roof.rotation.x = -0.04;
  roof.castShadow = true;
  stall.add(roof);
  for (let stripe = 0; stripe < 7; stripe++) {
    const stripeMesh = new THREE.Mesh(new THREE.BoxGeometry(3.06 / 7, 0.045, 1.86), mat(stripe % 2 === 0 ? color : 0xf4e5c9));
    stripeMesh.position.set(-1.53 + (stripe + 0.5) * (3.06 / 7), 2.82, -0.1);
    stall.add(stripeMesh);
  }
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.98, 0.12), darkWood);
    post.position.set(side * 1.19, 1.64, 0.26);
    stall.add(post);
  }
  const signCanvas = document.createElement("canvas");
  signCanvas.width = 420;
  signCanvas.height = 100;
  const sctx = signCanvas.getContext("2d");
  if (sctx) {
    sctx.fillStyle = "#f5e8cc";
    sctx.beginPath();
    sctx.roundRect(8, 8, 404, 84, 22);
    sctx.fill();
    sctx.fillStyle = "#4c3a2e";
    sctx.font = "bold 38px Georgia";
    sctx.textAlign = "center";
    sctx.textBaseline = "middle";
    sctx.fillText(title, 210, 51);
  }
  const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(signCanvas), depthTest: false }));
  sign.position.set(0, 2.15, 0.42);
  sign.scale.set(1.6, 0.38, 1);
  stall.add(sign);
  const lantern = new THREE.PointLight(0xffbc6b, 12, 4, 2);
  lantern.position.set(0, 2.3, 0.7);
  stall.add(lantern);
  const goods = new THREE.Group();
  goods.position.set(0, 1.22, 0.33);
  const palette = [0xb7433c, 0xe2b968, 0x3f795d, 0xefe1bf, 0x7e503b];
  for (let item = 0; item < 9; item++) {
    const px = -1.05 + (item % 5) * 0.5;
    const pz = (Math.floor(item / 5) - 0.5) * 0.37;
    let product: THREE.Mesh;
    if (index % 4 === 0) product = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.22, 10), mat(palette[item % palette.length]));
    else if (index % 4 === 1) product = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.23, 0.23), mat(palette[item % palette.length]));
    else if (index % 4 === 2) product = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 9), mat(palette[item % palette.length]));
    else product = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.28, 10), mat(palette[item % palette.length]));
    product.position.set(px, 0.14, pz);
    goods.add(product);
    if (index % 4 === 1) {
      const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.25, 0.235), mat(0xf4dfb6));
      ribbon.position.copy(product.position);
      goods.add(ribbon);
    }
  }
  stall.add(goods);
  for (let i = 0; i < 9; i++) {
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffda86 : 0xe76e51 }));
    light.position.set(-1.35 + i * 0.34, 2.79, 0.88);
    stall.add(light);
  }
  for (const side of [-1, 1]) {
    const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 6, 16), mat(0x356946));
    wreath.position.set(side * 1.22, 1.9, 0.47);
    stall.add(wreath);
  }

  const hit = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.0, 2.0), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  hit.position.y = 1.55;
  hit.userData.vendorIndex = index;
  stall.add(hit);
  hitTargets.push(hit);
  stall.userData.onClick = onClick;
  scene.add(stall);
}

function buildPine(scene: THREE.Scene, x: number, z: number, scale = 1) {
  const pine = new THREE.Group();
  pine.position.set(x, 0, z);
  pine.scale.setScalar(scale);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.17, 0.85, 7), mat(0x74523f));
  trunk.position.y = 0.42;
  pine.add(trunk);
  for (let i = 0; i < 3; i++) {
    const layer = new THREE.Mesh(new THREE.ConeGeometry(0.82 - i * 0.16, 1.3, 7), mat(i % 2 ? 0x385f51 : 0x2d5348));
    layer.position.y = 1.0 + i * 0.64;
    layer.castShadow = true;
    pine.add(layer);
  }
  scene.add(pine);
}

function buildStreetLamp(scene: THREE.Scene, x: number, z: number) {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 4.3, 8), mat(0x31463e));
  pole.position.set(x, 2.15, z);
  scene.add(pole);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffdfa7, emissive: 0xffc56c, emissiveIntensity: 2 }));
  lamp.position.set(x, 4.34, z);
  scene.add(lamp);
  const light = new THREE.PointLight(0xffd18a, 12, 8, 2);
  light.position.set(x, 4.2, z);
  scene.add(light);
}

function addDoorSign(parent: THREE.Group, text: string, background: string, y: number, z: number, width: number) {
  const canvas = document.createElement("canvas");
  canvas.width=640;
  canvas.height=144;
  const ctx=canvas.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle=background;
  ctx.fillRect(0,0,640,144);
  ctx.strokeStyle="#e8ba72";
  ctx.lineWidth=5;
  ctx.strokeRect(10,10,620,124);
  ctx.fillStyle="#fff1c7";
  ctx.font="bold 53px Georgia";
  ctx.textAlign="center";
  ctx.textBaseline="middle";
  ctx.fillText(text,320,74,575);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(width,width*.225),new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide}));
  sign.position.set(0,y,z);
  parent.add(sign);
}

function buildCabin(scene: THREE.Scene, {id,x,z,yaw,wall,roof,trim,sign}: typeof CABINS[number], hits: THREE.Object3D[]) {
  const cabin=new THREE.Group();
  cabin.position.set(x,0,z);
  cabin.rotation.y=yaw;
  scene.add(cabin);
  const main=mat(wall), accent=mat(roof), gold=mat(trim), snow=mat(0xe4edf1);
  const cinema=id==="cinema", restaurant=id==="restaurant";
  const width=cinema?6.2:restaurant?5.8:5;
  const depth=4.5;
  const front=depth/2;
  const addBox=(w:number,h:number,d:number,a:number,b:number,c:number,material:THREE.Material)=>{
    const box=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
    box.position.set(a,b,c);
    cabin.add(box);
    hits.push(box);
    box.userData.cabin=id;
    return box;
  };
  addBox(width,3.6,depth,0,1.8,0,main);
  addBox(width+.4,.28,depth+.35,0,.14,0,accent);
  if(cinema){
    addBox(width+.6,.5,depth+.6,0,3.87,0,accent);
    addBox(width+.7,.12,depth+.68,0,4.18,0,snow);
    addBox(width-.25,.23,.9,0,2.63,front+.31,gold);
    const star=new THREE.Mesh(new THREE.OctahedronGeometry(.54),new THREE.MeshBasicMaterial({color:trim}));
    star.position.set(0,4.58,front-.14);
    star.rotation.z=.3;
    cabin.add(star);
  }else{
    const pitched = new THREE.Mesh(new THREE.ConeGeometry(1,2.25,4),accent);
    pitched.scale.set((width+.65)/Math.SQRT2,1,(depth+.7)/Math.SQRT2);
    // Apply the rectangular footprint in cabin axes after orienting the square roof.
    pitched.geometry.rotateY(Math.PI/4);
    pitched.position.y=4.66;
    pitched.userData.cabin=id;
    cabin.add(pitched);hits.push(pitched);
    addBox(.57,1.17,.68,-width*.28,4.70,-.69,main);
    addBox(.72,.13,.82,-width*.28,5.34,-.69,snow);
    addBox(width+.65,.16,.18,0,3.58,front+.22,snow);
  }
  addBox(restaurant?1.34:1.06,2.13,.21,0,1.10,front+.07,accent);
  addBox(.09,.10,.10,.36,1.05,front+.24,gold);
  addBox(1.9,.14,.75,0,.075,front+.28,snow);
  const glow=new THREE.MeshBasicMaterial({color:trim});
  for(const side of [-1,1]){
    const wx=side*width*.32;
    addBox(restaurant?1.55:1.10,1.27,.13,wx,1.93,front+.08,accent);
    addBox(restaurant?1.36:.94,1.08,.08,wx,1.93,front+.17,glow);
    addBox(.065,1.07,.1,wx,1.93,front+.235,accent);
    addBox(restaurant?1.36:.94,.065,.1,wx,1.93,front+.235,accent);
    if(id==="vintage"){
      const wreath=new THREE.Mesh(new THREE.TorusGeometry(.25,.075,8,18),mat(0x2e563c));
      wreath.position.set(wx,2.48,front+.26);cabin.add(wreath);
    }
  }
  if(restaurant||id==="workshop"){
    const awning=addBox(restaurant?3.75:2.9,.13,.76,0,2.62,front+.25,accent);
    awning.rotation.x=.13;
  }
  addDoorSign(cabin,sign,cinema?"#382343":"#392a22",3.17,front+.18,cinema?3.75:3.2);
}

const BOARD_X=6.45;
const BOARD_Z=WHEEL_BOARD_Z-1.45;

function buildNoteBoard(scene: THREE.Scene, hits: THREE.Object3D[]) {
  const board=new THREE.Group();
  board.position.set(BOARD_X,0,BOARD_Z);
  board.rotation.y=-.32;
  scene.add(board);
  const wood=mat(0x634131);
  for(const x of [-1.32,1.32]){
    const post=new THREE.Mesh(new THREE.BoxGeometry(.18,2.70,.24),wood);
    post.position.set(x,1.35,0);board.add(post);
  }
  const panel=new THREE.Mesh(new THREE.BoxGeometry(3.10,1.8,.24),wood);
  panel.position.y=1.71;panel.userData.noteBoard=true;board.add(panel);hits.push(panel);
  const colors=[0xffd876,0xe68f9e,0xb4c39e,0xa9c9e6,0xf4cc92];
  for(let i=0;i<8;i++){
    const paper=new THREE.Mesh(new THREE.PlaneGeometry(.45,.39),new THREE.MeshBasicMaterial({color:colors[i%colors.length],side:THREE.DoubleSide}));
    paper.position.set((i%4-1.5)*.63,i<4?1.75:1.17,.126);
    paper.rotation.z=(i%3-1)*.16;
    paper.userData.noteBoard=true;board.add(paper);hits.push(paper);
  }
  addDoorSign(board,"WINTER NOTES","#58352c",2.32,.13,2.72);
}

export default function MarketScene({
  avatar,
  name,
  controls,
  players,
  onVendor,
  onCabin,
  onBoard,
  indoor,
  onNearby,
  activityRef,
  wheelState,
  onWheelFinish,
  onActivityFinish,
  onPosition,
  giftMotion,
}: {
  avatar: AvatarId;
  name: string;
  controls: React.MutableRefObject<{ x: number; z: number }>;
  players: React.MutableRefObject<Map<string, PlayerState>>;
  onVendor: (index: number) => void;
  onCabin: (cabin: CabinId) => void;
  onBoard: () => void;
  indoor: React.MutableRefObject<boolean>;
  onNearby: (target: NearbyTarget | null) => void;
  activityRef: React.MutableRefObject<MarketActivity | null>;
  wheelState: React.MutableRefObject<WheelState | null>;
  onWheelFinish: () => void;
  onActivityFinish: () => void;
  giftMotion: React.MutableRefObject<GiftMotion | null>;
  onPosition: (x: number, y: number, z: number, facing: number) => void;
}) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x172538);
    scene.fog = new THREE.FogExp2(0x172538, 0.014);
    const camera = new THREE.PerspectiveCamera(46, mount.clientWidth / mount.clientHeight, 0.1, 180);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    const mobile = window.matchMedia("(max-width:760px), (pointer:coarse)").matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,mobile?1:1.35));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.shadowMap.enabled = !mobile;
    renderer.shadowMap.autoUpdate=false;
    renderer.shadowMap.needsUpdate=true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xb8d0e4, 0x4b413e, 1.55));
    const moon = new THREE.DirectionalLight(0xb9d4ed, 2.2);
    moon.position.set(-8, 18, 12);
    moon.castShadow = true;
    moon.shadow.mapSize.set(1024, 1024);
    scene.add(moon);

    const snow = new THREE.Mesh(new THREE.CircleGeometry(80, 72), mat(0xd8e0e5));
    snow.rotation.x = -Math.PI / 2;
    snow.position.y = -0.06;
    snow.receiveShadow = true;
    snow.userData.ground = true;
    scene.add(snow);
    const pathMat = mat(0xb7b2a7);
    const plaza = new THREE.Mesh(new THREE.CircleGeometry(12.8, 64), pathMat);
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.y = -0.018;
    plaza.receiveShadow = true;
    scene.add(plaza);
    const promenade = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.025, 65), pathMat);
    promenade.position.set(0, -0.016, 4);
    scene.add(promenade);
    const crossPath = new THREE.Mesh(new THREE.BoxGeometry(75, 0.025, 6.2), pathMat);
    crossPath.position.set(0, -0.015, 0);
    scene.add(crossPath);
    for (let i = 0; i < 360; i++) {
      const angle = i * 2.399;
      const radius = 3.5 + (i % 25) * 0.37;
      const pebble = new THREE.Mesh(new THREE.CircleGeometry(0.08 + (i % 3) * 0.025, 6), mat(i % 3 ? 0xc5beb0 : 0xd4ccbc));
      pebble.rotation.x = -Math.PI / 2;
      pebble.position.set(Math.cos(angle) * radius, 0.002, Math.sin(angle) * radius);
      scene.add(pebble);
    }

    const pixelRatio = renderer.getPixelRatio();
    buildChristmasTree(scene, pixelRatio);
    const ferrisWheel = buildFerrisWheel(scene, pixelRatio);
    const vendorTitles = ["Cocoa & Cider", "Handmade Gifts", "Sweet Cabin", "Winter Knits", "Ornaments", "Pretzels", "Toy Workshop", "Candy Apples", "Story Books", "Candles", "Snow Globes", "Roasted Chestnuts"];
    const vendorColors = [0xb64240, 0x47705a, 0xb64240, 0x47705a, 0xb64240, 0x47705a, 0xb64240, 0x47705a, 0xb64240, 0x47705a, 0xb64240, 0x47705a];
    const hitTargets: THREE.Object3D[] = [];
    // Marked stall pairs sit along the straight paths, with clear pedestrian space.
    const stallSites: [number, number][] = [[-5.2,18],[5.2,18],[-11,7],[11,7],[-5.2,25],[5.2,25],[-5.2,-19],[5.2,-19],[-19,5.1],[19,-5.1],[-19,-5.1],[19,5.1]];
    for (let i = 0; i < 12; i++) {
      const [x,z] = stallSites[i];
      const facing = Math.abs(x)<=6 ? (x<0 ? Math.PI/2 : -Math.PI/2)
        : Math.abs(z)<=6 ? (z<0 ? 0 : Math.PI) : Math.atan2(-x,-z);
      buildStall(scene, x, z, vendorTitles[i], vendorColors[i], i, onVendor, hitTargets, facing);
    }
    const cabinSites= CABINS.map(({x,z})=>[x,z] as const);
    CABINS.forEach(cabin=>buildCabin(scene,cabin,hitTargets));
    buildNoteBoard(scene,hitTargets);
    const treeSites:[number,number][]=[[-18,9],[-24,27],[16,-20],[-28,8],[-10,-26],[12,29],[-16,-12],[24,17],[-26,-8],[18,-13]];
    // Denser grove in the snowy clearing by the ski slope. Keep the pistes, paths and entrances open.
    const grove: [number,number][] = [[12,-28],[15,-24],[16,-30],[20,-30],[20,-24],[22,-11],[22,-16],[24,-20],[28,-23],[33,-25],[36,-24],[40,-22],[42,-18],[45,-14],[25,-25],[30,-28],[21,-24],[34,-29]];
    const availableForTrees=([x,z]: readonly [number,number])=>Math.abs(x)>4.7 && Math.abs(z)>4.7
      && !cabinSites.some(([cx,cz])=>Math.hypot(x-cx,z-cz)<5.7)
      && !stallSites.some(([sx,sz])=>Math.hypot(x-sx,z-sz)<3.5)
      && skiTerrainHeight(x,z)<.16 && Math.hypot(x-7,z-32)>4 && Math.hypot(x-BOARD_X,z-BOARD_Z)>3.5;
    [...treeSites,...grove].filter(availableForTrees).forEach(([x,z],i)=>buildPine(scene,x,z,1.19+(i%4)*.17));
    buildSkiHill(scene);

    // The snowman's local +Z points toward the Christmas tree.
    const snowmanSlide = new THREE.Group();
    snowmanSlide.position.set(-32, 0, 0);
    snowmanSlide.rotation.y = Math.atan2(-snowmanSlide.position.x, -snowmanSlide.position.z);
    scene.add(snowmanSlide);
    snowmanSlide.scale.setScalar(1.16);
    snowmanSlide.updateMatrixWorld(true);

    const snowmanSnow = mat(0xf6f5ed);
    const slideFace = mat(0x2b3035);
    const hatMaterial = mat(0x29434c);
    function addSnowmanPart(geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) {
      const part = new THREE.Mesh(geometry, material);
      part.position.set(x, y, z);
      part.castShadow = true;
      snowmanSlide.add(part);
      return part;
    }

    addSnowmanPart(new THREE.SphereGeometry(2.5, 32, 24), snowmanSnow, 0, 2.43, 0);
    addSnowmanPart(new THREE.SphereGeometry(1.55, 32, 24), snowmanSnow, 0, 5.56, 0);
    for (const side of [-1, 1]) {
      addSnowmanPart(new THREE.SphereGeometry(.14, 12, 8), slideFace, side * .45, 5.86, 1.46);
      addSnowmanPart(new THREE.SphereGeometry(.19, 12, 8), mat(0xe99b91), side * .73, 5.52, 1.36);
    }
    const nose = addSnowmanPart(new THREE.ConeGeometry(.19, .88, 12), mat(0xe38c43), 0, 5.54, 1.8);
    nose.rotation.x = Math.PI / 2;
    for (let i = 0; i < 5; i++) {
      const angle = Math.PI * (.18 + i * .16);
      addSnowmanPart(new THREE.SphereGeometry(.072, 8, 6), slideFace, Math.cos(angle) * .41, 5.22 - Math.sin(angle) * .12, 1.48);
    }
    addSnowmanPart(new THREE.CylinderGeometry(1.38, 1.38, .18, 24), hatMaterial, 0, 6.84, 0);
    addSnowmanPart(new THREE.CylinderGeometry(.91, 1.04, .86, 24), hatMaterial, 0, 7.29, 0);
    addSnowmanPart(new THREE.CylinderGeometry(1.025, 1.045, .19, 24), mat(0xb64240), 0, 6.98, 0);

    // The chute starts at the upper belly and eases out onto the snow.
    const slidePath = new THREE.CubicBezierCurve3(
      new THREE.Vector3(0, 4.2, 1.45),
      new THREE.Vector3(0, 4.2, 3.65),
      new THREE.Vector3(0, 0, 4.6),
      new THREE.Vector3(0, 0, 8.6),
    );
    const floorVertices: number[] = [];
    const floorIndices: number[] = [];
    const railPoints = [[], []] as [THREE.Vector3[], THREE.Vector3[]];
    const slideSegments = 40;
    for (let i = 0; i <= slideSegments; i++) {
      const { y, z } = slidePath.getPoint(i / slideSegments);
      floorVertices.push(-1.04, y, z, 1.04, y, z);
      railPoints[0].push(new THREE.Vector3(-1.04, y + .15, z));
      railPoints[1].push(new THREE.Vector3(1.04, y + .15, z));
      if (i < slideSegments) {
        const left = i * 2;
        floorIndices.push(left, left + 2, left + 1, left + 1, left + 2, left + 3);
      }
    }
    const slideFloor = new THREE.BufferGeometry();
    slideFloor.setAttribute("position", new THREE.Float32BufferAttribute(floorVertices, 3));
    slideFloor.setIndex(floorIndices);
    slideFloor.computeVertexNormals();
    const chute = addSnowmanPart(slideFloor, new THREE.MeshStandardMaterial({
      color: 0x82c7da, roughness: .34, side: THREE.DoubleSide,
    }), 0, 0, 0);
    chute.receiveShadow = true;
    const railMaterial = mat(0xe2f3f6);
    for (const points of railPoints) {
      const railCurve = new THREE.CatmullRomCurve3(points);
      addSnowmanPart(new THREE.TubeGeometry(railCurve, slideSegments, .15, 8, false), railMaterial, 0, 0, 0);
    }
    const slideSupport = mat(0x6796a8);
    for (const t of [.38, .66]) {
      const { y, z } = slidePath.getPoint(t);
      for (const x of [-.82, .82]) {
        addSnowmanPart(new THREE.CylinderGeometry(.13, .18, y, 10), slideSupport, x, y / 2, z);
      }
    }
    const slideLanding = snowmanSlide.localToWorld(slidePath.getPoint(1));
    for (let i = 0; i < 48; i++) {
      const angle = i / 48 * Math.PI * 2;
      const radius = 29 + (i % 5) * 2.1;
      const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius;
      if (Math.hypot(x,z)<16 || !availableForTrees([x,z]) || grove.some(([gx,gz])=>Math.hypot(x-gx,z-gz)<3.5)) continue;
      if ((x > 18 && Math.abs(z) < 24) || (x < -24 && Math.abs(z) < 5) || (z < -24 && Math.abs(x) < 7)) continue;
      buildPine(scene, x, z, 1.3 + i % 4 * 0.23);
    }
    for (let i = 0; i < 16; i++) {
      const angle = i / 16 * Math.PI * 2;
      buildStreetLamp(scene, Math.cos(angle) * 12.3, Math.sin(angle) * 12.3);
    }
    for (let i = -3; i <= 3; i++) {
      buildStreetLamp(scene, i * 4.2, 26);
    }

    const benchSites = [[-7,-6],[7,6]];
    benchSites.forEach(([x,z])=>{
      const bench=new THREE.Group();bench.position.set(x,0,z);
      bench.rotation.y=Math.atan2(-x,-z);
      const wood=mat(0x845739),iron=mat(0x343d3d);
      for(let i=0;i<4;i++){const slat=new THREE.Mesh(new THREE.BoxGeometry(2.6,.12,.15),wood);slat.position.set(0,.65,-.25+i*.18);bench.add(slat);const back=new THREE.Mesh(new THREE.BoxGeometry(2.6,.15,.12),wood);back.position.set(0,.9+i*.15,-.4);bench.add(back);}
      for(const side of [-1,1]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.15,.65,.65),iron);leg.position.set(side*1.05,.32,0);bench.add(leg);}
      scene.add(bench);
    });
    const fountain = new THREE.Group();
    fountain.position.set(7, 0, 32);
    fountain.scale.setScalar(.53);
    scene.add(fountain);
    const stone = mat(0xe8ddc4, .48);
    const water = new THREE.MeshStandardMaterial({color:0x57c9ce,metalness:.4,roughness:.16,emissive:0x146c89,emissiveIntensity:.7});
    const jets: THREE.Mesh[] = [];
    for (const [radius,y] of [[3.8,.35],[2.05,1.7],[1.15,3.05]]) {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(radius,radius*.86,.4,48),stone);
      bowl.position.y=y; fountain.add(bowl);
      const rim=new THREE.Mesh(new THREE.TorusGeometry(radius,.13,10,64),stone);
      rim.rotation.x=Math.PI/2;rim.position.y=y+.23;fountain.add(rim);
      const surface=new THREE.Mesh(new THREE.CircleGeometry(radius-.13,48),water);
      surface.rotation.x=-Math.PI/2;surface.position.y=y+.22;fountain.add(surface);
      for(let i=0;i<24;i++){
        const a=i*Math.PI/12;
        const stream=new THREE.Mesh(new THREE.CylinderGeometry(.018,.028,y===.35?.8:1.15,5),water);
        stream.position.set(Math.sin(a)*(radius-.12),y-.36,Math.cos(a)*(radius-.12));
        fountain.add(stream);jets.push(stream);
      }
    }
    const pedestal=new THREE.Mesh(new THREE.CylinderGeometry(.38,.65,3,20),stone);pedestal.position.y=1.5;fountain.add(pedestal);
    // Small winter flower beds sit outside the fountain's stone rim.
    const petal = new THREE.SphereGeometry(.095,8,6);
    const bloomColors = [mat(0xe997be),mat(0xb88cda),mat(0xe4afd9),mat(0xf2bd79),mat(0x427655)];
    for(let i=0;i<30;i++){
      const angle=i*2.39996, radius=2.20+(i%4)*.08;
      const x=fountain.position.x+Math.cos(angle)*radius, z=fountain.position.z+Math.sin(angle)*radius;
      for(let j=0;j<7;j++){
        const blossom=new THREE.Mesh(petal,bloomColors[j===6?3:j===5?4:i%3]);
        const a=j*Math.PI*2/5;
        const offset=j<5?.109:0;
        blossom.position.set(x+Math.cos(a)*offset,j===5?.09:.21+(i%3)*.045,z+Math.sin(a)*offset);
        blossom.scale.set(j===5?1.5:1,.6,1);
        scene.add(blossom);
      }
    }
    const fountainLight=new THREE.PointLight(0x77e5ff,38,12,2);fountainLight.position.y=1;fountain.add(fountainLight);
    const animateFireworks = buildFireworks(scene, pixelRatio);
    const local = makeAvatar(avatar, name);
    const sleigh=new THREE.Group();
    const sled=new THREE.Mesh(new THREE.BoxGeometry(2.2,0.65,1.1),mat(0xa93235));
    sled.position.y=0.5;
    sleigh.add(sled);
    const santaSeat=makeAvatar("santa","");
    santaSeat.scale.setScalar(0.9);
    santaSeat.position.set(-0.25,0.7,0);
    sleigh.add(santaSeat);
    const sleighDeer: THREE.Group[] = [];
    for(let i=0;i<4;i++){
      const deer=makeAvatar("reindeer","");
      deer.rotation.y=Math.PI/2;
      deer.scale.setScalar(.78);
      deer.position.set(2.5+i*1.6,.03,i%2?1:-.42);
      sleigh.add(deer);
      sleighDeer.push(deer);
    }
    sleigh.position.set(-30,17,-10);
    scene.add(sleigh);

    const snowCount = mobile ? 240 : 500;
    const snowPositions = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      snowPositions[i * 3] = (Math.random() - 0.5) * 80;
      snowPositions[i * 3 + 1] = Math.random() * 12 + 1;
      snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 80;
    }
    const snowGeometry = new THREE.BufferGeometry();
    snowGeometry.setAttribute("position", new THREE.BufferAttribute(snowPositions, 3));
    const snowflakes = new THREE.Points(snowGeometry, new THREE.PointsMaterial({ color: 0xf6f1e8, size: 0.09, transparent: true, opacity: 0.74, sizeAttenuation: true }));
    scene.add(snowflakes);

    // Batch static props by matching material and vertex layout. Preserve raycast targets.
    scene.updateMatrixWorld(true);
    const batches = new Map<string, {material:THREE.Material; geometries:THREE.BufferGeometry[]; meshes:THREE.Mesh[]}>();
    
    scene.traverse((object)=>{
      if(!(object instanceof THREE.Mesh) || Array.isArray(object.material) || hitTargets.includes(object) || object===snow || object.parent!==scene) return;
      const material=object.material as THREE.MeshStandardMaterial;
      if(material.map) return;
      const key=JSON.stringify([material.type,material.color?.getHex(),material.emissive?.getHex(),material.emissiveIntensity,material.roughness,material.metalness,material.side,material.transparent,material.opacity,Object.keys(object.geometry.attributes).sort()]);
      let batch=batches.get(key);if(!batch){batch={material,geometries:[],meshes:[]};batches.set(key,batch);}
      const geometry=object.geometry.clone();geometry.applyMatrix4(object.matrixWorld);batch.geometries.push(geometry);batch.meshes.push(object);
    });
    batches.forEach(({material,geometries,meshes})=>{
      if(meshes.length>1){const geometry=mergeGeometries(geometries,false);if(geometry){const merged=new THREE.Mesh(geometry,material);merged.castShadow=meshes.some(m=>m.castShadow);merged.receiveShadow=true;scene.add(merged);meshes.forEach(m=>{m.removeFromParent();m.geometry.dispose();if(m.material!==material)(m.material as THREE.Material).dispose();});}}
      geometries.forEach(g=>g.dispose());
    });

    local.position.set(0.2, 0, 21);
    scene.add(local);
    const actors = new Map<string, THREE.Group>();
    actors.set("self", local);
    const present = new THREE.Group();
    const giftPart = (w:number,h:number,d:number,color:number,y=0)=>{
      const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color,.49));
      mesh.position.y=y;
      present.add(mesh);
    };
    giftPart(.34,.31,.34,0xc92e53);
    giftPart(.365,.075,.365,0xd74961,.148);
    giftPart(.074,.33,.35,0xffcd69);
    giftPart(.35,.33,.074,0xffcd69);
    const ribbon = new THREE.TorusGeometry(.093,.021,7,18);
    for(const side of [-1,1]){
      const loop=new THREE.Mesh(ribbon,mat(0xffcd69,.44));
      loop.position.set(side*.073,.238,0);
      loop.rotation.z=side*.44;
      loop.scale.y=.54;
      present.add(loop);
    }
    present.visible=false;
    scene.add(present);
    const giftStart = new THREE.Vector3();
    const giftEnd = new THREE.Vector3();
    let giftId="", giftAt=0;
    let restSeat: {x:number;z:number;yaw:number} | null=null;
    const turnTowards=(actor:THREE.Group,yaw:number,dt:number)=>{
      const angle=yaw-actor.rotation.y;
      actor.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-14*dt));
    };
    const remotePool: AvatarId[] = ["santa", "elf", "reindeer", "visitor", "gingerbread", "snowman"];
    const npcPositions: [number, number][] = [[-5,-5],[4,4],[-8,7],[9,6],[-12,0],[11,-3],[-4,13],[4,13],[-7,-12],[7,-12],[-2,-8],[3,-9]];
    npcPositions.forEach(([x, z], i) => {
      const guest = makeAvatar(remotePool[i % remotePool.length], ["Merry", "Noel", "Pinecone", "Jules", "Peppermint", "Sunny", "Cocoa", "Juniper", "Cookie", "Winter", "Jingle", "Bluebell"][i]);
      guest.position.set(x, 0, z);
      guest.userData.walkTarget = new THREE.Vector3(x,0,z);
      guest.userData.walkWaitUntil = performance.now() + Math.random()*1200;
      guest.rotation.y = Math.random() * Math.PI * 2;
      scene.add(guest);
      actors.set(`npc-${i}`, guest);
    });

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const orbit = { yaw: 0, pitch: 0.64, distance: 23, dragging: false, x: 0, y: 0 };
    const destination = new THREE.Vector3(local.position.x, 0, local.position.z);
    const onPointerDown = (event: PointerEvent) => {
      orbit.dragging = true;
      orbit.x = event.clientX;
      orbit.y = event.clientY;
      renderer.domElement.setPointerCapture(event.pointerId);
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const stallHit = raycaster.intersectObjects(hitTargets, false)[0];
      if (stallHit) {
        const vendorIndex = stallHit.object.userData.vendorIndex;
        const cabin=stallHit.object.userData.cabin as CabinId|undefined;
        if (cabin) onCabin(cabin);
        else if (stallHit.object.userData.noteBoard) onBoard();
        else if (typeof vendorIndex === "number") onVendor(vendorIndex);
        return;
      }
      const groundHit = raycaster.intersectObjects([snow], false)[0];
      if (groundHit) destination.copy(groundHit.point);
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!orbit.dragging) return;
      const dx = event.clientX - orbit.x;
      const dy = event.clientY - orbit.y;
      orbit.x = event.clientX;
      orbit.y = event.clientY;
      orbit.yaw -= dx * 0.008;
      orbit.pitch = THREE.MathUtils.clamp(orbit.pitch + dy * 0.006, 0.42, 1.28);
    };
    const onPointerUp = () => { orbit.dragging = false; };
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      orbit.distance = THREE.MathUtils.clamp(orbit.distance + event.deltaY * 0.018, 12, 42);
    };
    const onZoom = (event: Event) => {
      const delta = (event as CustomEvent<number>).detail;
      orbit.distance = THREE.MathUtils.clamp(orbit.distance + delta, 12, 42);
    };
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointercancel", onPointerUp);
    renderer.domElement.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("jj-zoom", onZoom);

    const resize = () => {
      if (!mount) return;
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    };
    window.addEventListener("resize", resize);

    let animation = 0;
    let previous = performance.now();
    let lastPeers = "";
    let lastZone = "";
    let lastZoneCheck = 0;
    let actionStart = 0;
    let skiOffset = 0;
    const cameraAim = new THREE.Vector3(0, 4.6, 16);
    const cameraTarget = new THREE.Vector3();
    const emptySeats: number[] = [];
    const target = new THREE.Vector3();
    let lastRendered=0;
    const animate = (now: number) => {
      if(indoor.current || document.hidden || now-lastRendered<(mobile?1000/30:1000/60)-1){animation=requestAnimationFrame(animate);return;}
      lastRendered=now;
      const dt = Math.min(0.05, (now - previous) / 1000);
      previous = now;
      const input = controls.current;
      const wheel = wheelState.current;
      const serverNow = Date.now() + (wheel?.clockOffset ?? 0);
      const wheelElapsed = wheel ? Math.max(0, Math.min(serverNow, wheel.status.movingUntil) - wheel.status.epoch) : 0;
      ferrisWheel.update((wheelElapsed % RIDE_DURATION) / RIDE_DURATION * Math.PI * 2, wheel?.status.occupied ?? emptySeats);
      const riding = activityRef.current === "wheel";
      const resting=activityRef.current==="rest";
      const leavingSeat=!resting&&restSeat!==null;
      const motion=giftMotion.current;
      if(motion&&motion.id!==giftId){giftId=motion.id;giftAt=now;}
      const giftProgress=motion?(now-giftAt)/1750:2;
      const giftOther=motion?actors.get(motion.peer):undefined;
      const receiver=motion?.direction==="send"?giftOther:local;
      const sender=motion?.direction==="send"?local:giftOther;
      const reach=(actor:THREE.Group)=>{
        if(giftProgress>=1||!motion)return 0;
        const timing=actor===sender?Math.min(1,giftProgress*7,(.78-giftProgress)*5)
          :actor===receiver?Math.min(1,(giftProgress-.23)*5,(1-giftProgress)*7):0;
        return Math.max(0,timing)*(actor===receiver?-1:1);
      };
      local.scale.setScalar(riding ? .51 : 1);
      if (riding) {
        const ride = wheel?.status.ride;
        if (ride && ride.endsAt > serverNow) {
          ferrisWheel.passenger(ride.seat, local.position);
          local.rotation.set(0, Math.PI, 0);
        } else {
          local.position.set(0, 0, WHEEL_BOARD_Z);
          local.scale.setScalar(1);
          destination.copy(local.position);
          activityRef.current = null;
          onWheelFinish();
        }
        actionStart = 0;
      } else if(resting) {
        if(!restSeat){
          const [x,z]=benchSites.reduce((a,b)=>Math.hypot(local.position.x-b[0],local.position.z-b[1])<Math.hypot(local.position.x-a[0],local.position.z-a[1])?b:a);
          const yaw=Math.atan2(-x,-z);
          const slots=[-.62,.62].map(offset=>({x:x+Math.cos(yaw)*offset,z:z-Math.sin(yaw)*offset}));
          const seat=slots.find(slot=>![...players.current.values()].some(peer=>peer.pose==="rest"&&Math.hypot(peer.x-slot.x,peer.z-slot.z)<.77))??slots[1];
          restSeat={...seat,yaw};
        }
        local.position.x=THREE.MathUtils.damp(local.position.x,restSeat.x,12,dt);
        local.position.z=THREE.MathUtils.damp(local.position.z,restSeat.z,12,dt);
        local.position.y=THREE.MathUtils.damp(local.position.y,avatarSeatHeight(local),12,dt);
        turnTowards(local,restSeat.yaw,dt);
        destination.copy(local.position);
      } else if(leavingSeat && !activityRef.current && restSeat){
        const dz=Math.cos(restSeat.yaw), dx=Math.sin(restSeat.yaw);
        local.position.x=THREE.MathUtils.damp(local.position.x,restSeat.x+dx*.72,13,dt);
        local.position.z=THREE.MathUtils.damp(local.position.z,restSeat.z+dz*.72,13,dt);
        local.position.y=THREE.MathUtils.damp(local.position.y,0,14,dt);
        destination.copy(local.position);
        if(Math.hypot(local.position.x-restSeat.x-dx*.72,local.position.z-restSeat.z-dz*.72)<.045)restSeat=null;
      } else if (activityRef.current) {
        if (!actionStart) {
          actionStart = now;
          skiOffset = (Math.random()-.5)*2;
        }
        const elapsed = (now - actionStart) / 1000;
        const activity = activityRef.current;
        let duration = 4.5;
        if (activity === "ski") {
          duration = SKI_DURATION;
          const t = Math.min(elapsed / duration, 1);
          const progress = t * t * (3 - 2 * t);
          const z = THREE.MathUtils.lerp(SKI_START_Z, SKI_END_Z, progress);
          skiOffset = THREE.MathUtils.clamp(skiOffset + input.x * 2.1 * dt, -1.61, 1.61);
          const pitch = Math.atan2(skiHeight(z) - skiHeight(z + .15), .15);
          local.position.set(skiCenter(z) + skiOffset, skiHeight(z), z);
          local.rotation.set(pitch * .74, Math.atan2(skiCenter(z + .2) - skiCenter(z) + input.x * .11, .2), -input.x * .18, "YXZ");
          destination.copy(local.position);
          (local.userData.skiBoards as THREE.Mesh[] | undefined)?.forEach((board) => { board.visible = true; });
        } else if (activity === "slide") {
          slidePath.getPointAt(Math.min(elapsed / duration, 1), local.position);
          snowmanSlide.localToWorld(local.position);
          local.rotation.set(-.16, snowmanSlide.rotation.y, 0);
          destination.copy(local.position);
        } else {
          duration = 4.5;
          local.rotation.y += dt * 5;
          local.position.y = Math.abs(Math.sin(elapsed * 8)) * .18;
        }
        if (elapsed >= duration) {
          activityRef.current = null;
          actionStart = 0;
          local.position.y = 0;
          local.rotation.set(0, 0, 0);
          (local.userData.skiBoards as THREE.Mesh[] | undefined)?.forEach((board) => { board.visible = false; });
          onActivityFinish();
        }
      } else {
        actionStart = 0;
        local.position.y = 0;
      }
      const beforeX=local.position.x, beforeZ=local.position.z;
      const length = Math.hypot(input.x, input.z);
      if (!leavingSeat && !activityRef.current && length > 0.05) {
        local.position.x += (input.x / Math.max(1, length)) * 4 * dt;
        local.position.z += (input.z / Math.max(1, length)) * 4 * dt;
        destination.copy(local.position);
        local.rotation.y = Math.atan2(input.x, input.z);
      } else if (!leavingSeat && !activityRef.current) {
        const dx = destination.x - local.position.x;
        const dz = destination.z - local.position.z;
        if (Math.hypot(dx, dz) > 0.08) {
          const distance = Math.hypot(dx, dz);
          const step = Math.min(distance, 3.35 * dt);
          local.position.x += (dx / distance) * step;
          local.position.z += (dz / distance) * step;
          local.rotation.y = Math.atan2(dx, dz);
        }
      }
      if (!leavingSeat && !activityRef.current) {
        local.position.x = THREE.MathUtils.clamp(local.position.x, -29, 32);
        local.position.z = THREE.MathUtils.clamp(local.position.z, -31, 36);
        local.position.y = skiTerrainHeight(local.position.x, local.position.z);
      }
      if(giftOther&&giftProgress<1&&!activityRef.current&&length<.05){
        turnTowards(local,Math.atan2(giftOther.position.x-local.position.x,giftOther.position.z-local.position.z),dt);
      }
      poseAvatar(local,Math.hypot(local.position.x-beforeX,local.position.z-beforeZ),dt,activityRef.current,reach(local));
      onPosition(local.position.x, local.position.y, local.position.z, local.rotation.y);
      if (now-lastZoneCheck>250) {
        lastZoneCheck=now;
        let zone: NearbyTarget | null = null;
        const cabin= CABINS.find(({x,z,yaw})=>Math.hypot(local.position.x-x-2.5*Math.sin(yaw),local.position.z-z-2.5*Math.cos(yaw))<3);
        if(cabin) zone={kind:"cabin",cabin:cabin.id};
        else if(Math.hypot(local.position.x-BOARD_X,local.position.z-BOARD_Z)<3.6) zone={kind:"board"};
        else if (Math.hypot(local.position.x, local.position.z - WHEEL_BOARD_Z) < 6) zone = { kind: "wheel" };
        else if (local.position.x > 17 && local.position.z > -9 && local.position.z < 28) zone = { kind: "ski" };
        else if(Math.hypot(local.position.x - slideLanding.x, local.position.z - slideLanding.z) < 9) zone={kind:"slide"};
        else if(benchSites.some(([x,z])=>Math.hypot(local.position.x-x,local.position.z-z)<3)) zone={kind:"bench"};
        else if(Math.hypot(local.position.x,local.position.z)<5.5) zone={kind:"tree"};
        else for(let i=0;i<npcPositions.length;i++) if(Math.hypot(local.position.x-npcPositions[i][0],local.position.z-npcPositions[i][1])<2.5){zone={kind:"npc",index:i};break;}
        if(!zone) for(let i=0;i<stallSites.length;i++) if(Math.hypot(local.position.x-stallSites[i][0],local.position.z-stallSites[i][1])<4.2){zone={kind:"vendor",index:i};break;}
        const key=zone ? zone.kind+(zone.kind==="cabin"?zone.cabin:String(zone.index??"")) : "";
        if(key!==lastZone){lastZone=key;onNearby(zone);}
      }

      const peers = players.current;
      const peerKey = [...peers.keys()].join("|");
      if (peerKey !== lastPeers) {
        lastPeers = peerKey;
        for (const [id, group] of [...actors]) {
          if (id !== "self" && !id.startsWith("npc-") && !peers.has(id)) {
            disposeAvatar(group);
            actors.delete(id);
          }
        }
      }
      peers.forEach((peer, id) => {
        if (id === "self") return;
        let group = actors.get(id);
        if (!group) {
          group = makeAvatar(peer.avatar, peer.name);
          group.position.set(peer.x,peer.y??0,peer.z);
          scene.add(group);
          actors.set(id, group);
        }
        const beforeX=group.position.x, beforeZ=group.position.z;
        group.position.x = THREE.MathUtils.damp(group.position.x, peer.x, 8, dt);
        group.position.y = THREE.MathUtils.damp(group.position.y, peer.y ?? 0, 8, dt);
        group.position.z = THREE.MathUtils.damp(group.position.z, peer.z, 8, dt);
        group.rotation.y = peer.facing;
        group.scale.setScalar(peer.pose==="wheel"?.51:1);
        (group.userData.skiBoards as THREE.Mesh[]).forEach(board=>board.visible=peer.pose==="ski");
        if(group===giftOther&&giftProgress<1&&!peer.pose?.match(/^(rest|wheel|slide|ski)$/)){
          turnTowards(group,Math.atan2(local.position.x-group.position.x,local.position.z-group.position.z),dt);
        }
        poseAvatar(group,Math.hypot(group.position.x-beforeX,group.position.z-beforeZ),dt,peer.pose,reach(group));
      });

      present.visible=giftProgress<1&&Boolean(motion);
      if(present.visible){
        const first=sender??local;
        const last=receiver??local;
        avatarGiftPoint(first,giftStart);
        avatarGiftPoint(last,giftEnd);
        if(!sender)giftStart.y+=1.45;
        if(!receiver)giftEnd.y+=1.45;
        const travel=THREE.MathUtils.smoothstep(giftProgress,.18,.78);
        present.position.copy(giftStart).lerp(giftEnd,travel);
        const span=Math.hypot(giftEnd.x-giftStart.x,giftEnd.z-giftStart.z);
        present.position.y+=Math.sin(Math.PI*travel)*THREE.MathUtils.clamp((span-.3)*.24,.06,2.2);
        present.rotation.y=travel*2.5;
        present.scale.setScalar(Math.max(.01,Math.min(1,giftProgress*9,(1-giftProgress)*8)));
      }

      poseAvatar(santaSeat,0,dt,"wheel");
      sleighDeer.forEach(deer=>poseAvatar(deer,2.35*dt,dt));
      actors.forEach((actor, id) => {
        if (id.startsWith("npc-")) {
          const home = npcPositions[Number(id.slice(4))];
          if (home) {
            let walkTarget = actor.userData.walkTarget as THREE.Vector3 | undefined;
            if (!walkTarget) { walkTarget = new THREE.Vector3(home[0],0,home[1]); actor.userData.walkTarget = walkTarget; }
            let dx = walkTarget.x-actor.position.x, dz = walkTarget.z-actor.position.z;
            let distance = Math.hypot(dx,dz);
            if(distance<.2 && now>(actor.userData.walkWaitUntil??0)) {
              const angle=Math.random()*Math.PI*2, radius=1.2+Math.random()*2.1;
              walkTarget.set(THREE.MathUtils.clamp(home[0]+Math.cos(angle)*radius,-13,13),0,THREE.MathUtils.clamp(home[1]+Math.sin(angle)*radius,-14,14));
              actor.userData.walkWaitUntil=now+450+Math.random()*1300;
              dx=walkTarget.x-actor.position.x; dz=walkTarget.z-actor.position.z; distance=Math.hypot(dx,dz);
            }
            const walking=distance>.2 && now>(actor.userData.walkWaitUntil??0);
            const step=walking?Math.min(distance,1.17*dt):0;
            if(step){actor.position.x+=dx/distance*step;actor.position.z+=dz/distance*step;actor.rotation.y=Math.atan2(dx,dz);}
            poseAvatar(actor,step,dt);
          }
        }
      });
      const points = snowGeometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < snowCount; i++) {
        const yIndex = i * 3 + 1;
        snowPositions[yIndex] -= (0.9 + (i % 5) * 0.18) * dt;
        snowPositions[i * 3] += Math.sin(now * 0.00025 + i) * 0.002;
        if (snowPositions[yIndex] < 0.1) {
          snowPositions[yIndex] = 12 + Math.random() * 3;
          snowPositions[i * 3] = (Math.random() - 0.5) * 80;
        }
      }
      points.needsUpdate = true;
      snowflakes.rotation.y = Math.sin(now * 0.00005) * 0.02;
      fountainLight.intensity=32+Math.sin(now*.002)*9;
      jets.forEach((jet,i)=>jet.scale.y=.8+.2*Math.sin(now*.004+i));
      animateFireworks(dt, riding);
      sleigh.position.x = -30 + (now * .0024) % 60;
      sleigh.position.y = 19 + Math.sin(now * .0007) * 1.1;

      if (riding) {
        // External panorama: keep the complete turning wheel below the fireworks.
        cameraTarget.set(19, 14, -9);
        target.set(0, 15, -43);
      } else if (activityRef.current === "ski") {
        cameraTarget.set(local.position.x + 5, local.position.y + 7, local.position.z - 11);
        target.set(local.position.x, Math.max(1, local.position.y - .5), local.position.z + 5);
      } else {
        const northView = THREE.MathUtils.smoothstep(-local.position.z, 4, 25);
        target.set(
          local.position.x - Math.sin(orbit.yaw) * 5,
          local.position.y + 4.6 + northView * 3.3,
          local.position.z - Math.cos(orbit.yaw) * 5,
        );
        cameraTarget.set(
          local.position.x + Math.sin(orbit.yaw) * orbit.distance,
          local.position.y + Math.sin(orbit.pitch) * orbit.distance,
          local.position.z + Math.cos(orbit.yaw) * orbit.distance,
        );
      }
      const cameraBlend = 1 - Math.exp(-dt * 3.4);
      camera.position.lerp(cameraTarget, cameraBlend);
      cameraAim.lerp(target, cameraBlend);
      camera.lookAt(cameraAim);
      renderer.render(scene, camera);
      animation = requestAnimationFrame(animate);
    };
    camera.position.set(0, 15, 44);
    animation = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animation);
      window.removeEventListener("resize", resize);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointercancel", onPointerUp);
      renderer.domElement.removeEventListener("wheel", onWheel);
      window.removeEventListener("jj-zoom", onZoom);
      actors.forEach(disposeAvatar);
      sleighDeer.forEach(disposeAvatar);
      disposeAvatar(santaSeat);
      renderer.dispose();
      mount.removeChild(renderer.domElement);
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.Sprite || object instanceof THREE.Line) {
          object.geometry?.dispose();
          const material = object.material;
          if (Array.isArray(material)) material.forEach((item) => item.dispose());
          else {
            if(material instanceof THREE.MeshBasicMaterial) material.map?.dispose();
            material?.dispose();
          }
        }
      });
    };
  }, [avatar, name, controls, players, onVendor, onCabin, onBoard, indoor, onNearby, activityRef, wheelState, onWheelFinish, onActivityFinish, onPosition, giftMotion]);

  return <div ref={mountRef} className="market-canvas" aria-label="A snowy Christmas market you can explore" />;
}
