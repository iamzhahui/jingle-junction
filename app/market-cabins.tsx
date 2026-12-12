"use client";

import { useEffect, useRef, useState } from "react";
import { CABINS, CINEMA_SEATS, cabinName, type CabinId, type CinemaStatus, type MarketLanguage } from "../lib/market-cabins";
import type { AvatarId } from "./market-scene";
import MarketCabinAvatar from "./market-cabin-avatar";

type Checkout = (title: string, icon: string, price: number, gift: boolean) => boolean;
type CabinProps = {
  cabin: CabinId; language: MarketLanguage; avatar: AvatarId; room: string; guest: string;
  wallet: number; onClose: () => void; checkout: Checkout;
};
const pictures = {vintage:"vintage",workshop:"postcards",reading:"library",bakery:"bakery",toyshop:"toyshop"} as const;
const tables = [{x:20,y:72},{x:57,y:46},{x:88,y:59}];
const meals = {
  chinese: [
    { id:"scallion-chicken", zh:"葱油鸡饭", en:"Scallion chicken rice", price:9, icon:"🍚" },
    { id:"dumplings", zh:"香菇青菜饺", en:"Mushroom and greens dumplings", price:7, icon:"🥟" },
  ],
  western: [
    { id:"roast-chicken", zh:"圣诞烤鸡", en:"Christmas roast chicken", price:11, icon:"🍗" },
    { id:"mushroom-soup", zh:"奶油蘑菇浓汤", en:"Cream of mushroom soup", price:6, icon:"🥣" },
  ],
};
const keepsakes = [
  { zh:"古铜圣诞铃", en:"Vintage brass bell", price:8, icon:"🔔", tint:"honey" },
  { zh:"雪夜音乐盒", en:"Snowy night music box", price:12, icon:"🎠", tint:"rose" },
  { zh:"手绘玻璃球", en:"Hand-painted snow globe", price:10, icon:"❄", tint:"blue" },
];
const bakeryGoods=[
  {zh:"姜饼礼盒",en:"Gingerbread gift box",price:6,icon:"🍪",tint:"honey"},
  {zh:"莓果酥饼",en:"Berry shortbread",price:5,icon:"🍓",tint:"rose"},
  {zh:"肉桂卷",en:"Cinnamon roll",price:6,icon:"🥨",tint:"honey"},
];
const toyGoods=[
  {zh:"红色木火车",en:"Scarlet wooden train",price:12,icon:"🚂",tint:"rose"},
  {zh:"金色星星灯",en:"Golden star lantern",price:9,icon:"⭐",tint:"honey"},
  {zh:"铃铛摇马",en:"Jingle rocking horse",price:11,icon:"🎠",tint:"blue"},
];
const letters = [
  { zh:"红丝带", en:"Red ribbon", tint:"rose", icon:"🎁" },
  { zh:"松枝绿", en:"Pine green", tint:"pine", icon:"🌲" },
  { zh:"冬夜蓝", en:"Winter blue", tint:"blue", icon:"✦" },
];
const stories = [
  { zh:"守灯的人", en:"The Lamplighter", zhText:"每年冬至，守灯人都会在雪中多点一盏灯。孩子问那盏灯留给谁。她说，给最后一个走回家的人。那晚，最后走到广场的是她。灯下放着一杯热茶，还冒着气。", enText:"On the longest night, the lamplighter always lit one extra lamp. A child asked who it was for. ‘The last one walking home,’ she said. That night she was the last to reach the square. Beneath the lamp stood a cup of tea, still steaming." },
  { zh:"松树下的纸星", en:"The Paper Star", zhText:"小鹿捡到一颗被雪打湿的纸星。它把纸星晾在炉边，又用红线将它挂回松树。第二天，大家给最矮的那根树枝也挂了灯。小鹿终于看清，原来纸星上画的是自己。", enText:"A reindeer found a paper star soaked with snow. He dried it by the stove and tied it back onto a pine with red thread. The next day the neighbors lit the lowest branch as well. At last he could see that the star had a drawing of him on it." },
];

type Meal = (typeof meals)[keyof typeof meals][number];
const diningImage = (table:number,avatar:AvatarId,dish="empty")=>
  `/cabins/dining/table-${table}-${avatar}-${dish}.webp`;

function Restaurant({ zh, avatar, buy }: { zh:boolean; avatar:AvatarId; buy:Checkout }) {
  const [table,setTable]=useState<number | null>(null);
  const [menu,setMenu]=useState<keyof typeof meals | null>(null);
  const [dish,setDish]=useState<Meal | null>(null);
  const [step,setStep]=useState<"seated"|"cooking"|"served"|"eating"|"finished">("seated");
  useEffect(()=>{
    if(step!=="cooking" || !table || !dish) return;
    const next=new Image();
    next.src=diningImage(table,avatar,dish.id);
    const timer=window.setTimeout(()=>setStep("served"),1700);
    return ()=>window.clearTimeout(timer);
  },[avatar,dish,step,table]);

  const served = step==="served" || step==="eating" ? dish : null;
  const picture = table===null ? "/cabins/restaurant.webp" : diningImage(table,avatar,served?.id);
  const pictureDescription = table===null ? "" : zh
    ? `角色坐在餐厅 ${table} 号桌${served?`，桌上摆着${served.zh}`:""}`
    : `Your character at restaurant table ${table}${served?`, with ${served.en} on the table`:""}`;
  return <>
    <div className="cabin-interior restaurant-interior">
      <img src={picture} alt={pictureDescription} width={840} height={560} />
      {table===null && tables.map(({x,y},i)=><button key={i} className="table-pin" style={{left:`${x}%`,top:`${y}%`}}
        onClick={()=>setTable(i+1)} aria-label={zh?`在 ${i+1} 号桌坐下`:`Sit at table ${i+1}`}>{i+1}</button>)}

    </div>
    <div className="cabin-controls"><div className="cabin-interaction">
    {table===null ? <>
      <h3>{zh?"选一张桌子坐下":"Choose a table"}</h3>
      <div className="cabin-choice-row">{[1,2,3].map(number=>
        <button key={number} className="cabin-secondary" onClick={()=>setTable(number)}>{zh?`${number} 号桌`:`Table ${number}`}</button>)}
      </div>
      <p>{zh?"服务员诺艾尔在餐区，露西在出餐台。":"Noel is serving the dining room, and Lucy is at the pass."}</p>
    </> : <>
      <div className="cabin-npc">
        <span className="cabin-staff" data-staff={step==="served"?"lucy":"noel"} aria-hidden="true" />
        <div><strong>{step==="served"?(zh?"服务员露西":"Lucy · Server"):(zh?"服务员诺艾尔":"Noel · Server")}</strong>
          <p role="status">{({
            seated:zh?"欢迎！今晚有中餐和西餐。你想先看看哪份菜单？":"Welcome! Would you like to see the Chinese or Western menu?",
            cooking:zh?"订单已送到厨房，马上为你上菜。":"I’ve sent your order to the kitchen. It won’t be long.",
            served:zh?`你的${dish?.zh}到了，趁热吃。`:`Here’s your ${dish?.en}. Enjoy it while it’s warm.`,
            eating:zh?"请慢用，吃完可以结束用餐。":"Take your time. You can finish whenever you’re ready.",
            finished:zh?"谢谢来吃晚饭，圣诞快乐！":"Thanks for joining us. Merry Christmas!",
          })[step]}</p></div>
      </div>
      {step==="seated" && <>
        <div className="cabin-choice-row">{(["chinese","western"] as const).map(value=>
          <button className="cabin-secondary" key={value} aria-pressed={value===menu} onClick={()=>setMenu(value)}>
            {value==="chinese"?(zh?"中餐":"Chinese"):(zh?"西餐":"Western")}
          </button>)}</div>
        {menu && <div className="cabin-menu">{meals[menu].map(item=>
          <button className="cabin-secondary" key={item.en} onClick={()=>{
            if(buy(zh?item.zh:item.en,item.icon,item.price,false)){setDish(item);setStep("cooking");}
          }}><span aria-hidden="true">{item.icon}</span>{zh?item.zh:item.en}<b>${item.price}</b></button>)}</div>}
      </>}
      {dish && ["served","eating"].includes(step) && <div className="cabin-plate" data-eating={step==="eating"}>
        <span aria-hidden="true">{dish.icon}</span><strong>{zh?dish.zh:dish.en}</strong>
        {step==="served" ? <button className="cabin-primary" onClick={()=>setStep("eating")}>{zh?"开始吃饭":"Start eating"}</button>
          : <button className="cabin-primary" onClick={()=>setStep("finished")}>{zh?"结束用餐":"Finish meal"}</button>}
      </div>}
      {(step==="seated" || step==="finished") && <button className="cabin-text-button" onClick={()=>{setTable(null);setStep("seated");setDish(null);setMenu(null);}}>{zh?"离开餐桌":"Leave table"}</button>}
    </>}
    </div></div>
  </>;
}

function GiftShop({ zh,buy,goods,title }: { zh:boolean;buy:Checkout;goods:typeof keepsakes;title:string }) {
  const [last,setLast]=useState("");
  return <div className="cabin-interaction">
    <h3>{title}</h3>
    <div className="cabin-products">{goods.map(item=><article key={item.en} data-tint={item.tint}>
      <span className="cabin-product-icon" aria-hidden="true">{item.icon}</span>
      <h4>{zh?item.zh:item.en}</h4>
      <button className="cabin-secondary" onClick={()=>{const name=zh?item.zh:item.en;if(buy(name,item.icon,item.price,true))setLast(name);}}>
        {zh?`买下 · ${item.price} 金币`:`Buy · ${item.price} coins`}
      </button>
    </article>)}</div>
    {last && <p role="status">{zh?`${last}已放进礼物背包。`:`${last} is in your gift bag.`}</p>}
  </div>;
}

function Workshop({ zh, buy }: { zh:boolean; buy:Checkout }) {
  const [selected,setSelected]=useState(0);
  const [packed,setPacked]=useState(false);
  const wrap=letters[selected];
  return <div className="cabin-interaction">
    <h3>{zh?"包一份自己的礼物":"Wrap a gift of your own"}</h3>
    <div className="cabin-choice-row">{letters.map((item,i)=>
      <button className="cabin-secondary" aria-pressed={selected===i} onClick={()=>{setSelected(i);setPacked(false);}} key={item.en}>{zh?item.zh:item.en}</button>)}
    </div>
    <div className="cabin-wrap" data-tint={wrap.tint}><span aria-hidden="true">{wrap.icon}</span>
      <button className="cabin-primary" onClick={()=>{if(buy(zh?`${wrap.zh}手作礼盒`:`${wrap.en} gift box`,wrap.icon,4,true))setPacked(true);}}>
        {zh?"包好放进背包 · 4 金币":"Wrap and keep · 4 coins"}
      </button>
    </div>
    {packed && <p role="status">{zh?"礼盒包好了，可以带走或赠送给朋友。":"Your gift is wrapped. Keep it or send it to a friend."}</p>}
  </div>;
}

function Reading({ zh, avatar }: { zh:boolean; avatar:AvatarId }) {
  const [story,setStory]=useState(0);
  const [seated,setSeated]=useState(false);
  return <div className="cabin-interaction">
    <h3>{zh?"在壁炉旁翻一本冬夜故事":"A winter story by the fire"}</h3>
    <div className="cabin-choice-row">{stories.map((item,i)=>
      <button className="cabin-secondary" aria-pressed={story===i} onClick={()=>setStory(i)} key={item.en}>{zh?item.zh:item.en}</button>)}
    </div>
    <div className="cabin-story"><p>{zh?stories[story].zhText:stories[story].enText}</p>{seated && <MarketCabinAvatar avatar={avatar} seated />}</div>
    <button className="cabin-text-button" onClick={()=>setSeated(value=>!value)}>{seated?(zh?"从沙发起身":"Stand up"):(zh?"在沙发坐下":"Sit by the fire")}</button>
  </div>;
}

function Cinema({ zh, room, guest, avatar }: { zh:boolean; room:string; guest:string; avatar:AvatarId }) {
  const [state,setState]=useState<CinemaStatus | null>(null);
  const [working,setWorking]=useState(false);
  const [message,setMessage]=useState<"load"|"taken"|"expired"|"video" | null>(null);
  const [watching,setWatching]=useState(false);
  const path=`/api/cinema?room=${encodeURIComponent(room)}&guest=${encodeURIComponent(guest)}`;
  const seat=useRef<number | null>(null);
  const closed=useRef(false);
  const writing=useRef(false);
  const sequence=useRef(0);
  const release = () => navigator.sendBeacon(path,new Blob([JSON.stringify({action:"leave"})],{ type:"application/json" }));

  useEffect(()=>{
    closed.current=false;
    const controller=new AbortController();
    let pending=false;
    async function refresh() {
      if(pending||writing.current) return;
      pending=true;
      const started=sequence.current;
      try {
        const occupied=seat.current!==null;
        const response=await fetch(path,occupied?{
          method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"heartbeat"}),signal:controller.signal,
        }:{cache:"no-store",signal:controller.signal});
        if(!response.ok&&response.status!==409) throw new Error();
        const last: CinemaStatus=await response.json();
        if(started!==sequence.current||closed.current)return;
        seat.current=last.seat;
        setState(last);
        if(occupied&&last.seat===null){setWatching(false);setMessage("expired");}
        else setMessage(current=>current==="load"?null:current);
      } catch {
        if(!controller.signal.aborted)setMessage("load");
      } finally {pending=false;}
    }
    void refresh();
    const timer=window.setInterval(refresh,6000);
    const leave=()=>{if(seat.current!==null||writing.current)release();};
    window.addEventListener("pagehide",leave);
    return ()=>{closed.current=true;controller.abort();window.clearInterval(timer);window.removeEventListener("pagehide",leave);leave();};
  // The room and visitor stay fixed for this reservation session.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[path]);

  async function change(action:"sit"|"leave", index?:number){
    if(writing.current)return;
    writing.current=true;
    sequence.current++;
    setWorking(true);
    setMessage(null);
    try {
      const response=await fetch(path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,seat:index})});
      if(!response.ok&&response.status!==409)throw new Error();
      const next: CinemaStatus=await response.json();
      if(closed.current){if(next.seat!==null)release();return;}
      seat.current=next.seat;
      setState(next);
      if(response.status===409)setMessage("taken");
      if(action==="leave") setWatching(false);
      else if(next.seat!==null)setWatching(true);
    } catch { if(!closed.current)setMessage("load"); }
    finally {writing.current=false;if(!closed.current)setWorking(false);}
  }

  const seated=state?.seat!==null && state?.seat!==undefined;
  return <>
    <div className="cabin-interior cinema-room"><img src="/cabins/cinema-audience.webp" alt={zh?"四位观众坐在红色座椅上看向银幕":"Four guests sit in red cinema seats facing the screen"} />
    <div className="cinema-screen">
      {seated&&watching ? <video key={state?.seat} aria-label={zh?"雪夜的一盏灯":"A Light in the Snow"} autoPlay muted loop playsInline controls preload="metadata" poster="/cabins/snowlight-poster.webp" src="/cabins/snowlight.mp4" onError={()=>setMessage("video")} />
        : <div className="cinema-title-card"><span>{zh?"原创圣诞动画短片":"ORIGINAL CHRISTMAS SHORT"}</span><strong>{zh?"雪夜的一盏灯":"A Light in the Snow"}</strong></div>}
    </div></div>
    <div className="cabin-controls"><div className="cabin-interaction cinema-interaction">
    {seated ? <div className="cinema-seated"><MarketCabinAvatar avatar={avatar} seated />
      <div><strong>{zh?"已入座":"Seated"} · {String.fromCharCode(65+Math.floor(state!.seat!/4))}{1+state!.seat!%4}</strong>
        <button className="cabin-secondary" disabled={working} onClick={()=>void change("leave")}>{zh?"离座":"Leave seat"}</button></div>
    </div> : <>
      <h3>{state?.occupied.length===CINEMA_SEATS?(zh?"本场已满，请等其他观众离座":"Full house. Please wait for a seat."):(zh?"选一个空位，坐下开始观看":"Pick an available seat to start the film")}</h3>
      <div className="cinema-seats" aria-label={zh?"电影院座位":"Cinema seats"}>
        {Array.from({length:CINEMA_SEATS},(_,i)=>{
          const label=`${String.fromCharCode(65+Math.floor(i/4))}${1+i%4}`;
          const taken=Boolean(state?.occupied.includes(i));
          return <button key={label} type="button" disabled={!state||working||taken} data-taken={taken} onClick={()=>void change("sit",i)}
            aria-label={`${label}${taken?(zh?" 已占用":" occupied"):""}`}>{label}</button>;
        })}
      </div>
      <p role="status">{state?(zh?`${state.occupied.length}/${CINEMA_SEATS} 已占用`:`${state.occupied.length}/${CINEMA_SEATS} occupied`):(zh?"正在查询座位…":"Checking seats…")}</p>
    </>}
    {message && <p className="cabin-error" role="status">{({
      load:zh?"暂时连不上影院，正在重试。":"Could not reach the cinema. Retrying…",
      taken:zh?"这个座位刚被选走了，请换一个。":"That seat was just taken. Choose another.",
      expired:zh?"座位已释放，请重新选座。":"Your seat was released. Please choose again.",
      video:zh?"短片未能播放。":"The film could not be played.",
    })[message]}</p>}
    </div></div>
  </>;
}

export default function MarketCabin({ cabin, language, avatar, room, guest, wallet, onClose, checkout }: CabinProps) {
  const dialog=useRef<HTMLDialogElement>(null);
  const [error,setError]=useState(false);
  const zh=language==="zh";
  const info=CABINS.find(item=>item.id===cabin)!;
  useEffect(()=>{
    const node=dialog.current;
    node?.show();
    node?.querySelector("button")?.focus();
    return ()=>node?.close();
  },[]);
  const buy:Checkout=(title,icon,price,gift)=>{
    const success=checkout(title,icon,price,gift);
    setError(!success);
    return success;
  };
  return <div className="cabin-overlay" onClick={event=>{if(event.target===event.currentTarget)onClose()}}>
    <dialog ref={dialog} className={`market-cabin market-cabin-${cabin}${["vintage","toyshop","workshop","bakery"].includes(cabin)?" live-shop":""}`} aria-labelledby="market-cabin-title"
    onCancel={event=>{event.preventDefault();onClose();}}
    onClick={event=>{if(event.target===event.currentTarget)onClose();}}>
    <div className="cabin-shell">
      <header className="cabin-header">
        <div><span className="cabin-kicker">{info.sign}</span><h2 id="market-cabin-title">{cabinName(cabin,language)}</h2></div>
        <div className="cabin-header-actions"><span aria-label={zh?"钱包":"Wallet"}>{wallet} {zh?"金币":"coins"}</span>
          <button className="cabin-close" aria-label={zh?"返回店内":"Back inside"} onClick={onClose}>×</button></div>
      </header>
      <div className="cabin-body">
        {cabin==="cinema" ? <Cinema zh={zh} avatar={avatar} room={room} guest={guest} />
          : cabin==="restaurant" ? <Restaurant zh={zh} avatar={avatar} buy={buy} /> : <>
        <div className="cabin-interior"><img src={`/cabins/${pictures[cabin]}.webp`} alt="" /></div>
        <div className="cabin-controls">
          {cabin==="vintage" && <GiftShop zh={zh} buy={buy} goods={keepsakes} title={zh?"从旧物架上挑一件圣诞礼物":"Choose a Christmas keepsake"} />}
          {cabin==="bakery" && <GiftShop zh={zh} buy={buy} goods={bakeryGoods} title={zh?"带一份烤炉刚出炉的点心":"Pick something fresh from the oven"} />}
          {cabin==="toyshop" && <GiftShop zh={zh} buy={buy} goods={toyGoods} title={zh?"选一件木玩具或星星灯":"Choose a wooden toy or star lantern"} />}
          {cabin==="workshop" && <Workshop zh={zh} buy={buy} />}
          {cabin==="reading" && <Reading zh={zh} avatar={avatar} />}
        </div></>}
      </div>
      {error && <p className="cabin-error" role="alert">{zh?"余额不够。":"Not enough market coins."}</p>}
    </div>
  </dialog></div>;
}
