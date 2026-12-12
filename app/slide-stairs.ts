import * as T from "three";

// Shared by the wooden steps, climbing guests and the player. Every tread
// has a flat centre, with the foot rising to the next one at its leading edge.
export const TREADS = 24;
const snowCap = .033;
const stride = 2.72;
type Axes = {x:number;z:number};

export function makeSlideStairs(
  slide:T.Group, flight:T.CatmullRomCurve3, chute:T.CatmullRomCurve3,
) {
  const world=(p:T.Vector3)=>slide.localToWorld(p);
  const points=Array.from({length:TREADS+1},(_,i)=>{
    const p=flight.getPointAt(i/TREADS);
    p.y+=snowCap;
    return world(p);
  });
  const first=points[0];
  const forward=flight.getTangentAt(0).transformDirection(slide.matrixWorld).setY(0).normalize();
  const sideways=new T.Vector3(-forward.z,0,forward.x);
  // One step before the first snow cap, on clear ground outside the solid
  // staircase footprint. Descending past here returns to the outdoor solver.
  points.unshift(first.clone().addScaledVector(forward,-.82).setY(0));
  const lastStep=points.length-1;
  // Walk past the end of the handrail before turning across the top landing.
  // The actual launch point is outside the decorative ice arch.
  const launch=.075;
  const launchPoint=chute.getPointAt(launch);
  points.push(...[
    [-1.95,3.991,2.258],[-1.57,3.991,2.529],[-1.05,3.991,2.669],
    [-.52,3.991,2.723],[-.151,3.969,2.763],
  ].map(([x,y,z])=>world(new T.Vector3(x,y,z))),world(launchPoint));
  const finish=points.length-1;
  const length=[0];
  for(let i=1;i<=finish;i++)length.push(length[i-1]+points[i-1].distanceTo(points[i]));
  const total=length[finish], landing=length[lastStep];
  const approachYaw=Math.atan2(-forward.x,-forward.z);
  const head=chute.getTangentAt(launch).transformDirection(slide.matrixWorld).setY(0).normalize();
  const topEye=world(new T.Vector3(-2.73,6.125,4.166));
  const dir=new T.Vector3(),ahead=new T.Vector3(),behind=new T.Vector3();
  const point=new T.Vector3();
  let progress=-1,offset=0;

  function location(d:number,out:T.Vector3,treads=false){
    if(d<=0)return out.copy(points[0]);
    if(d>=total)return out.copy(points[finish]);
    let i=1;
    while(d>length[i])i++;
    const f=(d-length[i-1])/(length[i]-length[i-1]);
    out.lerpVectors(points[i-1],points[i],f);
    if(treads&&i<=lastStep){
      const step=T.MathUtils.smoothstep(f,i===1?.42:.18,i===1?.92:.81);
      out.y=T.MathUtils.lerp(points[i-1].y,points[i].y,step);
    }
    return out;
  }

  function heading(d:number){
    location(d+.51,ahead);
    location(d-.51,behind);
    return dir.subVectors(ahead,behind).setY(0).normalize()
      .lerp(head,T.MathUtils.smoothstep(d,total-1,total)).normalize();
  }
  function near(pos:T.Vector3){
    point.subVectors(pos,first);
    const front=point.dot(forward);
    return front>=-2.35&&front<.16&&Math.abs(point.dot(sideways))<1.21&&pos.y<.37;
  }
  function reset(){progress=-1;offset=0;}

  function climb(actor:T.Group,stick:Axes,worldInput:Axes,dt:number,sprint:boolean,waiting:boolean){
    const pos=actor.position;
    if(progress<0){
      if(!near(pos))return false;
      point.subVectors(pos,first);
      const depth=point.dot(forward),side=point.dot(sideways);
      const approach=worldInput.x*forward.x+worldInput.z*forward.z;
      if(depth<-.81||Math.abs(side)>.728||approach<.16||stick.z>-.06)return false;
      progress=T.MathUtils.clamp((depth+.82)/.82,0,1)*length[1];
      offset=T.MathUtils.clamp(side,-.49,.49);
    }
    const step=waiting?0:-stick.z;
    progress=T.MathUtils.clamp(progress+step*dt*stride*(sprint?1.33:1),0,total);
    const line=heading(progress);
    // Two narrow lanes share the curved flight with the ascending visitors.
    // Centre the player across the landing, before the turn into the chute.
    const lane=T.MathUtils.smoothstep(progress,0,2.25)*
      (1-T.MathUtils.smoothstep(progress,landing-1.29,landing));
    if(Math.abs(step)>.03){
      offset=T.MathUtils.damp(offset,.388*lane,4.4,dt);
      const face=Math.atan2(line.x,line.z)+(step<0?Math.PI:0);
      const delta=face-actor.rotation.y;
      actor.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-15*dt));
    }
    location(progress,pos,true);
    const cap=.49*(1-T.MathUtils.smoothstep(progress,landing-1.17,landing));
    offset=T.MathUtils.clamp(offset,-cap,cap);
    pos.x-=line.z*offset;pos.z+=line.x*offset;
    if(progress===0){pos.copy(points[0]);reset();}
    return true;
  }
  function camera(eye:T.Vector3,aim:T.Vector3,aspect:number) {
    const center=location(progress,point);
    const line=heading(Math.min(progress,landing));
    const back=Math.min(4.82,3.55*Math.max(1,.62/aspect));
    eye.copy(center).addScaledVector(line,-back);
    eye.y+=2.52;
    aim.copy(center).addScaledVector(line,1.15);aim.y+=1.56;
    const turn=T.MathUtils.smoothstep(progress,landing-2.18,total);
    eye.lerp(topEye,turn);
    aim.lerp(ahead.copy(center).addScaledVector(head,.46).setY(center.y+1.06),turn);
  }
  function visitor(actor:T.Group,t:number) {
    const d=T.MathUtils.lerp(length[1],landing,t);
    const axis=heading(d), p=location(d,actor.position,true);
    p.x+=axis.z*.444;p.z-=axis.x*.444;
    actor.rotation.y=Math.atan2(axis.x,axis.z);
  }
  return {
    get active(){return progress>=0;},
    get ready(){return progress===total;},
    climb,near,visitor,reset,camera,launch,approachYaw,
  };
}
