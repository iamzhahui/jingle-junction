import * as THREE from "three";
import { CABINS, type CabinId } from "../lib/market-cabins";
import { MARKET_STALLS } from "./market-landmarks";
import { SKI_START_Z, skiCenter, skiHeight, skiTerrainHeight } from "./market-attractions";

type Door = { id: CabinId | "cocoa" | "lodge"; x: number; z: number; yaw: number; front: number };
const lodgeZ = SKI_START_Z - 2.1;

// Distances include the existing handles, the extra cinema vestibule and the
// Blender café's gilded mouldings. Local +Z is out towards the waiting guest.
export const doors: Door[] = [
  ...CABINS.map(({ id, x, z, yaw }) => ({
    id,
    x,
    z,
    yaw,
    front: id === "restaurant" ? 3.19 : id === "cinema" ? 3.11 : 2.86,
  })),
  { id: "cocoa", x: -7.35, z: 22, yaw: Math.PI / 2, front: 2.75 },
  { id: "lodge", x: skiCenter(lodgeZ) + 3.1, z: lodgeZ, yaw: -0.16, front: 1.71 },
];

function paint(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function star(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  c.beginPath();
  for (let i = 0; i < 16; i++) {
    const theta = (Math.PI * i) / 8;
    const rad = i % 2 === 1 ? r * 0.24 : i % 4 === 0 ? r : r * 0.72;
    c.lineTo(x + Math.sin(theta) * rad, y + Math.cos(theta) * rad);
  }
  c.closePath();
  c.fill();
}

function label(text: string, tint: string) {
  return paint(768, 144, (c) => {
    c.fillStyle = tint;
    c.fillRect(0, 0, 768, 144);
    c.strokeStyle = "#edb566";
    c.lineWidth = 4;
    c.strokeRect(6, 6, 756, 132);
    c.fillStyle = "#ffde96";
    star(c, 51, 72, 24);
    star(c, 717, 72, 24);
    c.fillStyle = "#fff3cf";
    c.font = "600 84px 'Songti SC','STSong','PingFang SC',serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(text, 384, 75, 598);
  });
}

// The painted panel travels into a pocket in the wall. Its inner edge has a
// physical brass pull and stile; clipping the texture avoids scaling the panes.
function joinery(tint: string) {
  return paint(320, 930, (c) => {
    c.fillStyle = tint;
    c.fillRect(0, 0, 320, 930);
    for (let i = 0; i < 160; i++) {
      c.fillStyle = i % 3 ? "#240b0822" : "#ddb08415";
      c.fillRect(i * 2, 0, 1, 930);
    }
    c.strokeStyle = "#e9b46d";
    c.lineWidth = 5;
    c.strokeRect(14, 14, 292, 902);
    c.fillStyle = "#361a17";
    c.fillRect(39, 53, 242, 511);
    for (let row = 0; row < 3; row++)
      for (let col = 0; col < 2; col++) {
        const x = 49 + 114 * col,
          y = 64 + 166 * row;
        const light = c.createLinearGradient(x, y, x + 103, y + 156);
        light.addColorStop(0, "#ac4922");
        light.addColorStop(0.56, row === 1 ? "#ffe296" : "#ffbc67");
        light.addColorStop(1, "#f29039");
        c.fillStyle = light;
        c.fillRect(x, y, 106, 156);
        c.strokeStyle = "#ffda83";
        c.lineWidth = 2;
        c.strokeRect(x + 4, y + 4, 98, 148);
        c.fillStyle = "#fff0c347";
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + 29, y);
        c.lineTo(x + 106, y + 139);
        c.lineTo(x + 106, y + 156);
        c.lineTo(x + 88, y + 156);
        c.fill();
      }
    c.strokeStyle = "#f7b969";
    c.lineWidth = 3;
    c.strokeRect(34, 48, 252, 522);
    c.fillStyle = "#230c0c42";
    c.fillRect(44, 608, 232, 220);
    c.strokeRect(46, 610, 228, 216);
    c.strokeRect(54, 618, 212, 200);
    c.fillStyle = "#f8c86d";
    star(c, 160, 718, 71);
    c.beginPath();
    c.arc(160, 718, 78, 0, Math.PI * 2);
    c.stroke();
    const brass = c.createLinearGradient(0, 0, 320, 0);
    brass.addColorStop(0, "#ae6730");
    brass.addColorStop(0.54, "#ffdc85");
    brass.addColorStop(1, "#bc7334");
    c.fillStyle = brass;
    c.fillRect(23, 860, 274, 46);
  });
}

function passage() {
  return paint(320, 420, (c) => {
    const soft = c.createRadialGradient(160, 143, 12, 160, 152, 296);
    soft.addColorStop(0, "#fffbe2");
    soft.addColorStop(0.28, "#ffe298");
    soft.addColorStop(0.85, "#ee812d");
    soft.addColorStop(1, "#843d21");
    c.fillStyle = soft;
    c.fillRect(0, 0, 320, 420);
    c.strokeStyle = "#b14b2222";
    c.lineWidth = 5;
    for (const sign of [-1, 1])
      for (let i = 1; i <= 3; i++) {
        const x = 160 + (163 - i * 17) * sign;
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x, 420 - 26 * i);
        c.lineTo(x + sign * 40, 445 - 26 * i);
        c.stroke();
      }
    c.fillStyle = "#fffaec";
    star(c, 160, 106, 30);
  });
}

function velvet() {
  return paint(512, 512, (c) => {
    const fade = c.createLinearGradient(0, 0, 0, 512);
    fade.addColorStop(0, "#491221");
    fade.addColorStop(0.14, "#811721");
    fade.addColorStop(0.92, "#992930");
    fade.addColorStop(1, "#5e1725");
    c.fillStyle = fade;
    c.fillRect(0, 0, 512, 512);
    c.strokeStyle = "#f1ba6a";
    c.lineWidth = 5;
    c.strokeRect(14, 10, 484, 486);
    c.lineWidth = 2;
    c.strokeRect(24, 19, 464, 467);
    c.fillStyle = "#ffda88";
    for (const x of [48, 464]) for (const y of [43, 463]) star(c, x, y, 14);
    star(c, 256, 286, 58);
    for (const x of [117, 395]) {
      star(c, x, 286, 15);
      c.fillRect(x === 117 ? 139 : 331, 285, 42, 3);
    }
    c.strokeStyle = "#fff1b3";
    c.lineWidth = 8;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.beginPath();
    c.moveTo(204, 187);
    c.lineTo(256, 139);
    c.lineTo(308, 187);
    c.stroke();
  });
}
function spillMap() {
  return paint(256, 256, (c) => {
    const falloff = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    falloff.addColorStop(0, "#ffbd54ff");
    falloff.addColorStop(0.43, "#ff973587");
    falloff.addColorStop(1, "#ff832000");
    c.fillStyle = falloff;
    c.fillRect(0, 0, 256, 256);
  });
}

function plane(
  parent: THREE.Object3D,
  map: THREE.Texture,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  transparent = false,
) {
  const geo = new THREE.PlaneGeometry(w, h);
  const panel = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ map, transparent, depthWrite: !transparent, toneMapped: false }),
  );
  panel.position.set(x, y, z);
  parent.add(panel);
  return panel;
}

export function marketDoors(
  scene: THREE.Scene,
): (dt: number, x: number, z: number, opening: string | null) => void {
  const mat = velvet(),
    warmth = spillMap(),
    glow = passage();
  const greens = joinery("#134136"),
    wine = joinery("#6c1a28"),
    navy = joinery("#22394a");
  const gold = new THREE.MeshStandardMaterial({
    color: 0xe7a244,
    roughness: 0.28,
    metalness: 0.33,
    emissive: 0x5a2b04,
    emissiveIntensity: 0.48,
  });
  const oak = new THREE.MeshStandardMaterial({ color: 0x431e16, roughness: 0.73 });
  const box = new THREE.BoxGeometry(1, 1, 1);
  function block(
    parent: THREE.Object3D,
    m: THREE.Material,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
  ) {
    const part = new THREE.Mesh(box, m);
    part.position.set(x, y, z);
    part.scale.set(w, h, d);
    parent.add(part);
    return part;
  }

  // The cloth lies against the snow. Subdivide to follow the terrain at the
  // hilltop, with an independent glow pass gently falling off at the edges.
  function runner(parent: THREE.Group, width: number, length: number, start: number, isStall: boolean) {
    const levels = [false, true].map((isLight) => {
      const w = width * (isLight ? 1.72 : 1),
        d = length * (isLight ? 1.75 : 1);
      const geo = new THREE.PlaneGeometry(w, d, 10, 14);
      geo.rotateX(-Math.PI / 2);
      geo.translate(0, 0, start + length / 2 - (isLight ? 0.31 : 0));
      const positions = geo.getAttribute("position");
      for (let i = 0; i < positions.count; i++) {
        const pt = new THREE.Vector3().fromBufferAttribute(positions, i);
        const world = pt.clone().applyMatrix4(parent.matrixWorld);
        const height = Math.max(0.068, skiTerrainHeight(world.x, world.z) + 0.054);
        positions.setY(i, height - parent.position.y + (isLight ? 0.009 : 0));
      }
      const material = new THREE.MeshBasicMaterial({
        map: isLight ? warmth : mat,
        transparent: true,
        depthWrite: false,
        blending: isLight ? THREE.AdditiveBlending : THREE.NormalBlending,
        toneMapped: false,
      });
      const part = new THREE.Mesh(geo, material);
      part.renderOrder = isLight ? 6 : 5;
      parent.add(part);
      return material;
    });
    return (near: number, open: number) => {
      levels[0].opacity = near * (isStall ? 0.69 : 0.95);
      levels[1].opacity = near * (isStall ? 0.21 : 0.32) + 0.61 * open;
    };
  }

  function makeRoot(x: number, y: number, z: number, yaw: number, front: number) {
    const root = new THREE.Group();
    root.position.set(x + front * Math.sin(yaw), y, z + front * Math.cos(yaw));
    root.rotation.y = yaw;
    scene.add(root);
    root.updateMatrixWorld(true);
    return root;
  }
  const entries = doors.map(({ id, x, z, yaw, front }) => {
    const lodge = id === "lodge",
      cafe = id === "cocoa",
      cinema = id === "cinema";
    const cabin = CABINS.find((b) => b.id === id);
    const root = makeRoot(x, lodge ? skiHeight(SKI_START_Z) + 0.16 : 0, z, yaw, front);
    root.name = "Door " + id;
    if (lodge) {
      // Back the entrance with a timber pediment under the open roof peak.
      const gable = new THREE.Shape();
      gable.moveTo(-2.07, 2.22);
      gable.lineTo(2.07, 2.22);
      gable.lineTo(0, 3.315);
      gable.closePath();
      const header = new THREE.Mesh(new THREE.ShapeGeometry(gable), oak);
      header.position.z = -0.27;
      root.add(header);
      const window = new THREE.Mesh(
        new THREE.CircleGeometry(0.22, 8),
        new THREE.MeshBasicMaterial({color:0xffcc77}),
      );
      window.position.set(0, 2.633, -0.252);
      root.add(window);
      block(root, oak, 0.47, 0.034, 0.035, 0, 2.633, -0.219);
      block(root, oak, 0.034, 0.47, 0.035, 0, 2.633, -0.219);
    }
    const width = lodge ? 1.05 : cinema ? 1.63 : cafe ? 1.41 : 1.25;
    const sill = lodge ? 0.17 : cafe ? 0.343 : 0.292;
    const top = lodge ? 1.723 : cafe ? 2.286 : 2.348;
    const height = top - sill,
      mid = (top + sill) / 2;
    const shade = cinema || id === "bakery" ? wine : lodge || id === "reading" ? navy : greens;
    const signName = cabin?.zh ?? (cafe ? "热可可小屋" : "雪松滑雪屋");
    const transom = label(signName, shade === wine ? "#661522" : shade === navy ? "#1d3245" : "#14342e");
    const depth = lodge ? 0.24 : 0.089;
    const sign = plane(
      root,
      transom,
      width + 0.178,
      lodge ? 0.241 : 0.289,
      0,
      top + (lodge ? 0.107 : 0.14),
      depth + 0.038,
      true,
    );
    const room = plane(root, glow, width + 0.039, height + 0.019, 0, mid, -0.033);
    room.visible = false;
    block(root, oak, width + 0.24, 0.285, lodge ? 0.29 : 0.16, 0, top + 0.133, lodge ? 0.092 : 0.003);
    block(root, gold, width + 0.26, 0.029, 0.16, 0, top - 0.009, 0.034);
    block(root, gold, width + 0.16, 0.036, 0.232, 0, sill + 0.006, -0.014);
    const leaves = [-1, 1].map((side) => {
      const edge = (side * width) / 2;
      block(root, oak, 0.118, height, 0.176, edge + side * 0.051, mid, -0.009);
      block(root, gold, 0.026, height, 0.028, edge + side * 0.024, mid, 0.093);
      const panel = plane(root, shade, width / 2, height, edge / 2, mid, 0);
      const rail = block(root, oak, 0.05, height, 0.051, 0, mid, 0.026);
      const handle = block(root, gold, 0.035, 0.277, 0.069, 0, sill + 0.43 * height, 0.089);
      const uv = panel.geometry.getAttribute("uv");
      return (open: number) => {
        const left = side === -1;
        const travel = (width / 2) * open;
        rail.position.x = side * (travel + 0.018);
        handle.position.x = side * (travel + 0.081);
        handle.visible = travel + 0.08 < width / 2;
        rail.visible = open < 0.96;
        panel.scale.x = 1 - open;
        panel.position.x = edge / 2 + (side * travel) / 2;
        panel.visible = open < 0.999;
        // UVs remain at 1:1 scale while the jamb masks the outer edge.
        for (const i of [0, 2]) {
          uv.setX(i, left ? open : 0);
          uv.setX(i + 1, left ? 1 : 1 - open);
        }
        uv.needsUpdate = true;
      };
    });
    const rug = runner(root, width + 0.1, cinema ? 1.92 : 1.735, cafe ? 0.65 : cinema ? 1.285 : 0.275, false);
    const halo = plane(root, warmth, 3.65, 3.52, 0, mid, 0.121, true);
    halo.material.blending = THREE.AdditiveBlending;
    halo.renderOrder = 6;
    let progress = 0;
    for (const leaf of leaves) leaf(0);
    return (dt: number, px: number, pz: number, opening: string | null) => {
      const dx = px - root.position.x,
        dz = pz - root.position.z;
      const dist = Math.hypot(dx, dz),
        forward = dx * Math.sin(yaw) + dz * Math.cos(yaw);
      const unlocked = opening === id;
      root.visible = unlocked || progress > 0 || (dist < 18 && forward > -0.68);
      if (!root.visible) return;
      const near = 1 - THREE.MathUtils.smoothstep(dist, 5, 9);
      const next = THREE.MathUtils.clamp(progress + ((unlocked ? 1 : -1) * dt) / 0.47, 0, 1);
      const open = THREE.MathUtils.smoothstep(next, 0, 1);
      if (next !== progress) {
        progress = next;
        room.visible = open > 0;
        for (const leaf of leaves) leaf(open);
      }
      sign.visible = near > 0;
      sign.material.opacity = near;
      halo.visible = open > 0;
      halo.material.opacity = 0.46 * open;
      rug(near, open);
    };
  });
  const counters = MARKET_STALLS.slice(1).map(([x, z, yaw], i) => {
    const root = makeRoot(x, 0, z, yaw, 1.8);
    root.name = "Counter mat " + (i + 1);
    const rug = runner(root, 1.226, 1.012, -0.506, true);
    let level = 0;
    return (dt: number, px: number, pz: number, opening: string | null) => {
      const dist = Math.hypot(px - root.position.x, pz - root.position.z);
      const active = opening === "stall" + (i + 1);
      root.visible = dist < 6.5 || active;
      if (!root.visible) {
        level = 0;
        return;
      }
      level = THREE.MathUtils.damp(level, active ? 1 : 0, 12, dt);
      rug(1 - THREE.MathUtils.smoothstep(dist, 3, 6.5), level);
    };
  });
  return (dt, x, z, opening) => {
    for (const tick of entries) tick(dt, x, z, opening);
    for (const tick of counters) tick(dt, x, z, opening);
  };
}
