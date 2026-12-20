import {ARCADE_Z,garlandPosts} from "./market-landmarks";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

type Stall = { index: number; name: string; x: number; z: number; yaw: number; price: number };
type Point = [number, number, number];
const V = THREE.Vector3;
const tau = Math.PI * 2;
const brass = 0xe4a545,
  amber = 0xffc45c,
  ivory = 0xffedc2,
  cranberry = 0xb51326,
  pine = 0x0c4938,
  copper = 0x9c4927,
  baked = 0xd67b29,
  walnut = 0x4b271d,
  iron = 0x261c20,
  cream = 0xfff1ce;

// Store transforms instead of a scene graph node per berry, bulb and utensil.
function craft(scene: THREE.Scene) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16,
      r = i % 2 ? 0.285 : i % 4 ? 0.714 : 1;
    shape.lineTo(r * Math.sin(a), r * Math.cos(a));
  }
  const sphere = new THREE.SphereGeometry(1, 9, 6);
  const bead = new THREE.SphereGeometry(1, 6, 4);
  const shapes = {
    box: new THREE.BoxGeometry(),
    orb: sphere,
    bead,
    drum: new THREE.CylinderGeometry(1, 1, 1, 14),
    cone: new THREE.ConeGeometry(1, 1, 7),
    taper: new THREE.CylinderGeometry(1, 0.81, 1, 12),
    rod: new THREE.CylinderGeometry(1, 1, 1, 5),
    rim: new THREE.TorusGeometry(1, 0.077, 5, 20),
    star: new THREE.ExtrudeGeometry(shape, {
      depth: 0.082,
      bevelSegments: 1,
      bevelSize: 0.017,
      bevelThickness: 0.023,
    }),
    lantern: new THREE.CylinderGeometry(1, 0.73, 1, 6),
    filament: bead,
    fire: new THREE.BoxGeometry(),
    spark: new THREE.ShapeGeometry(shape),
  };
  const instances = new Map<keyof typeof shapes, { m: THREE.Matrix4; color: number }[]>();
  const base = new THREE.Object3D(),
    part = new THREE.Object3D(),
    up = new V(0, 1, 0);
  const lamps: number[] = [],
    vapour: number[] = [];
  const wires: THREE.BufferGeometry[] = [];
  function move(x: number, y: number, z: number, yaw: number) {
    base.rotation.y = yaw;
    base.position.set(x, y, z);
    base.updateMatrix();
  }
  function add(key: keyof typeof shapes, color: number) {
    part.updateMatrix();
    if (!instances.has(key)) instances.set(key, []);
    instances.get(key)!.push({ m: part.matrix.clone().premultiply(base.matrix), color });
  }
  function put(
    key: keyof typeof shapes,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    part.position.set(x, y, z);
    part.scale.set(w, h, d);
    part.rotation.set(rx, ry, rz, "YXZ");
    add(key, color);
  }
  const v = new V();
  function rod(a: Point, b: Point, w: number, color: number) {
    v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    part.scale.set(w, v.length(), w);
    part.quaternion.setFromUnitVectors(up, v.normalize());
    part.position.set((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5);
    add("rod", color);
  }
  function wire(points: Point[], r: number, color: number, segments = 16) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new V(...p)));
    const geo = new THREE.TubeGeometry(curve, segments, r, 6, false);
    geo.applyMatrix4(base.matrix);
    const tint = new THREE.Color(color),
      colors = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i);
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    wires.push(geo);
  }
  function lamp(x: number, y: number, z: number, r: number, c = 0xffd678, halo = 1) {
    put("filament", c, x, y, z, r);
    v.set(x, y, z).applyMatrix4(base.matrix);
    lamps.push(v.x, v.y, v.z, r * halo);
  }
  function steam(x: number, y: number, z: number) {
    v.set(x, y, z).applyMatrix4(base.matrix);
    for (let i = 0; i < 10; i++) vapour.push(v.x, v.y, v.z, i * 0.1);
  }

  function finish() {
    const surface = new THREE.MeshStandardMaterial({
      roughness: 0.59,
      metalness: 0.11,
      emissive: 0x301308,
      emissiveIntensity: 0.22,
    });
    const lit = new THREE.MeshBasicMaterial({ toneMapped: false, side: THREE.DoubleSide });
    const dye = new THREE.Color();
    for (const [key, items] of instances) {
      const hot = key === "fire" || key === "filament" || key === "spark";
      const mesh = new THREE.InstancedMesh(shapes[key], hot ? lit : surface, items.length);
      items.forEach(({ m, color }, i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, dye.setHex(color));
      });
      if (hot) mesh.layers.enable(3);
      scene.add(mesh);
    }
    if (wires.length) {
      const geo = mergeGeometries(wires, false)!;
      scene.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.67 })));
      for (const g of wires) g.dispose();
    }
    const clock = { value: 0 },
      resolution = { value: 840 },
      screen = new THREE.Vector2();
    for (const [data, smoke] of [
      [lamps, false],
      [vapour, true],
    ] as const) {
      if (!data.length) continue;
      const geo = new THREE.BufferGeometry();
      const buf = new THREE.InterleavedBuffer(new Float32Array(data), 4);
      geo.setAttribute("position", new THREE.InterleavedBufferAttribute(buf, 3, 0));
      geo.setAttribute("seed", new THREE.InterleavedBufferAttribute(buf, 1, 3));
      const material = new THREE.ShaderMaterial({
        uniforms: { clock, resolution },
        transparent: true,
        depthWrite: false,
        blending: smoke ? THREE.NormalBlending : THREE.AdditiveBlending,
        defines: smoke ? { MIST: 1 } : {},
        vertexShader: `
          uniform float clock,resolution;
          attribute float seed;
          varying float strength;
          void main(){
            vec3 p=position;
            float phase=dot(p.xz,vec2(31.71,18.57))+seed*38.;
            float size;
            #ifdef MIST
              float t=fract(seed + clock*.526 + position.x*.35);
              p.y+=.58*t;
              p.x+=t*(.084*sin(phase+t*5.)-.146*t);
              p.z+=.067*sin(phase*2.+t*4.);
              size=.145+.307*t;
              strength=.271*sin(t*3.14159);
            #else
              strength=.73+.2*sin(phase+clock*1.64)+.28*pow(.5+.5*sin(clock*2.31+position.z*1.87),5.);
              size=seed*10.;
            #endif
            vec4 eye=modelViewMatrix*vec4(p,1.);
            gl_Position=projectionMatrix*eye;
            gl_PointSize=clamp(resolution*.5*projectionMatrix[1][1]*size/max(.15,-eye.z),3.,112.);
          }`,
        fragmentShader: `
          varying float strength;
          void main(){
            float d=length(gl_PointCoord-.5)*2.;
            #ifdef MIST
              gl_FragColor=vec4(vec3(1.,.909,.782),strength*(1.-smoothstep(.08,.99,d)));
            #else
              float g=(.73*exp(-4.86*d)+.38*exp(-55.*d*d))*(1.-smoothstep(.72,1.,d));
              gl_FragColor=vec4(vec3(1.,.536,.175)*g*strength,1.);
            #endif
          }`,
      });
      const sparks = new THREE.Points(geo, material);
      sparks.onBeforeRender = (renderer) => {
        resolution.value = renderer.getDrawingBufferSize(screen).y;
      };
      sparks.renderOrder = 3;
      if (!smoke) sparks.layers.enable(3);
      scene.add(sparks);
    }
    return (seconds: number) => {
      clock.value = seconds;
    };
  }
  return { move, put, rod, wire, lamp, steam, finish };
}
type Maker = ReturnType<typeof craft>;

// Separate shallow service shelf and hot side, so the owner's hands remain
// visible. Everything is in the same local frame as the chalet carpentry.
function kitchen(m: Maker, s: Stall) {
  const { put, rod, wire, steam, lamp } = m;
  const n = s.index,
    side = n % 2 === 0 ? -1 : 1;
  const pot = side * 0.751;
  const enamel = n % 3 ? cranberry : pine;
  const x0 = -side * 0.335;
  put("box", walnut, 0, 1.184, 1.029, 2.38, 0.082, 0.35);
  put("box", brass, 0, 1.196, 1.206, 2.37, 0.018, 0.016);
  put("box", enamel, x0, 1.246, 0.899, 1.371, 0.044, 0.575);
  put("box", brass, x0, 1.272, 0.899, 1.395, 0.021, 0.59);
  put("box", ivory, x0, 1.286, 0.899, 1.357, 0.013, 0.56);
  for (let i = 0; i < 8; i++) put("box", enamel, x0 - 0.61 + i * 0.174, 1.294, 0.899, 0.029, 0.005, 0.56);

  const roasting = n === 11 || n === 21 || n === 7;
  const griddle = n === 18 || n === 19 || n === 20 || n === 12;
  if (roasting) {
    put("drum", iron, pot, 1.294, 0.824, 0.203, 0.139, 0.203);
    put("fire", 0xff850e, pot, 1.326, 0.824, 0.276, 0.042, 0.345);
    for (let i = -2; i <= 2; i++) put("box", iron, pot + i * 0.044, 1.325, 0.999, 0.011, 0.069, 0.026);
    const h = n === 21 ? 0.351 : 0.184;
    const y = 1.35 + h;
    put("taper", copper, pot, 1.35 + h / 2, 0.824, 0.242, h, 0.242);
    put("rim", brass, pot, y, 0.824, 0.247, 0.247, 0.175, Math.PI / 2);
    put("drum", n === 21 ? 0xce5b10 : 0x4d251b, pot, y - 0.008, 0.824, 0.231, 0.018, 0.231);
    for (const dir of [-1, 1]) put("rim", brass, pot + dir * 0.237, y - 0.072, 0.824, 0.071, 0.046, 0.14);
    rod([pot, y, 0.824], [pot + 0.155, y + 0.288, 0.803], 0.017, walnut);
    if (n === 21) {
      for (let i = 0; i < 4; i++) {
        const x = pot + 0.13 * Math.sin(i * 1.57),
          z = 0.824 + 0.119 * Math.cos(i * 1.57);
        put("drum", 0xff932c, x, y + 0.007, z, 0.06, 0.018, 0.06);
        put("drum", 0xffdf93, x, y + 0.018, z, 0.049, 0.009, 0.049);
      }
      rod([pot, y - 0.11, 1.032], [pot, y - 0.11, 1.145], 0.026, brass);
      rod([pot, y - 0.11, 1.145], [pot, y - 0.168, 1.145], 0.02, brass);
      put("bead", brass, pot, y - 0.055, 1.121, 0.026);
    }
    if (n === 11)
      for (let i = 0; i < 19; i++)
        nut(
          pot + 0.039 * Math.sqrt(i) * Math.cos(i * 2.399),
          y + 0.067 - 0.003 * i,
          0.824 + 0.039 * Math.sqrt(i) * Math.sin(i * 2.399),
          0.044,
        );
    steam(pot, y + 0.04, 0.81);
  } else if (griddle) {
    put("box", iron, pot, 1.331, 0.801, 0.62, 0.19, 0.553);
    put("fire", 0xff9e33, pot, 1.345, 1.079, 0.52, 0.064, 0.018);
    for (let i = -4; i <= 4; i++) put("box", iron, pot + i * 0.056, 1.335, 1.096, 0.026, 0.126, 0.014);
    for (let i = -5; i <= 5; i++) put("box", 0x643630, pot + i * 0.054, 1.437, 0.801, 0.026, 0.019, 0.538);
    for (let i = -1; i <= 1; i++) {
      if (n === 18) frank(pot + i * 0.14, 1.495, 0.81, true);
      if (n === 19) skewer(pot + i * 0.148, 1.5, 0.691, 0.424);
      if (n === 20) potato(pot + i * 0.169, 1.536, 0.825, 0.77);
    }
    if (n === 12) {
      put("box", 0x39312e, pot, 1.469, 0.626, 0.47, 0.485, 0.05, -0.21);
      for (let j = -2; j <= 2; j++)
        for (const k of [-1, 1]) {
          put(
            "box",
            0x5b4b42,
            pot + (k === 1 ? j * 0.077 : 0),
            1.527 + (k === 1 ? 0 : j * 0.064),
            0.685,
            k === 1 ? 0.013 : 0.41,
            k === 1 ? 0.37 : 0.015,
            0.016,
            -0.21,
          );
        }
      waffle(pot, 1.459, 0.947);
    }
    steam(pot, 1.565, 0.808);
  } else {
    // Tiered cake server with a brass spindle and a porcelain edge.
    put("drum", brass, pot, 1.257, 0.873, 0.199, 0.061, 0.199);
    put("drum", brass, pot, 1.434, 0.873, 0.043, 0.328, 0.043);
    put("drum", ivory, pot, 1.555, 0.873, 0.318, 0.045, 0.318);
    put("rim", brass, pot, 1.553, 0.873, 0.315, 0.315, 0.174, Math.PI / 2);
    if (n === 22) cake(pot, 1.578, 0.873, 1.22);
    else if (n === 5) pretzel(pot, 1.783, 0.873, 0.34);
    else if (n === 2) ginger(pot, 1.792, 0.86, 1.18);
    else for (let j = 0; j < 3; j++) cookie(pot + (j - 1) * 0.146, 1.674, 0.892, 0.093);
    steam(pot, 1.604, 0.78);
  }

  // Individual dishes, icing, grill marks and toppings.
  function nut(x: number, y: number, z: number, r: number) {
    put("orb", 0x723612, x, y, z, r, r * 0.93, r * 0.91);
    put("bead", 0xffbd63, x, y + r * 0.757, z + r * 0.3, r * 0.69, r * 0.183, r * 0.246, 0.53, 0, 0.35);
  }
  function frank(x: number, y: number, z: number, roast: boolean) {
    wire(
      [
        [x - 0.013, y, z - 0.152],
        [x + 0.012, y + 0.015, z],
        [x - 0.013, y, z + 0.152],
      ],
      0.051,
      0xb43d1b,
      8,
    );
    for (const sign of [-1, 1]) put("orb", 0xcd5425, x - 0.013, y, z + sign * 0.152, 0.052);
    if (roast) {
      for (let k = -2; k <= 2; k++) put("box", 0x6d210e, x, y + 0.054, z + k * 0.053, 0.081, 0.012, 0.018, 0, 0.42);
    } else {
      for (const dir of [-1, 1]) put("orb", 0xf0a04b, x + dir * 0.054, y - 0.052, z, 0.065, 0.081, 0.203);
      wire(
        Array.from({ length: 11 }, (_, k): Point => [
          x + 0.03 * (k % 2 ? 1 : -1),
          y + 0.051 + 0.014 * Math.sin(k * 0.314),
          z - 0.135 + k * 0.027,
        ]),
        0.009,
        0xffd12a,
        27,
      );
    }
  }
  function ginger(x: number, y: number, z: number, k: number) {
    const dot = (c: number, a: number, b: number, r: number, f = 0) => {
      put("orb", c, x + a * k, y + b * k, z + f * k, r * k, r * k, 0.041 * k);
    };
    dot(baked, 0, 0, 0.086);
    dot(baked, 0, 0.117, 0.081);
    for (const dir of [-1, 1]) {
      for (const top of [false, true]) {
        const a = dir * (top ? 0.119 : 0.073),
          b = top ? 0.053 : -0.128;
        rod([x, y, z], [x + a * k, y + b * k, z], 0.041 * k, baked);
        dot(baked, a, b, 0.043);
        dot(ivory, a * 0.77, b * 0.77, 0.018, 0.013);
      }
      dot(walnut, dir * 0.03, 0.135, 0.011, 0.01);
      dot(cranberry, dir * 0.033, 0.096, 0.012, 0.009);
    }
    wire(
      [
        [x - 0.021 * k, y + 0.102 * k, z + 0.046 * k],
        [x, y + 0.087 * k, z + 0.046 * k],
        [x + 0.021 * k, y + 0.102 * k, z + 0.046 * k],
      ],
      0.005 * k,
      ivory,
      6,
    );
    for (let i = -1; i <= 1; i++) dot(i === 0 ? pine : cranberry, 0, i * 0.037, 0.013, 0.012);
  }
  function pretzel(x: number, y: number, z: number, k: number) {
    const knots = [
      [-0.31, -0.345],
      [-0.125, 0.015],
      [0.34, 0.32],
      [0.552, 0.172],
      [0.446, -0.21],
      [0, -0.373],
      [-0.446, -0.21],
      [-0.552, 0.172],
      [-0.34, 0.32],
      [0.125, 0.015],
      [0.31, -0.345],
    ];
    wire(
      knots.map(([a, b], i): Point => [x + a * k, y + b * k, z + (i < 2 ? 0.024 : 0)]),
      k * 0.102,
      baked,
      39,
    );
    for (const [a, b] of knots) {
      put("box", ivory, x + a * k, y + b * k, z + 0.101 * k, 0.013, 0.014, 0.012, 0.46, a);
    }
  }
  function waffle(x: number, y: number, z: number) {
    put("box", baked, x, y + 0.034, z, 0.241, 0.065, 0.235);
    for (let i = -2; i <= 2; i++) {
      put("box", 0xe9a240, x + i * 0.053, y + 0.072, z, 0.018, 0.028, 0.23);
      put("box", 0xe9a240, x, y + 0.073, z + i * 0.053, 0.234, 0.029, 0.018);
    }
    put("orb", cream, x + 0.025, y + 0.103, z - 0.036, 0.077, 0.038, 0.063);
    put("bead", cranberry, x + 0.042, y + 0.141, z - 0.043, 0.036);
  }
  function skewer(x: number, y: number, z: number, angle: number) {
    const vec = (t: number): Point => [x, y + 0.436 * t * Math.sin(angle), z + 0.436 * t * Math.cos(angle)];
    rod(vec(-0.22), vec(1.24), 0.007, walnut);
    for (let i = 0; i < 3; i++)
      put("drum", i % 2 ? 0xffc4be : ivory, ...vec(0.08 + i * 0.276), 0.057, 0.101, 0.057, Math.PI / 2 - angle);
  }
  function potato(x: number, y: number, z: number, k: number) {
    put("orb", 0x9c4e22, x, y, z, 0.114 * k, 0.091 * k, 0.166 * k);
    put("orb", 0xffbf41, x, y + 0.062 * k, z, 0.102 * k, 0.058 * k, 0.144 * k);
    for (let i = 0; i < 6; i++)
      put(
        "box",
        i % 2 ? 0x358235 : 0xa74029,
        x + 0.048 * k * Math.sin(i * 1.8),
        y + 0.115 * k,
        z + (i - 2.5) * k * 0.029,
        0.034,
        0.021,
        0.031,
        0,
        i,
      );
  }
  function cookie(x: number, y: number, z: number, r: number) {
    put("drum", baked, x, y, z, r, 0.053, r, 1.32);
    put("rim", cream, x, y, z + 0.028, r * 0.808, r * 0.807, 0.115, -0.246);
    put("bead", cranberry, x, y, z + 0.03, r * 0.481, r * 0.459, 0.016);
  }
  function cake(x: number, y: number, z: number, k: number) {
    put("drum", 0x622b1c, x, y + 0.044 * k, z, 0.118 * k, 0.091 * k, 0.118 * k);
    for (let i = 0; i < 3; i++) {
      const r = k * (0.142 - i * 0.028);
      put("cone", 0x2c7947, x, y + (0.157 + 0.073 * i) * k, z, r, 0.155 * k, r);
      for (let j = 0; j < 7; j++)
        put(
          "bead",
          j % 3 ? cream : cranberry,
          x + 0.84 * r * Math.sin((j * tau) / 7),
          y + (0.099 + 0.073 * i) * k,
          z + 0.84 * r * Math.cos((j * tau) / 7),
          0.015 * k,
        );
    }
    put("spark", amber, x, y + 0.393 * k, z, 0.052 * k);
  }

  for (let i = 0; i < 4; i++) {
    const x = x0 + (i - 1.5) * 0.314;
    if (n === 2) ginger(x, 1.432, 0.931, 0.79);
    if (n === 5) pretzel(x, 1.406, 0.901, 0.216);
    if (n === 7) {
      put("orb", i === 1 ? 0x8cba32 : 0xdb1224, x, 1.421, 0.906, 0.124, 0.129, 0.118);
      put("rod", 0xf6ce91, x, 1.616, 0.906, 0.012, 0.225, 0.012);
      put("rim", ivory, x, 1.401, 0.906, 0.122, 0.126, 0.171, Math.PI / 2, 0, 0.2);
      put("bead", cream, x - 0.034, 1.468, 1.012, 0.012, 0.022, 0.006);
    }
    if (n === 11) {
      put("taper", 0xd79651, x, 1.385, 0.865, 0.123, 0.176, 0.123);
      for (let k = 0; k < 8; k++)
        nut(x + 0.078 * Math.sin(k), 1.478 + (k % 2) * 0.018, 0.865 + 0.078 * Math.cos(k), 0.037);
      nut(x, 1.514, 0.865, 0.046);
    }
    if (n === 12) for (let j = 0; j < 2; j++) waffle(x, 1.296, 0.788 + 0.244 * j);
    if (n === 14) for (let j = 0; j < 2; j++) cookie(x + 0.046 * j, 1.413 + j * 0.041, 1.004 - 0.184 * j, 0.116);
    if (n === 18) frank(x, 1.423, 0.905, false);
    if (n === 19) {
      put("drum", enamel, x, 1.35, 0.899, 0.092, 0.112, 0.092);
      skewer(x, 1.407, 0.715, .30);
    }
    if (n === 20) potato(x, 1.39, 0.886, 1);
    if (n === 21) {
      put("drum", i % 2 ? pine : cranberry, x, 1.388, 0.918, 0.091, 0.186, 0.091);
      put("drum", 0xb95a21, x, 1.484, 0.918, 0.086, 0.01, 0.086);
      put("rim", brass, x, 1.494, 0.918, 0.091, 0.091, 0.102, Math.PI / 2);
      put("rim", brass, x + 0.104, 1.39, 0.918, 0.043, 0.061, 0.09);
      put("drum", 0xffb226, x - 0.066, 1.494, 0.912, 0.052, 0.017, 0.052, Math.PI / 2);
      if (i % 2) steam(x, 1.501, 0.918);
    }
    if (n === 22) cake(x, 1.294, 0.897, 0.911);
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const x = sign * (0.17 + i * 0.134);
      lamp(x, 1.128, 1.218, 0.023, ivory);
      lamp(x, 2.479, 1.39, 0.023, amber);
    }
  }
}

// A single texture atlas keeps the eleven gilt shop signs in one draw.
function menus(scene: THREE.Scene, m: Maker, stalls: readonly Stall[]) {
  const canvas = document.createElement("canvas");
  const w = 768,
    h = 168,
    cols = 2,
    rows = Math.ceil(stalls.length / cols);
  canvas.width = cols * w;
  canvas.height = rows * h;
  const ctx = canvas.getContext("2d")!;
  const quads: THREE.BufferGeometry[] = [];
  stalls.forEach((s, i) => {
    const col = i % cols,
      row = Math.floor(i / cols);
    ctx.save();
    ctx.translate(col * w, row * h);
    ctx.fillStyle = ["#861922", "#103831", "#4b2330", "#1b3548"][i % 4];
    ctx.fillRect(0, 0, w, h);
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#f5bf6a";
    ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(16, 16, w - 32, h - 32);
    ctx.fillStyle = "#fff0ba";
    ctx.font = "bold 92px 'Songti SC', 'STSong', 'PingFang SC', serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(s.name, 285, 89, 496);
    ctx.fillStyle = "#edbe70";
    ctx.beginPath();
    ctx.roundRect(555, 29, 179, 110, 55);
    ctx.fill();
    ctx.fillStyle = "#351815";
    ctx.font = "bold 68px Georgia";
    ctx.fillText(String(s.price), 605, 83, 67);
    ctx.font = "600 37px 'PingFang SC',sans-serif";
    ctx.fillText("金币", 676, 88);
    ctx.restore();
    m.move(s.x, 0, s.z, s.yaw);
    m.put("box", walnut, 0, 2.237, 1.322, 2.305, 0.499, 0.085);
    const board = new THREE.PlaneGeometry(2.279, 0.479);
    board.translate(0, 2.237, 1.367).rotateY(s.yaw).translate(s.x, 0, s.z);
    const uv = board.attributes.uv;
    for (let j = 0; j < uv.count; j++)
      uv.setXY(j, (col + 0.003 + uv.getX(j) * 0.994) / cols, 1 - (row + 0.009 + (1 - uv.getY(j)) * 0.982) / rows);
    quads.push(board);
    kitchen(m, s);
  });
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const signs = new THREE.Mesh(
    mergeGeometries(quads, false)!,
    new THREE.MeshBasicMaterial({ map, toneMapped: false }),
  );
  signs.layers.enable(3);
  scene.add(signs);
  for (const q of quads) q.dispose();
}

function marquee(scene: THREE.Scene, m: Maker) {
  const { put, lamp, rod, wire } = m;
  m.move(0, 0, 0, 0);
  const z=ARCADE_Z;
  const curve = (x: number) => 5.104 - 0.054 * x * x;
  for (const offset of [0, 0.658]) {
    const nodes: Point[] = [];
    for (let i = -49; i <= 49; i++) {
      const x = i * 0.095,
        h = curve(x) + offset;
      nodes.push([x, h, z]);
      lamp(x, h, z + 0.065, 0.031, ivory, 1.22);
    }
    wire(nodes, 0.042, brass, 48);
  }
  function lettering(greeting: string, width: number, center = 0) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * 270);
    canvas.height = 256;
    const ctx = canvas.getContext("2d")!;
    ctx.font = "bold 167px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "#f28719";
    ctx.shadowBlur = 22;
    ctx.lineWidth = 13;
    ctx.strokeStyle = "#531b08";
    const args: [number, number, number] = [canvas.width / 2, 133, canvas.width - 62];
    ctx.strokeText(greeting, ...args);
    ctx.strokeStyle = "#ff9d22";
    ctx.lineWidth = 6;
    ctx.strokeText(greeting, ...args);
    ctx.fillStyle = "#ffefbe";
    ctx.fillText(greeting, ...args);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    const geometry = new THREE.PlaneGeometry(width, 0.786, 64, 1).translate(center, 0, 0);
    const points = geometry.attributes.position;
    for (let i = 0; i < points.count; i++) points.setY(i, points.getY(i) + curve(points.getX(i)) + 0.317);
    const sign = new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }),
    );
    sign.position.z = z + 0.036;
    scene.add(sign);
    return sign;
  }
  const full = lettering("MERRY CHRISTMAS", 7.52);
  const narrow = lettering("✧   NOËL   ✧", 2.97);
  // Offset the mobile inscription to leave the left side clear for the quest hint.
  const phone = lettering("NOËL", 1.57, 0.895);
  for (const side of [-1, 1]) {
    // Hang each side from the gaps between its own stalls. The café spans
    // several pitches on the west side, and its entrance must stay clear.
    const stops=garlandPosts(side);
    const x = side * 4.65;
    const far = side * 3.19;
    const pole = (i: number) => (stops[i] === z ? curve(x) + 0.684 : 4.71);
    stops.forEach((depth, i) => {
      const h = pole(i);

      const foot: Point = [x, 0, depth],
        tip: Point = [x, h, depth];
      rod(foot, tip, depth === z ? 0.088 : 0.039, iron);
      put("drum", brass, x, 0.123, depth, 0.117, 0.246, 0.117);
      put("drum", brass, x, h - 0.038, depth, 0.091, 0.085, 0.091);
      lamp(x, h + 0.078, depth, 0.103);
      if (!i) return;
      const low = stops[i - 1];
      for (const row of [0, 1]) {
        const cord: Point[] = [];
        for (let j = 0; j <= 28; j++) {
          const f = j / 28,
            sag = Math.sin(f * Math.PI);
          const px = x - side * (row === 1 ? 0.84 : 0.055) * sag;
          const pz = THREE.MathUtils.lerp(low, depth, f);
          const py = THREE.MathUtils.lerp(pole(i - 1), h, f) - (0.62 + row * 0.27) * sag;
          cord.push([px, py, pz]);
          lamp(px, py - 0.053, pz, row ? 0.032 : 0.049, j % 12 === 3 ? 0xff7836 : 0xffcf78, row ? 1.1 : 1.42);
          if (row === 1 && j % 7 === 4) {
            const drop = 0.287 + 0.135 * Math.sin(j);
            rod([px, py, pz], [px, py - drop, pz], 0.008, brass);
            put("spark", ivory, px, py - drop - 0.115, pz, 0.145, 0.188, 0.154, 0, side * -0.62);
            lamp(px, py - drop - 0.115, pz, 0.058);
          }
          if (!row && j % 2 === 0)
            put("cone", j % 4 ? pine : 0x256844, px, py + 0.042, pz, 0.084, 0.365, 0.084, 1.695, 0, 0.1);
        }
        wire(cord, row ? 0.011 : 0.046, pine, 22);
      }
    });
    const crestX = side * 3.961;
    put("star", brass, crestX, curve(crestX) + 0.3, z, 0.277, 0.318, 0.21);
    put("spark", ivory, crestX, curve(crestX) + 0.3, z + 0.031, 0.227, 0.247, 0.22);
    lamp(crestX, curve(crestX) + 0.3, z + 0.053, 0.111);
    for (let j = 0; j < 16; j++) {
      const y = 0.474 + j * 0.277;
      put("cone", j % 2 ? pine : 0x21533c, x, y, z, 0.126, 0.489, 0.133, 0.181, 0, side * (j % 2 ? 0.42 : -0.425));
      lamp(x + side * 0.064, y, z + 0.123, 0.034, j % 3 ? ivory : amber);
      if (j % 3 === 1) put("orb", cranberry, x - side * 0.095, y + 0.045, z + 0.085, 0.091);
    }
    for (const [k, offset] of [0, 0.426, 0.747].entries()) {
      const a = far + side * offset,
        h = curve(a),
        drop = k === 1 ? 0.857 : 0.542;
      rod([a, h, z], [a, h - drop, z], 0.012, brass);
      put("lantern", iron, a, h - drop - 0.056, z, 0.164, 0.124, 0.164, Math.PI);
      put("fire", ivory, a, h - drop - 0.212, z, 0.191, 0.246, 0.191);
      lamp(a, h - drop - 0.203, z, 0.131, amber, 1.81);
      put("drum", brass, a, h - drop - 0.334, z, 0.155, 0.048, 0.155);
    }
  }
  return () => {
    const portrait = window.innerWidth / window.innerHeight < 1.08;
    phone.visible = portrait && window.innerWidth < 550;
    narrow.visible = portrait && !phone.visible;
    full.visible = !portrait;
  };
}

export function foodLane(scene: THREE.Scene, stalls: readonly Stall[]): (seconds: number) => void {
  const m = craft(scene);
  if (stalls.length) menus(scene, m, stalls);
  const layout = marquee(scene, m);
  const tick = m.finish();
  return (seconds) => {
    layout();
    tick(seconds);
  };
}
