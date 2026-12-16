import * as THREE from "three";

const TAU = 2 * Math.PI;
const V = THREE.Vector3;
const up = new V(0, 1, 0);
const base = 1.30;
const spire = 11.44;
const radius = (t: number) => 0.105 + 3.53 * Math.pow(Math.max(0, 1 - t), 0.81);
const polar = (angle: number, r: number, y: number) => new V(Math.sin(angle) * r, y, Math.cos(angle) * r);
const at = (t: number, a: number, lift: number) => polar(a, radius(t) + lift, base + t * (spire - base));

function canvasMap(size: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(size / 512, size / 512);
  draw(ctx);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

// A single isolated spruce spray with individual needles. Each twig is seen on two
// crossing planes so that the branch retains its volume from the side and above.
function needles(random: () => number, frost: boolean) {
  return canvasMap(512, (ctx) => {
    ctx.lineCap = "round";
    function stroke(x: number, y: number, x2: number, y2: number, color: string, width: number) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    function tuft(x: number, y: number, dx: number, dy: number, snowy: boolean) {
      stroke(x, y, x + dx, y + dy, "#3f4231", 6);
      for (let i = 0; i < 120; i++) {
        const k = i / 120;
        const a = Math.atan2(dy, dx) + (i % 2 ? 1 : -1) * (0.25 + random() * 1.18) * (1.15 - 0.57 * k);
        const len = (21 + random() * 28) * (1 - 0.34 * k);
        const ox = x + dx * k,
          oy = y + dy * k;
        const colors =
          snowy && k > 0.21
            ? ["#abc6d8", "#e1ecfa", "#769caa", "#fcffff"]
            : ["#183830", "#296143", "#427857", "#19513e"];
        stroke(
          ox,
          oy,
          ox + Math.cos(a) * len,
          oy + Math.sin(a) * len,
          colors[Math.floor(random() * 4)],
          1.5 + random() * 3.6,
        );
      }
      if (snowy) {
        for (let i = 0; i < 22; i++) {
          const k = 0.21 + (0.79 * i) / 22;
          ctx.fillStyle = i % 3 ? "#f5faff" : "#d5e5f3";
          ctx.beginPath();
          ctx.arc(x + dx * k + random() * 10 - 5, y + dy * k - 8 * random(), 8 + random() * 13, 0, TAU);
          ctx.fill();
        }
      }
    }
    stroke(256, 512, 256, 46, "#33281f", 10);
    for (let i = 0; i < 11; i++) {
      for (const side of [-1, 1]) {
        const y = 496 - i * 35 + random() * 12;
        tuft(
          256,
          y,
          side * (175 - i * 11) * (0.83 + 0.18 * random()),
          -72 - random() * 45,
          frost && random() < 0.89,
        );
      }
    }
    tuft(256, 195, 0, -148, frost);
  });
}

// The reflection is in camera space, as on a glass sphere, without six live
// environment renders per ornament. Cool sky, bright horizon, warm shop windows.
function glassReflection() {
  return canvasMap(256, (ctx) => {
    const sky = ctx.createLinearGradient(0, 0, 0, 512);
    for (const [y, c] of [
      [0, "#443d42"],
      [0.1, "#fffaf1"],
      [0.34, "#a2a2b2"],
      [0.49, "#322437"],
      [0.52, "#ffcd7f"],
      [0.54, "#603627"],
      [0.67, "#d77643"],
      [0.91, "#623636"],
      [1, "#f1ab76"],
    ] as const)
      sky.addColorStop(y, c);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 38; i++) {
      ctx.fillStyle = i % 3 ? "#fdb556" : "#fff8cd";
      ctx.fillRect(7 + i * 14, 230 + Math.sin(i) * 16, 7, 26);
    }
    for (const [x, y, r] of [
      [157, 112, 33],
      [224, 101, 13],
      [399, 196, 18],
      [105, 289, 15],
      [422, 307, 26],
    ]) {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
    }
  });
}

// Each bough supports a bank of snow. Its longer central ridge carries
// staggered lobes on the two fans of lateral twigs, with a blue undercut.
function driftGeometry(variant:number) {
  const positions:number[]=[], faces:number[]=[], colors:number[]=[];
  const tint=new THREE.Color();
  function cushion(start:number, end:number, offset:number, breadth:number, height:number, seed:number, large:boolean) {
    const rings=large?11:6, sides=large?9:6;
    const first=positions.length/3;
    for(let i=0;i<=rings;i++){
      const t=i/rings;
      const u=start+(end-start)*t;
      const bell=Math.pow(Math.max(.00006,Math.sin(Math.PI*t)),.44);
      const crest=(.84+.14*Math.cos(12*t+seed)+.07*Math.sin(27*t+seed))*bell;
      const spine=offset*(.22+.78*t)+.038*Math.sin(seed+4*u);
      for(let j=0;j<sides;j++){
        const angle=j*TAU/sides;
        const side=Math.cos(angle),top=Math.sin(angle);
        const rim=1+.106*Math.sin(seed+u*24+side*1.65)+.04*Math.cos(39*u+angle*2);
        const x=spine+side*breadth*bell*(1.18-.47*t)*rim;
        const depth=height*crest*(top>0?1:.69);
        const y=.46*(1-u)-.098*Math.sin(u*3.14)-.38*x*x
          +top*depth*rim+.022*Math.sin(13*u+seed+3*x)+.012*Math.sin(37*x+18*u);
        positions.push(x,y,u);
        const sky=THREE.MathUtils.smoothstep(top,-.97,.46);
        const exposure=(.73+.27*u)*(.93+.07*Math.cos(u*16+seed+angle));
        tint.setRGB(.18+.82*sky,.29+.71*sky,.54+.46*sky).multiplyScalar(exposure);
        colors.push(tint.r,tint.g,tint.b);
        if(i>0){
          const a=first+(i-1)*sides+j,b=first+(i-1)*sides+(j+1)%sides;
          faces.push(a,b,a+sides,b,b+sides,a+sides);
        }
      }
    }
  }
  cushion(0,1,.024*Math.sin(variant),.29,.183,variant,true);
  for(const sign of [-1,1])for(let j=0;j<3;j++){
    const k=variant*5.13+j*4.1+sign*1.4;
    const u=.055+.187*j+.042*Math.sin(k);
    cushion(u,u+.458+.06*Math.cos(k),sign*(.43-.086*j+.045*Math.sin(k)),.167-.017*j,.12+.024*Math.sin(k),k,false);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  g.setIndex(faces);g.computeVertexNormals();return g;
}

function buildSpruce(root: THREE.Group, random: () => number, lights:Lights) {
  const snow=new THREE.MeshStandardMaterial({
    color:0xf5fbff,vertexColors:true,roughness:.91,emissive:0x263345,emissiveIntensity:.65,
  });
  snow.onBeforeCompile=shader=>{
    shader.vertexShader="varying vec3 snowPos;\n"+shader.vertexShader.replace(
      "#include <project_vertex>", "snowPos = (modelMatrix * instanceMatrix * vec4(transformed,1.)).xyz;\n#include <project_vertex>");
    shader.fragmentShader="varying vec3 snowPos;\n"+shader.fragmentShader.replace(
      "#include <opaque_fragment>",`
        float crystals=fract(52.982*fract(dot(floor(snowPos*137.),vec3(.06711,.005837,.03631))));
        float fade=1.-smoothstep(3.,10.,length(vViewPosition));
        vec3 ice=diffuseColor.rgb;
        outgoingLight+=ice*vec3(.28,.30,.35)+vec3(.31,.37,.45)*pow(crystals,18.)*fade;
        outgoingLight+=vec3(.15,.075,.024)*pow(.5+.5*sin(snowPos.x*4.+snowPos.z*3.+snowPos.y*5.),6.);
        #include <opaque_fragment>`);
  };
  const banks=Array.from({length:4},(_,i)=>{
    const b=new THREE.InstancedMesh(driftGeometry(i),snow,100);
    b.count=0;root.add(b);return b;
  });
  const sprays=[false,true].map(frost=>{
    const mesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(),new THREE.MeshBasicMaterial({
      map:needles(random,frost),side:THREE.DoubleSide,alphaTest:.36,alphaToCoverage:true,
    }),9500);
    mesh.count=0;root.add(mesh);return mesh;
  });
  const matrix=new THREE.Matrix4(),color=new THREE.Color();
  function spray(start:THREE.Vector3,tip:THREE.Vector3,axis:THREE.Vector3,shade:number,snowy:boolean){
    const arr=sprays[+snowy];
    const long=tip.clone().sub(start);
    const normal=axis.clone().cross(long).normalize();
    const wide=long.clone().cross(normal).normalize().multiplyScalar(long.length()*.81);
    matrix.makeBasis(wide,long,normal).setPosition(start.clone().lerp(tip,.5));
    arr.setMatrixAt(arr.count,matrix);
    arr.setColorAt(arr.count++,color.setRGB(shade*.9,shade,shade*1.08));
  }
  // Irregular tiers with alternating long and short skirts. Snow loads pull
  // the ends down. The branch frame also anchors the frost and light points.
  const levels=19;
  const work=new THREE.Object3D();
  let index=0;
  for(let level=0;level<levels;level++){
    const n=26-level;
    for(let i=0;i<n;i++){
      const t=(level+.58*random())/levels;
      const angle=TAU*(i+random()*.44)/n+level*2.39996;
      const y=base+t*(spire-base);
      const r=radius(t)*(.954+.10*random()+(level%2?-.032:.026));
      const reach=Math.min(r*.97,.71+.30*r);
      const width=(.25+.30*r)*(.86+.33*random());
      const weight=(.48+.21*r)*(.8+.43*random());
      const forward=polar(angle,1,0),side=polar(angle+Math.PI/2,1,0);
      const bank=banks[index++%banks.length];
      work.position.copy(polar(angle,r-reach,y+.086));
      work.rotation.set(.035+random()*.145,angle,(random()-.5)*.29,"YXZ");
      work.scale.set(width,weight,reach);work.updateMatrix();
      bank.setMatrixAt(bank.count,work.matrix);
      bank.setColorAt(bank.count++,color.setScalar(.78+.34*random()));
      const anchor=(u:number)=>new V(0,.46*(1-u)-.098*Math.sin(u*Math.PI)-.088,u).applyMatrix4(work.matrix);
      const len=.22+.176*r;
      for(let j=0;j<6;j++){
        const u=.095+j*.152;
        const stem=anchor(u);
        const span=len*(1-.42*u);
        for(const sign of [-1,1]){
          const end=stem.clone().addScaledVector(forward,span*.65)
            .addScaledVector(side,span*sign*(.48+.31*random()));
          end.y+=span*(random()*.42-.38);
          const axis=side.clone().addScaledVector(up,sign*(random()-.5));
          const shade=(.6+.57*random())*(.60+.6*u);
          spray(stem,end,axis,shade,j>0&&random()<.87);
          spray(stem,end,up,shade*.82,random()<.38);
        }
      }
      const tip=anchor(1);tip.y+=.064;
      spray(anchor(.70),tip,side,1.18,true);
      spray(anchor(.73),tip,up,1.05,true);
      if(index%2)bulb(lights,tip.clone().addScaledVector(forward,.054),.64,random()*TAU,.79);
    }
  }
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.05,.29,spire,10),new THREE.MeshStandardMaterial({color:0x342119}));
  trunk.position.y=spire/2;root.add(trunk);
  const core=new THREE.Mesh(new THREE.ConeGeometry(2.85,spire-base,26),new THREE.MeshBasicMaterial({color:0x163139}));
  core.position.y=(spire+base)/2;core.castShadow=true;root.add(core);
}
// Small rigid decorations share a handful of instanced batches.
function batch(root: THREE.Group, geometry: THREE.BufferGeometry, material: THREE.Material, capacity: number) {
  const mesh = new THREE.InstancedMesh(geometry, material, capacity);
  root.add(mesh);
  mesh.count = 0;
  const item = new THREE.Object3D();
  const color = new THREE.Color();
  return (position: THREE.Vector3, scale: THREE.Vector3, hex: number, azimuth = 0, roll = 0) => {
    item.position.copy(position);
    item.scale.copy(scale);
    item.rotation.set(0, azimuth, roll, "YXZ");
    item.updateMatrix();
    mesh.setMatrixAt(mesh.count, item.matrix);
    mesh.setColorAt(mesh.count++, color.setHex(hex));
  };
}

type Lights = { points: number[]; params: number[] };
function bulb(lights: Lights, p: THREE.Vector3, size: number, phase: number, brightness = 1) {
  lights.points.push(p.x, p.y, p.z);
  lights.params.push(size, phase, brightness);
}
function illumination(root: THREE.Group, lights: Lights) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(lights.points, 3));
  geo.setAttribute("light", new THREE.Float32BufferAttribute(lights.params, 3));
  const clock = { value: 0 };
  const height = { value: 900 };
  const material = new THREE.ShaderMaterial({
    uniforms: { clock, height },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float clock, height;
      attribute vec3 light;
      varying float intensity;
      varying float sparkle;
      void main(){
        vec4 eye = modelViewMatrix * vec4(position,1.);
        gl_Position = projectionMatrix * eye;
        gl_PointSize = clamp(height * projectionMatrix[1][1] * light.x * .5 / max(-eye.z,.5), 6., 180.);
        float pulse=pow(.5+.5*sin(light.y - clock*1.84),6.);
        float flicker=sin(clock*2.2 + light.y*33.);
        intensity = light.z*(.88+.12*flicker+.75*pulse);
        sparkle = (pulse+.06)*smoothstep(.59,.8,light.x);
      }
    `,
    fragmentShader: `
      varying float intensity;
      varying float sparkle;
      void main(){
        vec2 p = abs(gl_PointCoord-.5)*2.;
        float d = length(p);
        float haze = exp(-4.9*d) * (1.-smoothstep(.72,1.,d));
        float ray = exp(-min(p.x,p.y)*75.) * pow(max(1.-d,0.),2.);
        float hot = 1. - smoothstep(.016,.1,d);
        vec3 light = vec3(1.,.53,.14)*(haze*.70+sparkle*ray) + vec3(1.,.88,.51)*hot;
        gl_FragColor=vec4(light*intensity,1.);
      }`,
  });
  const halo = new THREE.Points(geo, material);
  const size = new THREE.Vector2();
  halo.onBeforeRender = (renderer) => {
    height.value = renderer.getDrawingBufferSize(size).y;
  };
  root.add(halo);
  return (time: number) => {
    clock.value = time;
  };
}

function star(root: THREE.Group, lights: Lights) {
  const points: number[] = [],
    tints: number[] = [];
  const center = new V(0, spire+.61, 0);
  const outline = Array.from({ length: 16 }, (_, i) => {
    const r = i % 2 ? 0.245 : i % 8 === 0 ? 1.03 : i % 4 === 0 ? 0.8 : 0.642;
    return new V(Math.sin((i * Math.PI) / 8) * r, Math.cos((i * Math.PI) / 8) * r, 0);
  });
  for (const side of [-1, 1]) {
    for (const [i, pt] of outline.entries()) {
      const next = outline[(i + 1) % 16];
      const c = new THREE.Color(i % 2 ? 0xffaf35 : 0xffe799);
      points.push(0, 0, side * 0.285, pt.x, pt.y, 0, next.x, next.y, 0);
      tints.push(1, 1, 0.88, c.r, c.g, c.b, c.r, c.g, c.b);
    }
    bulb(lights, center.clone().addScaledVector(new V(0, 0, 1), side * 0.31), 3.77, 0, 1.22);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(tints, 3));
  const jewel = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false }),
  );
  jewel.position.copy(center);
  root.add(jewel);
  return jewel;
}

function dress(root: THREE.Group, random: () => number, lights: Lights) {
  const glass = new THREE.MeshMatcapMaterial({ matcap: glassReflection(), toneMapped: false });
  glass.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
      float fresnel=pow(1.-max(0.,dot(viewDir,normal)),3.);
      float sky=smoothstep(.83,.99,matcapColor.b);
      outgoingLight += vec3(.63,.75,.92)*fresnel*.6+sky*.82;
      outgoingLight += diffuseColor.rgb*(.055+.1*normal.y);
      #include <opaque_fragment>
    `,
    );
  };
  glass.addEventListener("dispose", () => glass.matcap?.dispose());
  const ornaments = batch(root, new THREE.SphereGeometry(1, 12, 9), glass, 240);
  const caps = batch(
    root,
    new THREE.CylinderGeometry(0.78, 1, 1, 8),
    new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.35 }),
    240,
  );
  const colors = [0xb00b23,0xffd284,0xaccfff,0xfff4d3,0xda9e52,0xf4f7ff,0xc0112b,0xffe4a6];
  for (let i = 0; i < 166; i++) {
    const t = 0.027 + 0.893 * (1 - Math.pow(1 - i / 166, 0.62));
    const angle = i * 2.399963 + random() * 0.17;
    const p = at(t, angle, 0.105);
    const r = (0.078 + 0.095 * random()) * (1 - 0.57 * t);
    ornaments(p, new V(r, r, r), colors[i % colors.length]);
    caps(p.clone().addScaledVector(up, r), new V(0.3 * r, 0.3 * r, 0.3 * r), 0xe7ad4c);
    if (i % 4 === 0)
      bulb(
        lights,
        p
          .clone()
          .addScaledVector(up, r * 0.75)
          .add(polar(angle, 0.71 * r, 0)),
        0.6,
        i,
      );
  }

  const cords: number[] = [];
  for (let i = 0; i <= 900; i++) {
    const t = 0.015 + (0.958 * i) / 900;
    const a = t * TAU * 6.7;
    const d = t + 0.019 * Math.sin(5 * a + 0.15);
    const p = at(d, a, 0.11);
    if (i > 0) cords.push(...p.toArray());
    if (i < 900) cords.push(...p.toArray());
    if (i % (t > 0.85 ? 5 : t > 0.64 ? 3 : t > 0.29 ? 2 : 1) === 0) {
      bulb(lights, p, i % 22 ? 0.325 : 0.59, t * TAU * 10, 0.83);
    }
  }
  const wire = new THREE.BufferGeometry();
  wire.setAttribute("position", new THREE.Float32BufferAttribute(cords, 3));
  const strand = new THREE.LineBasicMaterial({ color: 0xad7027 });
  glass.addEventListener("dispose", () => {
    wire.dispose();
    strand.dispose();
  });
  root.add(new THREE.LineSegments(wire, strand));
  for (let i = 0; i < 1650; i++) {
    const t = 0.005 + 0.99 * (1 - Math.pow(1 - random(), 0.61));
    bulb(
      lights,
      at(t, i * 2.399963, random() * 0.35 - 0.19),
      i % 29 ? 0.21 + random() * 0.26 : 0.86,
      random() * TAU,
      0.9,
    );
  }
}

function plaza(root: THREE.Group, lights: Lights, random: () => number) {
  const brass = 0xf8c568;
  const finish = new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.24 });
  const addBox = batch(root, new THREE.BoxGeometry(), finish, 200);
  const addPost = batch(root, new THREE.CylinderGeometry(1, 1, 1, 10), finish, 96);
  const addSphere = batch(root, new THREE.SphereGeometry(1, 8, 6), finish, 144);
  const bow = batch(root, new THREE.TorusGeometry(0.056, 0.016, 5, 12), finish, 96);
  const table = new THREE.Mesh(
    new THREE.CylinderGeometry(4.06, 4.16, 0.17, 80),
    new THREE.MeshStandardMaterial({ color: 0x35292c, roughness: 0.75 }),
  );
  table.position.y = 0.085;
  root.add(table);
  const snow = new THREE.Mesh(
    new THREE.CylinderGeometry(3.91, 4.05, 0.095, 80),
    new THREE.MeshStandardMaterial({ color: 0xe1ebff, roughness: 0.93 }),
  );
  snow.position.y = 0.205;
  snow.receiveShadow = true;
  const contact = canvasMap(256, (ctx) => {
    const shade = ctx.createRadialGradient(256, 256, 0, 256, 256, 256);
    shade.addColorStop(0, "#272032");
    shade.addColorStop(0.74, "#64556c");
    shade.addColorStop(0.88, "#888399");
    shade.addColorStop(1, "#e0dce9");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 512, 512);
  });
  snow.material.map = contact;
  root.add(snow);
  const wrap = [0xbb1630, 0xf0e6cd, 0x0f513c, 0x91203b, 0xb98338, 0x143948];
  for (let i = 0; i < 36; i++) {
    const angle = (i * TAU) / 36;
    const pos = polar(angle, i % 2 ? 3.4 : 2.83, 0.25);
    const h = 0.275 + 0.5 * random(),
      w = 0.36 + 0.29 * random(),
      d = 0.46;
    const a = angle + 0.67 * (random() - 0.5);
    pos.y += 0.5 * h;
    addBox(pos, new V(w, h, d), wrap[i % 6], a);
    const ribbon = i % 3 === 1 ? 0x9d132e : brass;
    addBox(pos, new V(0.075, h + 0.01, d + 0.008), ribbon, a);
    addBox(pos, new V(w + 0.01, h + 0.01, 0.08), ribbon, a);
    const lid = pos.clone().addScaledVector(up, 0.5 * h + 0.05);
    addSphere(lid, new V(0.048, 0.042, 0.042), ribbon);
    for (const side of [-1, 1])
      bow(
        lid.clone().add(polar(a + Math.PI / 2, side * 0.081, 0.02)),
        new V(1.5, 0.76, 1.6),
        ribbon,
        a,
        side * 0.42,
      );
  }
  const velvet = Array.from({ length: 240 }, (_, i) => {
    const angle = (i * TAU) / 240;
    const dip = Math.abs(Math.sin((i * Math.PI) / 10));
    const p = polar(angle, 4.025, 0.81 - 0.205 * dip);
    if (i % 2 === 0) bulb(lights, p.clone().addScaledVector(up, 0.04), 0.27, 2 * angle);
    return p;
  });
  const cord = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(velvet, true), 240, 0.032, 6, true);
  root.add(new THREE.Mesh(cord, new THREE.MeshStandardMaterial({ color: 0xab1831, roughness: 0.72 })));

  for (let i = 0; i < 24; i++) {
    const a = (TAU * i) / 24;
    const r = 4.025;
    addPost(polar(a, r, 0.51), new V(0.035, 0.81, 0.035), 0x2b2623);
    addPost(polar(a, r, 0.232), new V(0.074, 0.14, 0.074), brass);
    addPost(polar(a, r, 0.867), new V(0.058, 0.122, 0.058), brass);
    addSphere(polar(a, r, 0.991), new V(0.069, 0.095, 0.069), brass);
    bulb(lights, polar(a, r, 1.062), 0.515, a * 2);
  }
}

export function createCinemaTree(scene: THREE.Scene): (seconds: number) => void {
  const root = new THREE.Group();
  root.name = "Winter spruce";
  scene.add(root);
  let seed = 20261224;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const lights: Lights = { points: [], params: [] };
  buildSpruce(root, random, lights);
  dress(root, random, lights);
  plaza(root, lights, random);
  const finial = star(root, lights);
  const animate = illumination(root, lights);
  return (time) => {
    animate(time);
    finial.rotation.y = Math.sin(time * 0.39) * 0.15;
  };
}
