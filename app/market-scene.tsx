"use client";

import {frameCounter} from "./kiosk";
import {streetMerchants} from "./kiosk-life";
import {interior,stallId,type InteriorId,type Portal} from "./interior-world";
import {doors,marketDoors} from "./market-doors";
import {createCollision} from "./market-collision";
import {makeSlideStairs,TREADS} from "./slide-stairs";
import type {GameInput} from "./town-keys";
import {dressStall} from "./cinema-stalls";
import {createWinterCoaster,COASTER_BOARD} from "./winter-coaster";
import {streetSnack} from "./street-snack";
import {stepSound,railSound} from "./cinema-sound";
import {createCinemaTree} from "./cinema-tree";
import {createCinemaSky} from "./cinema-sky";
import {buildPark,dress} from "./cinema-park";
import {street,createIce,starWalk} from "./cinema-street";
import {crowd,citizens,chapters,roundabout,stops,type Journey,type Travel} from "./town";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { buildMarketFences, buildMarketFestoon, buildMarketGate, buildMarketPavement, buildSnowPine, gabledRoof, iceRunMaterial, isMarketPavement, makeLanternGlow, villageBox, villagePart, winterGarland } from "./market-village";
import { buildFeatureFacade, buildStallFront, facadeLamp, loadVillageMaterials } from "./market-facades";
import { BOARD_SITE, FOUNTAIN_SITE, MARKET_SPAWN, MARKET_STALLS, PLAZA_RADIUS, SLIDE_SITE, WHEEL_BOARD_Z, WHEEL_X } from "./market-landmarks";
import { batchMarketScenery, makeMarketSnow } from "./market-rendering";
import { seatAvatar, avatarGiftPoint, avatarSeatHeight, buildAvatar as makeAvatar, disposeAvatar, poseAvatar } from "./market-avatar";
import {foodLane} from "./food-lane";
import { EXTRA_STALLS,STREET_FOOD,STALL_PRICES } from "../lib/market-stalls";
import { buildSantaFlight } from "./market-sleigh";
import { CABINS } from "../lib/market-cabins";
import { RIDE_DURATION, type WheelStatus } from "../lib/ferris-wheel";
import { buildVillageLightHalos, buildFerrisWheel, buildFireworks, frameWheelShow, buildSkiHill, isNearSkiRun, skiCenter, skiHeight, skiTerrainHeight, SKI_START_Z, SKI_END_Z } from "./market-attractions";

export type MarketActivity = "coaster" | "carousel" | "ski" | "slide" | "dance" | "wheel" | "rest";
export type NearbyTarget = { kind: Exclude<MarketActivity, "dance" | "rest"> | "resident" | "stairs" | "bench" | "npc" | "vendor" | "tree" | "board"; index?: number } | { kind: "cabin"; cabin: InteriorId };
export type GiftMotion = { id: string; peer: string; direction: "send" | "receive" };
export type WheelState = { status: WheelStatus; clockOffset: number };
const SKI_DURATION = 7;
const wheelFit=(id:AvatarId)=>id==="snowman"?.81:id==="reindeer"?.84:.87;
const sledFit=(id:AvatarId)=>id==="snowman"?.81:id==="reindeer"?.73:.93;

export type AvatarId = "santa" | "elf" | "reindeer" | "snowman" | "gingerbread" | "visitor";
export type PlayerState = { id: string; name: string; avatar: AvatarId; x: number; y?: number; z: number; facing: number; pose?: string };

function mat(color: number, roughness = 0.92) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.02 });
}

function buildStall(scene: THREE.Scene, x: number, z: number, title: string, color: number, index: number, onClick: (index: number) => void, hitTargets: THREE.Object3D[], facing = 0) {
  const stall = new THREE.Group();
  stall.position.set(x, 0, z);
  stall.rotation.y = facing;
  const wood = new THREE.MeshStandardMaterial({ color:0x956743, roughness:.87, emissive:0x7f441e, emissiveIntensity:.31 });
  const darkWood = new THREE.MeshStandardMaterial({ color:0x6b4c35, roughness:.92, emissive:0x5a2c13, emissiveIntensity:.23 });
  const food=!!STREET_FOOD[index];
  buildStallFront(stall,index,food);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.05, .31), wood);
  counter.position.set(0,.65,.55);
  counter.castShadow = true;
  stall.add(counter);
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.45, 0.16), darkWood);
  back.position.set(0, 1.82, -0.48);
  stall.add(back);
  gabledRoof(stall, 3.04, 1.98, 2.75, .79, 0x633729);
  for (let stripe = 0; stripe < 7; stripe++) {
    const panel = villageBox(stall, mat(stripe % 2 ? 0xf4e5c9 : color), 3.06 / 7, .083, .89,
      -1.53 + (stripe + .5) * (3.06 / 7), 2.63, .81);
    panel.rotation.x = .16;
  }
  winterGarland(stall, 2.8, 2.6, 1.24);
  for (let slat = 0; slat < 6; slat++) {
    villageBox(stall, darkWood, 2.48, .038, .028, 0, .27 + slat * .14, .634);
  }
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.98, 0.12), darkWood);
    post.position.set(side * 1.19, 1.64, 0.26);
    stall.add(post);
  }
  if(!food){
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
  const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(signCanvas), depthTest: true }));
  sign.position.set(0, 2.27, 1.01);
  sign.scale.set(1.6, 0.38, 1);
  stall.add(sign);
  const goods = new THREE.Group();
  goods.position.set(0, 1.19, .63);
  const palette = [0xb7433c, 0xe2b968, 0x3f795d, 0xefe1bf, 0x7e503b];
  for (let item = 0; item < 9; item++) {
    const px = -1.05 + (item % 5) * 0.5;
    const pz = (Math.floor(item / 5) - 0.5) * 0.18;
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
  }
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

  const hit = new THREE.Mesh(new THREE.BoxGeometry(3.24, 3.55, 2.32), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  hit.position.y = 1.77;
  hit.visible = false;
  hit.userData.vendorIndex = index;
  stall.add(hit);
  hitTargets.push(hit);
  stall.userData.onClick = onClick;
  dressStall(stall,index,food);
  scene.add(stall);
}

function buildStreetLamp(scene: THREE.Scene, x: number, z: number, glow: THREE.Material) {
  const iron = mat(0x3c342d);
  const glass = new THREE.MeshBasicMaterial({ color: new THREE.Color(4,2.4,.9) });
  villagePart(scene, new THREE.CylinderGeometry(.065, .14, 2.94, 8), iron, x, 1.47, z);
  villageBox(scene, iron, .38, .13, .38, x, 2.99, z);
  villageBox(scene, glass, .28, .36, .28, x, 3.21, z);
  villagePart(scene, new THREE.ConeGeometry(.29, .29, 4), iron, x, 3.53, z).rotation.y = Math.PI / 4;
  const pool = villagePart(scene,new THREE.PlaneGeometry(6.15,6.15),glow,x,.034,z);
  pool.rotation.x = -Math.PI / 2;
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

function buildCabin(scene: THREE.Scene, {id,x,z,yaw,wall,roof,trim,sign}: typeof CABINS[number], hits: THREE.Object3D[], materials: ReturnType<typeof loadVillageMaterials>) {
  const cabin=new THREE.Group();
  cabin.position.set(x,0,z);
  cabin.rotation.y=yaw;
  scene.add(cabin);
  const cinema=id==="cinema", restaurant=id==="restaurant";
  const main=cinema?materials.red:restaurant?materials.wood:mat(wall);
  const accent=mat(roof), gold=mat(trim), snow=mat(0xdde3f0);
  const width=cinema ? 7.3 : restaurant ? 8.1 : 5.7;
  const depth=restaurant ? 5.35 : 4.7;
  const front=depth/2;
  const addBox=(w:number,h:number,d:number,a:number,b:number,c:number,material:THREE.Material)=>
    villageBox(cabin, material, w,h,d,a,b,c);
  const dark=mat(0x512c24);
  const litGlass=new THREE.MeshStandardMaterial({color:trim,emissive:0xff9a49,emissiveIntensity:.77,roughness:.48});
  const hit=addBox(width+.7,6.2,depth+.8,0,3.1,0,new THREE.MeshBasicMaterial());
  hit.visible=false;
  hit.userData.cabin=id;
  hits.push(hit);
  addBox(width,3.58,depth,0,1.79,0,main);
  addBox(width+.44,.31,depth+.38,0,.155,0,dark);
  addBox(width+.53,.12,depth+.48,0,.35,0,snow);
  gabledRoof(cabin, width+.79, depth+.8, 3.62, cinema ? 1.38 : 1.98, roof);
  for(let i=0;i<11;i++){
    addBox(width,.033,.048,0,.55+i*.265,front+.025,dark);
    for(const side of [-1,1]) addBox(.044,.033,depth,side*width*.502,.55+i*.265,0,dark);
  }
  for(const side of [-1,1]){
    const x=side*(width/2-.15);
    addBox(.17,3.30,.18,x,1.90,front+.12,dark);
    addBox(.17,3.3,.19,x,1.9,-front,dark);
    for(const z of [-.95,.95]){
      addBox(.13,1.41,1.34,x+side*.21,1.94,z,dark);
      addBox(.075,1.17,1.1,x+side*.29,1.94,z,litGlass);
      addBox(.09,.06,1.13,x+side*.34,1.94,z,dark);
      addBox(.09,1.15,.06,x+side*.34,1.94,z,dark);
    }
    const wx=side*width*.302, windowWidth=restaurant ? 2.18 : cinema ? 1.42 : 1.25;
    addBox(windowWidth+.21,1.63,.22,wx,1.91,front+.11,dark);
    addBox(windowWidth,1.4,.09,wx,1.91,front+.25,litGlass);
    addBox(windowWidth,.07,.11,wx,1.96,front+.30,dark);
    for (const line of restaurant ? [-.33,.33] : [0]) addBox(.065,1.41,.1,wx+line,1.91,front+.3,dark);
    addBox(windowWidth+.35,.12,.45,wx,1.17,front+.18,accent);
    addBox(windowWidth+.36,.12,.39,wx,1.27,front+.24,snow);
    if(restaurant || id==="vintage"){
      villagePart(cabin,new THREE.TorusGeometry(.29,.085,8,22),mat(0x2a6141),wx,2.91,front+.22);
      villagePart(cabin,new THREE.SphereGeometry(.095,9,6),mat(0xab2332),wx,2.65,front+.315);
    }
  }
  const doorWidth=cinema?1.8:1.23;
  addBox(doorWidth+.19,2.33,.25,0,1.28,front+.11,dark);
  addBox(doorWidth,2.15,.24,0,1.27,front+.19,accent);
  addBox(.073,.12,.10,doorWidth*.32,1.15,front+.35,gold);
  addBox(doorWidth+.57,.15,.65,0,.08,front+.44,snow);
  addBox(doorWidth+.34,.15,.39,0,.22,front+.43,dark);
  if(restaurant||cinema){
    buildFeatureFacade(cabin,restaurant?"restaurant":"cinema",main,front);
  }
  if(!cinema){
    addBox(.64,1.33,.74,-width*.29,4.80,-.72,dark);
    addBox(.79,.16,.84,-width*.29,5.50,-.72,snow);
    addDoorSign(cabin,sign,"#522d24",3.27,front+.23,restaurant?4.34:3.16);
    winterGarland(cabin,width-.56,3.02,front+.36);
  }
}

const {x:BOARD_X,z:BOARD_Z}=BOARD_SITE;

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
  for(let i=0;i<24;i++){
    const paper=new THREE.Mesh(new THREE.PlaneGeometry(.30,.26),new THREE.MeshBasicMaterial({color:colors[i%colors.length],side:THREE.DoubleSide}));
    paper.position.set((i%8-3.5)*.35+(i%3-1)*.028,1.99-Math.floor(i/8)*.34,.126);
    paper.rotation.z=(i%5-2)*.15;
    board.add(paper);
  }
  gabledRoof(board,3.47,.87,2.79,.32,0x673d2c);
  winterGarland(board,3,2.66,.28);
  addDoorSign(board,"WINTER NOTES","#58352c",2.43,.15,2.72);
}

export type MarketSceneProps = {
  avatar: AvatarId;
  name: string;
  controls: React.MutableRefObject<GameInput>;
  players: React.MutableRefObject<Map<string, PlayerState>>;
  enterRoom:(id:InteriorId)=>void;
  portal:React.MutableRefObject<Portal>;
  onRoom:(state:"inside"|"door"|"out")=>void;
  onBoard: () => void;
  indoor: React.MutableRefObject<boolean>;
  onNearby: (target: NearbyTarget | null) => void;
  activityRef: React.MutableRefObject<MarketActivity | null>;
  wheelState: React.MutableRefObject<WheelState | null>;
  onWheelFinish: () => void;
  onActivityFinish: (kind:MarketActivity) => void;
  meet:(id:number)=>void;collect:(i:number)=>void;
  journey: React.MutableRefObject<Journey>; travel: React.MutableRefObject<Travel|null>;
  giftMotion: React.MutableRefObject<GiftMotion | null>;
  onPosition: (x: number, y: number, z: number, facing: number) => void;
};

export function mountMarketScene(mount: HTMLDivElement, {
  avatar,
  name,
  controls,
  players,
  enterRoom, portal, onRoom,
  onBoard,
  indoor,
  onNearby,
  activityRef,
  wheelState,
  onWheelFinish,
  onActivityFinish,
  onPosition,
  giftMotion, journey, travel, meet,collect,
}: MarketSceneProps, afterFrame?: (renderer: THREE.WebGLRenderer) => void) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0e1634);
    scene.fog = new THREE.FogExp2(0x536d92, 0.008);
    const camera = new THREE.PerspectiveCamera(53, mount.clientWidth / mount.clientHeight, 0.1, 180);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    const mobile = window.matchMedia("(max-width:760px), (pointer:coarse)").matches;
    const nativeRatio=Math.min(window.devicePixelRatio,mobile?1.35:1.55);
    const minRatio=Math.min(nativeRatio,mobile?.96:1.0);
    let renderRatio=nativeRatio;
    renderer.setPixelRatio(renderRatio);
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.shadowMap.enabled = !mobile;
    renderer.shadowMap.autoUpdate=false;
    renderer.shadowMap.needsUpdate=true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xb6cdff,0x806879,1.4));
    const moon = new THREE.DirectionalLight(0x9cc9ff,1.32);
    const fill = new THREE.DirectionalLight(0xffbe86,.65);
    fill.position.set(9,7,26);
    scene.add(fill);
    moon.position.set(-15, 22, -21);
    moon.castShadow = true;
    moon.shadow.mapSize.set(2048,2048);
    Object.assign(moon.shadow.camera,{left:-32,right:32,top:36,bottom:-30,far:90});
    moon.shadow.camera.updateProjectionMatrix();moon.shadow.normalBias=.044;
    scene.add(moon);

    const snowGeometry=new THREE.PlaneGeometry(186,178,76,74);
    const whiteness:number[]=[];
    const vertices=snowGeometry.getAttribute("position");
    const lavender=new THREE.Color(0x9fa8cd), powder=new THREE.Color(0xd5d5e3), shade=new THREE.Color();
    for(let i=0;i<vertices.count;i++){
      const x=vertices.getX(i), z=-vertices.getY(i);
      const ripple=.51+.29*Math.sin(x*.23+z*.35)*Math.cos(z*.39)+.11*Math.sin(x*.7-z*.57);
      shade.copy(lavender).lerp(powder,ripple);
      whiteness.push(shade.r,shade.g,shade.b);
    }
    snowGeometry.setAttribute("color",new THREE.Float32BufferAttribute(whiteness,3));
    const snow=new THREE.Mesh(snowGeometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));
    snow.rotation.x = -Math.PI / 2;
    snow.position.y = -0.06;
    snow.receiveShadow = true;
    snow.userData.ground = true;
    scene.add(snow);
    const villageMaterials=loadVillageMaterials();
    const mirror=createIce(renderer,scene,mobile);
    buildMarketPavement(scene,villageMaterials.stone,mirror);

    buildMarketFences(scene);
    buildMarketFestoon(scene);
    const gate = buildMarketGate(scene);
    addDoorSign(gate,"JINGLE JUNCTION","#711f24",5.01,.78,4.45);

    const pixelRatio = renderer.getPixelRatio();

    const ferrisWheel = buildFerrisWheel(scene, pixelRatio);
    const vendorTitles = ["Cocoa & Cider", "Handmade Gifts", "Sweet Cabin", "Winter Knits", "Ornaments", "Pretzels", "Toy Workshop", "Candy Apples", "Story Books", "Candles", "Snow Globes", "Roasted Chestnuts",...EXTRA_STALLS.map(stall=>stall.en)];
    const vendorColors = [0xb62029,0x32664c,0xb62029,0x47705a,0xb62029,0x9b242f,0xb62029,0x32664c,0xb62029,0x9b242f,0xb62029,0xa6322d];
    const hitTargets: THREE.Object3D[] = [];
    const stallSites = MARKET_STALLS;
    stallSites.forEach(([x,z,facing],i)=>{
      if(i===0)return;
      buildStall(scene,x,z,vendorTitles[i],vendorColors[i%vendorColors.length],i,(k)=>enterRoom(stallId(k)),hitTargets,facing);
    });
    const cabinSites= CABINS.map(({x,z})=>[x,z] as const);
    CABINS.forEach(cabin=>buildCabin(scene,cabin,hitTargets,villageMaterials));
    buildNoteBoard(scene,hitTargets);
    const treeSites:[number,number,number][] = [
      [-12.8,39.5,1.25],[-18.9,38.9,1.15],[-22,36.3,1.4],[-27,33.6,1.33],[-33,31.4,1.33],[-35.7,27,1.34],[-37.3,19,1.62],
      [-20,28,1.03],[-24,17,1.04],[-31,5.8,1.28],[-37,-6,1.12],[-38,-16,1.35],[-37,-22,1.57],
      [-29,-22,1.06],[-25,-20,1.07],[-23,-25,1.4],[-20,-28,1.2],[-14,-30,1.1],[-12,-35,1.6],
      [13,-38,1.3],[16,-33,1.52],[19,-29,1.6],[22,-25,1.08],[24,-22,.87],
      [15.6,39.5,1.22],[19,38,1.42],[25,35,1.51],[31,31,1.40],[34,26,1.32],[39,23,1.48],
    ];
    const trees:[number,number,number][]=[];
    const pineAt=(x:number,z:number,scale:number,decorated:boolean,height?:number)=>{
      if(isMarketPavement(x,z,1.05) || cabinSites.some(([cx,cz])=>Math.hypot(x-cx,z-cz)<5.2)
        || stallSites.some(([sx,sz])=>Math.hypot(x-sx,z-sz)<2.9)
        || trees.some(([tx,tz])=>Math.hypot(x-tx,z-tz)<2.45)
        || Math.hypot(x-FOUNTAIN_SITE.x,z-FOUNTAIN_SITE.z)<3.5 || (Math.abs(x)<5.25 && z>40) || (Math.abs(x)<11 && z<-32)
        || (x>-38 && x<-19 && z>-19 && z<-4)
        || (z>-25&&z<28&&Math.abs(x-skiCenter(z))<6.1))return;
      trees.push([x,z,scale]);
      buildSnowPine(scene,x,z,height??skiTerrainHeight(x,z),scale,decorated);
    };
    treeSites.forEach(([x,z,scale],i)=>pineAt(x,z,scale,i%3!==2));
    // Irregular belts are rooted at the terrain elevation, leaving the piste and summit hut clear.
    for(const side of [-1,1]){
      for(let i=0;i<30;i++){
        const z=-20.5+(i%12)*3.75+Math.sin(i*1.8)*.86;
        const x=skiCenter(z)+side*(5.7+Math.floor(i/12)*4.2+(i%4)*.57);
        pineAt(x,z,.63+(i%7)*.125,z>4&&i%4===0);
      }
    }
    for(let i=0;i<(mobile?84:112);i++){
      const angle=i*2.39996,radius=39+(i%8)*2.8;
      const x=Math.cos(angle)*radius,z=Math.sin(angle)*radius;
      if(z > -43 && z<54 && x<60) pineAt(x,z,.93+(i%6)*.21,i%7===0);
    }
    buildSkiHill(scene);

    const snowmanSlide = new THREE.Group();
    snowmanSlide.position.set(SLIDE_SITE.x, 0, SLIDE_SITE.z);
    snowmanSlide.rotation.y = SLIDE_SITE.yaw;
    scene.add(snowmanSlide);
    snowmanSlide.scale.setScalar(1.46);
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

    const scarf = mat(0xb82e38);
    const wool = addSnowmanPart(new THREE.TorusGeometry(1.26,.29,13,36),scarf,0,4.49,.09);
    wool.rotation.x=Math.PI/2;
    for(let i=0;i<17;i++){
      const angle=i*Math.PI*2/17;
      const stitch=addSnowmanPart(new THREE.BoxGeometry(.07,.16,.07),mat(0xf4c09e),Math.sin(angle)*1.53,4.52,Math.cos(angle)*1.53+.09);
      stitch.rotation.y=angle;
    }
    const twig=mat(0x67422e);
    for(const side of [-1,1]){
      addSnowmanPart(new THREE.CylinderGeometry(.075,.14,1.95,9),twig,side*2.57,3.86,-.09).rotation.z=-side*.98;
      addSnowmanPart(new THREE.CylinderGeometry(.046,.077,.65,7),twig,side*3.22,4.45,-.10).rotation.z=side*.32;
      addSnowmanPart(new THREE.SphereGeometry(.14,9,7),mat(0xf5e4bf),side*.61,7.12,1.09);
    }
    // The ride and the visible blue chute share the same spline and tangents.
    const slidePath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0,3.9,2.25),new THREE.Vector3(.48,3.74,3.77),
      new THREE.Vector3(1.24,2.85,5.46),new THREE.Vector3(.48,1.38,7.38),
      new THREE.Vector3(-.59,.45,9.15),new THREE.Vector3(-.42,.052,11.05),
    ]);
    const slideSegments=64,crossSegments=8;
    const slidePoints=slidePath.computeFrenetFrames(slideSegments,false);
    const floorVertices:number[]=[], floorIndices:number[]=[], iceUv:number[]=[], iceColors:number[]=[];
    const edgeCurves:[THREE.Vector3[],THREE.Vector3[]]=[[],[]];
    const deep=new THREE.Color(0x07519a), pale=new THREE.Color(0x94e8fa), color=new THREE.Color();
    for(let i=0;i<=slideSegments;i++){
      const t=i/slideSegments, center=slidePath.getPointAt(t), tangent=slidePoints.tangents[i];
      const right=new THREE.Vector3(tangent.z,0,-tangent.x).normalize();
      for(let j=0;j<=crossSegments;j++){
        const u=j/crossSegments, bank=Math.pow(Math.abs(u-.5)*2,2.6);
        const point=center.clone().addScaledVector(right,(u-.5)*2.26);
        point.y+=bank*.18;
        floorVertices.push(point.x,point.y,point.z);
        iceUv.push(u,t);
        color.copy(deep).lerp(pale,.18+bank*.43+t*.26+.08*Math.sin(t*21+u*6));
        iceColors.push(color.r,color.g,color.b);
        if(j===0||j===crossSegments)edgeCurves[j===0?0:1].push(point.add(new THREE.Vector3(0,.055,0)));
        if(i<slideSegments&&j<crossSegments){
          const k=i*(crossSegments+1)+j, next=k+crossSegments+1;
          floorIndices.push(k,next,k+1,k+1,next,next+1);
        }
      }
    }
    const slideFloor=new THREE.BufferGeometry();
    slideFloor.setAttribute("position",new THREE.Float32BufferAttribute(floorVertices,3));
    slideFloor.setAttribute("iceUv",new THREE.Float32BufferAttribute(iceUv,2));
    slideFloor.setAttribute("color",new THREE.Float32BufferAttribute(iceColors,3));
    slideFloor.setIndex(floorIndices);
    slideFloor.computeVertexNormals();
    addSnowmanPart(slideFloor,iceRunMaterial(),0,0,0).receiveShadow=true;
    const ice=new THREE.MeshPhysicalMaterial({color:0x9ae9ff,roughness:.18,clearcoat:.86,emissive:0x145679,emissiveIntensity:.37});
    const light=new THREE.MeshBasicMaterial({color:0x91e5ff});
    for(const [side,points] of edgeCurves.entries()){
      // The first metre on the landing side is the opening into the slide.
      const gate=side===0?8:0;
      const curve = new THREE.CatmullRomCurve3(points.slice(gate));
      addSnowmanPart(new THREE.TubeGeometry(curve,slideSegments-gate,.155,8,false),ice,0,0,0);
      for(let i=gate+3;i<slideSegments;i+=3){
        const {x,y,z}=points[i];
        addSnowmanPart(new THREE.SphereGeometry(.067,8,5),light,x,y+.085,z);
      }
    }
    const stepWood=mat(0x9a5730), stairRail=mat(0x673719);
    const stairs=new THREE.CatmullRomCurve3([
      new THREE.Vector3(-3.8,.12,8),new THREE.Vector3(-5.6,.98,6.45),
      new THREE.Vector3(-5.15,2.13,3.91),new THREE.Vector3(-3.72,3.18,2.55),
      new THREE.Vector3(-2.33,3.94,2.20),
    ]);
    const stairDirection=new THREE.Vector3();
    const railPoints=[[],[]] as [THREE.Vector3[],THREE.Vector3[]];
    for(let i=0;i<=TREADS;i++){
      const t=i/TREADS,p=stairs.getPointAt(t);
      stairs.getTangentAt(t,stairDirection);
      const yaw=Math.atan2(stairDirection.x,stairDirection.z);
      villageBox(snowmanSlide,stepWood,1.59,.16,.49,p.x,p.y-.09,p.z).rotation.y=yaw;
      villageBox(snowmanSlide,snowmanSnow,1.42,.044,.43,p.x,p.y+.011,p.z).rotation.y=yaw;
      for(const [index,side] of [-1,1].entries()){
        const x=p.x+Math.cos(yaw)*side*.74,z=p.z-Math.sin(yaw)*side*.74;
        railPoints[index].push(new THREE.Vector3(x,p.y+.85,z));
        if(i%3===0)villageBox(snowmanSlide,stairRail,.102,p.y+.85,.105,x,(p.y+.85)*.5,z);
        if(index===0&&i%6===0)facadeLamp(snowmanSlide,x,p.y+1.05,z,.67);
      }
    }
    for(const points of railPoints) addSnowmanPart(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),40,.067,7,false),stairRail,0,0,0);
    villageBox(snowmanSlide,stepWood,3.49,.28,1.58,-1.67,3.77,2.09);
    villageBox(snowmanSlide,snowmanSnow,3.25,.082,1.4,-1.67,3.95,2.09);
    const entranceFrame=addSnowmanPart(new THREE.TorusGeometry(.96,.18,10,28),ice,0,4.18,2.20);
    entranceFrame.scale.y=.73;
    const opening=addSnowmanPart(new THREE.CircleGeometry(.87,30),new THREE.MeshBasicMaterial({color:0x243c56}),0,4.18,2.214);
    opening.scale.y=.69;
    // A single sculpted ice bank carries the chute down to the snow.
    const bankVertices:number[]=[],bankColors:number[]=[],bankIndices:number[]=[];
    const deepIce=new THREE.Color(0x477fac), edgeIce=new THREE.Color(0xb3eaff), iceColor=new THREE.Color();
    for(const [side,edge] of edgeCurves.entries()){
      const base=bankVertices.length/3;
      for(let row=0;row<edge.length;row++){
        const p=edge[row], tangent=slidePoints.tangents[row], direction=side===0?-1:1;
        for(let tier=0;tier<5;tier++){
          const t=tier/4,out=direction*(1-t)*(.60+.14*Math.sin(row*.63+t));
          const x=p.x+tangent.z*out,z=p.z-tangent.x*out;
          bankVertices.push(x,Math.max(.022,(p.y-.13)*t),z);
          iceColor.copy(deepIce).lerp(edgeIce,.13+.65*t+.095*Math.sin(row*1.52+t*4));
          bankColors.push(iceColor.r,iceColor.g,iceColor.b);
          if(tier<4&&row<edge.length-1){
            const i=base+row*5+tier;
            bankIndices.push(i,i+5,i+1,i+1,i+5,i+6);
          }
        }
      }
    }
    const bank=new THREE.BufferGeometry();
    bank.setAttribute("position",new THREE.Float32BufferAttribute(bankVertices,3));
    bank.setAttribute("color",new THREE.Float32BufferAttribute(bankColors,3));
    bank.setIndex(bankIndices);
    bank.computeVertexNormals();
    addSnowmanPart(bank,new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.28,clearcoat:.8,side:THREE.DoubleSide,emissive:0x11314f,emissiveIntensity:.32}),0,0,0);
    const knitPurl=mat(0xe3b0a1);
    const scarfTail=villageBox(snowmanSlide,scarf,.49,1.25,.115,-1.37,4.02,1.84);
    scarfTail.rotation.z=-.29;
    for(let i=0;i<6;i++){
      const stitch=villageBox(snowmanSlide,knitPurl,.32,.028,.031,-1.46+i*.049,3.59+i*.152,1.913);
      stitch.rotation.z=-.31;
    }
    // Bridge the last tread to the mouth of the chute with a guarded deck.
    villageBox(snowmanSlide,stepWood,1.89,.174,.62,-1.206,3.823,2.816);
    villageBox(snowmanSlide,snowmanSnow,1.90,.08,.53,-1.20,3.950,2.89);
    for(const x of [-1.99,-1.32,-.65]){
      villageBox(snowmanSlide,stairRail,.086,.811,.086,x,4.378,3.133);
    }
    villageBox(snowmanSlide,stairRail,1.439,.097,.094,-1.32,4.797,3.133);
    const ascent=makeSlideStairs(snowmanSlide,stairs,slidePath);
    const slideLanding = snowmanSlide.localToWorld(slidePath.getPointAt(1));
    const slideExit=new THREE.Vector3(-18.1,0,-6.1);
    const rollout=slideLanding.distanceTo(slideExit)/(slidePath.getLength()*snowmanSlide.scale.x);
    const slideHeading=new THREE.Vector3();
    const makeSnowTube=(color:number)=>{
      const tube=new THREE.Group(), rubber=mat(color,.42), grip=mat(0x4f2330,.72);
      villagePart(tube,new THREE.TorusGeometry(.505,.128,10,32),rubber,0,.10,0).rotation.x=Math.PI/2;
      villagePart(tube,new THREE.CylinderGeometry(.435,.441,.116,28),grip,0,.07,0);
      for(const side of [-1,1]) villagePart(tube,new THREE.TorusGeometry(.075,.021,6,12),grip,side*.506,.21,.085).rotation.y=Math.PI/2;
      tube.visible=false;
      scene.add(tube);
      return tube;
    };
    const playerTube=makeSnowTube(0xc52d4c);
    const npcsTubes=[makeSnowTube(0xe6a130),makeSnowTube(0xa92044)];
    const followSnowTube=(tube:THREE.Group,actor:THREE.Group)=>{
      tube.visible=true;
      tube.position.copy(actor.position);
      tube.rotation.copy(actor.rotation);
      actor.scale.setScalar(sledFit(actor.userData.avatarMotion.id));
      seatAvatar(actor,tube.position.y+.19,"slide");
    };
    const positionSlideRider=(rider:THREE.Group,t:number)=>{
      const travel=ascent.launch+(1+rollout-ascent.launch)*t*t*(2.45-1.45*t);
      const u=Math.min(1,travel);
      slidePath.getPointAt(u,rider.position);
      snowmanSlide.localToWorld(rider.position);
      if(travel>1)rider.position.lerp(slideExit,(travel-1)/rollout);
      slidePath.getTangentAt(u,slideHeading);
      rider.rotation.set(0,snowmanSlide.rotation.y+Math.atan2(slideHeading.x,slideHeading.z),0);
    };
    const lanternGlow = makeLanternGlow();
    for (const [x,z] of stallSites) {
      const toPath = new THREE.Vector2(-x,Math.abs(x)>13 ? 2-z : -z).normalize();
      const pool = villagePart(scene,new THREE.PlaneGeometry(6.4,5.6),lanternGlow,x+toPath.x*1.57,.024,z+toPath.y*1.57);
      pool.rotation.x=-Math.PI/2;
    }
    for(const cabin of CABINS){

      for(const offset of [1.6,3.7]){
        const windowZ=4.0;
        const x=cabin.x+Math.sin(cabin.yaw)*windowZ+Math.cos(cabin.yaw)*offset;
        const z=cabin.z+Math.cos(cabin.yaw)*windowZ-Math.sin(cabin.yaw)*offset;
        const reflection=villagePart(scene,new THREE.PlaneGeometry(6.9,7.4),lanternGlow,x,.025,z);
        reflection.rotation.x=-Math.PI/2;
      }
    }
    for (let i=0;i<18;i++) {
      if(i===5)continue;
      const angle=(i+.36)/18*Math.PI*2;
      buildStreetLamp(scene,Math.cos(angle)*(PLAZA_RADIUS-.42),Math.sin(angle)*(PLAZA_RADIUS-.42),lanternGlow);
    }
    for(const z of [39,-19,-25,-31,-35]) for(const x of [-4.51,4.51]) buildStreetLamp(scene,x,z,lanternGlow);
    for(const x of [-27,-22,-17,17,22,27]) for(const z of [-.27,5.28]) buildStreetLamp(scene,x,z,lanternGlow);
    // The former pair of slide-side lamps intersected the chute and its ice banks.
    for(const [x,z] of [[3.6,-32.1],[-9.5,-35.2],[32.8,13.5],[-2.65,46.9],[2.65,46.9]]){
      buildStreetLamp(scene,x,z,lanternGlow);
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
    fountain.position.set(FOUNTAIN_SITE.x, 0, FOUNTAIN_SITE.z);
    fountain.scale.setScalar(.53);
    scene.add(fountain);
    const stone = mat(0xe8ddc4, .48);
    const water = new THREE.MeshStandardMaterial({color:0x57c9ce,metalness:.4,roughness:.16,emissive:0x146c89,emissiveIntensity:.7});
    const jetRings: { mesh: THREE.InstancedMesh; radius: number; y: number }[] = [];
    const jetTransform=new THREE.Object3D();
    for (const [radius,y] of [[3.8,.35],[2.05,1.7],[1.15,3.05]]) {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(radius,radius*.86,.4,48),stone);
      bowl.position.y=y; fountain.add(bowl);
      const rim=new THREE.Mesh(new THREE.TorusGeometry(radius,.13,10,64),stone);
      rim.rotation.x=Math.PI/2;rim.position.y=y+.23;fountain.add(rim);
      const surface=new THREE.Mesh(new THREE.CircleGeometry(radius-.13,48),water);
      surface.rotation.x=-Math.PI/2;surface.position.y=y+.22;fountain.add(surface);
      const jets=new THREE.InstancedMesh(new THREE.CylinderGeometry(.018,.028,y===.35?.8:1.15,5),water,24);
      jets.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      jets.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,y-.36,0),radius+1);
      fountain.add(jets);
      jetRings.push({mesh:jets,radius:radius-.12,y:y-.36});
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
    const fountainLight=new THREE.PointLight(0x77e5ff,28,10,2);fountainLight.position.y=1;fountain.add(fountainLight);
    buildVillageLightHalos(scene,pixelRatio);
    batchMarketScenery(scene,[...scene.children],new Set(hitTargets),new Set([snow,ferrisWheel.object]));
    const animateDoors=marketDoors(scene);
    const foodLights=foodLane(scene,stallSites.flatMap(([x,z,yaw],index)=>
      index&&STREET_FOOD[index]?[{index,name:STREET_FOOD[index],price:STALL_PRICES[index],x,z,yaw}]:[]));
    const merchants=streetMerchants(scene,avatar,stallSites);
    const express=createWinterCoaster(scene);
    const rails=railSound();
    let nextSpeed=0;
    const collision=createCollision(trees,benchSites,express.blocks);
    const lodgeHit=new THREE.Mesh(new THREE.BoxGeometry(4.32,3.35,3.17),mat(0x613727));
    lodgeHit.visible=false;lodgeHit.userData.cabin="lodge";lodgeHit.rotation.y=-.16;
    lodgeHit.position.set(42.6,14.93,-16.1);scene.add(lodgeHit);hitTargets.push(lodgeHit);
    const entrances=[
      ...doors,
      ...MARKET_STALLS.slice(1).map(([x,z,yaw],i)=>({id:stallId(i+1),x,z,yaw,front:1.15}))
    ];
    function landing(id:InteriorId){
      const d=entrances.find(e=>e.id===id)!;
      const s=Math.sin(d.yaw),c=Math.cos(d.yaw);
      for(const side of [0,.36,-.36,.7,-.7,1,-1])for(const gap of [1.45,1.15,1.76,.9,2.05,2.36]){
        const x=d.x+(d.front+gap)*s+side*c,z=d.z+(d.front+gap)*c-side*s;
        if(collision.clear(x,z))return {x,z,yaw:d.yaw};
      }
      throw Error("No safe entrance for "+id);
    }
    let openingAt=0,inside:ReturnType<typeof interior>|null=null;
    let snap=false,treeView=false;
    const animateFireworks = buildFireworks(scene, pixelRatio);

    const local = makeAvatar(avatar, "");
    const hand=streetSnack(local);
    // The visitor gives up the second seat if a real player takes it.
    const companions=benchSites.map(([x,z],i)=>{
      const friend=makeAvatar(crowd(avatar,i),"");
      const yaw=Math.atan2(-x,-z);
      friend.rotation.y=yaw;
      friend.scale.setScalar(.9);
      friend.userData.benchLook=-1;
      friend.position.set(x+.62*Math.cos(yaw)+.22*Math.sin(yaw),avatarSeatHeight(friend),
        z-.62*Math.sin(yaw)+.22*Math.cos(yaw));
      scene.add(friend);
      return {friend,x,z,replyAt:0};
    });
    const santaFlight=buildSantaFlight(scene,mobile);

    const snowWeather=makeMarketSnow(mobile);
    scene.add(snowWeather.flakes);

    local.position.set(MARKET_SPAWN.x, 0, MARKET_SPAWN.z);
    scene.add(local);
    const actors = new Map<string, THREE.Group>();
    actors.set("self", local);
    const firstHero=scene.children.length;
    const tickTree=createCinemaTree(scene);
    const tickSky=createCinemaSky(scene);
    const park=buildPark(scene),wardrobe=dress(local,avatar);
    for(const child of scene.children.slice(firstHero)) child.traverse(n=>{if(n.name==="Alpine twilight")return;n.layers.enable(3)});
    scene.traverse(n=>{if(n instanceof THREE.Light||n instanceof THREE.Mesh&&n.material instanceof THREE.MeshBasicMaterial&&!n.material.transparent)n.layers.enable(3)});
    const starTrail=starWalk(scene);
    const boulevard=street(scene,hitTargets,actors,renderer);
    local.rotation.y=Math.PI;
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
    const npcRoutes: [number,number][][]=[
      [[-3.2,31],[-3.1,22],[-4.05,12.2],[-11.1,9.0],[-15.1,6.2],[-22.5,4.8],[-29.4,3],[-22,1.2],[-15,.7],[-10.5,8.3]],
      [[3.1,35.7],[2.7,27.2],[3,19],[3.95,12.3],[13,7.5],[20.5,3.4],[28.6,4.4],[32.8,12.8],[28.5,13.1],[22,4.4]],
      [[4.1,9],[6.2,3.4],[5.7,-6.6],[3.5,-15],[2.8,-23.5],[2,-30],[2.1,-35],[6.1,-34.7],[6.1,-32.4],[2.5,-27]],
      [[-4.1,9.1],[-6.1,4],[-5.3,-6.5],[-3.5,-15.7],[-3.1,-23.6],[-3.5,-29.6],[-3,-34.9],[-1.3,-35.8],[-1.0,-28]],
      [[-8.2,30.7],[-9.3,26.8],[-14.5,24.4],[-20.5,23.2],[-23.65,23.9],[-21.3,21.6],[-16.95,21.1],[-12.9,24.7]],
      [[8.9,30.4],[8.6,27.8],[15.5,25.1],[20.8,22.4],[23.6,22.1],[24.4,19.4],[20.4,21.2],[14.9,23.5]],
      [[-7.1,-9.1],[-12.9,-5.4],[-17,-4.4],[-21.96,-4.72],[-25.35,-8.03],[-25.53,-8.27],[-23.57,-5.71],[-18,-2.9],[-13.1,-.7]],
    ];
    const npcNames=["Merry","Noel","Pinecone","Jules","Peppermint","Sunny","Cocoa","Juniper","Cookie","Winter","Jingle","Bluebell","Robin","Holly","Clove","Nutmeg","Hazel","Ginger","Aspen","Fir"];
    const npcs:{actor:THREE.Group;route:[number,number][];waypoint:number;waitUntil:number}[]=[];
    for(let i=0;i<(mobile?9:14);i++){
      const cycle=npcRoutes[i%npcRoutes.length];
      const route=cycle.flatMap(([x,z],i)=>{
        const [tx,tz]=cycle[(i+1)%cycle.length];
        return collision.path(x,z,tx,tz).map(({x,z}):[number,number]=>[x,z]);
      });
      if(!route.length)continue;
      const waypoint=(Math.floor(i/npcRoutes.length)*3+i)%route.length;
      const [x,z]=route[waypoint];
      const actor=makeAvatar(crowd(avatar,i),npcNames[i]);
      actor.scale.setScalar(.86+(i*7%5)*.04);
      actor.position.set(x,skiTerrainHeight(x,z),z);
      scene.add(actor);
      actors.set(`npc-${i}`,actor);
      npcs.push({actor,route,waypoint:(waypoint+1)%route.length,waitUntil:performance.now()+i*90});
    }
    // Local passers-by stop to sample the market too, using the player's grip rig.
    const tasters=npcs.filter((_,i)=>i%npcRoutes.length<2).map(({actor},i)=>({
      actor,hand:streetSnack(actor),index:[18,0,7,19][i%4],nextAt:0,active:false
    }));
    const demoStart=performance.now();
    const stairVisitors=(["walker","elf","gingerbread"] as const).slice(0,mobile?2:3).map(id=>{
      const actor=makeAvatar(id,"");
      actor.scale.setScalar(.91);
      scene.add(actor);
      return actor;
    });
    const coasterGuests=[
      {actor:makeAvatar("elf",""),activity:"slide",wait:1.8,duration:4.5},
      {actor:makeAvatar("gingerbread",""),activity:"slide",wait:11,duration:4.5},
      {actor:makeAvatar("walker",""),activity:"ski",wait:4.9,duration:SKI_DURATION},
    ] as const;
    coasterGuests.forEach(({actor})=>{actor.visible=false;scene.add(actor);});

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const orbit = { yaw: 0, pitch: .204, distance: mobile?6.3:5.3, dragging: false, x: 0, y: 0 };
    let establishingView = true;
    let introTime=0,drag=0;
    const destination = new THREE.Vector3(local.position.x, 0, local.position.z);
    type Point2={x:number;z:number};
    let route:Point2[]=[];
    function travelTo(x:number,z:number,yaw:number,dist=4.3){
      ascent.reset();portal.current.slideReady=false;portal.current.slideQueued=false;
      route=[];establishingView=false;lastZone="travel";snap=true;lastZoneCheck=0;
      local.position.set(x,skiTerrainHeight(x,z),z);destination.copy(local.position);
      orbit.yaw=yaw;orbit.pitch=.245;orbit.distance=dist;local.rotation.y=yaw+Math.PI;
      treeView=false;
    }
    function toDoor(id:InteriorId){
      const dest=landing(id);
      travelTo(dest.x,dest.z,dest.yaw,3.64);
      if(id==="stall18"||id==="stall19")orbit.yaw=Math.sign(dest.yaw)*1.74;
    }
    function walkIn(id:InteriorId){
      if(portal.current.request)return;
      toDoor(id);enterRoom(id);
    }
    const onPointerDown = (event: PointerEvent) => {
      if(portal.current.talking||document.querySelector(".m0-pick-box, .m0-pick-banner")||document.body.classList.contains("m0-workspace-open"))return;
      drag=0;
      orbit.dragging = true;
      orbit.x = event.clientX;
      orbit.y = event.clientY;
      renderer.domElement.setPointerCapture(event.pointerId);
    };
    const targetAt = (event:PointerEvent)=>{
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
      if(inside){inside.tap(pointer,portal.current);return}
      if(portal.current.request||portal.current.talking)return;
      raycaster.setFromCamera(pointer, camera);
      const groundHit = raycaster.intersectObjects([snow], false)[0];
      const hit = raycaster.intersectObjects(hitTargets,false)[0];
      const stallHit=hit&&hit.distance<(groundHit?.distance??Infinity)?hit:undefined;
      for(let i=0;i<citizens.length;i++){
        const actor=actors.get("resident"+i);
        if(!actor)continue;
        const point=raycaster.ray.intersectSphere(new THREE.Sphere(actor.position.clone().setY(1.05),.81),new THREE.Vector3());
        if(point&&point.distanceTo(camera.position)<(stallHit?.distance??groundHit?.distance??Infinity)){
          if(local.position.distanceTo(actor.position)>3) travel.current={stop:(["entry","nora","john"] as const)[i]};
          else meet(i);
          return;
        }
      }
      if (stallHit) {
        const vendorIndex = stallHit.object.userData.vendorIndex;
        const cabin=stallHit.object.userData.cabin as InteriorId|undefined;
        if (cabin) walkIn(cabin);
        else if (stallHit.object.userData.noteBoard) onBoard();
        else if (typeof vendorIndex === "number") walkIn(stallId(vendorIndex));
        return;
      }
      if (groundHit) {
        establishingView = false;
        const {x,z}=groundHit.point;
        treeView=false;
        route=collision.path(local.position.x,local.position.z,x,z);
        const first=route.shift();
        if(first)destination.set(first.x,0,first.z);else destination.copy(local.position);
      }
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!orbit.dragging) return;
      const dx = event.clientX - orbit.x;
      const dy = event.clientY - orbit.y;
      drag+=Math.abs(dx)+Math.abs(dy);
      orbit.x = event.clientX;
      orbit.y = event.clientY;
      if (Math.abs(dx)+Math.abs(dy)>0) establishingView=false;
      if(inside){
        inside.orbit.yaw-=dx*.008;
        inside.orbit.pitch=THREE.MathUtils.clamp(inside.orbit.pitch+dy*.006,-.12,.72);return;
      }
      treeView=false;
      orbit.yaw -= dx * 0.008;
      orbit.pitch = THREE.MathUtils.clamp(orbit.pitch + dy * 0.006, -.07, 1.28);
    };
    const onPointerUp = (e:PointerEvent) => { if(orbit.dragging && e.type==="pointerup" && drag<5 && !activityRef.current)targetAt(e);orbit.dragging = false; };
    const zoomCamera = (delta: number) => {
      if(inside){inside.orbit.distance=THREE.MathUtils.clamp(inside.orbit.distance+delta*.48,1.6,5);return}
      treeView=false;
      establishingView=false; orbit.distance=THREE.MathUtils.clamp(orbit.distance+delta,2.65,37);
    };
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      zoomCamera(event.deltaY*.018);
    };
    const onZoom = (event: Event) => zoomCamera((event as CustomEvent<number>).detail);
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointercancel", onPointerUp);
    renderer.domElement.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("jj-zoom", onZoom);

    let assignedHorse=0,hadHorse=false,overview=false;
    const gondolaSeat=new THREE.Vector3();
    const changeView=()=>{overview=!overview};
    window.addEventListener("jj-ride-camera",changeView);
    let rideFrame=frameWheelShow(camera.aspect,camera.fov);
    const resize = () => {
      if (!mount) return;
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      rideFrame=frameWheelShow(camera.aspect,camera.fov);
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
    const targetFrame=1000/(mobile?30:60);
    let frameAverage=targetFrame;
    let ratioCheck=previous+2500;
    const animate = (now: number) => {
      if((indoor.current&&!inside) || document.hidden || document.querySelector(".town-panel.tailor")){
        previous=now;
        ratioCheck=now+2400;
        animation=requestAnimationFrame(animate);
        return;
      }
      if(now-lastRendered<targetFrame-1){animation=requestAnimationFrame(animate);return;}
      lastRendered=now;
      const elapsed=now-previous;
      const dt=Math.min(.10,elapsed/1000);
      previous=now;
      frameAverage=THREE.MathUtils.lerp(frameAverage,Math.min(elapsed,120),.13);
      if(now>=ratioCheck){
        const overloaded=frameAverage>targetFrame*(mobile?1.32:1.45);
        const clear=frameAverage<targetFrame*1.06;
        const ratio=THREE.MathUtils.clamp(renderRatio+(overloaded?-.15:clear?.08:0),minRatio,nativeRatio);
        if(ratio!==renderRatio){renderRatio=ratio;renderer.setPixelRatio(renderRatio);}
        ratioCheck=now+(overloaded?2100:5000);
      }
      const progress=journey.current, fast=progress.warmUntil>Date.now();
      tickTree(now*.001);tickSky(now*.001);introTime+=dt;
      if(introTime>4)establishingView=false;
      const passage=portal.current;
      if(passage.exit){
        const id=passage.request?.id;
        inside?.dispose();inside=null;openingAt=0;
        passage.request=null;passage.ready=false;passage.exit=false;passage.atExit=false;
        if(id){toDoor(id);local.rotation.y=orbit.yaw}
        controls.current={x:0,z:0};onRoom("out");
      }
      if(travel.current&&!activityRef.current){
        const trip=travel.current;travel.current=null;
        if("door" in trip)toDoor(trip.door);
        else{
          const stop=trip.stop;
          if(stop==="cafe"||stop==="cinema"||stop==="cocoa"||stop==="bakery"){
            toDoor(stop==="cafe"?"restaurant":stop==="bakery"?"stall2":stop);
          }else{
            const [,x,z,yaw]=stops[stop];
            const visit=["entry","nora","john"].includes(stop);
            travelTo(x,z,yaw,visit?2.94:stop==="carousel"?7.8:4.6);
            if(visit){orbit.yaw+=.69;orbit.pitch=.135}
            treeView=stop==="tree";
          }
        }
      }
      if(passage.request&&!inside){
        if(!openingAt)openingAt=now;
        if(now-openingAt>570){
          inside=interior(passage.request,avatar,()=>passage.service(),()=>{passage.exit=true});
          passage.ready=true;controls.current={x:0,z:0,stop:true};
          onRoom("inside");
        }
      }
      if(inside){
        hand.tick(0,passage.snack,true);
        inside.draw(renderer,controls.current,dt,now*.001,camera.aspect,progress.cape,passage.ordering,passage.sales,passage.sitting,passage);
        afterFrame?.(renderer);
        const threshold=inside.nearExit();
        if(threshold!==passage.atExit){
          passage.atExit=threshold;onRoom(threshold?"door":"inside");
        }
        animation=requestAnimationFrame(animate);return;
      }
      if(passage.sale)passage.sale.until??=now+850;
      const servingAt=passage.talking??(passage.sale?.until&&now<passage.sale.until?passage.sale.index:null);
      foodLights(now*.001);
      merchants.tick(dt,now*.001,local.position,passage.talking,passage.sale);
      animateDoors(dt,local.position.x,local.position.z,servingAt?stallId(servingAt):passage.request?.id??null);
      const raw=controls.current;
      if(raw.stop){route=[];destination.copy(local.position);raw.stop=false;orbit.dragging=false}
      const manual=!activityRef.current||activityRef.current==="rest";
      const looking=manual&&!!(raw.yaw||raw.pitch||raw.recenter);
      if(looking){
        treeView=false;
        establishingView=false;
        if(raw.recenter){
          orbit.yaw=local.rotation.y-Math.PI;orbit.pitch=.204;orbit.distance=mobile?6.3:5.3;
          raw.recenter=false;
        }
        orbit.yaw+=(raw.yaw??0)*dt*1.95;
        orbit.pitch=THREE.MathUtils.clamp(orbit.pitch+(raw.pitch??0)*dt*1.07,-.30,1.28);
      }
      const cs=Math.cos(orbit.yaw),sn=Math.sin(orbit.yaw);
      const input=passage.request?{x:0,z:0}:activityRef.current?raw:{x:raw.x*cs+raw.z*sn,z:raw.z*cs-raw.x*sn};
      const carousel=activityRef.current==="carousel";
      if(!carousel&&activityRef.current!=="wheel"&&activityRef.current!=="slide")overview=false;
      const rideTime=now*.001;
      if(carousel&&!hadHorse){
        // Board the mount closest to the visitor, including when coming from the side.
        const a=Math.atan2(local.position.x-roundabout.x,local.position.z-roundabout.z);
        assignedHorse=THREE.MathUtils.euclideanModulo(Math.round((a-rideTime*Math.PI/6)*4/Math.PI),8);
      }
      hadHorse=carousel;
      park(rideTime,progress.step>6,carousel?local:undefined,assignedHorse);
      wardrobe(progress.cape,now*.001,!!activityRef.current && activityRef.current!=="dance");
      boulevard.tick(now*.001,local,chapters[progress.step]?.person);
      if (Math.hypot(input.x,input.z)>.05 || activityRef.current) establishingView=false;
      starTrail(now*.001,local.position,progress.found,collect,!activityRef.current);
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
      if(!carousel)local.scale.setScalar(riding?wheelFit(avatar):1);
      if (riding) {
        const ride = wheel?.status.ride;
        if (ride && ride.endsAt > serverNow) {
          ferrisWheel.passenger(ride.seat,gondolaSeat);
          local.position.copy(gondolaSeat);
          seatAvatar(local,gondolaSeat.y,"wheel");
          local.rotation.set(0,0,0);
        } else {
          local.position.set(WHEEL_X,0,WHEEL_BOARD_Z);snap=true;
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
          const lead=avatar==="reindeer"||avatar==="snowman"?0:.22;
          const slots=[-.62,.62].map(offset=>({x:x+Math.cos(yaw)*offset+Math.sin(yaw)*lead,z:z-Math.sin(yaw)*offset+Math.cos(yaw)*lead}));
          const seat=slots.find(slot=>![...players.current.values()].some(peer=>peer.pose==="rest"&&Math.hypot(peer.x-slot.x,peer.z-slot.z)<.77))??slots[1];
          restSeat={...seat,yaw};
          local.userData.benchLook=seat===slots[0]?1:-1;
          orbit.yaw=yaw;orbit.pitch=.095;orbit.distance=3.42;
          establishingView=false;treeView=false;
        }
        local.position.x=THREE.MathUtils.damp(local.position.x,restSeat.x,12,dt);
        local.position.z=THREE.MathUtils.damp(local.position.z,restSeat.z,12,dt);
        local.position.y=THREE.MathUtils.damp(local.position.y,avatarSeatHeight(local),12,dt);
        turnTowards(local,restSeat.yaw,dt);
        destination.copy(local.position);
      } else if(leavingSeat && !activityRef.current && restSeat){
        const dz=Math.cos(restSeat.yaw), dx=Math.sin(restSeat.yaw);
        local.position.x=THREE.MathUtils.damp(local.position.x,restSeat.x+dx*.96,13,dt);
        local.position.z=THREE.MathUtils.damp(local.position.z,restSeat.z+dz*.96,13,dt);
        local.position.y=THREE.MathUtils.damp(local.position.y,0,14,dt);
        destination.copy(local.position);
        if(Math.hypot(local.position.x-restSeat.x-dx*.96,local.position.z-restSeat.z-dz*.96)<.045)restSeat=null;
      } else if (activityRef.current) {
        if (!actionStart) {
          actionStart = now;
          skiOffset = (Math.random()-.5)*2;
        }
        const elapsed = (now - actionStart) / 1000;
        const activity = activityRef.current;
        let duration = 4.5;
        if(activity==="coaster"){
          duration=express.duration;
          if(elapsed>=duration){
            local.visible=true;camera.up.set(0,1,0);
            travelTo(COASTER_BOARD.x,COASTER_BOARD.z,COASTER_BOARD.yaw,5.4);
            rails.stop();
          }
        }else if(activity==="carousel"){
          duration=12;

          if(elapsed>=duration){local.position.set(roundabout.x,0,roundabout.z+5.9);destination.copy(local.position);orbit.yaw=0}
        } else if (activity === "ski") {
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
          ascent.reset();passage.slideReady=false;
          positionSlideRider(local,Math.min(elapsed/duration,1));
          followSnowTube(playerTube,local);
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
          local.scale.setScalar(1);snap=true;
          if(activity==="slide"){
            local.position.copy(slideExit);destination.copy(local.position);
            // Face back towards the stairs from the run-out, on walkable snow.
            orbit.yaw=ascent.approachYaw;local.rotation.y=orbit.yaw+Math.PI;
            orbit.pitch=.21;orbit.distance=4.6;
          }
          onActivityFinish(activity);
        }
      } else {
        actionStart = 0;
        local.position.y = 0;
      }
      if(activityRef.current||passage.request){route=[];destination.copy(local.position)}
      const beforeX=local.position.x, beforeZ=local.position.z;
      const speed=(fast?6.6:4.6)*(avatar==="reindeer"?1.25:1)*(raw.sprint?1.55:1);
      const length = Math.hypot(input.x, input.z);
      if(activityRef.current&&ascent.active){ascent.reset();passage.slideReady=false;}
      const onSteps=!leavingSeat&&!activityRef.current&&!passage.request&&
        ascent.climb(local,raw,input,dt,!!raw.sprint,!!passage.slideQueued);
      if(passage.slideReady!==ascent.ready){passage.slideReady=ascent.ready;lastZoneCheck=0;}
      if(onSteps){
        treeView=false;establishingView=false;route=[];destination.copy(local.position);
        orbit.yaw=ascent.approachYaw;
      }else if (!leavingSeat && !activityRef.current && length > 0.05) {
        treeView=false;route=[];
        local.position.x += (input.x / Math.max(1, length)) * speed * dt;
        local.position.z += (input.z / Math.max(1, length)) * speed * dt;
        destination.copy(local.position);
        local.rotation.y = Math.atan2(input.x, input.z);
      } else if (!leavingSeat && !activityRef.current) {
        if(route.length&&Math.hypot(destination.x-local.position.x,destination.z-local.position.z)<.001){
          const next=route.shift()!;destination.set(next.x,0,next.z);
        }
        const dx = destination.x - local.position.x;
        const dz = destination.z - local.position.z;
        if (Math.hypot(dx, dz) > .0001) {
          const distance = Math.hypot(dx, dz);
          const step = Math.min(distance, speed*.93 * dt);
          local.position.x += (dx / distance) * step;
          local.position.z += (dz / distance) * step;
          local.rotation.y = Math.atan2(dx, dz);
        }
      }
      if (!leavingSeat && !activityRef.current && !onSteps) {
        const next=collision.move(beforeX,beforeZ,local.position.x,local.position.z);
        if(Math.hypot(next.x-local.position.x,next.z-local.position.z)>.001||length>.05){
          route=[];destination.set(next.x,0,next.z);
        }
        local.position.x=next.x;local.position.z=next.z;
        local.position.y = skiTerrainHeight(local.position.x, local.position.z);
      }
      if(giftOther&&giftProgress<1&&!activityRef.current&&length<.05){
        turnTowards(local,Math.atan2(giftOther.position.x-local.position.x,giftOther.position.z-local.position.z),dt);
      }
      if(!activityRef.current&&Math.hypot(local.position.x-beforeX,local.position.z-beforeZ)>.003)stepSound();
      const coasting=activityRef.current==="coaster";
      const traveled=Math.hypot(local.position.x-beforeX,local.position.z-beforeZ);
      const command=resting?passage.gesture:undefined;
      if(command)local.userData.benchGesture=command;
      passage.gesture=undefined;
      for(const visitor of companions){
        const {friend,x,z}=visitor;
        const occupied=(seat:{x:number;z:number})=>Math.hypot(seat.x-friend.position.x,seat.z-friend.position.z)<.78;
        friend.visible=!(restSeat&&occupied(restSeat))&&
          ![...players.current.values()].some(peer=>peer.pose==="rest"&&occupied(peer));
        if(!friend.visible){visitor.replyAt=0;continue}
        if(resting&&restSeat&&Math.hypot(restSeat.x-x,restSeat.z-z)<1){
          if(command)visitor.replyAt=now+480;
          if(visitor.replyAt&&now>visitor.replyAt){
            friend.userData.benchGesture="wave";visitor.replyAt=0;
          }
        }else visitor.replyAt=0;
        poseAvatar(friend,0,dt,"rest");
      }
      if(passage.snack&&!servingAt&&!activityRef.current&&traveled<.001&&!passage.request){
        turnTowards(local,orbit.yaw+.27,dt);
      }
      poseAvatar(local,traveled,dt,coasting?"wheel":activityRef.current,reach(local));
      if(hand.tick(dt,passage.snack,!!servingAt||!!activityRef.current||!!passage.request))passage.finishSnack();
      const rideSeconds=coasting?(now-actionStart)*.001:null;
      express.tick(now*.001,rideSeconds,local,camera,passage.coasterView);
      if(rideSeconds!==null){
        const speed=express.speedAt(rideSeconds);
        rails.update(speed);
        if(now>=nextSpeed){passage.speed(Math.round(speed*3.6));nextSpeed=now+110}
      }
      onPosition(local.position.x, local.position.y, local.position.z, local.rotation.y);
      if (!passage.request && now-lastZoneCheck>100) {
        lastZoneCheck=now;
        let zone: NearbyTarget | null = null;
        let cabin:InteriorId|null=null;
        let nearest=9;
        for(const d of entrances){
          const x=local.position.x-d.x,z=local.position.z-d.z;
          const c=Math.cos(d.yaw),s=Math.sin(d.yaw);
          const side=Math.abs(x*c-z*s),depth=x*s+z*c-d.front;
          const score=Math.hypot(side,depth);
          if(side<1.63&&depth>-.43&&depth<2.62&&score<nearest){
            nearest=score;cabin=d.id;
            if(!d.id.startsWith("stall")&&side<.78&&depth<(d.id==="cocoa"?1.10:.80)&&input.x*s+input.z*c<-.62&&!activityRef.current){
              enterRoom(d.id);break;
            }
          }
        }
        const resident=citizens.findIndex(({x,z})=>Math.hypot(local.position.x-x,local.position.z-z)<2.6);
        if(ascent.ready)zone={kind:"slide"};
        else if(ascent.active||ascent.near(local.position))zone={kind:"stairs",index:ascent.active?1:0};
        else if(Math.hypot(local.position.x-COASTER_BOARD.x,local.position.z-COASTER_BOARD.z)<2.85)zone={kind:"coaster"};
        else if(cabin)zone={kind:"cabin",cabin};
        else if(resident!==-1)zone={kind:"resident",index:resident};
        else if(Math.hypot(local.position.x-roundabout.x,local.position.z-roundabout.z)<6.8)zone={kind:"carousel"};
        else if(isNearSkiRun(local.position.x,local.position.z)) zone={kind:"ski"};

        else if(Math.hypot(local.position.x-BOARD_X,local.position.z-BOARD_Z)<3.6) zone={kind:"board"};
        else if (Math.hypot(local.position.x-WHEEL_X,local.position.z-WHEEL_BOARD_Z) < 6) zone = { kind: "wheel" };
        else if(benchSites.some(([x,z])=>Math.hypot(local.position.x-x,local.position.z-z)<3)) zone={kind:"bench"};
        else if(Math.hypot(local.position.x,local.position.z)<5.5) zone={kind:"tree"};
        else {
          const index=npcs.findIndex(({actor})=>Math.hypot(local.position.x-actor.position.x,local.position.z-actor.position.z)<2.5);
          if(index>=0)zone={kind:"npc",index};
        }

        const key=zone ? zone.kind+(zone.kind==="cabin"?zone.cabin:String(zone.index??"")) : "";
        if(key!==lastZone){lastZone=key;onNearby(zone);}
      }

      const peers = players.current;
      const peerKey = [...peers.keys()].join("|");
      if (peerKey !== lastPeers) {
        lastPeers = peerKey;
        for (const [id, group] of [...actors]) {
          if (id !== "self" && !id.startsWith("npc-") && !id.startsWith("resident") && !peers.has(id)) {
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
        group.scale.setScalar(peer.pose==="wheel"?wheelFit(peer.avatar):peer.pose==="slide"?sledFit(peer.avatar):1);
        (group.userData.skiBoards as THREE.Mesh[]).forEach(board=>board.visible=peer.pose==="ski");
        if(group===giftOther&&giftProgress<1&&!peer.pose?.match(/^(rest|wheel|slide|ski)$/)){
          turnTowards(group,Math.atan2(local.position.x-group.position.x,local.position.z-group.position.z),dt);
        }
        poseAvatar(group,Math.hypot(group.position.x-beforeX,group.position.z-beforeZ),dt,peer.pose==="coaster"?"wheel":peer.pose,reach(group));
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

      santaFlight.update(now,dt);
      for(const npc of npcs){
        const {actor,route,waypoint}=npc;
        const [x,z]=route[waypoint];
        const dx=x-actor.position.x,dz=z-actor.position.z,distance=Math.hypot(dx,dz);
        let step=0;
        if(distance<.001){
          npc.waypoint=(waypoint+1)%route.length;
          npc.waitUntil=now+210+waypoint%3*385;
        }else if(now>=npc.waitUntil){
          step=Math.min(distance,1.48*dt);
          actor.position.x+=dx/distance*step;
          actor.position.z+=dz/distance*step;
          actor.position.y=skiTerrainHeight(actor.position.x,actor.position.z);
          turnTowards(actor,Math.atan2(dx,dz),dt);
        }
        poseAvatar(actor,step,dt);
      }
      for(const taster of tasters){
        const {x,z}=taster.actor.position;
        if(!taster.active&&now>taster.nextAt&&Math.abs(x)<4.1&&z>11&&z<32)taster.active=true;
        if(taster.active&&taster.hand.tick(dt,{id:String(taster.index),name:STREET_FOOD[taster.index]})){
          taster.hand.tick(0,null);
          taster.active=false;taster.nextAt=now+5400;
        }
      }
      if(activityRef.current!=="slide")playerTube.visible=false;
      npcsTubes.forEach(tube=>{tube.visible=false;});
      for(const [index,{actor,activity,wait,duration}] of coasterGuests.entries()){
        const elapsed=((now-demoStart)/1000)%41-wait;
        actor.visible=elapsed>=0&&elapsed<duration&&activityRef.current!==activity;
        if(!actor.visible)continue;
        const t=elapsed/duration;
        if(activity==="slide"){
          positionSlideRider(actor,t);
          followSnowTube(npcsTubes[index],actor);
        }else{
          const z=THREE.MathUtils.lerp(SKI_START_Z,SKI_END_Z,t*t*(3-2*t));
          actor.position.set(skiCenter(z)+Math.sin(t*Math.PI*3)*1.1,skiHeight(z),z);
          actor.rotation.set(.24,Math.atan2(skiCenter(z+.2)-skiCenter(z),.2),Math.cos(t*Math.PI*3)*.12);
        }
        const boards=actor.userData.skiBoards as THREE.Mesh[]|undefined;
        boards?.forEach(board=>{board.visible=activity==="ski";});
        poseAvatar(actor,0,dt,activity);
      }
      stairVisitors.forEach((actor,i)=>{
        const phase=((Math.max(0,now-demoStart)/1000+i*5.3)%18)/18;
        ascent.visitor(actor,Math.min(1,phase*1.065));
        actor.scale.setScalar(.801*THREE.MathUtils.clamp(Math.min(phase,1-phase)*24,.001,1));
        poseAvatar(actor,phase<.935?1.04*dt:0,dt);
      });
      snowWeather.update(dt);
      fountainLight.intensity=26+Math.sin(now*.002)*5;
      for(const {mesh,radius,y} of jetRings){
        for(let i=0;i<mesh.count;i++){
          const angle=i*Math.PI/12;
          jetTransform.position.set(Math.sin(angle)*radius,y,Math.cos(angle)*radius);
          jetTransform.scale.y=.8+.2*Math.sin(now*.004+i);
          jetTransform.updateMatrix();
          mesh.setMatrixAt(i,jetTransform.matrix);
        }
        mesh.instanceMatrix.needsUpdate=true;
      }
      animateFireworks(dt, riding || progress.step>6 && now%45000<6500, camera.aspect);



      // Widen the lens in portrait orientation instead of backing into the tree.
      const zoom=resting?THREE.MathUtils.clamp(camera.aspect/.87,.46,1):1;
      if(camera.zoom!==zoom){camera.zoom=zoom;camera.updateProjectionMatrix()}
      if(!coasting){
      if (riding) {
        if(overview){
          cameraTarget.copy(rideFrame.eye);target.copy(rideFrame.aim);
        }else{
          cameraTarget.copy(gondolaSeat);
          cameraTarget.x+=.60;
          cameraTarget.y+=1.07;
          cameraTarget.z+=Math.max(3.24,2.6/camera.aspect);
          target.copy(gondolaSeat);target.y+=.54;target.z+=.04;
        }
      } else if(ascent.active){
        ascent.camera(cameraTarget,target,camera.aspect);
      } else if(activityRef.current==="slide"){
        const a=local.rotation.y+(overview?1.31:.41);
        const radius=(overview?7.35:3.65)*Math.max(1,.79/camera.aspect);
        cameraTarget.set(local.position.x+radius*Math.sin(a),playerTube.position.y+(overview?3.45:1.45),local.position.z+radius*Math.cos(a));
        target.copy(playerTube.position);target.y+=.74;
      } else if (activityRef.current === "ski") {
        const eyeZ=local.position.z-6.7;
        cameraTarget.set(skiCenter(eyeZ),Math.max(local.position.y+6.4,skiTerrainHeight(skiCenter(eyeZ),eyeZ)+4.4),eyeZ);
        target.set(local.position.x,local.position.y+.94,local.position.z+2.3);
      } else if (carousel) {
        const a=rideTime*Math.PI/6+assignedHorse*Math.PI/4+.43;
        const radius=(overview?11.5:6.25)+Math.max(0,1/camera.aspect-1)*1.58;
        cameraTarget.set(roundabout.x+radius*Math.sin(a),overview?4.6:2.7,roundabout.z+radius*Math.cos(a));
        if(overview)target.set(roundabout.x,2.8,roundabout.z);
        else target.set(local.position.x,local.position.y+local.scale.y*1.08,local.position.z);
      } else if(servingAt&&!activityRef.current){
        frameCounter(servingAt,camera.aspect,cameraTarget,target);
        snap=true;
      } else if(resting&&restSeat){
        const yaw=restSeat.yaw,side=local.userData.benchLook*.53;
        const dist=orbit.distance;
        const back=Math.cos(orbit.pitch)*dist;
        target.set(restSeat.x+Math.cos(yaw)*side,1.08,restSeat.z-Math.sin(yaw)*side);
        cameraTarget.set(target.x+Math.sin(orbit.yaw)*back,1.34+Math.sin(orbit.pitch)*dist,target.z+Math.cos(orbit.yaw)*back);
      } else if(treeView){
        const d=Math.max(18.2,9.65/camera.aspect);
        cameraTarget.set(-.674*d,5.5,.739*d);target.set(0,6.28,0);
      } else if (establishingView) {
        const u=THREE.MathUtils.smoothstep(introTime,0,4);
        cameraTarget.set(.2,3.1-.92*u,41-u*7.05);
        target.set(0,4.8-u*2.3,u*24);
      } else {
        const dist=passage.snack?Math.min(orbit.distance,3.48):orbit.distance, back=Math.cos(orbit.pitch)*dist;
        target.set(local.position.x - Math.sin(orbit.yaw) * 3,local.position.y + (passage.snack?.46:dist<3.25?.70:1.87) + Math.max(0,dist-5.9)*.64+Math.max(0,-orbit.pitch)*3.8,local.position.z - Math.cos(orbit.yaw) * 3);
        cameraTarget.set(local.position.x + Math.sin(orbit.yaw) * back,local.position.y + Math.max(.45,1.40 + Math.sin(orbit.pitch) * dist),local.position.z + Math.cos(orbit.yaw) * back);
      }
      const followRide=riding||carousel||activityRef.current==="slide";
      const cameraBlend = 1 - Math.exp(-dt * (ascent.active ? 9 : looking ? 14 : riding ? 7 : 3.4));
      if(snap||followRide||activityRef.current==="ski") camera.position.copy(cameraTarget);
      else camera.position.lerp(cameraTarget,cameraBlend);
      if(snap||followRide||activityRef.current==="ski") cameraAim.copy(target);
      else cameraAim.lerp(target,cameraBlend);
      snap=false;
      local.visible=!servingAt||!!activityRef.current;
      if(!servingAt&&!ascent.active&&!treeView&&!establishingView&&!activityRef.current&&orbit.distance<16){
        const origin=local.position;
        const fraction=collision.camera(origin.x,origin.z,camera.position.x,camera.position.z);
        if(fraction<1){
          camera.position.x=THREE.MathUtils.lerp(origin.x,camera.position.x,fraction);
          camera.position.z=THREE.MathUtils.lerp(origin.z,camera.position.z,fraction);
          camera.position.y=THREE.MathUtils.lerp(origin.y+1.57,camera.position.y,fraction);
          if(Math.hypot(origin.x-camera.position.x,origin.z-camera.position.z)<1.22) local.visible=false;
        }
      }
      camera.lookAt(cameraAim);
      mirror.render(camera);
      }
      renderer.render(scene, camera);
      afterFrame?.(renderer);
      animation = requestAnimationFrame(animate);
    };
    camera.position.set(.2,3.1,41);
    cameraAim.set(0,4.45,0);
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
      window.removeEventListener("jj-ride-camera",changeView);
      for(const taster of tasters)taster.hand.dispose();
      hand.dispose();rails.stop();merchants.dispose();
      inside?.dispose();mirror.dispose();boulevard.dispose();
      local.traverse(child=>{if(child instanceof THREE.Mesh && !(child instanceof THREE.SkinnedMesh)){child.geometry.dispose();child.material.dispose()}});
      actors.forEach(disposeAvatar);
      companions.forEach(({friend})=>disposeAvatar(friend));
      coasterGuests.forEach(({actor})=>disposeAvatar(actor));
      stairVisitors.forEach(disposeAvatar);
      santaFlight.dispose();
      villageMaterials.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      mount.removeChild(renderer.domElement);
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.Sprite || object instanceof THREE.Line) {
          object.geometry?.dispose();
          const material = object.material;
          if (Array.isArray(material)) material.forEach((item) => item.dispose());
          else {
            if(material instanceof THREE.MeshStandardMaterial || material instanceof THREE.MeshBasicMaterial || material instanceof THREE.PointsMaterial || material instanceof THREE.SpriteMaterial) material.map?.dispose();
            material?.dispose();
          }
          if(object instanceof THREE.InstancedMesh) object.dispose();
        }
      });
    };
}

export default function MarketScene(props: MarketSceneProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const {avatar,name,controls,players,enterRoom,portal,onRoom,onBoard,indoor,onNearby,activityRef,wheelState,onWheelFinish,onActivityFinish,onPosition,giftMotion,journey,travel,meet,collect}=props;
  useEffect(() => {
    const mount=mountRef.current;
    if (mount) return mountMarketScene(mount, {avatar,name,controls,players,enterRoom,portal,onRoom,onBoard,indoor,onNearby,activityRef,wheelState,onWheelFinish,onActivityFinish,onPosition,giftMotion,journey,travel,meet,collect});
  }, [avatar,name,controls,players,enterRoom,portal,onRoom,onBoard,indoor,onNearby,activityRef,wheelState,onWheelFinish,onActivityFinish,onPosition,giftMotion,journey,travel,meet,collect]);
  return <div ref={mountRef} className="market-canvas" aria-label="A snowy Christmas market you can explore" />;
}
