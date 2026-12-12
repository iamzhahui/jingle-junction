import * as THREE from "three";
import type { AvatarSkin } from "./market-avatar-skin";
import type { InteriorId } from "./interior-world";

const { smoothstep: ease, clamp, damp, lerp } = THREE.MathUtils;
const V = THREE.Vector3;
const Q = THREE.Quaternion;
type Arm = AvatarSkin["rig"]["arms"][number];

// Work in physical metres relative to the shopkeeper's original spot. The room
// compresses X/Z only; neither hand goals nor elbow lengths should be compressed.
function armsSolver() {
  const reach = new V(),
    elbow = new V(),
    fore = new V(),
    direction = new V(),
    offset = new V(),
    origin = new V();
  const body = new Q(),
    inverse = new Q(),
    foreRotation = new Q(),
    palm = new Q();
  const wristEuler = new THREE.Euler();
  const mitten = new V(0, -0.059, 0.014); // palm centre relative to the wrist in costume.py
  return (
    arm: Arm,
    side: number,
    spine: THREE.Bone,
    host: THREE.Group,
    base: THREE.Vector3,
    goal: THREE.Vector3,
    wave: number,
    wag: number,
  ) => {
    // The glove points forward at the counter and upward during the greeting.
    palm.setFromEuler(wristEuler.set(-Math.PI * 0.5 * (1 + wave), 0, wag * wave, "ZXY"));
    offset.copy(mitten).applyQuaternion(palm);
    body.multiplyQuaternions(host.quaternion, spine.quaternion);
    inverse.copy(body).invert();
    origin
      .copy(spine.position)
      .applyQuaternion(host.quaternion)
      .add(base)
      .add(direction.copy(arm.upper.position).applyQuaternion(body));
    reach.copy(goal).sub(offset).sub(origin).applyQuaternion(inverse);
    const a = arm.length1,
      b = arm.length2;
    const dist = clamp(reach.length(), Math.abs(a - b) + 0.002, a + b - 0.001);
    reach.normalize();
    const length = (a * a - b * b + dist * dist) / (2 * dist);
    elbow.set(side * 0.89, -0.42, -0.61);
    elbow
      .addScaledVector(reach, -elbow.dot(reach))
      .normalize()
      .multiplyScalar(Math.sqrt(Math.max(0, a * a - length * length)))
      .addScaledVector(reach, length);
    fore.copy(reach).multiplyScalar(dist).sub(elbow);
    arm.upper.quaternion.setFromUnitVectors(direction.copy(arm.lower.position).normalize(), elbow.normalize());
    foreRotation.copy(arm.upper.quaternion).invert();
    arm.lower.quaternion.setFromUnitVectors(
      direction.copy(arm.tip.position).normalize(),
      fore.applyQuaternion(foreRotation).normalize(),
    );
    arm.tip.quaternion
      .copy(body)
      .multiply(arm.upper.quaternion)
      .multiply(arm.lower.quaternion)
      .invert()
      .multiply(palm);
    // Return the achieved palm contact, including any reach limit.
    return goal.copy(reach).multiplyScalar(dist).applyQuaternion(body).add(origin).add(offset);
  };
}

function stock(stage: THREE.Group, id: InteriorId, counter: number, rise: number, shelfZ: number) {
  const item = new THREE.Group(),
    finish = new THREE.Group();
  stage.add(item);
  item.add(finish);
  const cube = new THREE.BoxGeometry(),
    round = new THREE.SphereGeometry(1, 14, 9);
  const paint = new Map<number, THREE.MeshStandardMaterial>();
  const gold = 0xf6bd4c,
    cream = 0xffe9c2,
    red = 0xb52036,
    pine = 0x154438,
    walnut = 0x482318;
  const index = Number(id.slice(5));
  const colors = [0xa31d32, 0x27635b, 0x43598b, 0x955038, 0x802348];
  const giftColor = colors[(index || 0) % colors.length];
  function make(
    parent: THREE.Group,
    shape: THREE.BufferGeometry,
    c: number,
    x: number,
    y: number,
    z: number,
    w = 1,
    h = 1,
    d = 1,
  ) {
    if (!paint.has(c))
      paint.set(
        c,
        new THREE.MeshStandardMaterial({
          color: c,
          roughness: c === gold ? 0.26 : 0.71,
          metalness: c === gold ? 0.36 : 0.02,
        }),
      );
    const m = new THREE.Mesh(shape, paint.get(c)!);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    parent.add(m);
    return m;
  }
  if (rise > 0) {
    make(stage, cube, walnut, 0, rise * 0.5, 0, 1.15, rise, 0.514);
    make(stage, cube, 0x956544, 0, rise - 0.015, 0, 1.18, 0.03, 0.53);
  }
  // A narrow packing ledge joins the rear lip of the counter.
  make(stage, cube, walnut, 0.046, counter - 0.024, shelfZ, 0.559, 0.048, 0.322);
  make(stage, cube, gold, 0.046, counter - 0.023, shelfZ - 0.162, 0.558, 0.009, 0.004);

  const steam: THREE.Mesh[] = [];
  const drink = id === "cocoa" || id === "lodge" || id === "restaurant";
  const sweets = id === "bakery" || [2, 5, 7, 11, 12, 14].includes(index);
  const book = id === "reading" || id === "stall8";
  const ticket = id === "cinema";
  if (drink || sweets) {
    make(item, new THREE.CylinderGeometry(0.124, 0.114, 0.021, 26), cream, 0, 0.011, 0);
    make(item, new THREE.TorusGeometry(0.117, 0.004, 6, 26), gold, 0, 0.023, 0).rotation.x = Math.PI / 2;
  }
  if (drink) {
    const enamel = id === "cocoa" ? red : pine;
    make(item, new THREE.CylinderGeometry(0.087, 0.066, 0.127, 24), enamel, 0, 0.087, 0);
    make(item, new THREE.TorusGeometry(0.087, 0.007, 6, 28), cream, 0, 0.151, 0).rotation.x = Math.PI / 2;
    make(item, new THREE.TorusGeometry(0.037, 0.011, 6, 16), enamel, 0.092, 0.089, 0);
    make(
      item,
      new THREE.CylinderGeometry(0.083, 0.078, 0.005, 24),
      id === "lodge" ? 0xc05722 : 0x482016,
      0,
      0.152,
      0,
    );
    make(item, cube, gold, 0, 0.089, 0.079, 0.042, 0.042, 0.007).rotation.z = Math.PI / 4;
    for (let i = 0; i < 3; i++) {
      make(item, round, cream, (i - 1) * 0.029, 0.156, 0.02 * Math.cos(4 * i), 0.017, 0.014, 0.018);
      const puff = make(item, round, 0xfff2d4, 0, 0.182, 0);
      puff.material.transparent = true;
      puff.material.opacity = 0.24;
      puff.material.depthWrite = false;
      steam.push(puff);
    }
  } else if (ticket) {
    make(item, cube, gold, 0, 0.064, 0, 0.221, 0.121, 0.017);
    make(item, cube, red, 0, 0.064, 0.009, 0.202, 0.099, 0.006);
    make(item, cube, cream, 0.071, 0.064, 0.014, 0.039, 0.095, 0.004);
    for (let i = -2; i <= 2; i++)
      make(item, cube, cream, -0.02 + i * 0.028, 0.062, 0.013, 0.011, 0.028, 0.007).rotation.z = 0.28;
  } else if (book) {
    for (const y of [0.01, 0.092]) make(item, cube, pine, 0, y, 0, 0.226, 0.016, 0.158);
    make(item, cube, cream, 0, 0.051, 0, 0.211, 0.07, 0.146);
    make(item, cube, pine, -0.104, 0.05, 0, 0.014, 0.08, 0.15);
    make(item, cube, gold, 0, 0.101, 0, 0.043, 0.005, 0.043).rotation.y = 0.785;
    make(finish, cube, red, 0.052, 0.054, 0, 0.021, 0.107, 0.168);
  } else if (sweets) {
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.054,
        z = i === 1 ? -0.034 : 0.018;
      const radius = i === 1 ? 0.063 : 0.049;
      make(item, round, index === 7 ? red : 0xce7635, x, 0.069, z, radius, 0.047, 0.053);
      if (index === 7) make(item, cube, 0x875933, x, 0.132, z, 0.007, 0.068, 0.007);
      else make(item, round, cream, x, 0.108, z, 0.039, 0.016, 0.043);
      make(item, round, red, x, 0.125, z, 0.016, 0.014, 0.016);
    }
  } else {
    make(item, cube, giftColor, 0, 0.071, 0, 0.203, 0.14, 0.177);
    make(item, cube, giftColor, 0, 0.145, 0, 0.223, 0.04, 0.191);
    make(finish, cube, gold, 0, 0.083, 0, 0.034, 0.17, 0.195);
    make(finish, cube, gold, 0, 0.083, 0, 0.226, 0.17, 0.031);
    for (const s of [-1, 1]) {
      make(
        finish,
        new THREE.TorusGeometry(0.029, 0.006, 6, 14),
        gold,
        0.032 * s,
        0.187,
        0,
        1.2,
        0.62,
        1,
      ).rotation.z = s * 0.493;
    }
  }

  const sparkles = Array.from({ length: 7 }, () => make(stage, new THREE.OctahedronGeometry(0.013), gold, 0, 0, 0));
  function animate(time: number, knot: number, flash: number) {
    finish.scale.setScalar(knot);
    steam.forEach((p, i) => {
      const t = (time * 0.87 + i / 3) % 1;
      p.position.set((i - 1) * 0.034 + 0.006 * Math.sin(t * 7), 0.169 + t * 0.158, 0.014);
      const size = 0.016 * Math.sin(t * Math.PI);
      p.scale.set(size, 2.54 * size, size);
    });
    sparkles.forEach((p, i) => {
      p.visible = flash > 0 && flash < 1;
      if (!p.visible) return;
      const a = i * 2.4;
      p.position.copy(item.position);
      p.position.x += Math.cos(a) * (0.13 + 0.077 * flash);
      p.position.y += 0.06 + 0.22 * flash + Math.sin(i * 2.4) * 0.063;
      p.position.z += 0.043 + Math.sin(a) * 0.047;
      const scale = Math.sin(flash * Math.PI);
      p.scale.set(scale, scale * 1.83, scale);
    });
  }
  return { item, animate };
}

export function shopkeeper(
  room: THREE.Group,
  host: THREE.Group,
  id: InteriorId,
  scale: number,
): {
  tick: (dt: number, time: number, player: THREE.Vector3, ordering: boolean, sales: number) => void;
  dispose: () => void;
} {
  const small = id.startsWith("stall");
  const counter = small ? 0.822 : 1.104;
  const rise = small ? 0 : 0.203;
  const home = host.position.clone();
  home.x = 0;
  const stage = new THREE.Group();
  stage.position.copy(home);
  stage.scale.set(1 / scale, 1, 1 / scale);
  stage.name = "Serving station";
  room.add(stage);
  host.position.set(0, home.y + rise, home.z);
  const restZ = small ? 0.39 : 0.424;
  // The right glove grips the handle; the left supports the porcelain.
  const handleOffset = id === "cocoa" || id === "restaurant" || id === "lodge" ? 0.022 : 0;
  const { item, animate } = stock(stage, id, counter, rise, restZ + 0.066);
  item.position.set(0.048, counter, restZ);
  const solve = armsSolver();
  const palms = [new V(), new V()];
  const base = new V(),
    contact = new V();
  let lastSale: number | undefined;
  let elapsed = Infinity,
    greeting = Infinity;
  let welcomed = false,
    wasOrdering = false;
  let attention = 0,
    display = 0,
    shift = 0;
  let yaw = 0;
  let wave = 0;
  const phase = id.length * 0.283;
  function tick(dt: number, time: number, player: THREE.Vector3, ordering: boolean, sales: number) {
    const skin: AvatarSkin | undefined = host.userData.avatarMotion?.skin;
    const distance = Math.hypot(player.x - home.x, player.z - home.z) * scale;
    const focus = ordering || distance < 2.4;
    if (distance > 3.65 && !ordering) welcomed = false;
    if (!welcomed && distance < 3.22 && !ordering) {
      greeting = 0;
      welcomed = true;
    }
    if (ordering && !wasOrdering) {
      greeting = Math.max(greeting, 1.55);
      welcomed = true;
    }
    wasOrdering = ordering;
    if (lastSale !== undefined && sales > lastSale) elapsed = 0;
    lastSale = sales;
    if (!skin || skin.rig.arms.length !== 2) return;
    const { spine, head, arms } = skin.rig;
    greeting += dt;
    elapsed += dt;
    const busy = elapsed < 3.18;
    attention = damp(attention, focus || busy ? 1 : 0, 4, dt);
    display = damp(display, ordering && !busy ? 1 : 0, 6, dt);
    wave = damp(wave, busy || ordering ? 0 : ease(greeting, 0, 0.28) * (1 - ease(greeting, 1.55, 1.98)), 18, dt);
    const beat = Math.sin(time * 1.93 + phase);
    const idle = 1 - Math.max(wave, attention);
    const packing = busy ? ease(elapsed, 0.08, 0.41) * (1 - ease(elapsed, 1.03, 1.43)) : 0;
    const presenting = busy ? ease(elapsed, 1.1, 1.78) * (1 - ease(elapsed, 2.35, 2.78)) : 0;
    const lift = presenting + display * 0.58;
    const release = busy ? ease(elapsed, 1.99, 2.46) : 0;
    const restock = busy ? ease(elapsed, 2.64, 3.14) : 1;
    const grab = busy ? ease(elapsed, 0, 0.27) * (1 - ease(elapsed, 2.14, 2.55)) : 0;
    const handling = Math.max(display, grab);
    // Shift weight toward the wrapping station, then face the customer again.
    shift = damp(shift, idle * 0.14 * beat - 0.13 * packing + 0.055 * presenting, 5, dt);
    const look = clamp(Math.atan2(player.x - home.x, Math.max(0.32, player.z - home.z)), -0.86, 0.86);
    yaw = damp(yaw, 0.22 * look * attention * (1 - handling) - 0.18 * packing - 0.16 * beat * idle, 7, dt);
    base.set(shift, rise, 0.034 * lift);
    host.position.set(home.x + base.x / scale, home.y + base.y, home.z + base.z / scale);
    host.rotation.y = yaw;
    const nod = 0.093 * Math.sin(elapsed < 3.18 ? elapsed * 8.5 : time * 2.63);
    spine.rotation.x += 0.032 + 0.054 * idle + 0.108 * packing + 0.115 * presenting;
    spine.rotation.z += wave * 0.067 - 0.046 * idle * beat + 0.028 * packing;
    head.rotation.x += 0.21 * idle + 0.18 * packing - 0.075 * wave - 0.092 * presenting + nod * attention;
    head.rotation.y += 0.62 * look * attention * (1 - packing) - 0.2 * idle * beat;
    head.rotation.z += 0.079 * wave + 0.056 * beat;
    const sag = 0.5 + 0.5 * Math.sin(time * 3.29);
    const centerX = 0.048 - 0.031 * packing + 0.016 * display * beat;
    // Include enough clearance for both glove thickness and knitted cuffs.
    const palmHeight = 0.091;
    const height = counter + palmHeight + 0.091 * lift;
    const centerZ = restZ + 0.116 * lift;
    const grip = handleOffset ? 0.17 : 0.168;
    for (let i = 0; i < 2; i++) {
      const side = i * 2 - 1;
      const hand = palms[i];
      const tap = 0.5 + 0.5 * Math.sin(time * 5.51 + i * Math.PI);
      const work = 0.5 + 0.5 * Math.sin(elapsed < 3.18 ? elapsed * 12.4 + i * Math.PI : 0);
      const idleX = centerX + side * (0.234 + 0.066 * tap) + shift * 0.55;
      const idleY = counter + 0.105 + 0.067 * tap + 0.021 * idle;
      const idleZ = restZ - 0.119 + 0.04 * sag;
      const tie = work * packing;
      hand.set(
        lerp(idleX, centerX + handleOffset + side * (grip - 0.008 * tie), handling),
        lerp(idleY, height + 0.035 * tie, handling),
        lerp(idleZ, centerZ - 0.024 * packing, handling),
      );
      const greet = i === 0 ? wave : 0;
      const wag = Math.sin(greeting < 2.06 ? greeting * 12 : 0);
      hand.x = lerp(hand.x, -0.48 + 0.066 * wag, greet);
      hand.y = lerp(hand.y, 1.296 + rise + 0.026 * Math.cos(greeting < 2.06 ? greeting * 7 : 0), greet);
      hand.z = lerp(hand.z, 0.161, greet);
      solve(arms[i], side, spine, host, base, hand, greet, -0.54 * wag);
    }
    host.updateWorldMatrix(true, true);
    contact.copy(palms[0]).lerp(palms[1], 0.5);
    const carried = ease(handling, 0.76, 0.99) * (1 - release);
    item.position.set(
      lerp(0.048, contact.x - handleOffset, carried),
      Math.max(counter, counter + (contact.y - palmHeight - counter) * carried),
      lerp(restZ, contact.z, carried),
    );
    // Hand-off along the serving tray. Bring in the next item only once
    // the purchase has cleared the work surface.
    if (busy && elapsed < 2.6) {
      item.position.z += release * 0.244;
      item.position.y += 0.031 * Math.sin(release * Math.PI);
    }
    item.rotation.y = 0.092 * beat * carried + 0.26 * packing;
    item.rotation.x = 0.055 * lift * carried;
    const size = busy && elapsed < 2.6 ? 1 - ease(elapsed, 2.22, 2.54) : restock;
    item.scale.setScalar(Math.max(0.001, size));
    item.visible = size > 0.005;
    const knot = busy ? 1 - ease(elapsed, 0.13, 0.395) + ease(elapsed, 0.67, 1.13) : 1;
    animate(time, Math.max(0.006, knot), busy ? ease(elapsed, 1.89, 2.61) : 0);
  }
  function dispose() {
    const resources = new Set<THREE.Material | THREE.BufferGeometry>();
    stage.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        resources.add(child.geometry);
        resources.add(child.material);
      }
    });
    resources.forEach((r) => r.dispose());
    stage.removeFromParent();
  }
  return { tick, dispose };
}
