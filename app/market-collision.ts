import { CatmullRomCurve3, Vector3 } from "three";
import { CABINS } from "../lib/market-cabins";
import {
  garlandPosts,BOARD_SITE, ENTRY_Z, FOUNTAIN_SITE, MARKET_FENCES, MARKET_STALLS,
  PLAZA_RADIUS, SLIDE_SITE, WHEEL_X, WHEEL_Z,
} from "./market-landmarks";
import { skiCenter, SKI_START_Z, SKI_END_Z } from "./market-attractions";
import { roundabout } from "./town";

type Point = { x: number; z: number };
type Obstacle = Point & {
  c: number; s: number; w: number; d: number; radius: number;
  tall: boolean; seen: number;
};
type Hit = { t: number; nx: number; nz: number };
const BODY = .34, SKIN = .0002;
const WEST = -43, EAST = 54, NORTH = -42, SOUTH = 51;
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(n,b));

// Rounded rectangles include capsules (zero depth) and circles (both extents
// zero). Sweep a disc in object coordinates. A slab corner is only a hit when
// the moving centre actually reaches the circular arc, not its bounding square.
function sweep(o: Obstacle, x: number, z: number, dx: number, dz: number, radius: number, hit: Hit) {
  const r = radius + o.radius;
  const u = (x-o.x)*o.c - (z-o.z)*o.s, v = (x-o.x)*o.s + (z-o.z)*o.c;
  const du = dx*o.c - dz*o.s, dv = dx*o.s + dz*o.c;
  const w = o.w+r, d = o.d+r;
  if (Math.max(u,u+du)<-w || Math.min(u,u+du)>w ||
      Math.max(v,v+dv)<-d || Math.min(v,v+dv)>d) return;
  const tx = du ? ((du>0 ? -w : w)-u)/du : -Infinity;
  const tz = dv ? ((dv>0 ? -d : d)-v)/dv : -Infinity;
  let t = Math.max(0,tx,tz);
  if (t >= hit.t) return;
  const a = u+t*du, b = v+t*dv;
  if (Math.abs(a)>w+1e-8 || Math.abs(b)>d+1e-8) return;
  let nx = a-clamp(a,-o.w,o.w), nz = b-clamp(b,-o.d,o.d);
  if (nx*nz !== 0) {
    const speed2 = du*du + dv*dv;
    const along = nx*du + nz*dv;
    const cross = nx*dv - nz*du;
    const disc = r*r*speed2 - cross*cross;
    if (disc <= 0 || along>=0) return;
    const dt = Math.max(0,(-along-Math.sqrt(disc))/speed2);
    t+=dt;
    if (t>=hit.t) return;
    nx+=du*dt;
    nz+=dv*dt;
  }
  if (du*nx+dv*nz >= -1e-12) return;
  hit.t = t;
  hit.nx = (nx*o.c + nz*o.s)/r;
  hit.nz = (-nx*o.s + nz*o.c)/r;
}

export function createCollision(trees: readonly (readonly number[])[], benches: readonly (readonly number[])[], rideBlocks:readonly (readonly number[])[] = []) {
  // Four-metre spatial buckets keep walking, follow cameras and path queries
  // independent of the number of pines or decorations in the whole market.
  const cell = 4;
  const buckets = new Map<number,Obstacle[]>();
  const bin = (n:number)=>Math.floor(n/cell);
  const key = (i:number,j:number)=>i+128*j;
  let serial = 0;
  function box(x:number,z:number,width:number,depth:number,yaw=0,tall=true,radius=0) {
    const c=Math.cos(yaw),s=Math.sin(yaw), w=width*.5,d=depth*.5;
    const shape = {x,z,c,s,w,d,tall,radius,seen:0};
    const rx=Math.abs(c)*w+Math.abs(s)*d+radius+BODY;
    const rz=Math.abs(s)*w+Math.abs(c)*d+radius+BODY;
    for(let i=bin(x-rx); i<=bin(x+rx); i++) for(let j=bin(z-rz); j<=bin(z+rz); j++) {
      const k=key(i,j);
      const list=buckets.get(k);
      if(list) list.push(shape);
      else buckets.set(k,[shape]);
    }
  }
  function disc(x:number,z:number,r:number,tall=false) {
    box(x,z,0,0,0,tall,r);
  }
  function local(x:number,z:number,yaw:number) {
    const c=Math.cos(yaw),s=Math.sin(yaw);
    return (u:number,v:number,w:number,d:number,tall=true) =>
      box(x+c*u+s*v,z-s*u+c*v,w,d,yaw,tall);
  }

  for(const [x,z,hx,hz] of rideBlocks)box(x,z,hx*2,hz*2);
  for (const {x,z,yaw,id} of CABINS) {
    const bay = id==="restaurant", cinema = id==="cinema";
    const w = bay ? 8.1 : cinema ? 7.3 : 5.7;
    const front = bay ? 2.675 : 2.35;
    const put=local(x,z,yaw);
    put(0,0,w+.53,front*2+.48);
    put(0,front+.45,cinema ? 2.37 : 1.80,.63);
    for(const side of [-1,1]) {
      if(bay) put(side*2.33,front+.84,3.15,1.30);
      else put(side*w*.302,front+.33,cinema ? 1.78 : 1.61,cinema ? .46 : .22);
      if(cinema) put(side*.99,front+1.45,.14,1.34,false);
    }
  }
  for (const [i,[x,z,yaw]] of MARKET_STALLS.entries()) {
    if (i===0) continue; // the Blender café replaces the first stand
    const put=local(x,z,yaw);
    put(0,.077,2.89,1.705);
    put(0,1.10,1.94,.15);
  }
  const cafe=local(-7.35,22,Math.PI/2);
  cafe(0,0,7.36,5.22);
  cafe(0,3.0,2.42,.82,false);
  for(const side of [-1,1]) {
    cafe(side*2.14,2.65,2.48,.23);
    disc(-7.35+2.984,22+side*3.396,.44);
  }
  box(BOARD_SITE.x,BOARD_SITE.z,3.10,.25,-.32);
  for(const [x,z] of benches) local(x,z,Math.atan2(-x,-z))(0,-.048,2.6,.83,false);
  for(const [x,z,scale=1] of trees) disc(x,z,.86*scale,true);
  for(const side of [-1,1]) box(side*3.95,ENTRY_Z,.90,.96);
  for(const fence of MARKET_FENCES) {
    for(let i=1;i<fence.length;i++) {
      const [ax,az]=fence[i-1], [bx,bz]=fence[i];
      box((ax+bx)/2,(az+bz)/2,Math.hypot(bx-ax,bz-az),0,Math.atan2(az-bz,bx-ax),false,.14);
    }
  }
  for(let i=0;i<18;i++) {
    if(i===5)continue;
    const a=(i+.36)*Math.PI/9;
    disc(Math.cos(a)*(PLAZA_RADIUS-.42),Math.sin(a)*(PLAZA_RADIUS-.42),.14);
  }
  for(const s of [-1,1])for(const z of garlandPosts(s))disc(s*4.65,z,.12);
  for(const x of [-4.51,4.51]) for(const z of [39,-19,-25,-31,-35]) disc(x,z,.14);
  for(const x of [-27,-22,-17,17,22,27]) for(const z of [-.27,5.28]) disc(x,z,.14);
  for(const [x,z] of [[-22,-6.2],[-25,-10.2],[3.6,-32.1],[-9.5,-35.2],[32.8,13.5],[-2.65,46.9],[2.65,46.9]]) disc(x,z,.14);
  for(const side of [-1,1]) {
    disc(side*4.5,-29,.092);
  }
  for(const [x,a,b] of [[-18.9,-.6,5.65],[18.85,-.58,5.58],[-25.5,-.58,5.58],[25.45,-.58,5.56]]) {
    disc(x,a,.092);disc(x,b,.092);
  }
  disc(0,0,4.16,true);
  disc(roundabout.x,roundabout.z,4.28,true);
  disc(FOUNTAIN_SITE.x,FOUNTAIN_SITE.z,3.93*.53);
  for(let i=0;i<30;i++){
    const a=i*2.39996, r=2.2+i%4*.08;
    disc(FOUNTAIN_SITE.x+Math.cos(a)*r,FOUNTAIN_SITE.z+Math.sin(a)*r,.2);
  }
  // Only the platform and swept volume of the gondolas are solid. Leave the
  // shallow boarding ramp open so the passenger can step off at WHEEL_BOARD_Z.
  box(WHEEL_X,WHEEL_Z+.55,13,5.2,0,false);
  box(WHEEL_X,WHEEL_Z,9.25,2.62);
  const lodgeZ=SKI_START_Z-2.1,lodgeX=skiCenter(lodgeZ)+3.1;
  box(lodgeX,lodgeZ,4.45,3.25);
  local(lodgeX,lodgeZ,-.16)(0,.083,3.57*1.26,2.45*1.26+.166);
  for(let z=SKI_START_Z;z<=SKI_END_Z-2;z+=3.3) {
    for (const side of [-1,1]) disc(skiCenter(z)+side*2.08,z,.049);
  }
  // Follow the ice banks and the separate wooden stairs. Keep the flat exit
  // clear instead of blocking the whole area between snowman and landing.
  const scale=1.46;
  disc(SLIDE_SITE.x,SLIDE_SITE.z,2.27*scale,true);
  function slidePart(curve:number[][],steps:number,stairs:boolean) {
    const line=new CatmullRomCurve3(curve.map(([x,y,z])=>new Vector3(x,y,z)));
    const c=Math.cos(SLIDE_SITE.yaw),s=Math.sin(SLIDE_SITE.yaw);
    const at=(t:number)=>{
      const {x,y,z}=line.getPointAt(t);
      return {x:SLIDE_SITE.x+(x*c+z*s)*scale,z:SLIDE_SITE.z+(z*c-x*s)*scale,y:y*scale};
    };
    let a=at(0);
    for(let i=1;i<=steps;i++) {
      const b=at(i/steps);
      const width=stairs ? .825 : 1.28+.39*Math.min(1,a.y/1.4);
      box((a.x+b.x)/2,(a.z+b.z)/2,Math.hypot(b.x-a.x,b.z-a.z)+.16,width*2*scale,
        Math.atan2(a.z-b.z,b.x-a.x),a.y>1.4);
      a=b;
    }
  }
  slidePart([[0,3.9,2.25],[.48,3.74,3.77],[1.24,2.85,5.46],[.48,1.38,7.38],[-.59,.45,9.15],[-.42,.052,11.05]],18,false);
  slidePart([[-3.8,.12,8],[-5.6,.98,6.45],[-5.15,2.13,3.91],[-3.72,3.18,2.55],[-2.33,3.94,2.20]],12,true);

  function clear(x:number,z:number) {
    if(!(x>=WEST&&x<=EAST&&z>=NORTH&&z<=SOUTH))return false;
    const list=buckets.get(key(bin(x),bin(z)));
    if(!list)return true;
    for(const o of list) {
      const a=Math.max(0,Math.abs((x-o.x)*o.c-(z-o.z)*o.s)-o.w);
      const b=Math.max(0,Math.abs((x-o.x)*o.s+(z-o.z)*o.c)-o.d);
      if(a*a+b*b<(BODY+o.radius)**2)return false;
    }
    return true;
  }

  function trace(x:number,z:number,tx:number,tz:number,lens=false):Hit {
    const hit={t:1,nx:0,nz:0};
    serial++;
    const left=bin(Math.min(x,tx)),right=bin(Math.max(x,tx));
    const top=bin(Math.min(z,tz)),bottom=bin(Math.max(z,tz));
    for(let i=left;i<=right;i++) for(let j=top;j<=bottom;j++) {
      const list=buckets.get(key(i,j));
      if(!list)continue;
      for(const o of list) {
        if(o.seen===serial || (lens&&!o.tall))continue;
        o.seen=serial;
        sweep(o,x,z,tx-x,tz-z,lens ? .21 : BODY,hit);
      }
    }
    return hit;
  }

  function camera(x:number,z:number,tx:number,tz:number) {
    if(!Number.isFinite(x+z+tx+tz))return 0;
    const t=trace(x,z,tx,tz,true).t;
    return t===1 ? 1 : Math.max(0,t-.02/Math.max(.001,Math.hypot(tx-x,tz-z)));
  }

  function move(x:number,z:number,tx:number,tz:number):Point {
    if(!Number.isFinite(tx+tz)||!clear(x,z))return {x,z};
    const dx=clamp(tx,WEST,EAST)-x,dz=clamp(tz,NORTH,SOUTH)-z;
    const count=Math.ceil(Math.hypot(dx,dz)/.3);
    for(let step=0;step<count;step++) {
      let vx=dx/count,vz=dz/count;
      const oldX=x,oldZ=z;
      for(let iteration=0;iteration<4 && vx*vx+vz*vz>1e-12;iteration++) {
        const {t,nx,nz}=trace(x,z,x+vx,z+vz);
        const f=t===1 ? 1 : Math.max(0,t-SKIN/Math.hypot(vx,vz));
        x=clamp(x+vx*f,WEST,EAST);
        z=clamp(z+vz*f,NORTH,SOUTH);
        if(t===1)break;
        const normal=vx*nx+vz*nz;
        vx=(vx-nx*normal)*(1-t);
        vz=(vz-nz*normal)*(1-t);
      }
      if(!clear(x,z))return {x:oldX,z:oldZ};
      if(Math.abs(x-oldX)+Math.abs(z-oldZ)<1e-9)break;
    }
    return {x,z};
  }

  const path = makePlanner(clear,(a,b)=>trace(a.x,a.z,b.x,b.z).t===1);
  return {move,clear,path,camera};
}

// Eight-way A* with lazy, reusable edge tests. Only the graph is snapped to
// the grid. Both endpoints and every shortcut use the exact disc sweep.
function makePlanner(clear:(x:number,z:number)=>boolean, visible:(a:Point,b:Point)=>boolean) {
  const spacing=.4;
  const w=Math.floor((EAST-WEST)/spacing)+1,h=Math.floor((SOUTH-NORTH)/spacing)+1;
  const size=w*h;
  const state=new Int8Array(size), edges=new Uint16Array(size);
  const cost=new Float64Array(size), previous=new Int32Array(size);
  const visited=new Uint32Array(size), closed=new Uint32Array(size);
  const point=(i:number)=>({x:WEST+(i%w)*spacing,z:NORTH+Math.floor(i/w)*spacing});
  const dx=[1,1,0,-1,-1,-1,0,1],dz=[0,1,1,1,0,-1,-1,-1];
  let turn=0;
  function walkable(n:number) {
    if(state[n]===0){
      const p=point(n);
      state[n]=clear(p.x,p.z)?1:-1;
    }
    return state[n]>0;
  }
  function neighbors(n:number,p:Point) {
    if(edges[n])return edges[n];
    let mask=256;
    for(let k=0;k<8;k++){
      const x=n%w+dx[k],z=Math.floor(n/w)+dz[k],q=x+w*z;
      if(x>=0&&x<w&&z>=0&&z<h&&walkable(q)&&visible(p,point(q)))mask|=1<<k;
    }
    edges[n]=mask;
    return mask;
  }
  return (x:number,z:number,toX:number,toZ:number):Point[]=>{
    if(!clear(x,z)||!clear(toX,toZ))return [];
    const start={x,z},end={x:toX,z:toZ};
    if(visible(start,end))return [end];
    turn++;
    const heap:{n:number;score:number}[]=[];
    function push(n:number,d:number,parent:number) {
      if(visited[n]===turn&&cost[n]<=d)return;
      visited[n]=turn;previous[n]=parent;cost[n]=d;
      const p=point(n);
      const item={n,score:d+Math.hypot(p.x-toX,p.z-toZ)};
      let i=heap.length;
      while(i>0) {
        const above=(i-1)>>1;
        if(heap[above].score<=item.score)break;
        heap[i]=heap[above];i=above;
      }
      heap[i]=item;
    }
    function pop() {
      const n=heap[0].n, last=heap.pop()!;
      if(heap.length){
        let i=0;
        while(i*2+1<heap.length){
          let below=i*2+1;
          if(below+1<heap.length&&heap[below+1].score<heap[below].score)below++;
          if(heap[below].score>=last.score)break;
          heap[i]=heap[below];i=below;
        }
        heap[i]=last;
      }
      return n;
    }
    const sx=Math.round((x-WEST)/spacing), sz=Math.round((z-NORTH)/spacing);
    for(let i=Math.max(0,sx-2);i<=Math.min(w-1,sx+2);i++) {
      for(let j=Math.max(0,sz-2);j<=Math.min(h-1,sz+2);j++) {
        const n=i+w*j, p=point(n);
        if(walkable(n)&&visible(start,p))push(n,Math.hypot(p.x-x,p.z-z),-1);
      }
    }
    while(heap.length) {
      const n=pop();
      if(closed[n]===turn)continue;
      closed[n]=turn;
      const p=point(n);
      if(Math.abs(p.x-toX)<1.25&&Math.abs(p.z-toZ)<1.25&&visible(p,end)){
        const chain=[end];
        for(let i=n;i>=0;i=previous[i])chain.push(point(i));
        const waypoints:Point[]=[];
        let anchor=start;
        for(let j=chain.length-1;j>=0;){
          let far=j;
          while(far>0&&visible(anchor,chain[far-1]))far--;
          anchor=chain[far];
          waypoints.push(anchor);
          j=far-1;
        }
        return waypoints;
      }
      const mask=neighbors(n,p);
      for(let k=0;k<8;k++)if(mask&(1<<k)){
        const q=n+dx[k]+dz[k]*w;
        if(closed[q]!==turn)push(q,cost[n]+(k%2?Math.SQRT2:1)*spacing,n);
      }
    }
    return [];
  };
}
