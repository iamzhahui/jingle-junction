"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RIDE_DURATION, type WheelStatus } from "../lib/ferris-wheel";
import { buildChristmasTree, buildFerrisWheel, buildFireworks, buildSkiHill, skiCenter, skiHeight, skiTerrainHeight, SKI_START_Z, SKI_END_Z, WHEEL_BOARD_Z } from "./market-attractions";

export type MarketActivity = "ski" | "slide" | "dance" | "wheel" | "rest";
export type NearbyTarget = { kind: Exclude<MarketActivity, "dance" | "rest"> | "bench" | "npc" | "vendor" | "tree"; index?: number };
export type WheelState = { status: WheelStatus; clockOffset: number };
const SKI_DURATION = 7;

export type AvatarId = "santa" | "elf" | "reindeer" | "snowman" | "gingerbread" | "visitor";
export type PlayerState = { id: string; name: string; avatar: AvatarId; x: number; y?: number; z: number; facing: number; pose?: string };

const AVATARS: Record<AvatarId, { coat: number; trim: number; hat: number; skin: number }> = {
  santa: { coat: 0xb83237, trim: 0xf5e9d4, hat: 0xb83237, skin: 0xe8b994 },
  elf: { coat: 0x315a43, trim: 0xc4483d, hat: 0x315a43, skin: 0xe6b58d },
  reindeer: { coat: 0x86563d, trim: 0xe2bd75, hat: 0x86563d, skin: 0xe2b893 },
  snowman: { coat: 0xe9e6d9, trim: 0x537c91, hat: 0x557b8a, skin: 0xf6f2e7 },
  gingerbread: { coat: 0x9b603d, trim: 0xf3e2b9, hat: 0x9b603d, skin: 0xc58956 },
  visitor: { coat: 0x536b80, trim: 0xc4473d, hat: 0xc4473d, skin: 0xe7b995 },
};

function mat(color: number, roughness = 0.92) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.02 });
}

function makeAvatar(avatar: AvatarId, name: string) {
  const palette = AVATARS[avatar] ?? AVATARS.visitor;
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.32, 5, 10), mat(palette.coat));
  body.position.y = 0.53;
  body.castShadow = true;
  group.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), mat(palette.skin));
  head.position.y = 1.13;
  head.castShadow = true;
  group.add(head);

  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.075, 6, 12), mat(palette.trim));
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.92;
  group.add(scarf);

  const hatBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.12, 10), mat(palette.trim));
  hatBase.position.y = 1.37;
  group.add(hatBase);
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.23, avatar === "elf" ? 0.52 : 0.4, 8), mat(palette.hat));
  hat.position.y = 1.62;
  hat.rotation.z = avatar === "elf" ? -0.18 : 0;
  group.add(hat);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), mat(palette.trim));
  pom.position.set(avatar === "elf" ? -0.05 : 0, 1.84, 0);
  group.add(pom);

  const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.28, 7), mat(0x443e3c));
  legs.position.set(0, 0.14, 0);
  group.add(legs);
  legs.visible = false;
  const walkParts: THREE.Object3D[] = [];
  for (const side of [-1, 1]) {
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.34, 4, 8), mat(palette.coat));
    sleeve.position.set(side * 0.34, 0.67, 0);
    sleeve.rotation.z = side * -0.32;
    group.add(sleeve);
    walkParts.push(sleeve);
    const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 8), mat(palette.trim));
    mitten.position.set(side * 0.43, 0.37, 0.02);
    group.add(mitten);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.34), mat(0x332f36));
    boot.position.set(side * 0.15, 0.11, 0.08);
    group.add(boot);
    walkParts.push(boot);
    const thigh=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.32,4,8),mat(0x403b3c));thigh.rotation.x=Math.PI/2;thigh.position.set(side*.15,.12,.28);thigh.visible=false;group.add(thigh);
    if(side<0)group.userData.seatedLegs=[];(group.userData.seatedLegs as THREE.Mesh[]).push(thigh);
    const ski = new THREE.Mesh(new THREE.BoxGeometry(0.13,0.07,1.18),mat(side<0?0x315e72:0xb44843));
    ski.position.set(side*0.15,0.025,0.42); ski.visible=false; group.add(ski);
    if(side<0) group.userData.skiBoards=[];
    (group.userData.skiBoards as THREE.Mesh[]).push(ski);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), mat(0x352f35));
    eye.position.set(side * 0.105, 1.15, 0.263);
    group.add(eye);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), mat(0xd58c84));
    cheek.position.set(side * 0.18, 1.08, 0.226);
    group.add(cheek);
  }
  const coatHem = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.41, 0.19, 12), mat(palette.trim));
  coatHem.position.y = 0.26;
  group.add(coatHem);
  const noseFace = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), mat(avatar === "snowman" ? 0xe58b43 : palette.skin));
  noseFace.position.set(0, 1.09, 0.29);
  group.add(noseFace);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.045, 6, 16), mat(palette.trim));
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.94;
  group.add(collar);
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.28,0.035,6,16),mat(avatar==="gingerbread"?0xf3e2b9:0x8d6245));
  belt.rotation.x=Math.PI/2; belt.position.y=.42; group.add(belt);
  for(const y of [.56,.73]){const button=new THREE.Mesh(new THREE.SphereGeometry(.04,8,6),mat(avatar==="gingerbread"?0xf3e2b9:0xe3bd73));button.position.set(0,y,.3);group.add(button);}
  for(const side of [-1,1]){const ear=new THREE.Mesh(new THREE.SphereGeometry(.09,10,8),mat(palette.skin));ear.scale.set(1,.78,.45);ear.position.set(side*.27,1.12,.03);group.add(ear);const brow=new THREE.Mesh(new THREE.BoxGeometry(.09,.025,.025),mat(0x56443b));brow.position.set(side*.105,1.24,.265);brow.rotation.z=side*-.1;group.add(brow);}
  const mouth=new THREE.Mesh(new THREE.TorusGeometry(.07,.018,5,12,Math.PI),mat(0x744e43));mouth.position.set(0,1.01,.27);mouth.rotation.z=Math.PI;group.add(mouth);

  if (avatar === "reindeer") {
    for (const side of [-1, 1]) {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.28, 6), mat(0x77513c));
      stem.position.set(side * 0.19, 1.48, 0);
      stem.rotation.z = side * -0.16;
      group.add(stem);
      const tine = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.18, 6), mat(0x77513c));
      tine.position.set(side * 0.28, 1.6, 0);
      tine.rotation.z = side * 0.55;
      group.add(tine);
    }
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), mat(0xa83a35));
    nose.position.set(0, 1.1, 0.24);
    group.add(nose);
  }
  if (avatar === "snowman") {
    body.visible = false;
    coatHem.visible = false;
    scarf.visible = false;
    for (const [radius, y] of [[0.38, 0.42], [0.3, 0.83]]) {
      const snowBall = new THREE.Mesh(new THREE.SphereGeometry(radius, 16, 12), mat(0xf2f0e7));
      snowBall.position.y = y;
      group.add(snowBall);
    }
    const button = mat(0x394d57);
    for (const y of [0.44, 0.62, 0.8]) {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), button);
      dot.position.set(0, y, 0.29);
      group.add(dot);
    }
    const carrot = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.25, 6), mat(0xd7833b));
    carrot.rotation.x = Math.PI / 2;
    carrot.position.set(0, 1.1, 0.31);
    group.add(carrot);
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), mat(0x252e35));
      eye.position.set(side * 0.11, 1.2, 0.29);
      group.add(eye);
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), mat(0xeaa19a));
      cheek.position.set(side * 0.19, 1.08, 0.25);
      group.add(cheek);
      const coal = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), mat(0x33414a));
      coal.position.set(side * 0.07, 0.65, 0.37);
      group.add(coal);
    }
    for (let i = 0; i < 5; i++) {
      const smile = new THREE.Mesh(new THREE.SphereGeometry(0.027, 7, 6), mat(0x39434a));
      const angle = Math.PI * (0.18 + i * 0.16);
      smile.position.set(Math.cos(angle) * 0.12, 1.025 - Math.sin(angle) * 0.05, 0.29);
      group.add(smile);
    }
  }
  if (avatar === "gingerbread") {
    body.scale.set(1.25, 0.9, 0.82);
    hat.visible = false;
    hatBase.visible = false;
    pom.visible = false;
    const icing = mat(0xf1e3c7);
    for (const x of [-0.1, 0.1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), mat(0x3a302c));
      eye.position.set(x, 1.18, 0.245);
      group.add(eye);
    }
    const button = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), icing);
    button.position.set(0, 0.62, 0.31);
    group.add(button);
  }
  if (avatar === "santa") {
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 7), mat(0xf5f0e6));
    beard.scale.set(1, 0.7, 0.65);
    beard.position.set(0, 1.02, 0.19);
    group.add(beard);
  }
  if (avatar === "elf") {
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 8), mat(palette.skin));
      ear.position.set(side * 0.29, 1.15, 0);
      ear.rotation.z = side * -Math.PI / 2;
      group.add(ear);
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 80;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "rgba(21, 31, 43, .78)";
    ctx.beginPath();
    ctx.roundRect(12, 8, 296, 64, 24);
    ctx.fill();
    ctx.fillStyle = "#fff8e8";
    ctx.font = "600 32px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(name.slice(0, 18), 160, 42);
  }
  const texture = new THREE.CanvasTexture(canvas);
  const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
  label.scale.set(0.95, 0.24, 1);
  label.position.y = 2.12;
  group.add(label);
  group.userData.baseY = 0;
  group.userData.phase = Math.random() * Math.PI * 2;
  group.userData.walkParts = walkParts;
  return group;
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

function buildCabin(scene: THREE.Scene, x: number, z: number, angle: number) {
  const cabin = new THREE.Group();
  cabin.position.set(x, 0, z);
  cabin.rotation.y = angle;
  const walls = new THREE.Mesh(new THREE.BoxGeometry(5, 3.5, 4), mat(0x755341));
  walls.position.y = 1.75;
  cabin.add(walls);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.7, 2.4, 4), mat(0x304f47));
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 4.2;
  cabin.add(roof);
  for (const side of [-1, 1]) {
    const windowFrame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.12, 0.12), mat(0x443a34));
    windowFrame.position.set(side * 1.5, 2.05, 2.04);
    cabin.add(windowFrame);
    const windowGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.73, 0.9), new THREE.MeshBasicMaterial({ color: 0xffcc76 }));
    windowGlow.position.set(side * 1.5, 2.05, 2.12);
    cabin.add(windowGlow);
  }
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.9, 0.12), mat(0x304f47));
  door.position.set(0, 0.95, 2.05);
  cabin.add(door);
  scene.add(cabin);
}

export default function MarketScene({
  avatar,
  name,
  controls,
  players,
  onVendor,
  onNearby,
  activityRef,
  wheelState,
  onWheelFinish,
  onActivityFinish,
  onPosition,
}: {
  avatar: AvatarId;
  name: string;
  controls: React.MutableRefObject<{ x: number; z: number }>;
  players: React.MutableRefObject<Map<string, PlayerState>>;
  onVendor: (index: number) => void;
  onNearby: (target: NearbyTarget | null) => void;
  activityRef: React.MutableRefObject<MarketActivity | null>;
  wheelState: React.MutableRefObject<WheelState | null>;
  onWheelFinish: () => void;
  onActivityFinish: () => void;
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
    // Curving sightlines and two destinations beyond the shopping lane.
    // Yellow-marked cabins turn their doors toward the cross street, with slight variation.
    const cabinSites:[number,number,number][]=[[-19,18,Math.PI+.14],[17,19,Math.PI-.18],[-16,33,.4],[-24,-19,1.2]];
    cabinSites.forEach(([x,z,a])=>buildCabin(scene,x,z,a));
    const treeSites:[number,number][]=[[-18,9],[-24,27],[16,-20],[-28,8],[-10,-26],[12,29],[-16,-12],[24,17],[-26,-8],[18,-13]];
    treeSites.filter(([x,z])=>!cabinSites.some(([cx,cz])=>Math.hypot(x-cx,z-cz)<6)
      && !stallSites.some(([sx,sz])=>Math.hypot(x-sx,z-sz)<3.5)).forEach(([x,z])=>buildPine(scene,x,z,1.4));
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
      if (Math.hypot(x,z)<16 || Math.abs(x)<4.7 || Math.abs(z)<4.7 || cabinSites.some(([cx,cz])=>Math.hypot(x-cx,z-cz)<6)) continue;
      if ((x > 18 && Math.abs(z) < 24) || (x < -24 && Math.abs(z) < 5) || (z < -24 && Math.abs(x) < 7)) continue;
      buildPine(scene, x, z, 1.3 + i % 4 * 0.23);
    }
    [[-36,-22,0.5],[41,-25,-0.5],[-37,28,1]].forEach(([x,z,a]) => buildCabin(scene,x,z,a));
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
    fountain.position.set(0, 0, 27);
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
    const fountainLight=new THREE.PointLight(0x77e5ff,38,12,2);fountainLight.position.y=1;fountain.add(fountainLight);
    const animateFireworks = buildFireworks(scene, pixelRatio);
    const sleigh=new THREE.Group();
    const sled=new THREE.Mesh(new THREE.BoxGeometry(2.2,0.65,1.1),mat(0xa93235));
    sled.position.y=0.5;
    sleigh.add(sled);
    const santaSeat=makeAvatar("santa","");
    santaSeat.scale.setScalar(0.9);
    santaSeat.position.set(-0.25,0.7,0);
    sleigh.add(santaSeat);
    for(let i=0;i<4;i++){
      const deer=new THREE.Group();
      const torso=new THREE.Mesh(new THREE.CapsuleGeometry(0.28,0.6,4,8),mat(0x9b6948));
      torso.rotation.z=Math.PI/2;
      deer.add(torso);
      const head=new THREE.Mesh(new THREE.SphereGeometry(0.27,9,7),mat(0xb7855b));
      head.position.set(0.55,0.2,0);
      deer.add(head);
      for(const side of [-1,1]){
        const antler=new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.04,0.42,6),mat(0x6a4939));
        antler.position.set(0.6,0.58,side*0.15);
        deer.add(antler);
      }
      deer.position.set(2.5+i*1.6,0,i%2?0.6:-0.6);
      sleigh.add(deer);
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

    const local = makeAvatar(avatar, name);
    local.position.set(0.2, 0, 21);
    scene.add(local);
    const actors = new Map<string, THREE.Group>();
    actors.set("self", local);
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
        if (typeof vendorIndex === "number") onVendor(vendorIndex);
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
      if(document.hidden || now-lastRendered<(mobile?1000/30:1000/60)-1){animation=requestAnimationFrame(animate);return;}
      lastRendered=now;
      const dt = Math.min(0.05, (now - previous) / 1000);
      previous = now;
      const input = controls.current;
      const wheel = wheelState.current;
      const serverNow = Date.now() + (wheel?.clockOffset ?? 0);
      const wheelElapsed = wheel ? Math.max(0, Math.min(serverNow, wheel.status.movingUntil) - wheel.status.epoch) : 0;
      ferrisWheel.update((wheelElapsed % RIDE_DURATION) / RIDE_DURATION * Math.PI * 2, wheel?.status.occupied ?? emptySeats);
      const riding = activityRef.current === "wheel";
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
      } else if(activityRef.current === "rest") {
        const seat=benchSites.reduce((a,b)=>Math.hypot(local.position.x-b[0],local.position.z-b[1])<Math.hypot(local.position.x-a[0],local.position.z-a[1])?b:a);
        local.position.set(seat[0],.56,seat[1]);local.rotation.set(0,Math.atan2(-seat[0],-seat[1]),0);destination.copy(local.position);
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
      const length = Math.hypot(input.x, input.z);
      if (!activityRef.current && length > 0.05) {
        local.position.x += (input.x / Math.max(1, length)) * 3.4 * dt;
        local.position.z += (input.z / Math.max(1, length)) * 3.4 * dt;
        destination.copy(local.position);
        local.rotation.y = Math.atan2(input.x, input.z);
      } else if (!activityRef.current) {
        const dx = destination.x - local.position.x;
        const dz = destination.z - local.position.z;
        if (Math.hypot(dx, dz) > 0.08) {
          const distance = Math.hypot(dx, dz);
          const step = Math.min(distance, 2.8 * dt);
          local.position.x += (dx / distance) * step;
          local.position.z += (dz / distance) * step;
          local.rotation.y = Math.atan2(dx, dz);
        }
      }
      if (!activityRef.current) {
        local.position.x = THREE.MathUtils.clamp(local.position.x, -29, 32);
        local.position.z = THREE.MathUtils.clamp(local.position.z, -29, 31);
        local.position.y = skiTerrainHeight(local.position.x, local.position.z);
      }
      const seated=activityRef.current==="rest";
      (local.userData.seatedLegs as THREE.Mesh[]).forEach(leg=>leg.visible=seated);
      (local.userData.walkParts as THREE.Object3D[]).forEach((part,index)=>{if(index%2){part.position.z=seated?.48:.08;part.position.y=seated?.14:.11;part.rotation.x=0;}else{part.rotation.x=seated?-.8:0;}});
      onPosition(local.position.x, local.position.y, local.position.z, local.rotation.y);
      if (now-lastZoneCheck>250) {
        lastZoneCheck=now;
        let zone: NearbyTarget | null = null;
        if (Math.hypot(local.position.x, local.position.z - WHEEL_BOARD_Z) < 6) zone = { kind: "wheel" };
        else if (local.position.x > 17 && local.position.z > -9 && local.position.z < 28) zone = { kind: "ski" };
        else if(Math.hypot(local.position.x - slideLanding.x, local.position.z - slideLanding.z) < 9) zone={kind:"slide"};
        else if(benchSites.some(([x,z])=>Math.hypot(local.position.x-x,local.position.z-z)<3)) zone={kind:"bench"};
        else if(Math.hypot(local.position.x,local.position.z)<5.5) zone={kind:"tree"};
        else for(let i=0;i<npcPositions.length;i++) if(Math.hypot(local.position.x-npcPositions[i][0],local.position.z-npcPositions[i][1])<2.5){zone={kind:"npc",index:i};break;}
        if(!zone) for(let i=0;i<stallSites.length;i++) if(Math.hypot(local.position.x-stallSites[i][0],local.position.z-stallSites[i][1])<4.2){zone={kind:"vendor",index:i};break;}
        const key=zone ? zone.kind+String(zone.index??"") : "";
        if(key!==lastZone){lastZone=key;onNearby(zone);}
      }

      const peers = players.current;
      const peerKey = [...peers.keys()].join("|");
      if (peerKey !== lastPeers) {
        lastPeers = peerKey;
        for (const [id, group] of [...actors]) {
          if (id !== "self" && !id.startsWith("npc-") && !peers.has(id)) {
            scene.remove(group);
            actors.delete(id);
          }
        }
      }
      peers.forEach((peer, id) => {
        if (id === "self") return;
        let group = actors.get(id);
        if (!group) {
          group = makeAvatar(peer.avatar, peer.name);
          scene.add(group);
          actors.set(id, group);
        }
        group.position.x = THREE.MathUtils.damp(group.position.x, peer.x, 8, dt);
        group.position.y = THREE.MathUtils.damp(group.position.y, peer.y ?? 0, 8, dt);
        group.position.z = THREE.MathUtils.damp(group.position.z, peer.z, 8, dt);
        group.rotation.y = peer.facing;
        group.scale.setScalar(peer.pose==="wheel"?.51:1);
        (group.userData.skiBoards as THREE.Mesh[]).forEach(board=>board.visible=peer.pose==="ski");
        const seated=peer.pose==="rest";
        (group.userData.seatedLegs as THREE.Mesh[]).forEach(leg=>leg.visible=seated);
        (group.userData.walkParts as THREE.Object3D[]).forEach((part,index)=>{if(index%2){part.position.z=seated?.48:.08;part.position.y=seated?.14:.11;}else part.rotation.x=seated?-.8:0;});
      });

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
            if(walking){const step=Math.min(distance,.62*dt);actor.position.x+=dx/distance*step;actor.position.z+=dz/distance*step;actor.rotation.y=Math.atan2(dx,dz);}
            const stride=walking?Math.sin(now*.008+actor.userData.phase):0;
            (actor.userData.walkParts as THREE.Object3D[] | undefined)?.forEach((part,index)=>{part.rotation.x=stride*(index%2?-.34:.34);});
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
      renderer.dispose();
      mount.removeChild(renderer.domElement);
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.Sprite || object instanceof THREE.Line) {
          object.geometry?.dispose();
          const material = object.material;
          if (Array.isArray(material)) material.forEach((item) => item.dispose());
          else material?.dispose();
        }
      });
    };
  }, [avatar, name, controls, players, onVendor, onNearby, activityRef, wheelState, onWheelFinish, onActivityFinish, onPosition]);

  return <div ref={mountRef} className="market-canvas" aria-label="A snowy Christmas market you can explore" />;
}
