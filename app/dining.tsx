"use client";
import {useEffect,useRef,useState} from "react";
import type {InteriorId} from "./interior-world";
import {seating,type Meal,type Sitting} from "./seating";
import {chime} from "./cinema-sound";

const cocoa:Meal={name:"热可可",cost:7,vendor:0};
const cookie:Meal={name:"姜饼",cost:5,vendor:2};
const soup:Meal={name:"奶油蘑菇浓汤",cost:6};
const restaurant=[{name:"葱油鸡饭",cost:9},{name:"蘑菇青菜饺",cost:7},{name:"圣诞烤鸡",cost:11},soup];
function menu(id:InteriorId,prices:number[]):Meal[]{
 if(id==="restaurant")return restaurant;
 if(id==="lodge")return [{name:"雪山热汤",cost:0},cocoa,cookie];
 if(id==="cinema")return [{name:"烤栗子",cost:5,vendor:11},cocoa,cookie];
 if(id==="bakery")return [{name:"莓果酥饼",cost:5},cookie,cocoa];
 if(id==="cocoa")return [cocoa,cookie,{name:"蜂蜜松饼",cost:prices[12],vendor:12}];
 const specials:Record<string,string>={vintage:"雪夜音乐盒",workshop:"红丝带手作礼盒",toyshop:"红色木火车"};
 return specials[id]?[{name:specials[id],cost:id==="workshop"?4:id==="vintage"?12:8,gift:"🎁"},cocoa,cookie]:[cocoa,cookie];
}

export function useTable(venue:InteriorId|undefined,wallet:number,prices:number[],
  pay:(m:Meal)=>void,consume:(m:Meal)=>void,standCinema:()=>void){
 const [state,set]=useState<Sitting|null>(null);
 const lock=useRef(false);
 const choices=venue?menu(venue,prices):[];
 const busy=state&&["preparing","eating"].includes(state.phase);
 const sit=(index=0)=>{
   if(!venue||!seating(venue)[index]||busy||state?.phase==="served")return;
   set({index,phase:venue==="cinema"?"film":"menu"});
 };
 const stand=()=>{
   if(busy||state?.phase==="served")return;
   if(venue==="cinema")standCinema();
   set(null);
 };
 const order=(meal:Meal)=>{
   if(!meal||lock.current||state?.phase!=="menu"||wallet<meal.cost)return;
   lock.current=true;
   pay(meal);set({...state,meal,phase:"preparing"});
 };
 const next=()=>{
   if(!state)return;
   if(state.phase==="served"&&state.meal){
     if(state.meal.gift){consume(state.meal);set({...state,phase:"finished"});}
     else set({...state,phase:"eating"});
   }else if(state.phase==="finished"||state.phase==="film")set({index:state.index,phase:"menu"});
   else if(state.phase==="menu"&&venue==="cinema")set({index:state.index,phase:"film"});
 };
 const finish=useRef(consume);
 useEffect(()=>{finish.current=consume});
 useEffect(()=>{
   if(!state||state.phase==="menu"||state.phase==="film"){lock.current=false;return}
   if(state.phase==="preparing"){
     const id=setTimeout(()=>{set({...state,phase:"served"});chime()},1750);
     return ()=>clearTimeout(id);
   }
   if(state.phase==="eating"){
     const id=setTimeout(()=>{
       finish.current(state.meal!);
       set({...state,phase:"finished"});
     },2180);
     return ()=>clearTimeout(id);
   }
 },[state]);
 const canStand=!busy&&state?.phase!=="served";
 const seats=venue?seating(venue):[];
 const keys=(key:string)=>{
   if(!state)return false;
   if(key==="q"||key==="escape")stand();
   if(key==="f"||key==="e")next();
   if(/^[1-4]$/.test(key))order(choices[Number(key)-1]);
   return true;
 };
 const panel=state&&venue&&<section className={"dining-ui phase-"+state.phase} aria-label="桌边服务" aria-live="polite">
   <header><strong>{seats[state.index]?.name}</strong><span>{wallet} 金币</span></header>
   {state.phase==="menu"&&<>
     {seats.length>1&&venue!=="cinema"&&<div className="table-select">{seats.map((seat,i)=>
       <button key={i} aria-pressed={i===state.index} onClick={()=>sit(i)}>{seat.name.split(" · ")[0]}</button>)}</div>}
     <div className="dish-list">{choices.map((m,i)=><button key={m.name} disabled={m.cost>wallet} onClick={()=>order(m)}>
       <kbd>{i+1}</kbd><span>{m.name}</span><b>{m.cost===0?"免费":m.cost>wallet?"余额不足":m.cost+" 金币"}</b>
     </button>)}</div>
   </>}
   {state.phase==="menu"&&choices.every(m=>m.cost>wallet)&&<p>金币不足，可以去滑雪或在树下跳舞赚金币。</p>}
   {state.meal&&<p>{state.meal.name} · {state.phase==="preparing"?"正在准备…":state.phase==="eating"?"享用中…":state.phase==="finished"?(state.meal.gift?"已放入背包":"用餐完毕"):"已送到桌边"}</p>}
   <footer>
     {state.phase==="served"&&<button className="primary" onClick={next}><kbd>F</kbd> {state.meal?.gift?"收下商品":"开始享用"}</button>}
     {(state.phase==="finished"||state.phase==="film")&&<button onClick={next}><kbd>F</kbd> {state.phase==="film"?"点小食":"再点一份"}</button>}
     {state.phase==="menu"&&venue==="cinema"&&<button onClick={next}>继续观影</button>}
     {canStand&&<button onClick={stand}><kbd>Q</kbd> 起身</button>}
   </footer>
 </section>;
 return {state,set,sit,keys,panel};
}
