import * as THREE from "three";

// The two cylindrical panoramas use height/radius for the vertical axis, not
// latitude. Separate distances keep the foothills moving against the peaks.
const vertexShader = /* glsl */ `
  varying vec3 sight;
  void main() {
    sight = position;
    vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
    gl_Position = clip.xyww;
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 sight;
  uniform float seconds;
  uniform sampler2D grain;
  uniform sampler2D peaks;
  uniform sampler2D foothills;
  uniform bool showPeaks;
  uniform bool showFoothills;
  const float tau = 6.28318530718;
  const vec3 moon = vec3(-0.224,0.258,-0.896);

  float noise2(vec2 p) {
    return texture2D(grain, (p + 0.5) / 256.0).r;
  }

  float hash(vec2 v){
    vec3 p = fract(vec3(v.xyx) * vec3(.1031,.1030,.0973));
    p += dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
  }

  float stars(vec2 uv, float scale) {
    vec2 cell = floor(uv*scale);
    float seed = hash(cell);
    vec2 sub = fract(uv*scale) - vec2(hash(cell+1.2), hash(cell+2.7))*.56-.22;
    float energy = smoothstep(.84,1., seed);
    float radius = max(.032,length(fwidth(uv))*scale*.42);
    return energy * exp(-dot(sub,sub)/(radius*radius))
      * (0.8+.2*sin(seconds*(1.+seed)+37.*seed)) * min(1., .055/radius);
  }

  vec3 atmosphere(vec3 ray, vec2 bearing) {
    float h = max(0.,ray.y);
    vec3 rgb = mix(vec3(.50,.585,.739),vec3(.102,.241,.415),smoothstep(.012,.32,h));
    rgb = mix(rgb,vec3(.016,.052,.152),smoothstep(.26,.74,h));
    rgb += vec3(.20,.045,.022)*exp(-pow(abs(h-.079)*9.,2.))*max(0.,-ray.z);
    float starField = stars(bearing + vec2(.1,.55), 44.)*.46 + stars(bearing, 89.)*.34;
    rgb += vec3(.91,.97,1.)*starField*smoothstep(.115,.36,h)*(1.-smoothstep(.89,1.,h));

    // Curtains stretched along the magnetic horizon, with a broken lower edge.
    float u = ray.x*1.3 + ray.z*.34;
    float edge = .37 + .082*sin(4.5*u+seconds*.049)
      + .042*sin(u*8.8-seconds*.064) + .022*noise2(vec2(u*17.,seconds*.05));
    float ribbon = h-edge;
    float strands = .19 + .35*noise2(vec2(34.*(u-h*.26),seconds*.1))
      + .21*noise2(vec2(125.*(u-h*.26),seconds*.27));
    float glow = smoothstep(-.035,.04,ribbon) * exp(-9.*max(0.,ribbon));
    rgb += mix(vec3(.008,.28,.195),vec3(.115,.04,.161),smoothstep(.03,.19,ribbon))
      * glow * strands * (.75 + .25*sin(9.*u));

    vec3 lunar = normalize(moon);
    vec3 offset = ray - lunar;
    float d = length(offset);
    rgb += vec3(.36,.415,.45)*(.43*exp(-7.5*d)+.72*exp(-36.*d));
    if(d < .029) {
      float face = .83 + .1*noise2(offset.xy*180.) + .09*noise2(offset.xy*435.);
      rgb = mix(rgb,vec3(1.06,1.04,1.)*face,1.-smoothstep(.024,.0257,d));
    }

    vec2 sheet = ray.xz / max(.06, h+.018) * vec2(1.45,5.6);
    sheet.x += seconds*.013;
    float veil = noise2(sheet)*.48 + noise2(sheet*2.1)*.26 + noise2(sheet*4.6)*.16 + noise2(sheet*9.6)*.10;
    rgb = mix(rgb,vec3(.62,.61,.73),.17*smoothstep(.53,.83,veil)*(1.-smoothstep(.33,.68,h)));

    return rgb;
  }

  // Analytical intersection with a vertical cylinder. The ground plane ends
  // inside both rings, so changing altitude on the ski slope reveals more sky.
  vec2 cylinder(vec3 ray, float radius, vec2 range) {
    vec2 pos = cameraPosition.xz;
    vec2 n = normalize(ray.xz);
    float b = dot(n,pos);
    float t = sqrt(max(0.,b*b + radius*radius - dot(pos,pos))) - b;
    vec2 hit = pos + n*t;
    float elevation = (cameraPosition.y + t*ray.y/max(.0001,length(ray.xz)))/radius;
    return vec2(atan(hit.x,-hit.y)/tau+.5,(elevation-range.x)/(range.y-range.x));
  }

  vec4 panorama(sampler2D mapTex, vec2 uv){
    // Wrap derivatives explicitly to avoid a vertical mip seam facing south.
    vec2 dx = dFdx(uv), dy = dFdy(uv);
    dx.x -= floor(dx.x+.5);
    dy.x -= floor(dy.x+.5);
    return textureGrad(mapTex,uv,dx,dy);
  }

  void main() {
    vec3 ray = normalize(sight);
    vec2 bearing = vec2(atan(ray.x,-ray.z), asin(clamp(ray.y,-1.,1.)));
    vec3 rgb = atmosphere(ray,bearing);
    if (showPeaks) {
      vec4 alps = panorama(peaks,cylinder(ray,1600.,vec2(-.0837,.4557)));
      rgb = mix(rgb,alps.rgb,alps.a);
    }
    if (showFoothills) {
      vec2 uv = cylinder(ray,185.,vec2(-.18,.21));
      vec4 woods = panorama(foothills,uv);
      float warmth = smoothstep(.08,.31,woods.r-woods.b);
      float pulse = .5+.5*sin(uv.x*933.+seconds*1.05);
      woods.rgb += vec3(.18,.07,.02)*warmth*(.63+.37*pulse);
      woods.rgb = mix(vec3(.325,.427,.572),woods.rgb,smoothstep(.014,.26,uv.y));
      rgb = mix(rgb,woods.rgb,woods.a);
    }
    rgb += (hash(gl_FragCoord.xy) - .5)/255.;
    gl_FragColor = sRGBTransferEOTF(vec4(rgb,1.));
    #include <colorspace_fragment>
  }
`;

export function createCinemaSky(scene: THREE.Scene): (seconds: number) => void {
  const pixels = new Uint8Array(256*256);
  let seed = 240912;
  for (let i=0; i<pixels.length; i++) {
    seed = (1664525*seed + 1013904223) >>> 0;
    pixels[i] = seed >>> 24;
  }
  const grain = new THREE.DataTexture(pixels,256,256,THREE.RedFormat);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.minFilter = grain.magFilter = THREE.LinearFilter;
  grain.needsUpdate = true;
  const loader = new THREE.TextureLoader();
  const showPeaks = { value:false };
  const showFoothills = { value:false };
  const peaks = loader.load("/cinema/sky-alps.webp",()=>{ showPeaks.value = true; });
  const foothills = loader.load("/cinema/sky-forest.webp",()=>{ showFoothills.value = true; });
  peaks.wrapS = foothills.wrapS = THREE.RepeatWrapping;
  const elapsed = { value:0 };
  const material = new THREE.ShaderMaterial({
    vertexShader, fragmentShader,
    uniforms: {
      seconds:elapsed, grain:{ value:grain }, peaks:{ value:peaks }, foothills:{ value:foothills },
      showPeaks, showFoothills,
    },
    side:THREE.BackSide,
    depthWrite:false,
    toneMapped:false,
  });
  material.addEventListener("dispose",()=>{
    peaks.dispose();
    foothills.dispose();
    grain.dispose();
  });
  const sky = new THREE.Mesh(new THREE.BoxGeometry(2,2,2),material);
  sky.name = "Alpine twilight";
  sky.frustumCulled = false;
  sky.renderOrder = 999;
  scene.add(sky);
  return (seconds)=>{ elapsed.value = seconds; };
}
