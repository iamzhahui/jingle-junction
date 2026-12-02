"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export type AvatarId = "santa" | "elf" | "reindeer" | "snowman" | "gingerbread" | "visitor";
export type PlayerState = { id: string; name: string; avatar: AvatarId; x: number; z: number; facing: number };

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

function buildTree(scene: THREE.Scene, x: number, z: number) {
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.5, 0.45, 24), mat(0xe7dfcd));
  pedestal.position.set(x, 0.2, z);
  scene.add(pedestal);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.34, 1.1, 8), mat(0x704a37));
  trunk.position.set(x, 0.54, z);
  trunk.castShadow = true;
  scene.add(trunk);
  const greens = [0x255244, 0x2c604d, 0x34705a];
  for (let layer = 0; layer < 7; layer++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.5 - layer * 0.29, 2.4, 14), mat(greens[layer % greens.length]));
    cone.position.set(x, 1.7 + layer * 0.81, z);
    cone.castShadow = true;
    scene.add(cone);
  }
  for (let i = 0; i < 180; i++) {
    const angle = i * 2.399;
    const y = 1.15 + (i / 180) * 6.0;
    const radius = 2.35 * (1 - (y - 1.15) / 6.9) + 0.12;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 7, 6), new THREE.MeshStandardMaterial({
      color: i % 3 === 0 ? 0xe9bd62 : i % 3 === 1 ? 0xc64d45 : 0xf6e6bf,
      emissive: i % 3 === 0 ? 0x9c6827 : i % 3 === 1 ? 0x76211f : 0x887248,
      emissiveIntensity: 1.4,
      roughness: 0.35,
    }));
    bulb.position.set(x + Math.cos(angle) * radius, y, z + Math.sin(angle) * radius);
    scene.add(bulb);
  }
  for (let i = 0; i < 46; i++) {
    const t = i / 46;
    const angle = i * 2.17;
    const y = 1.3 + t * 5.7;
    const radius = 2.4 * (1 - t * .9);
    const ornament = new THREE.Mesh(new THREE.SphereGeometry(.14,12,10),new THREE.MeshStandardMaterial({color:[0xc8423e,0xd9b75f,0xe8dfc7,0x49745c][i%4],metalness:.35,roughness:.28,emissive:[0x40100e,0x3c2b10,0x3a3528,0x102419][i%4],emissiveIntensity:.18}));
    ornament.position.set(x+Math.cos(angle)*radius,y,z+Math.sin(angle)*radius);scene.add(ornament);
  }
  for (let i = 0; i < 75; i++) {
    const t = i / 75;
    const angle = t * Math.PI * 18;
    const y = 1.3 + t * 5.9;
    const radius = 2.45 * (1 - t * 0.9);
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffdf91 }));
    bead.position.set(x + Math.cos(angle) * radius, y, z + Math.sin(angle) * radius);
    scene.add(bead);
  }
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xc8892c, emissiveIntensity: 1.8, metalness: 0.3 }));
  star.position.set(x, 7.25, z);
  scene.add(star);
  const halo = new THREE.PointLight(0xffc56e, 42, 12, 1.8);
  halo.position.set(x, 5.1, z + 1);
  scene.add(halo);
  for (let i = 0; i < 12; i++) {
    const t = i / 12;
    const y = 1.65 + t * 4.7;
    const radius = 2.28 * (1 - t * 0.82);
    const angle = i * 2.4;
    const bow = new THREE.Group();
    const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.075, 8, 16), mat(i % 2 ? 0xe8c78d : 0xc8534b));
    ribbon.scale.set(1.35, 0.72, 0.6);
    bow.add(ribbon);
    bow.add(new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), mat(0xf3dba9)));
    bow.position.set(x + Math.cos(angle) * radius, y, z + Math.sin(angle) * radius);
    scene.add(bow);
  }
  for (let i = 0; i < 20; i++) {
    const gift = new THREE.Mesh(new THREE.BoxGeometry(0.45 + i % 3 * 0.13, 0.38 + i % 2 * 0.14, 0.48), mat([0xb7423d, 0xe1bd70, 0x476958][i % 3]));
    gift.position.set(x + Math.sin(i * 1.1) * (1.1 + i % 3 * 0.45), 0.5, z + Math.cos(i * 1.1) * (1.1 + i % 3 * 0.45));
    gift.rotation.y = i * 0.55;
    gift.castShadow = true;
    scene.add(gift);
  }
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
}: {
  avatar: AvatarId;
  name: string;
  controls: React.MutableRefObject<{ x: number; z: number }>;
  players: React.MutableRefObject<Map<string, PlayerState>>;
  onVendor: (index: number) => void;
  onNearby: (target: { kind: "ski" | "slide" | "npc" | "vendor" | "tree"; index?: number } | null) => void;
  activityRef: React.MutableRefObject<"ski" | "slide" | "dance" | null>;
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
    const mobile = window.matchMedia("(max-width: 760px), (pointer: coarse)").matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1 : 1.35));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.shadowMap.enabled = !mobile;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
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
    const crossPath = new THREE.Mesh(new THREE.BoxGeometry(66, 0.025, 6.2), pathMat);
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

    buildTree(scene, 0, 0);
    const vendorTitles = ["Cocoa & Cider", "Handmade Gifts", "Sweet Cabin", "Winter Knits", "Ornaments", "Pretzels", "Toy Workshop", "Candy Apples", "Story Books", "Candles", "Snow Globes", "Roasted Chestnuts"];
    const vendorColors = [0xb64240, 0x47705a, 0xb64240, 0x47705a, 0xb64240, 0x47705a, 0xb64240, 0x47705a, 0xb64240, 0x47705a, 0xb64240, 0x47705a];
    const hitTargets: THREE.Object3D[] = [];
    const stallSites: [number, number][] = [[-17,-12],[-18,-4],[-17,7],[-8,16],[5,17],[16,12],[19,3],[17,-9],[8,-17],[-4,-19],[-17,25],[24,-19]];
    for (let i = 0; i < 12; i++) {
      const [x,z] = stallSites[i];
      buildStall(scene, x, z, vendorTitles[i], vendorColors[i], i, onVendor, hitTargets, Math.atan2(-x, -z));
    }
    // Curving sightlines and two destinations beyond the shopping lane.
    for (const [x,z,a] of [[-10,8,0],[10,-7,0.4],[-24,-19,1.2]]) buildCabin(scene,x,z,a);
    for (const [x,z] of [[-14,2],[-13,13],[11,8],[17,-17],[-24,6],[-4,-25]]) buildPine(scene,x,z,1.65);
    // Snowy ski hill sits inside the market's northeast edge, away from the cabins.
    const hillGeo = new THREE.BufferGeometry();
    hillGeo.setAttribute("position", new THREE.Float32BufferAttribute([
      8,0.08,12, 24,0.08,12, 22,0.08,29, 9,0.08,29, 14,6.2,13,
    ],3));
    hillGeo.setIndex([0,1,4, 1,2,4, 2,3,4, 3,0,4]); hillGeo.computeVertexNormals();
    const hill = new THREE.Mesh(hillGeo,new THREE.MeshStandardMaterial({color:0xd9edf3,roughness:.84,side:THREE.DoubleSide}));
    hill.position.y=0; hill.receiveShadow=true; scene.add(hill);
    const pisteGeo=new THREE.BufferGeometry();
    pisteGeo.setAttribute("position",new THREE.Float32BufferAttribute([14.4,5.3,14,18.2,5.3,14,20.7,.2,28.2,16.8,.2,28.2],3));
    pisteGeo.setIndex([0,1,2,0,2,3]); pisteGeo.computeVertexNormals();
    scene.add(new THREE.Mesh(pisteGeo,new THREE.MeshStandardMaterial({color:0xf4fbff,roughness:.55,side:THREE.DoubleSide})));
    for(let i=0;i<9;i++){
      const x=9+(i%3)*6.7, z=13+Math.floor(i/3)*5.2;
      buildPine(scene,x,z,1.05+(i%2)*.25);
    }
    for(const x of [15.7,19.5]){const rail=new THREE.Mesh(new THREE.CylinderGeometry(.07,.1,15,8),mat(0x9bcbd8));rail.position.set(x,2.7,21);rail.rotation.x=-.3;scene.add(rail);}

    // A friendly snowman slide with a readable face and a curved-in-market chute.
    const slideX=-22, slideZ=17;
    const slideBody = new THREE.Mesh(new THREE.SphereGeometry(1.85,24,18),mat(0xf6f5ed)); slideBody.position.set(slideX,1.8,slideZ); slideBody.castShadow=true; scene.add(slideBody);
    const slideHead = new THREE.Mesh(new THREE.SphereGeometry(1.18,24,18),mat(0xf6f5ed)); slideHead.position.set(slideX,4.25,slideZ); slideHead.castShadow=true; scene.add(slideHead);
    const slideFace=mat(0x2b3035);
    for(const side of [-1,1]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.105,10,8),slideFace);eye.position.set(slideX+side*.34,4.48,slideZ+1.03);scene.add(eye);const cheek=new THREE.Mesh(new THREE.SphereGeometry(.16,10,8),mat(0xe99b91));cheek.position.set(slideX+side*.57,4.22,slideZ+.95);scene.add(cheek);}
    const nose=new THREE.Mesh(new THREE.ConeGeometry(.15,.72,8),mat(0xe38c43)); nose.rotation.x=Math.PI/2; nose.position.set(slideX,4.22,slideZ+1.23);scene.add(nose);
    for(let i=0;i<5;i++){const smile=new THREE.Mesh(new THREE.SphereGeometry(.055,8,6),slideFace);const a=Math.PI*(.18+i*.16);smile.position.set(slideX+Math.cos(a)*.3,4.03-Math.sin(a)*.08,slideZ+1.04);scene.add(smile);}
    const hatBrim=new THREE.Mesh(new THREE.CylinderGeometry(1.15,1.15,.15,20),mat(0x29434c));hatBrim.position.set(slideX,5.38,slideZ);scene.add(hatBrim);
    const chute=new THREE.Mesh(new THREE.BoxGeometry(2.4,.25,8),new THREE.MeshStandardMaterial({color:0x83c7d9,roughness:.32})); chute.position.set(slideX,1.1,22.4);chute.rotation.x=-.32;scene.add(chute);
    for(const x of [slideX-1.3,slideX+1.3]){const rail=new THREE.Mesh(new THREE.BoxGeometry(.18,.48,8),mat(0xe7f4f4));rail.position.set(x,1.3,22.4);rail.rotation.x=-.32;scene.add(rail);}
    for (let i = 0; i < 48; i++) {
      const angle = i / 48 * Math.PI * 2;
      const radius = 29 + (i % 5) * 2.1;
      buildPine(scene, Math.cos(angle) * radius, Math.sin(angle) * radius, 1.3 + i % 4 * 0.23);
    }
    [[-31,-20,0.5],[31,-19,-0.5],[-29,22,1]].forEach(([x,z,a]) => buildCabin(scene,x,z,a));
    for (let i = 0; i < 16; i++) {
      const angle = i / 16 * Math.PI * 2;
      buildStreetLamp(scene, Math.cos(angle) * 12.3, Math.sin(angle) * 12.3);
    }
    for (let i = -3; i <= 3; i++) {
      buildStreetLamp(scene, i * 4.2, 26);
    }

    const rink = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.12, 5.2), new THREE.MeshStandardMaterial({ color: 0xaecbda, roughness: 0.22, metalness: 0.15 }));
    rink.position.set(0, 0.03, 27);
    rink.receiveShadow = true;
    rink.userData.ground = true;
    scene.add(rink);
    const rinkRail = new THREE.Mesh(new THREE.BoxGeometry(8.7, 0.52, 0.18), mat(0xf0e8d9));
    rinkRail.position.set(0, 0.31, 24.4);
    scene.add(rinkRail);
    const rinkSign = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.48, 0.16), mat(0x314f5d));
    rinkSign.position.set(0, 1.2, 24.22);
    scene.add(rinkSign);
    const fireworks: THREE.Group[] = [];
    for (let burst=0;burst<5;burst++) {
      const cluster=new THREE.Group();
      cluster.position.set(-22+burst*7,15+(burst%3)*3,-19);
      for(let spark=0;spark<22;spark++) {
        const theta=spark/22*Math.PI*2;
        const phi=(spark%5)/5*Math.PI;
        const dot=new THREE.Mesh(new THREE.SphereGeometry(0.12,6,5),new THREE.MeshBasicMaterial({color:[0xffcb70,0xe4667a,0x7ac9ff,0xb4f0b3,0xd8a5ff][burst]}));
        dot.position.set(Math.cos(theta)*Math.sin(phi),Math.cos(phi),Math.sin(theta)*Math.sin(phi));
        cluster.add(dot);
      }
      scene.add(cluster);
      fireworks.push(cluster);
    }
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
    const dynamicRoots = new Set<THREE.Object3D>([sleigh,...fireworks]);
    scene.traverse((object)=>{
      if(!(object instanceof THREE.Mesh) || Array.isArray(object.material) || hitTargets.includes(object) || object===snow || object===rink) return;
      let parent:THREE.Object3D|null=object;
      while(parent){if(dynamicRoots.has(parent)) return;parent=parent.parent;}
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
    const orbit = { yaw: 0.64, pitch: 0.82, distance: 22, dragging: false, x: 0, y: 0 };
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
      const groundHit = raycaster.intersectObjects([snow, rink], false)[0];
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
    const target = new THREE.Vector3();
    let lastRendered=0;
    const animate = (now: number) => {
      if(document.hidden || now-lastRendered < (mobile ? 1000/30 : 1000/60)-1){animation=requestAnimationFrame(animate);return;}
      lastRendered=now;
      const dt = Math.min(0.05, (now - previous) / 1000);
      previous = now;
      const input = controls.current;
      if (activityRef.current) {
        if (!actionStart) actionStart = now;
        const elapsed = (now-actionStart)/1000;
        if (activityRef.current === "ski") {
          local.position.x=THREE.MathUtils.clamp(local.position.x+input.x*4*dt,14.5,19);
          local.position.z=14+elapsed*3.1;
          local.position.y=Math.max(0,5.3-(local.position.z-14)*0.34);
          local.rotation.z=-input.x*0.23;
          (local.userData.skiBoards as THREE.Mesh[] | undefined)?.forEach((board)=>board.visible=true);
        } else if(activityRef.current === "slide") {
          local.position.set(-22,Math.max(0,2.7-elapsed*.65),17+elapsed*2.5);
          local.rotation.x = -0.16;
        } else {
          local.rotation.y += dt*5; local.position.y = Math.abs(Math.sin(elapsed*8))*.18;
        }
        if(elapsed>4.5) { activityRef.current=null; actionStart=0; local.rotation.set(0,0,0); (local.userData.skiBoards as THREE.Mesh[] | undefined)?.forEach((board)=>board.visible=false); }
      } else actionStart=0;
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
      local.position.x = THREE.MathUtils.clamp(local.position.x, -27, 27);
      local.position.z = THREE.MathUtils.clamp(local.position.z, -30, 31);
      if (now-lastZoneCheck>250) {
        lastZoneCheck=now;
        let zone: { kind:"ski"|"slide"|"npc"|"vendor"|"tree"; index?:number } | null=null;
        if(local.position.x>10 && local.position.x<25 && local.position.z>10 && local.position.z<30) zone={kind:"ski"};
        else if(Math.hypot(local.position.x+22,local.position.z-20)<7) zone={kind:"slide"};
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
        group.position.z = THREE.MathUtils.damp(group.position.z, peer.z, 8, dt);
        group.rotation.y = peer.facing;
      });

      actors.forEach((actor, id) => {
        if (id !== "self") actor.position.y = 0;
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
      fireworks.forEach((burst,i)=>{
        const phase=((now/1600+i*0.29)%1);
        burst.scale.setScalar(0.2+phase*3.2);
        burst.visible=phase<0.78;
        burst.rotation.y=now*0.0002;
      });
      sleigh.position.x=-30+(now*0.0024)%60;
      sleigh.position.y=19+Math.sin(now*0.0007)*1.1;

      target.set(local.position.x, 0, local.position.z);
      const cameraTarget = new THREE.Vector3(
        local.position.x + Math.sin(orbit.yaw) * orbit.distance,
        local.position.y + Math.sin(orbit.pitch) * orbit.distance,
        local.position.z + Math.cos(orbit.yaw) * orbit.distance,
      );
      camera.position.lerp(cameraTarget, 1 - Math.exp(-dt * 2.8));
      camera.lookAt(target);
      renderer.render(scene, camera);
      animation = requestAnimationFrame(animate);
    };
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
        if (object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.Sprite) {
          object.geometry?.dispose();
          const material = object.material;
          if (Array.isArray(material)) material.forEach((item) => item.dispose());
          else material?.dispose();
        }
      });
    };
  }, [avatar, name, controls, players, onVendor, onNearby, activityRef]);

  return <div ref={mountRef} className="market-canvas" aria-label="A snowy Christmas market you can explore" />;
}
