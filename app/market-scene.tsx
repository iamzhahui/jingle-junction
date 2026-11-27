"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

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
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.68, 8), mat(palette.coat));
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
  }
  if (avatar === "gingerbread") {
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
  label.scale.set(1.42, 0.36, 1);
  label.position.y = 2.12;
  group.add(label);
  group.userData.baseY = 0;
  group.userData.phase = Math.random() * Math.PI * 2;
  return group;
}

function buildTree(scene: THREE.Scene, x: number, z: number) {
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.34, 1.1, 8), mat(0x704a37));
  trunk.position.set(x, 0.54, z);
  trunk.castShadow = true;
  scene.add(trunk);
  const greens = [0x255244, 0x2c604d, 0x34705a];
  for (let layer = 0; layer < 4; layer++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.65 - layer * 0.29, 1.9, 9), mat(greens[layer % greens.length]));
    cone.position.set(x, 1.45 + layer * 0.86, z);
    cone.castShadow = true;
    scene.add(cone);
  }
  for (let i = 0; i < 55; i++) {
    const angle = i * 2.399;
    const y = 0.9 + (i / 55) * 3.6;
    const radius = 1.58 * (1 - (y - 0.9) / 4.4) + 0.12;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 7, 6), new THREE.MeshStandardMaterial({
      color: i % 3 === 0 ? 0xe9bd62 : i % 3 === 1 ? 0xc64d45 : 0xf6e6bf,
      emissive: i % 3 === 0 ? 0x9c6827 : i % 3 === 1 ? 0x76211f : 0x887248,
      emissiveIntensity: 1.4,
      roughness: 0.35,
    }));
    bulb.position.set(x + Math.cos(angle) * radius, y, z + Math.sin(angle) * radius);
    scene.add(bulb);
  }
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xc8892c, emissiveIntensity: 1.8, metalness: 0.3 }));
  star.position.set(x, 5.15, z);
  scene.add(star);
  const halo = new THREE.PointLight(0xffc56e, 42, 12, 1.8);
  halo.position.set(x, 3.4, z + 1);
  scene.add(halo);
  for (let i = 0; i < 8; i++) {
    const gift = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.55), mat([0xb7423d, 0xe1bd70, 0x476958][i % 3]));
    gift.position.set(x + Math.sin(i * 1.1) * 1.7, 0.24, z + Math.cos(i * 1.1) * 1.7);
    gift.rotation.y = i * 0.55;
    gift.castShadow = true;
    scene.add(gift);
  }
}

function buildStall(scene: THREE.Scene, x: number, z: number, title: string, color: number, index: number, onClick: (index: number) => void, hitTargets: THREE.Object3D[]) {
  const stall = new THREE.Group();
  stall.position.set(x, 0, z);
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

export default function MarketScene({
  avatar,
  name,
  controls,
  players,
  onVendor,
}: {
  avatar: AvatarId;
  name: string;
  controls: React.MutableRefObject<{ x: number; z: number }>;
  players: React.MutableRefObject<Map<string, PlayerState>>;
  onVendor: (index: number) => void;
}) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x172538);
    scene.fog = new THREE.FogExp2(0x172538, 0.019);
    const camera = new THREE.PerspectiveCamera(39, mount.clientWidth / mount.clientHeight, 0.1, 120);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.shadowMap.enabled = true;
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

    const snow = new THREE.Mesh(new THREE.CircleGeometry(30, 48), mat(0xd8e0e5));
    snow.rotation.x = -Math.PI / 2;
    snow.position.y = -0.06;
    snow.receiveShadow = true;
    snow.userData.ground = true;
    scene.add(snow);
    const pathMat = mat(0xc9c4b8);
    const mainPath = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.025, 24), pathMat);
    mainPath.position.set(0, -0.018, 0);
    mainPath.receiveShadow = true;
    scene.add(mainPath);
    const crossPath = new THREE.Mesh(new THREE.BoxGeometry(22, 0.025, 4.2), pathMat);
    crossPath.position.set(0, -0.015, 0.7);
    crossPath.receiveShadow = true;
    scene.add(crossPath);

    buildTree(scene, 0, -1.8);
    const vendorTitles = ["Cocoa & Cider", "Handmade Gifts", "Sweet Cabin", "Winter Knits", "Ornaments", "Pretzels & More"];
    const vendorColors = [0xb64240, 0x47705a, 0xb64240, 0x47705a, 0xb64240, 0x47705a];
    const vendorPositions: [number, number][] = [[-5.1, -5.4], [-5.3, 0], [-5.1, 5.4], [5.1, -5.4], [5.3, 0], [5.1, 5.4]];
    const hitTargets: THREE.Object3D[] = [];
    vendorPositions.forEach(([x, z], i) => buildStall(scene, x, z, vendorTitles[i], vendorColors[i], i, onVendor, hitTargets));

    [[-12, -12], [12, -12], [-12, 11], [12, 11], [-9, 4], [9, -4], [-9, -6], [9, 7]].forEach(([x, z], i) => buildPine(scene, x, z, i < 4 ? 1.5 : 1.1));

    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 4.3, 7), mat(0x56473c));
      post.position.set(Math.cos(angle) * 8.2, 2.15, Math.sin(angle) * 7.2);
      scene.add(post);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffd791, emissive: 0xc17e34, emissiveIntensity: 2.5 }));
      bulb.position.set(post.position.x, 4.4, post.position.z);
      scene.add(bulb);
      const lamp = new THREE.PointLight(0xffc775, 11, 5, 2);
      lamp.position.copy(bulb.position);
      scene.add(lamp);
    }

    const rink = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.12, 5.2), new THREE.MeshStandardMaterial({ color: 0xaecbda, roughness: 0.22, metalness: 0.15 }));
    rink.position.set(0, 0.03, 9.5);
    rink.receiveShadow = true;
    rink.userData.ground = true;
    scene.add(rink);
    const rinkRail = new THREE.Mesh(new THREE.BoxGeometry(8.7, 0.52, 0.18), mat(0xf0e8d9));
    rinkRail.position.set(0, 0.31, 6.9);
    scene.add(rinkRail);
    const rinkSign = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.48, 0.16), mat(0x314f5d));
    rinkSign.position.set(0, 1.2, 6.72);
    scene.add(rinkSign);

    const snowCount = 520;
    const snowPositions = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      snowPositions[i * 3] = (Math.random() - 0.5) * 34;
      snowPositions[i * 3 + 1] = Math.random() * 12 + 1;
      snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 30;
    }
    const snowGeometry = new THREE.BufferGeometry();
    snowGeometry.setAttribute("position", new THREE.BufferAttribute(snowPositions, 3));
    const snowflakes = new THREE.Points(snowGeometry, new THREE.PointsMaterial({ color: 0xf6f1e8, size: 0.09, transparent: true, opacity: 0.74, sizeAttenuation: true }));
    scene.add(snowflakes);

    const local = makeAvatar(avatar, name);
    local.position.set(0.2, 0, 3.3);
    scene.add(local);
    const actors = new Map<string, THREE.Group>();
    actors.set("self", local);
    const remotePool: AvatarId[] = ["santa", "elf", "reindeer", "visitor", "gingerbread", "snowman"];
    const npcPositions: [number, number][] = [[-2.3, -0.3], [2.1, 0.5], [-1.8, 2.8], [3.1, 3.1], [-7.1, 1.5], [7.2, -1.4], [-2.7, 7.8], [2.5, 7.2], [-7.1, -3.7], [7.2, 4.2], [0.2, -6.2], [3.4, -3.9]];
    npcPositions.forEach(([x, z], i) => {
      const guest = makeAvatar(remotePool[i % remotePool.length], ["Merry", "Noel", "Pinecone", "Jules", "Peppermint", "Sunny", "Cocoa", "Juniper", "Cookie", "Winter", "Jingle", "Bluebell"][i]);
      guest.position.set(x, 0, z);
      guest.rotation.y = Math.random() * Math.PI * 2;
      scene.add(guest);
      actors.set(`npc-${i}`, guest);
    });

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const destination = new THREE.Vector3(local.position.x, 0, local.position.z);
    const onPointerDown = (event: PointerEvent) => {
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
    renderer.domElement.addEventListener("pointerdown", onPointerDown);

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
    const target = new THREE.Vector3();
    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - previous) / 1000);
      previous = now;
      const input = controls.current;
      const length = Math.hypot(input.x, input.z);
      if (length > 0.05) {
        local.position.x += (input.x / Math.max(1, length)) * 3.4 * dt;
        local.position.z += (input.z / Math.max(1, length)) * 3.4 * dt;
        destination.copy(local.position);
        local.rotation.y = Math.atan2(input.x, input.z);
      } else {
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
      local.position.x = THREE.MathUtils.clamp(local.position.x, -10.5, 10.5);
      local.position.z = THREE.MathUtils.clamp(local.position.z, -11, 13);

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
        actor.position.y = Math.sin(now * 0.0026 + actor.userData.phase) * (id === "self" ? 0.035 : 0.025);
      });
      const points = snowGeometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < snowCount; i++) {
        const yIndex = i * 3 + 1;
        snowPositions[yIndex] -= (0.9 + (i % 5) * 0.18) * dt;
        snowPositions[i * 3] += Math.sin(now * 0.00025 + i) * 0.002;
        if (snowPositions[yIndex] < 0.1) {
          snowPositions[yIndex] = 12 + Math.random() * 3;
          snowPositions[i * 3] = (Math.random() - 0.5) * 34;
        }
      }
      points.needsUpdate = true;
      snowflakes.rotation.y = Math.sin(now * 0.00005) * 0.02;

      target.set(local.position.x, 0, local.position.z);
      const cameraTarget = new THREE.Vector3(local.position.x + 10.2, 11.4, local.position.z + 12.2);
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
  }, [avatar, name, controls, players, onVendor]);

  return <div ref={mountRef} className="market-canvas" aria-label="A snowy Christmas market you can explore" />;
}
