import * as THREE from "three";

const TAU = Math.PI * 2;
const walnut = 0x401e19;
const amber = 0xffbd57;
const gold = 0xe9ab4f;
const pine = [0x0b3022, 0x18482b, 0x206342, 0x355d3a];
const frost = 0xe4ecfa;

// All stall colors travel as vertex attributes. Only two material states enter
// the village batching pass, regardless of the number of ornaments.
function decorations(stall: THREE.Group) {
  const shapes = {
    plank: new THREE.BoxGeometry(1, 1, 1),
    berry: new THREE.SphereGeometry(0.5, 6, 4),
    twig: new THREE.ConeGeometry(0.5, 1, 4),
    jar: new THREE.CylinderGeometry(0.5, 0.5, 1, 7),
  };
  const makeBuffer = () => ({
    positions: [] as number[],
    normals: [] as number[],
    colors: [] as number[],
    indices: [] as number[],
  });
  const wood = makeBuffer(),
    lit = makeBuffer();
  const matrix = new THREE.Matrix4();
  const normalMatrix = new THREE.Matrix3();
  const transform = new THREE.Object3D();
  const vertex = new THREE.Vector3();
  const shade = new THREE.Color();
  function piece(
    shape: keyof typeof shapes,
    color: number,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    roll = 0,
    tilt = 0,
    light = false,
  ) {
    const buffer = light ? lit : wood;
    const source = shapes[shape];
    const { position, normal } = source.attributes;
    transform.rotation.set(tilt, 0, roll);
    transform.scale.set(width, height, depth);
    transform.position.set(x, y, z);
    transform.updateMatrix();
    matrix.copy(transform.matrix);
    normalMatrix.getNormalMatrix(matrix);
    shade.setHex(color);
    const offset = buffer.positions.length / 3;
    for (let i = 0; i < position.count; i++) {
      vertex.fromBufferAttribute(position, i).applyMatrix4(matrix);
      buffer.positions.push(vertex.x, vertex.y, vertex.z);
      vertex.fromBufferAttribute(normal, i).applyNormalMatrix(normalMatrix);
      buffer.normals.push(vertex.x, vertex.y, vertex.z);
      buffer.colors.push(shade.r, shade.g, shade.b);
    }
    const index = source.getIndex()!;
    for (let i = 0; i < index.count; i++) buffer.indices.push(offset + index.getX(i));
  }
  function finish() {
    for (const buffer of [wood, lit]) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(buffer.positions, 3));
      geo.setAttribute("normal", new THREE.Float32BufferAttribute(buffer.normals, 3));
      geo.setAttribute("color", new THREE.Float32BufferAttribute(buffer.colors, 3));
      geo.setIndex(buffer.indices);
      const surface =
        buffer === wood
          ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.79 })
          : new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
      stall.add(new THREE.Mesh(geo, surface));
    }
    Object.values(shapes).forEach((s) => s.dispose());
  }
  return { piece, finish };
}

// Keep the original vendor name (including custom or translated names) and
// change the white billboard into gold lettering on a suspended wooden plaque.
function plaque(stall: THREE.Group, paint: number) {
  const label = stall.children.find((child): child is THREE.Sprite => child instanceof THREE.Sprite);
  const old = label?.material.map;
  if (!label || !old || !(old.image instanceof HTMLCanvasElement)) return;
  const canvas = document.createElement("canvas");
  canvas.width = old.image.width;
  canvas.height = old.image.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.drawImage(old.image, 0, 0);
  const text = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const tint = new THREE.Color(paint);
  const r = tint.getHex() >> 16,
    g = (tint.getHex() >> 8) & 255,
    b = tint.getHex() & 255;
  for (let i = 0; i < text.data.length; i += 4) {
    const alpha = (text.data[i + 3] / 255) * THREE.MathUtils.clamp((245 - text.data[i]) / 169, 0, 1);
    const grain = 0.7 + 0.05 * Math.sin(Math.floor(i / (4 * canvas.width)) * 2);
    text.data[i] = THREE.MathUtils.lerp(r * grain, 255, alpha);
    text.data[i + 1] = THREE.MathUtils.lerp(g * grain, 226, alpha);
    text.data[i + 2] = THREE.MathUtils.lerp(b * grain, 158, alpha);
    text.data[i + 3] = 255;
  }
  ctx.putImageData(text, 0, 0);
  ctx.strokeStyle = "#e7b766";
  ctx.lineWidth = 3;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.84, 0.392),
    new THREE.MeshBasicMaterial({ map, toneMapped: false }),
  );
  sign.position.set(0, 2.249, 1.195);
  stall.add(sign);
  label.removeFromParent();
  old.dispose();
  label.material.dispose();
}

export function dressStall(stall: THREE.Group, index: number,food=false): void {
  const { piece, finish } = decorations(stall);
  const accent = [0x9c1f2a, 0x104632, 0x59253c, 0x1b3c52, 0x72221f][index % 5];
  const contrast = index % 2 ? 0xa81d25 : 0x15412f;
  let seed = 741 + 43 * index;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  if(!food)plaque(stall, accent);

  // Solid recessed counter, plinth, paneled pilasters and under-counter trim.
  piece("plank", walnut, 0, 0.121, 0, 2.71, 0.242, 1.55);
  piece("plank", accent, 0, 0.629, 0.67, 2.62, 0.85, 0.068);
  piece("plank", walnut, 0, 1.156, 0.675, 2.87, 0.117, .49);
  piece("plank", gold, 0, 1.126, 0.921, 2.86, 0.027, 0.016);
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.832;
    piece("plank", walnut, x, 0.613, 0.706, 0.765, 0.656, 0.04);
    piece("plank", accent, x, 0.613, 0.732, 0.694, 0.588, 0.031);
    for (const s of [-1, 1]) {
      piece("plank", gold, x, 0.613 + s * 0.264, 0.752, 0.62, 0.016, 0.012);
      piece("plank", gold, x + s * 0.31, 0.613, 0.752, 0.016, 0.534, 0.012);
      if (s === 1) piece("plank", gold, x, 0.61, 0.763, 0.181, 0.181, 0.015, 0.7854);
    }
    piece("plank", amber, x, 0.61, 0.776, 0.156, 0.156, 0.014, 0, 0, true);
  }
  if(!food)piece("plank", walnut, 0, 2.245, 1.138, 1.92, 0.455, 0.092);
  for (const s of [-1, 1]) {
    piece("plank", gold, s * 0.65, 2.421, 1.115, 0.018, 0.43, 0.024);
    piece("plank", walnut, s * 1.245, 1.774, 0.68, 0.152, 1.72, 0.164);
    piece("plank", gold, s * 1.245, 1.422, 0.68, 0.161, 0.064, 0.176);
    piece("plank", walnut, s * 1.283, 1.382, -0.458, 0.163, 2.568, 0.187);
    piece("plank", walnut, s * 1.285, 1.06, 0, 0.131, 1.82, 1.42);
    piece("plank", walnut, s * 1.286, 2.33, 0.065, 0.133, 0.47, 1.29);
    piece("plank", 0xffb455, s * 1.357, 1.896, 0.046, 0.018, 0.841, 0.878, 0, 0, true);
    for (let i = -1; i <= 1; i++) {
      piece("plank", walnut, s * 1.387, 1.892, 0.046 + i * 0.442, 0.056, 0.935, 0.044);
      piece("plank", walnut, s * 1.387, 1.892 + i * 0.42, 0.046, 0.058, 0.042, 0.93);
      piece("plank", accent, s * 1.374, 0.645, 0.038 + i * 0.399, 0.065, 0.863, 0.376);
    }
    for (const y of [0.19, 1.127, 1.437, 2.369]) {
      piece("plank", walnut, s * 1.382, y, 0.037, 0.097, 0.094, 1.356);
      piece("plank", gold, s * 1.437, y + 0.018, 0.037, 0.022, 0.019, 1.34);
    }
    for (let i = 0; i < 7; i++) {
      piece("plank", i % 2 ? 0x612f1b : 0x783e24, s * (0.105 + i * 0.19), 1.41, -0.61, 0.186, 2.452, 0.13);
    }
    piece("plank", walnut, s * 0.651, 0.725, -0.702, 1.64, 0.107, 0.072, s * 0.649);
    // A warm backlit niche visible from inside the stand.
    piece("plank", walnut, s * 0.575, 1.91, -0.335, 1.106, 1.309, 0.154);
    piece("plank", 0xf4974d, s * 0.575, 1.91, -0.249, 1.004, 1.191, 0.019, 0, 0, true);
    for (const y of [1.38, 1.802, 2.224]) {
      piece("plank", walnut, s * 0.575, y, -0.193, 1.093, 0.055, 0.277);
      for (let j = 0; j < 5; j++) {
        const x = s * (0.18 + j * 0.192);
        const h = 0.147 + 0.144 * random();
        piece(
          "jar",
          [0x7b1d28, 0x325342, 0xb96a31, 0xf0cb83][(j + index) % 4],
          x,
          y + 0.025 + h * 0.5,
          -0.161,
          0.129,
          h,
          0.129,
        );
        piece("jar", gold, x, y + h + 0.038, -0.161, 0.138, 0.031, 0.138);
      }
    }
  }

  // Timber cladding fills the open gables between the awning and rafters.
  for (const side of [-1, 1]) {
    for (let row = 0; row < 8; row++) {
      const w = 2.99 - row * 0.386;
      piece("plank", row % 2 ? 0x653122 : 0x59271d, 0, 2.664 + row * 0.104, side * 0.912, w, 0.106, 0.09);
    }
    piece("plank", walnut, 0, 2.68, side * 0.968, 2.92, 0.084, 0.084);
    piece("plank", walnut, 0, 3.07, side * 0.968, 0.11, 0.768, 0.084);
  }

  // Heavy drifts at the foot of the kiosk and icicles along the side eaves.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      piece(
        "berry",
        frost,
        s * (1.34 + 0.12 * random()),
        0.04,
        0.713 - i * 0.24,
        0.54,
        0.12 + 0.25 * random(),
        0.58,
      );
    }
    for (let i = 0; i < 12; i++) {
      const length = 0.103 + 0.34 * random();
      piece("twig", 0xc7dbed, s * 1.528, 2.723 - length / 2, 0.97 - i * 0.169, 0.068, length, 0.092, Math.PI);
    }
    for (let i = 0; i < 9; i++) {
      piece("berry", frost, s * 1.515, 2.941, 0.967 - i * 0.24, 0.35, 0.156 + 0.191 * random(), 0.39);
    }
    for (let i = 0; i < 17; i++) {
      const d = (i + 0.25) / 17;
      piece("berry", amber, s * 1.517 * d, 3.52 - 0.79 * d, 1.121, 0.059, 0.059, 0.061, 0, 0, true);
    }
  }

  // Holly wreath, sprigs on the edge of the canopy, and ruby glass ornaments.
  for (let i = 0; i < 33; i++) {
    const a = (TAU * i) / 33;
    const x = Math.sin(a) * 0.232;
    const y = 2.985 + Math.cos(a) * 0.232;
    piece("twig", pine[i % 4], x, y, 1.128, 0.148, 0.213, 0.102, 1.95 - a);
    if (i % 3 === 0) piece("berry", i % 2 ? amber : 0xe41423, x, y, 1.194, 0.052, 0.052, 0.054, 0, 0, i % 2 === 1);
  }
  piece("plank", amber, 0, 2.991, 1.14, 0.144, 0.144, 0.049, 0.7854, 0, true);
  piece("plank", 0xfff3cc, 0, 2.991, 1.141, 0.137, 0.137, 0.05, 0, 0, true);
  for (let i = 0; i < 54; i++) {
    const t = i / 53;
    const y = 2.626 - 0.23 * Math.sin(t * Math.PI);
    const x = 2.81 * (t - 0.5);
    piece(
      "twig",
      pine[i % 4],
      x,
      y,
      1.256,
      0.138,
      0.188 + 0.081 * random(),
      0.119,
      (x > 0 ? 1 : -1) * (0.97 + random() * 1.43),
    );
    if (i % 3 === 1) piece("berry", i % 2 ? 0xc20d16 : gold, x, y - 0.05, 1.318, 0.078, 0.078, 0.078);
    if (i % 4 === 0) piece("berry", 0xffcd73, x, y - 0.093, 1.332, 0.05, 0.055, 0.049, 0, 0, true);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 20; i++) {
      const x = 1.244 * s + 0.059 * Math.sin(i * 1.7);
      const y = 2.548 - i * 0.057;
      piece("twig", pine[i % 4], x, y, 0.796, 0.116, 0.213, 0.106, i % 2 === 0 ? 2.54 : 3.53);
      if (i % 3 === 0)
        piece("berry", i % 2 ? 0xe12925 : amber, x, y, 0.865, 0.069, 0.069, 0.069, 0, 0, i % 2 === 0);
    }
    // The village already renders its halos in one shared point cloud.
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.041, 6, 4),
      new THREE.MeshBasicMaterial({ color: 0xffb34f, toneMapped: false }),
    );
    bulb.position.set(s * 1.261, 2.414, 1.35);
    bulb.userData.villageLight = 255;
    stall.add(bulb);
    piece("berry", contrast, s * 0.121, 2.781, 1.296, 0.267, 0.148, 0.11, s * 0.28);
    piece("plank", contrast, s * 0.063, 2.668, 1.31, 0.087, 0.227, 0.041, s * 0.28);
    piece("berry", frost, s * 1.002, 0.124, 0.737, 0.913, 0.19, 0.429);
  }
  piece("berry", gold, 0, 2.783, 1.363, 0.089, 0.089, 0.086);
  finish();
}
