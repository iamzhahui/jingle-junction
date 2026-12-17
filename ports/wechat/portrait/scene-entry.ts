import {createMusic} from "./music";
import * as THREE from "three";
import {mountMarketScene,type AvatarId,type MarketActivity,type NearbyTarget,type WheelState} from "../../../app/market-scene";
import {chapters,citizens,meals,stops,type Stop,type Travel} from "../../../app/town";
import {nativeJourney} from "./journey";
import {webPanels} from "./web-panels";
import {avatarEntrance} from "./avatar-entrance";
import {vendors} from "../../../app/street-vendors";
import {diningMenu} from "../../../app/dining-menu";
import {seating,type Meal} from "../../../app/seating";
import {greeting} from "../../../app/street-chat";
import {FOOD_TRAIL,STALL_PRICES} from "../../../lib/market-stalls";
import {stallId} from "../../../app/interior-world";
import {CABINS} from "../../../lib/market-cabins";
import {RIDE_DURATION} from "../../../lib/ferris-wheel";
import type {Portal,InteriorId} from "../../../app/interior-world";
import type {GameInput} from "../../../app/town-keys";

export function start(wx:any,host:any){return avatarEntrance(wx,host,(avatar,name)=>startTown(wx,host,avatar,name));}
export function startTown(wx:any, host:any,avatar:AvatarId="visitor",name="Merry"){
  const music=createMusic(wx);
  const ref=<T,>(current:T)=>({current});
  const activityRef=ref<MarketActivity|null>(null), wheelState=ref<WheelState|null>(null);
  const controls=ref<GameInput>({x:0,z:0});
  const travel=ref<Travel|null>(null);
  const state={nearby:null as NearbyTarget|null,room:null as InteriorId|null};
  const toast=(title:string)=>wx.showToast({title,icon:"none",duration:1500});
  let rev=0,chosen="";
  const ui=webPanels(()=>rev++);
  let saved:any;
  try{saved=wx.getStorageSync("jj-portrait-journey-v1");}catch{}
  const play=nativeJourney(saved,v=>{try{wx.setStorageSync("jj-portrait-journey-v1",v);}catch{}},toast);
  const portraits:Record<string,any>={};
  const pause=()=>{moveID=null;point={x:0,y:0};controls.current={x:0,z:0,stop:true};};
  function portrait(id:string){if(!portraits[id]){const img=host.element("img");img.addEventListener("load",()=>rev++);img.src="/cinema/cast/"+id+".png";portraits[id]=img;}return portraits[id];}
  function go(v:Travel,key:string){ui.close();pause();chosen=key;travel.current=v;}
  function resident(id:number){
    const c=citizens[id],l=play.journey.current,t=chapters[l.step],match=t?.person===id,missing=match&&l.step===4&&!play.bag.includes(2);
    if(!c||ui.open||activityRef.current)return;pause();
    ui.set({title:c.name,subtitle:c.job+" · 好感 "+l.bonds[id],image:portrait(c.look),body:missing?"听说诺拉烤了姜饼？能帮我去姜饼摊带一份过来吗？":match?t.story:c.greeting,
    actions:[{label:missing?"去姜饼摊":match?t.action??"继续":"聊聊近况",run:()=>{if(missing)go({stop:"bakery"},"bakery");else{ui.close();play.talk(id);}}}]});
  }
  function passer(i=0){
   const lines=["晚上好！我每年都来这里看点灯，树顶那颗星最漂亮。","你好呀，我想听听这里有什么有趣的地方。","沿着灯串往前走，雪坡、热苹果酒和礼物小屋都值得慢慢逛。"];
   pause();ui.set({title:i===1?"我":"集市里的访客",body:lines[i],image:portrait("visitor"),actions:[{label:i<2?"听听":"收下祝福 · 赚 2 金币",run:()=>{if(i<2)passer(i+1);else{ui.close();play.rewardTalk();}}}]});
  }
  function snack(i:number){portal.current.snack={id:"wx-"+Date.now(),index:i,name:meals[i]};}
  function food(i:number,asked=false){
   const v=vendors[i];if(!v)return;pause();
   const buy=(pack:boolean)=>{
     if(meals[i]){
      if(!pack&&portal.current.snack){toast("先吃完手上的一份");return;}
      if(!play.food(i,pack))return;
      if(!pack)snack(i);
     }else{if(!play.charge(STALL_PRICES[i]))return;play.gift(v.title);}
     portal.current.sales++;
     if(i>0&&!state.room)portal.current.sale={index:i,serial:(portal.current.sale?.serial??0)+1};
     ui.close();
   };
   ui.set({title:v.title,body:greeting(i,asked,false,v.description),
   actions:[{label:"听听推荐",run:()=>food(i,true)},...(meals[i]?["享用","打包"]:["购买"]).map((label,j)=>({label:label+" · "+STALL_PRICES[i]+" 金币",run:()=>buy(j===1)}))]});
  }
  let timer:ReturnType<typeof setTimeout>|undefined;
  function seat(index:number){
   const room=state.room;
   if(!room||!portal.current.ready||!seating(room)[index]||portal.current.sitting||ui.open)return;
   if(room==="cinema"){toast("微信试玩暂未接入影片");return;}
   pause();portal.current.sitting={index,phase:"menu"};menu();
  }
  function order(meal:Meal){
   const table=portal.current.sitting;if(!table||table.phase!=="menu"||!play.charge(meal.cost))return;
   ui.close();portal.current.sales++;portal.current.sitting={...table,meal,phase:"preparing"};
   timer=setTimeout(()=>{const live=portal.current.sitting;if(live?.phase==="preparing")portal.current.sitting={...live,phase:"served"};},1750);
  }
  function menu(){
   const room=state.room, table=portal.current.sitting;if(!room||!table||table.phase!=="menu")return;
   ui.set({title:seating(room)[table.index].name,subtitle:`${play.wallet} 金币`,actions:[
    ...diningMenu(room,STALL_PRICES).map(m=>({label:m.name+" · "+(m.cost?m.cost+" 金币":"免费"),run:()=>order(m)})),
    {label:"起身",run:()=>{ui.close();portal.current.sitting=null;}}]});
  }
  function tableAction(){
   const t=portal.current.sitting;if(!t)return;if(t.phase==="menu"){menu();return;}
   if(t.phase==="finished"){portal.current.sitting={index:t.index,phase:"menu"};menu();return;}
   if(t.phase!=="served"||!t.meal)return;
   const meal=t.meal;if(meal.gift){play.gift(meal.name);portal.current.sitting={...t,phase:"finished"};return;}
   portal.current.sitting={...t,phase:"eating"};
   timer=setTimeout(()=>{const live=portal.current.sitting;if(live?.phase==="eating"){play.snack(meal.vendor??-1);portal.current.sitting={...live,phase:"finished"};}},2180);
  }
  const portal=ref<Portal>({
    snack:null,finishSnack(){const order=portal.current.snack;portal.current.snack=null;if(order)play.snack(order.index);},speed(){},coasterView:0,
    sitting:null,sit:seat,sales:0,ordering:false,request:null,
    exit:false,service(){if(portal.current.sitting)tableAction();else seat(0)},ready:false,atExit:false,
  });
  function enterRoom(id:InteriorId){
    if(state.room||activityRef.current)return;
    if(id.startsWith("stall")){food(Number(id.slice(5)));return;}
    const name=CABINS.find(c=>c.id===id)?.zh??(id==="cocoa"?"热可可小屋":"雪山木屋");
    state.room=id;
    Object.assign(portal.current,{request:{id,name},sales:0,ordering:false,exit:false,ready:false,atExit:false});
    toast(name);
  }
  function chooseDestination(){
   if(activityRef.current||state.room)return;pause();
   const mark=(label:string,key:string,v:Travel,hint="↗")=>({label,hint:key===chosen?"◆ 已选":hint,run:()=>go(v,key)});
   ui.set({title:"雪松镇导览",body:"选地点直接抵达。靠近摊位可和摊主聊聊、现吃或打包。滑梯需先沿木梯上楼。",
   groups:[
    {title:"广场与游乐",items:(Object.keys(stops) as Stop[]).filter(k=>!["cafe","cinema","cocoa","bakery"].includes(k)).map(k=>mark(stops[k][0],k,{stop:k}))},
    {title:"圣诞美食街 "+play.journey.current.tasted.length+" / "+FOOD_TRAIL.length,items:FOOD_TRAIL.map(i=>mark(i===2?"姜饼摊":i===0?"热可可小屋":meals[i],String(i),{door:stallId(i)},play.journey.current.tasted.includes(i)?"✓":STALL_PRICES[i]+" 金币"))},
    {title:"小屋",items:[...CABINS.map(c=>mark(c.zh,c.id,{door:c.id})),mark("雪松滑雪屋","lodge",{door:"lodge"})]},{title:"街边店铺",items:vendors.flatMap((v,i)=>meals[i]?[]:[mark(v.title,String(i),{door:stallId(i)})])}
   ],actions:[{label:"冬日手记",run:()=>{const c=chapters[play.journey.current.step];ui.set({title:"冬日手记",subtitle:c?.title??"任务完成",body:c?.hint??"恭喜获得雪松纪念章"});}},
   {label:"背包",run:()=>{ui.set({title:"背包",body:[play.bag.length?"选择一份小吃":"",...play.gifts].filter(Boolean).join("、")||"背包还是空的",actions:play.bag.map((i,k)=>({label:meals[i],run:()=>{if(!portal.current.snack){const v=play.unpack(k);if(v!==undefined)snack(v);ui.close();}}}))});}}]});
  }
  function label(){
    const a=activityRef.current,n=state.nearby;if(state.room){const t=portal.current.sitting;return t?.phase==="served"?"开始享用":t?.phase==="preparing"?"备餐中":t?.phase==="eating"?"用餐中":t?"点餐":portal.current.atExit?"返回广场":"入座点餐";}if(a)return a==="rest"?"起身":["carousel","wheel","coaster","slide"].includes(a)?"切换视角":"";
    if(!n)return "";if(n.kind==="cabin")return n.cabin.startsWith("stall")?"逛摊位":"进小屋";
    return {carousel:"坐旋转木马",wheel:"坐摩天轮",coaster:"坐过山车",ski:"开始滑雪",slide:"坐雪人滑梯",stairs:"",bench:"坐下休息",npc:"打个招呼",resident:"对话",vendor:"逛摊位",tree:"跳支舞",board:"看留言"}[n.kind];
  }
  function interact(){
    if(ui.open)return;
    if(activityRef.current){if(activityRef.current==="rest")activityRef.current=null;else if(activityRef.current==="coaster")portal.current.coasterView=(portal.current.coasterView+1)%3;else host.dispatch("jj-ride-camera",{});return;}
    if(state.room){if(portal.current.sitting)tableAction();else if(portal.current.atExit)portal.current.exit=true;else seat(0);return;}
    const n=state.nearby;
    if(!n){toast("靠近店门或设施再互动");return;}
    if(n.kind==="resident"){resident(n.index??0);return;}if(n.kind==="npc"){passer();return;}
    if(n.kind==="vendor"){food(n.index??0);return;}
    if(n.kind==="tree"||n.kind==="bench"){activityRef.current=n.kind==="tree"?"dance":"rest";return;}
    if(n.kind==="board"){toast("微信试玩暂未连接共享留言");return;}
    if(n.kind==="cabin"){enterRoom(n.cabin);return;}
    if(n.kind==="wheel"){
      const now=Date.now();
      wheelState.current={clockOffset:0,status:{occupied:[0],epoch:now,movingUntil:now+RIDE_DURATION,serverNow:now,ride:{seat:0,startedAt:now,endsAt:now+RIDE_DURATION}}};
      activityRef.current="wheel";return;
    }
    if(["carousel","coaster","ski","slide","rest"].includes(n.kind)){
      if(n.kind==="carousel"&&!play.boardCarousel())return;
      pause();activityRef.current=n.kind as MarketActivity;return;
    }
    toast("当前为离线场景预览");
  }
  const close=mountMarketScene(host.mount,{
    avatar,name,controls,players:ref(new Map()),enterRoom,portal,
    onRoom(s){if(s==="out"){state.room=null;portal.current.sitting=null;clearTimeout(timer);}},onBoard(){toast("离线预览暂不提供留言");},
    indoor:ref(false),onNearby:n=>{state.nearby=n;},activityRef,wheelState,
    onWheelFinish(){activityRef.current=null;wheelState.current=null;play.finish("wheel");},
    onActivityFinish(kind){activityRef.current=null;play.finish(kind);},onPosition(){},giftMotion:ref(null),journey:play.journey,
    travel,meet:resident,collect:play.collect,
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
    const title=n?.kind==="resident"?citizens[n.index??0]?.name:null;
    const action=label(),key=[a.w,a.h,title,action,rev,point.x.toFixed(1),point.y.toFixed(1),activityRef.current||""].join("/");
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
        if(state.room){circle(a.x,a.menuY,22,"rgba(15,23,45,.66)","#ffe6ba");ctx.fillStyle="#fff4dd";ctx.font="bold 14px sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(portal.current.sitting?"起身":"离开",a.x,a.menuY);}
        else{
          circle(a.x,a.menuY,22,"rgba(15,23,45,.66)","#ffe6ba");
          const x=a.x,y=a.menuY;ctx.strokeStyle="#ffe6ba";ctx.lineWidth=1.6;ctx.beginPath();
          [[-11,-7],[-4,-10],[4,-6],[11,-9],[11,7],[4,10],[-4,6],[-11,9]].forEach(([u,v],i)=>i?ctx.lineTo(x+u,y+v):ctx.moveTo(x+u,y+v));ctx.closePath();
          ctx.moveTo(x-4,y-10);ctx.lineTo(x-4,y+6);ctx.moveTo(x+4,y-6);ctx.lineTo(x+4,y+10);ctx.stroke();
        }
        ctx.fillStyle="#fff4dd";ctx.font="bold 14px sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";
        if(title)ctx.fillText(title,a.right-12,a.y-32);
        if(n?.kind==="stairs")ctx.fillText("摇杆向前上楼 · 到顶后滑下",a.w/2,a.y-65);
      }
      if(action){
        const x=a.right-66,y=a.y-23,w=112,h=46;
        ctx.beginPath();ctx.moveTo(x+11,y);ctx.arcTo(x+w,y,x+w,y+h,11);ctx.arcTo(x+w,y+h,x,y+h,11);ctx.arcTo(x,y+h,x,y,11);ctx.arcTo(x,y,x+w,y,11);ctx.closePath();
        ctx.fillStyle="#e8bd79";ctx.fill();ctx.fillStyle="#29313a";ctx.font="bold 14px sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(action,x+w/2,a.y,w-12);
      }
      if(ui.open)ui.paint(ctx,a.w,a.h,a.menuY+12,Math.min(a.h,a.y+48));
      tex.needsUpdate=true;
    }
    const auto=renderer.autoClear;renderer.autoClear=false;renderer.clearDepth();renderer.render(overlay,lens);renderer.autoClear=auto;host.onFrame?.();
  }
  function stick(x:number,y:number){const a=layout(), dx=x-a.x, dy=y-a.y, n=Math.max(34,Math.hypot(dx,dy));point={x:dx/n,y:dy/n};controls.current={x:point.x,z:point.y};}
  function touch(phase:string,e:any){
    if(phase==="pointerdown")music.firstTouch();
    const a=layout(), others:any[]=[];
    for(const t of e.changedTouches){
      const id=t.identifier??0,p=local(t);
      if(ui.touch(phase,p.x,p.y))continue;
      if(phase==="pointerdown"&&!activityRef.current&&Math.hypot(p.x-a.x,p.y-a.menuY)<=29){
        if(!state.room)chooseDestination();else if(!portal.current.sitting)portal.current.exit=true;
        else if(["menu","finished"].includes(portal.current.sitting.phase))portal.current.sitting=null;
        else toast("先享用这一份");continue;
      }
      if(phase==="pointerdown"&&label()&&p.x>=a.right-66&&p.x<=a.right+46&&Math.abs(p.y-a.y)<=27){interact();continue;}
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
  music.sceneReady(); // Synchronous within the explicit avatar confirmation tap.
  return ()=>{music.dispose();clearTimeout(timer);close();tex.dispose();mat.dispose();surface.geometry.dispose();};
}
