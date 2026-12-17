import * as THREE from "three";
import {mountMarketScene,type MarketActivity,type NearbyTarget,type WheelState} from "../../../app/market-scene";
import {fresh,type Travel} from "../../../app/town";
import {CABINS} from "../../../lib/market-cabins";
import {RIDE_DURATION} from "../../../lib/ferris-wheel";
import type {Portal,InteriorId} from "../../../app/interior-world";
import type {GameInput} from "../../../app/town-keys";

export function start(wx:any, host:any){
  const ref=<T,>(current:T)=>({current});
  const activityRef=ref<MarketActivity|null>(null), wheelState=ref<WheelState|null>(null);
  const controls=ref<GameInput>({x:0,z:0});
  const travel=ref<Travel|null>(null);
  const state={nearby:null as NearbyTarget|null,room:null as InteriorId|null};
  const toast=(title:string)=>wx.showToast({title,icon:"none",duration:1500});
  const portal=ref<Portal>({
    snack:null,finishSnack(){portal.current.snack=null},speed(){},coasterView:0,
    sitting:null,sit(){toast("已入座")},sales:0,ordering:false,request:null,
    exit:false,service(){toast("当前为离线场景预览")},ready:false,atExit:false,
  });
  function enterRoom(id:InteriorId){
    if(state.room||activityRef.current)return;
    if(id.startsWith("stall")){toast("当前为离线场景预览");return;}
    const name=CABINS.find(c=>c.id===id)?.zh??(id==="cocoa"?"热可可小屋":"雪山木屋");
    state.room=id;
    Object.assign(portal.current,{request:{id,name},sales:0,ordering:false,exit:false,ready:false,atExit:false});
    toast(name);
  }
  const destinations:ReadonlyArray<[string,Travel]>=[
    ["松木餐厅",{door:"restaurant"}],["烟花摩天轮",{stop:"wheel"}],
    ["星光旋转木马",{stop:"carousel"}],["圣诞树广场",{stop:"tree"}],["星光电影院",{door:"cinema"}],
  ];
  function chooseDestination(){
    if(activityRef.current||state.room)return;
    wx.showActionSheet({itemList:destinations.map(d=>d[0]),success:({tapIndex}:{tapIndex:number})=>{
      if(destinations[tapIndex]){controls.current={x:0,z:0,stop:true};travel.current=destinations[tapIndex][1];}
    }});
  }
  function interact(){
    if(activityRef.current)return;
    if(state.room){portal.current.exit=true;return;}
    const n=state.nearby;
    if(!n){toast("靠近店门或设施再互动");return;}
    if(n.kind==="cabin"){enterRoom(n.cabin);return;}
    if(n.kind==="wheel"){
      const now=Date.now();
      wheelState.current={clockOffset:0,status:{occupied:[0],epoch:now,movingUntil:now+RIDE_DURATION,serverNow:now,ride:{seat:0,startedAt:now,endsAt:now+RIDE_DURATION}}};
      activityRef.current="wheel";return;
    }
    if(["carousel","coaster","ski","slide","rest"].includes(n.kind)){
      activityRef.current=n.kind as MarketActivity;return;
    }
    toast("当前为离线场景预览");
  }
  const close=mountMarketScene(host.mount,{
    avatar:"visitor",name:"Merry",controls,players:ref(new Map()),enterRoom,portal,
    onRoom(s){if(s==="out")state.room=null;},onBoard(){toast("离线预览暂不提供留言");},
    indoor:ref(false),onNearby:n=>{state.nearby=n;},activityRef,wheelState,
    onWheelFinish(){activityRef.current=null;wheelState.current=null;},
    onActivityFinish(){activityRef.current=null;},onPosition(){},giftMotion:ref(null),journey:ref({...fresh}),
    travel,meet(){},collect(){},
  },drawHUD);
  let moveID:null|number=null, point={x:0,y:0};
  const local=(p:any)=>({x:p.clientX??p.x,y:p.clientY??p.y});
  const layout=()=>{
    const s=host.sizes(), insets=s.safeArea??{};
    return {x:Math.max(58,(insets.left??0)+56),right:Math.min(s.windowWidth,insets.right??s.windowWidth)-51,
      y:Math.min(s.windowHeight,insets.bottom??s.windowHeight)-61,menuY:Math.max(72,(insets.top??0)+23),w:s.windowWidth,h:s.windowHeight};
  };
  const layer=host.element("canvas"), ctx=layer.getContext("2d");
  const overlay=new THREE.Scene(), lens=new THREE.OrthographicCamera(-1,1,1,-1,0,2);
  const tex=new THREE.CanvasTexture(layer);tex.colorSpace=THREE.SRGBColorSpace;tex.generateMipmaps=false;
  const mat=new THREE.MeshBasicMaterial({map:tex,transparent:true,toneMapped:false,depthTest:false,depthWrite:false});
  const surface=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);surface.position.z=-1;
  overlay.add(surface);
  let paintKey="";
  function drawHUD(renderer:THREE.WebGLRenderer){
    const a=layout(), n=state.nearby;
    const label=state.room?"离开":n?.kind==="wheel"?"乘坐":n?.kind==="cabin"?"进屋":"互动";
    const key=[a.w,a.h,n?.kind,label,point.x.toFixed(1),point.y.toFixed(1),activityRef.current||""].join("/");
    if(paintKey!==key){
      paintKey=key;
      if(layer.width!==a.w||layer.height!==a.h){layer.width=a.w;layer.height=a.h;}
      ctx.clearRect(0,0,a.w,a.h);
      if(!activityRef.current){
        function circle(x:number,y:number,r:number,fill:string,stroke:string){
          ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();ctx.lineWidth=1;ctx.strokeStyle=stroke;ctx.stroke();
        }
        circle(a.x,a.y,35,"rgba(15,23,45,.55)","#ffe6ba");
        circle(a.x+point.x*20,a.y+point.y*20,13,"rgba(255,234,197,.83)","#fff2d6");
        circle(a.right,a.y,31,n||state.room?"rgba(112,60,63,.81)":"rgba(15,23,45,.59)",n||state.room?"#ffdc99":"#e0e8ef");
        if(!state.room)circle(a.x,a.menuY,22,"rgba(15,23,45,.66)","#ffe6ba");
        ctx.fillStyle="#fff4dd";ctx.font="bold 14px sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(label,a.right,a.y);
        if(!state.room)ctx.fillText("地图",a.x,a.menuY);
      }
      tex.needsUpdate=true;
    }
    const auto=renderer.autoClear;renderer.autoClear=false;renderer.clearDepth();renderer.render(overlay,lens);renderer.autoClear=auto;
  }
  function stick(x:number,y:number){const a=layout(), dx=x-a.x, dy=y-a.y, n=Math.max(34,Math.hypot(dx,dy));point={x:dx/n,y:dy/n};controls.current={x:point.x,z:point.y};}
  function touch(phase:string,e:any){
    const a=layout(), others:any[]=[];
    for(const t of e.changedTouches){
      const id=t.identifier??0,p=local(t);
      if(phase==="pointerdown"&&!state.room&&Math.hypot(p.x-a.x,p.y-a.menuY)<=29){chooseDestination();continue;}
      if(phase==="pointerdown"&&Math.hypot(p.x-a.right,p.y-a.y)<=46){interact();continue;}
      if(phase==="pointerdown"&&moveID===null&&Math.hypot(p.x-a.x,p.y-a.y)<=54){moveID=id;stick(p.x,p.y);continue;}
      if(moveID===id){
        if(phase==="pointermove")stick(p.x,p.y);
        else if(phase!=="pointerdown"){moveID=null;point={x:0,y:0};controls.current={x:0,z:0,stop:true};}
        continue;
      }
      others.push(t);
    }
    host.touch(phase,{changedTouches:others});
  }
  wx.onTouchStart((e:any)=>touch("pointerdown",e));wx.onTouchMove((e:any)=>touch("pointermove",e));
  wx.onTouchEnd((e:any)=>touch("pointerup",e));wx.onTouchCancel((e:any)=>touch("pointercancel",e));
  wx.onHide(()=>{moveID=null;point={x:0,y:0};controls.current={x:0,z:0,stop:true};});
  return ()=>{close();tex.dispose();mat.dispose();surface.geometry.dispose();};
}
