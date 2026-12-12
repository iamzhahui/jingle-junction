"use client";

import {useTable} from "./dining";
import {greeting} from "./street-chat";
import TicketTools from "./ticket-tools";
import {Music2, Volume2, Minus, Plus, UserRound, UsersRound} from "lucide-react";

import { MARKET_SPAWN } from "./market-landmarks";import { Realtime } from "ably";
import { crowd,stars,traits,chapters,citizens,fresh,meals,outfits,stops,type Journey,type Stop,type Travel } from "./town";
import {ensureSound,carouselTune,chime,setMusic} from "./cinema-sound";
import { KeyGuide, useTownKeyboard, type GameInput } from "./town-keys";
import {serviceNames,stallId,isStall,vendorFor,type Portal,type Visit,type InteriorId} from "./interior-world";
import MarketEntrance from "./market-entrance";
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import type { AvatarId, GiftMotion, MarketActivity, NearbyTarget, PlayerState, WheelState } from "./market-scene";
const TailorPreview=lazy(()=>import("./tailor-preview"));
const MarketScene = lazy(()=>import("./market-scene"));
import { EXTRA_STALLS,FOOD_TRAIL,STALL_PRICES as prices,type SnackOrder } from "../lib/market-stalls";
import { CABINS,cabinName, type CabinId } from "../lib/market-cabins";
const MarketCabin = lazy(()=>import("./market-cabins"));
const MarketNoteBoard = lazy(()=>import("./market-note-board"));
import { CABIN_COUNT, type WheelStatus } from "../lib/ferris-wheel";

const avatarChoices: { id: AvatarId; title: string; subtitle: string }[] = [
  { id: "santa", title: "Santa", subtitle: "圣诞老人" },
  { id: "elf", title: "Elf", subtitle: "圣诞精灵" },
  { id: "reindeer", title: "Reindeer", subtitle: "驯鹿伙伴" },
  { id: "snowman", title: "Snowman", subtitle: "雪人朋友" },
  { id: "gingerbread", title: "Gingerbread", subtitle: "姜饼人" },
  { id: "visitor", title: "Visitor", subtitle: "冬日游客" },
];

const vendors = [
  { title: "热可可与苹果酒", icon: "☕", description: "刚煮好的可可、肉桂苹果酒和烤棉花糖。摊主说，杯子拿在手里，冬夜就没那么冷了。" },
  { title: "手作礼物小屋", icon: "🎁", description: "木雕小动物、手织玩偶和包装精致的小礼物。每一件都像是专门为某个人准备的。" },
  { title: "糖果与姜饼屋", icon: "🍪", description: "姜饼人、拐杖糖和刚出炉的肉桂卷。门口那串饼干装饰，闻起来真的有香草味。" },
  { title: "冬日毛线铺", icon: "🧤", description: "厚厚的格纹围巾、针织帽和手套。摊主正在给一条红围巾织上最后一颗小星星。" },
  { title: "圣诞装饰店", icon: "🔔", description: "玻璃彩球、木头星星和会轻轻响的银铃。挑一件挂在树上，让它成为今晚的纪念。" },
  { title: "烤椒盐卷饼", icon: "🥨", description: "金黄的大椒盐卷饼、烤坚果和热汤。香气从摊棚里飘出来，把人一路引到这里。" },
  { title: "木玩具工坊", icon: "🧸", description: "木马、发条小火车和手工玩偶摆满了柜台。" },
  { title: "糖苹果小屋", icon: "🍎", description: "红糖衣苹果在灯下闪闪发亮，旁边还有肉桂糖和烤棉花糖。" },
  { title: "冬夜故事书店", icon: "📚", description: "翻开一本关于雪国和驯鹿的故事，壁炉边的椅子正等着你。" },
  { title: "香氛蜡烛铺", icon: "🕯️", description: "松针、橙皮和香草味的蜡烛把整条街都染上节日香气。" },
  { title: "雪花玻璃球", icon: "❄️", description: "轻轻摇晃玻璃球，一座小小的冬日城市就开始下雪。" },
  { title: "热栗子与坚果", icon: "🌰", description: "纸袋里装着刚烤好的栗子，暖暖的，适合边走边吃。" },
  ...EXTRA_STALLS,
];


type Gift = { id: string; title: string; icon: string };
const greetings = [
  "晚上好！我每年都来这里看点灯，树顶那颗星最漂亮。",
  "你好呀。美国很多圣诞集市会卖热苹果酒和姜饼，闻着味道就能找到摊位。",
  "你听见铃声了吗？沿着小路走，雪人滑梯就在前面。",
  "我正挑礼物呢。给朋友送一件，比自己收礼物还开心。",
  "圣诞树上的灯一亮，这里就像一个会发光的小镇。",
  "去滑雪场试试吧！慢慢转弯，别撞到松树。",
];
const greetingsEn = ["Good evening! I come for the lights each year. The star on the tree is my favorite.","Many American Christmas markets serve warm cider and gingerbread. Follow the smell.","Hear the bells? The snowman slide is just down the lane.","I'm choosing a gift. Giving one to a friend feels even better than receiving one.","When the tree lights up, the whole village seems to glow.","Try the ski hill! Take your turns gently and watch for the pines."];
type SocialEvent={id:string;from:string;name:string;kind:string;text?:string;item?:Gift;activity?:"ski"|"slide"|"wheel";startsAt?:number};
function roomTitle(id:InteriorId){
 const vendor=vendorFor(id);
 return vendor!==null?(vendor===0?"热可可小屋":vendors[vendor].title):id==="lodge"?"雪松滑雪屋":cabinName(id as CabinId,"zh");
}
function portraitStyle(id:string) {
  return {backgroundImage:"url(/cinema/cast/"+id+".png)",backgroundSize:"contain",backgroundPosition:"bottom center"};
}

const nicknames = ["Merry", "Noel", "Juniper", "Peppermint", "Cocoa", "Jingle", "Snowbell", "Pinecone"];
const vendorEnglish = ["Hot Cocoa & Cider","Handmade Gifts","Gingerbread Bakery","Winter Knits","Christmas Ornaments","Pretzels & Roasts","Toy Workshop","Candy Apples","Winter Storybooks","Pine Candles","Snow Globes","Roasted Chestnuts",...EXTRA_STALLS.map(stall=>stall.en)];
const descriptionEnglish = ["Fresh cocoa, cinnamon cider, and toasted marshmallows warm a winter walk.","Carved animals, knitted toys, and thoughtful little gifts, wrapped by hand.","Gingerbread people, candy canes, and cinnamon rolls fresh from the oven.","Plaid scarves, knitted caps, and mittens with tiny stitched stars.","Glass baubles, wooden stars, and silver bells for a tree keepsake.","Golden pretzels, roasted nuts, and steaming soup from the cabin.","Wooden horses, wind-up trains, and handmade toys fill the counter.","Candy-coated apples glow beneath the lanterns.","Stories of snowy kingdoms and reindeer await by the fireplace.","Pine, orange peel, and vanilla candles scent the winter lane.","Shake the globe and watch a tiny winter town fill with snow.","Warm paper bags of roasted chestnuts, perfect for a stroll.",...EXTRA_STALLS.map(stall=>stall.enDescription)];
const translations = {
  zh: { language:"EN", title:"圣诞树下的主广场", subtitle:"圣诞美食街 · 冰峰飞车 · 冬夜音乐", move:"WASD 移动 · 方向键看四周 · F 互动", wallet:"打开钱包和礼物背包", greet:"打个招呼", vendor:"看看摊位", tree:"在树下跳支舞", ski:"开始滑雪 · 赚 5 金币", slide:"滑下去 · 赚 3 金币", conversation:"集市里的偶遇", next:"听听", buy:"购买一份", seller:"摊主 · 欢迎来到我的小屋", close:"结束对话", npc:"集市里的访客", dance:"跳一支舞", skiName:"雪松滑雪坡", slideName:"雪人滑梯", statusOnline:"位访客", statusConnecting:"正在找朋友…", statusFull:"房间已满", statusSolo:"单人漫游", offline:"实时房间暂不可用 · 你仍可以先逛一圈" },
  en: { language:"中文", title:"The square beneath the tree", subtitle:"Food lane · alpine coaster · winter music", move:"WASD to move · arrows to look · F to interact", wallet:"Open wallet and gift bag", greet:"Say hello", vendor:"Visit stall", tree:"Dance beneath the tree", ski:"Ski · earn $5", slide:"Take a ride · earn $3", conversation:"A market encounter", next:"Listen", buy:"Buy one", seller:"STALLKEEPER · WELCOME IN", close:"End conversation", npc:"Market visitor", dance:"Dance", skiName:"Cedar Ski Hill", slideName:"Snowman Slide", statusOnline:"visitors here", statusConnecting:"Finding friends…", statusFull:"Room is full", statusSolo:"Solo stroll", offline:"Live room unavailable · enjoy a solo stroll" }
};

function safeNickname(value: string) {
  return value.replace(/[\u0000-\u001f\u007f<>]/g, "").trim().slice(0, 12);
}

function makeGuestId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `guest-${Math.random().toString(36).slice(2)}`;
}

export default function MarketExperience() {
  const [chatOpen,setChatOpen]=useState(false);
  const [chatText,setChatText]=useState("");
  const [messages,setMessages]=useState<{id:string;name:string;text:string}[]>([]);
  const [invitations,setInvitations]=useState<SocialEvent[]>([]);
  const [peers,setPeers]=useState<PlayerState[]>([]);
  const [socialBusy,setSocialBusy]=useState(false);
  const [queueNotice,setQueueNotice]=useState("");
  const seenEvents=useRef(new Set<string>());
  const ackEvents=useRef<string[]>([]);
  const giftTransfers=useRef(new Map<string,string>());
  const launchTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const socialReceive=useRef<(events:SocialEvent[])=>void>(()=>{});
  const [cabin, setCabin] = useState<CabinId | null>(null);
  const [boardOpen, setBoardOpen] = useState(false);
  const indoor = useRef(false);
  const portal=useRef<Portal>({snack:null,finishSnack:()=>{},speed:()=>{},coasterView:0,sitting:null,sit:()=>{},sales:0,ordering:false,request:null,exit:false,service:()=>{},ready:false,atExit:false});
  const [tour,setTour]=useState<Visit|null>(null);
  const [exitHint,setExitHint]=useState(false);
  const [arriving,setArriving]=useState(false);
  const onRoom=useCallback((state:"inside"|"door"|"out")=>{
    setArriving(false);
    setExitHint(state==="door");
    if(state==="out")setTour(null);
  },[]);
  const leaveRoom=()=>{portal.current.exit=true};
  const [cabinGuest,setCabinGuest]=useState("");
  const [cinemaGuest,setCinemaGuest]=useState("");
  const [avatar, setAvatar] = useState<AvatarId>("visitor");
  const [language,setLanguage]=useState<"zh"|"en">("zh");
  useEffect(() => { document.documentElement.lang = language === "zh" ? "zh-CN" : "en"; }, [language]);
  const t=translations[language];
  const [nickname, setNickname] = useState("Merry");
  const [guestName, setGuestName] = useState("");
  const [joined, setJoined] = useState(false);
  const [room, setRoom] = useState("main-square");
  const [asked,setAsked]=useState(false);
  const [vendorIndex, setVendorIndex] = useState<number | null>(null);
  const [toast, setToast] = useState("");
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [connection, setConnection] = useState<"idle" | "connecting" | "online" | "offline" | "full">("idle");
  const [onlineCount, setOnlineCount] = useState(0);
  const [narrow, setNarrow] = useState(false);
  const actionRef=useRef<HTMLButtonElement>(null);
  const chatInput=useRef<HTMLInputElement>(null);
  const moveRef = useRef<GameInput>({ x: 0, z: 0 });
  const playerRef = useRef<PlayerState>({ id: "self", name: "", avatar: "visitor", x: 0.2, z: 3.3, facing: 0 });
  const playersRef = useRef<Map<string, PlayerState>>(new Map());
  const positionRef = useRef({ ...MARKET_SPAWN, y: 0, facing: 0 });
  const [snack,setSnack]=useState<SnackOrder|null>(null);
  const [speed,setSpeed]=useState(0);
  const [coasterView,setCoasterView]=useState(0);
  const [wallet, setWallet] = useState(50);
  const [gifts, setGifts] = useState<Gift[]>([]);
  const [bagOpen, setBagOpen] = useState(false);
  const [nearby, setNearby] = useState<NearbyTarget | null>(null);
  const [dialogue, setDialogue] = useState<string|null>(null);
  const [dialogueStep, setDialogueStep] = useState(0);
  const [activity, setActivity] = useState<MarketActivity | null>(null);
  const [wheelOccupancy, setWheelOccupancy] = useState<number | null>(null);
  const [boarding, setBoarding] = useState(false);
  const activityRef = useRef<MarketActivity | null>(null);
  const boardingRef = useRef(false);
  const wheelRider = useRef("");
  const wheelState = useRef<WheelState | null>(null);
  const earnedAtRef = useRef<Record<string,number>>({});
  const [life,setLife]=useState<Journey>(fresh);
  const [photo,setPhoto]=useState(false);
  const [loaded,setLoaded]=useState(false);
  const [panel,setPanel]=useState<"map"|"wardrobe"|"story"|"keys"|null>(null);
  const [person,see]=useState<number|null>(null);
  const travel=useRef<Travel|null>(null);
  const journey=useRef<Journey>(fresh);
  const chapter=chapters[life.step];
  const level=1+Math.floor(life.xp/50);
  const [warm,setWarm]=useState(0);
  useEffect(()=>{
    journey.current=life;
    const sync=()=>setWarm(Math.max(0,Math.ceil((life.warmUntil-Date.now())/1000)));
    sync();const timer=setInterval(sync,1000);return()=>clearInterval(timer);
  },[life]);
  const missingCookie=life.step===4&&!gifts.some(g=>g.title===vendors[2].title);
  const destination=missingCookie?"bakery":chapter?.where;
  const enterRoom=useCallback((id:InteriorId)=>{
    if(indoor.current||portal.current.request||activityRef.current||boardingRef.current||launchTimer.current)return;
    if(isStall(id)){
      const seller=vendorFor(id);
      setAsked(false);setVendorIndex(seller);setPhoto(false);
      setPanel(null);see(null);setChatOpen(false);setDialogue(null);
      moveRef.current={x:0,z:0,stop:true};
      return;
    }
    const next={id,name:roomTitle(id)};
    Object.assign(portal.current,{request:next,sales:0,ordering:false,exit:false,ready:false,atExit:false});
    setTour(next);setArriving(true);setPhoto(false);setNearby(null);
    setPanel(null);see(null);setChatOpen(false);setVendorIndex(null);setDialogue(null);
    moveRef.current={x:0,z:0,stop:true};
  },[]);

  const approach=(door:InteriorId)=>{
    if(tour)leaveRoom();
    travel.current={door};setPanel(null);setNearby(null);setPhoto(false);
  };
  const visit=(stop:Stop)=>{
    if(activityRef.current||boardingRef.current||indoor.current||launchTimer.current)return;
    if(tour)leaveRoom();
    travel.current={stop};setPanel(null);see(null);setNearby(null);
    setDialogue(null);setVendorIndex(null);setChatOpen(false);setBagOpen(false);
  };
  const giftMotion=useRef<GiftMotion|null>(null);
  const [transport,setTransport]=useState<"checking"|"ably"|"http">("checking");
  const channelRef = useRef<ReturnType<Realtime["channels"]["get"]>|null>(null);

  const toastTimer=useRef<number|undefined>(undefined);
  const showToast = useCallback((message: string) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);toastTimer.current=window.setTimeout(() => setToast(""), 2350);
  }, []);

  const earn = useCallback((key:string, amount:number) => {
    if(Date.now()-(earnedAtRef.current[key]??0)<60000){showToast(language==="zh"?"这项活动休息一会儿，还可以去逛别处。":"Take a short break from this activity and explore elsewhere.");return;}
    earnedAtRef.current[key]=Date.now();
    if(avatar==="snowman"&&(key==="ski"||key==="slide"))amount*=2;
    setWallet((value)=>value+amount);
    showToast(language==="zh"?`完成活动，赚到了 ${amount} 金币！`:`Activity complete. You earned $${amount}!`);
  },[showToast,language,avatar]);
  const advance=useCallback((step:number)=>{
    const task=chapters[step];
    if(!task||journey.current.step!==step)return;
    chime();journey.current={...journey.current,step:step+1};
    setLife(l=>({...l,step:step+1,xp:l.xp+25,bonds:l.bonds.map((n,i)=>n+Number(i===task.person))}));
    const pay=task.pay+(avatar==="santa"?2:0);setWallet(w=>w+pay);
    showToast((step===6?"星光游乐园亮灯了！":task.title+" · 完成")+" +25 XP"+(pay?"  +"+pay+" 金币":""));
  },[showToast,avatar]);
  const creditSnack=(key:number|undefined,name:string)=>{
    const tasted=key===undefined||!meals[key]||life.tasted.includes(key)?life.tasted:[...life.tasted,key];
    const bonus=tasted.length!==life.tasted.length&&tasted.length%3===0?12:0;
    if(bonus){setWallet(w=>w+bonus);chime()}
    setLife(l=>({...l,tasted,xp:l.xp+5,snacks:l.snacks+1,warmUntil:Date.now()+(avatar==="gingerbread"?180000:90000)}));
    if(key===0&&life.step===1)advance(1);
    else showToast(bonus?`美食手册 · 已尝 ${tasted.length} 种，奖励 12 金币`:`${name} · 暖身 ${avatar==="gingerbread"?180:90} 秒  +5 XP`);
  };
  const eat=(key:number,item?:Gift)=>{
    if(!meals[key]||portal.current.snack){showToast("先吃完手上的这一份吧");return}
    if(activityRef.current){showToast("下车后再享用吧");return}
    if(item){
      if(giftTransfers.current.has(item.id))return;
      setGifts(gs=>gs.filter(g=>g.id!==item.id));
    }
    const inHand={id:makeGuestId(),index:key,name:meals[key]};
    portal.current.snack=inHand;
    setSnack(inHand);
    moveRef.current={x:0,z:0,stop:true};
    setBagOpen(false);
  };
  const talk=(id:number)=>{
    if(chapter?.person!==id){
      setLife(l=>({...l,bonds:l.bonds.map((b,i)=>i===id?Math.max(b,1):b)}));
      earn("talk",2);
    } else {
      if(life.step===4){
        const cookie=gifts.find(g=>g.title===vendors[2].title&&!giftTransfers.current.has(g.id));
        if(!cookie){showToast("先到姜饼摊买一份姜饼");return}
        setGifts(gs=>gs.filter(g=>g.id!==cookie.id));
      }
      if(life.step===6){
        if(wallet<12){showToast("需要 12 金币，滑雪或跳舞可以赚钱");return}
        setWallet(w=>w-12);
      }
      advance(life.step);
    }
    see(null);
  };
  const cost=(i:number)=>Math.max(0,outfits[i].price-(avatar==="elf"?3:0));
  const changeCape=(i:number)=>{
    const outfit=outfits[i],owned=life.owned.includes(i);
    if((i===4&&!owned)||level<outfit.level||(!owned&&wallet<cost(i)))return;
    if(!owned)setWallet(w=>w-cost(i));
    setLife(l=>({...l,cape:i,owned:owned?l.owned:[...l.owned,i]}));
    setPanel(null);showToast("已换上"+outfit.name);
  };

  const onCabin = useCallback((id: CabinId) => {
    setPhoto(false);
    if(activityRef.current || indoor.current) return;
    setCinemaGuest(makeGuestId());
    indoor.current=true;
    moveRef.current={x:0,z:0};
    setBoardOpen(false);
    setChatOpen(false);
    setVendorIndex(null);
    setDialogue(null);
    setCabin(id);
  }, []);
  const closeCabin = useCallback(() => {
    indoor.current=false;
    setCabin(null);
  }, []);
  const onBoard = useCallback(() => {
    setPhoto(false);
    if(activityRef.current || indoor.current) return;
    setCabinGuest(id=>id||makeGuestId());
    setChatOpen(false);
    setBoardOpen(true);
  }, []);
  const checkoutCabin = (title:string,icon:string,price:number,gift:boolean) => {
    if(wallet < price) return false;
    portal.current.sales++;
    setWallet(value=>value-price);
    if(!gift && price>0)setLife(l=>({...l,snacks:l.snacks+1,xp:l.xp+5,warmUntil:Date.now()+(avatar==="gingerbread"?180000:90000)}));
    if(gift)setGifts(items=>[...items,{id:makeGuestId(),title,icon}]);
    return true;
  };
  const collect=useCallback((i:number)=>{
    if(journey.current.found.includes(i))return;
    const total=journey.current.found.length+1;
    const done=total===stars.length;
    setLife(l=>({...l,found:[...l.found,i],xp:l.xp+8,owned:done?[...l.owned,4]:l.owned}));
    setWallet(w=>w+4);
    chime();
    showToast(done?"集齐星星！雪松金羽披风已放进衣橱":"拾到星星 "+total+" / "+stars.length+"　·　+4 金币　+8 XP");
  },[showToast]);
  const meet=useCallback((id:number)=>{setPhoto(false);see(id)},[]);
  const onNearby = useCallback((target: NearbyTarget | null) => setNearby(target), []);
  const onPosition = useCallback((x: number, y: number, z: number, facing: number) => {
    Object.assign(positionRef.current, { x, y, z, facing,pose:activityRef.current??"walk" });
  }, []);
  const acceptWheelStatus = useCallback((status: WheelStatus, clockOffset: number) => {
    if (status.serverNow < (wheelState.current?.status.serverNow ?? 0)) return;
    wheelState.current = { status, clockOffset };
    setWheelOccupancy(status.occupied.length);
  }, []);

  const requestWheel = useCallback(async (signal: AbortSignal, method: "GET" | "POST") => {
    const query = new URLSearchParams({ room, rider: wheelRider.current });
    const sent = Date.now();
    const result = await fetch(`/api/ferris-wheel?${query}`, { method, signal, cache: "no-store" });
    if (!result.ok && result.status !== 409) throw new Error("Wheel unavailable");
    const status: WheelStatus = await result.json();
    const clockOffset = status.serverNow - (sent + Date.now()) / 2;
    if (!signal.aborted) acceptWheelStatus(status, clockOffset);
    return status;
  }, [room, acceptWheelStatus]);

  const wheelRequests = useRef<AbortController | null>(null);
  useEffect(() => {
    if (!joined) return;
    const controller = new AbortController();
    wheelRequests.current = controller;
    let pending = false;
    const refresh = async () => {
      if (pending || boardingRef.current) return;
      pending = true;
      try { await requestWheel(controller.signal, "GET"); }
      catch { if (!controller.signal.aborted) setWheelOccupancy(null); }
      finally { pending = false; }
    };
    void refresh();
    const timer = window.setInterval(refresh, 1500);
    return () => {
      controller.abort();
      wheelRequests.current = null;
      window.clearInterval(timer);
    };
  }, [joined, requestWheel]);
  useEffect(() => {
    const restore=()=>{
    const saved = window.localStorage.getItem("jj-market-profile");
    setLoaded(true);
    if(saved) try {
      const profile = JSON.parse(saved) as {snack?:SnackOrder;wallet?:number;gifts?:Gift[];life?:Journey;nickname?:string;avatar?:AvatarId};
      if(profile.snack&&meals[profile.snack.index]===profile.snack.name)setSnack(profile.snack);
      if(profile.life)setLife({...fresh,...profile.life});
      if(profile.nickname)setNickname(profile.nickname);
      if(profile.avatar)setAvatar(profile.avatar);
      if(Number.isFinite(profile.wallet)) setWallet(Math.max(0,profile.wallet!));
      if(Array.isArray(profile.gifts)) setGifts(profile.gifts.slice(0,100));
    } catch {}
    };
    const timer=requestAnimationFrame(restore);return()=>cancelAnimationFrame(timer);
  }, []);
  useEffect(() => {
    if(loaded)window.localStorage.setItem("jj-market-profile",JSON.stringify({snack,wallet,gifts,life,nickname,avatar}));
  },[loaded,wallet,gifts,life,nickname,avatar,snack]);

  useEffect(() => {
    const mq=window.matchMedia("(max-width: 760px)");
    const sync=()=>setNarrow(mq.matches);
    mq.addEventListener("change",sync);
    const frame=requestAnimationFrame(()=>{
    sync();
    const params = new URLSearchParams(window.location.search);
    const requestedRoom = params.get("room") ?? "main-square";
    if (requestedRoom === "main-square" || /^market-(0[1-9]|[12][0-9]|3[0-2])$/.test(requestedRoom)) setRoom(requestedRoom);
    });return()=>{cancelAnimationFrame(frame);mq.removeEventListener("change",sync)};
  }, []);

  useEffect(()=>{
    if(!joined)return;
    let cancelled=false; const id=makeGuestId(); playerRef.current.id=id;
    if(process.env.NODE_ENV==="development")queueMicrotask(()=>{if(!cancelled)setTransport("http")});
    else fetch(`/api/ably-token?room=${encodeURIComponent(room)}&clientId=${id}`).then(r=>{if(!cancelled)setTransport(r.ok?"ably":"http");}).catch(()=>{if(!cancelled)setTransport("http");});
    return()=>{cancelled=true;setTransport("checking");};
  },[joined,room]);
  useEffect(()=>{
    if(!joined||transport==="checking")return;
    const seen=seenEvents.current;
    const controller=new AbortController(); let timer:ReturnType<typeof setTimeout>;
    const sync=async()=>{try{
      const response=await fetch("/api/market-room",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({room,id:playerRef.current.id,name:guestName,avatar,...positionRef.current,ack:ackEvents.current.slice(-40)}),signal:controller.signal});
      if(!response.ok)throw new Error("Room unavailable");
      const data=await response.json() as {players:PlayerState[];events:SocialEvent[]};
      socialReceive.current(data.events??[]);
      const visitors=data.players.filter(p=>p.id!==playerRef.current.id);
      setPeers(previous=>previous.length===visitors.length && previous.every((peer,i)=>
        peer.id===visitors[i].id && peer.name===visitors[i].name
      ) ? previous : visitors);
      playersRef.current=new Map(visitors.map(p=>[p.id,p]));setOnlineCount(data.players.length);setConnection("online");
    }catch{if(!controller.signal.aborted)setConnection("offline");}
    if(!controller.signal.aborted)timer=setTimeout(sync,650);};void sync();
    const leave=()=>navigator.sendBeacon("/api/market-room",new Blob([JSON.stringify({room,id:playerRef.current.id,name:guestName,avatar,...positionRef.current,leave:true})],{type:"application/json"}));
    const gate=portal.current;
    window.addEventListener("pagehide",leave);
    return()=>{leave();window.removeEventListener("pagehide",leave);controller.abort();clearTimeout(timer);playersRef.current.clear();setPeers([]);setMessages([]);setInvitations([]);seen.clear();ackEvents.current=[];if(launchTimer.current)clearTimeout(launchTimer.current);launchTimer.current=null;gate.slideQueued=false;setQueueNotice("");};
  },[joined,transport,room,guestName,avatar]);
  useEffect(() => {
    if (!joined || transport!=="ably") return;
    const id = playerRef.current.id;
    playerRef.current = { id, name: guestName, avatar, x: positionRef.current.x, z: positionRef.current.z, facing: 0 };
    const authUrl = `/api/ably-token?room=${encodeURIComponent(room)}&clientId=${encodeURIComponent(id)}`;
    const realtime = new Realtime({ authUrl, authMethod: "GET", clientId: id, disconnectedRetryTimeout: 3000 });
    const channel = realtime.channels.get(`market:${room}`);
    channelRef.current = channel;
    const giftHandler = (message: {data?:unknown}) => {
      const data = message.data as {to?:string;item?:Gift;from?:string}|null;
      if(data?.to!==id || !data.item || typeof data.item.title!=="string") return;
      setGifts((items)=>[...items,data.item!]);
      showToast(language==="zh"?`${safeNickname(data.from??"朋友")} 送给你一份礼物 🎁`:`${safeNickname(data.from??"A friend")} sent you a gift 🎁`);
    };
    channel.subscribe("gift",giftHandler);
    const updatePeers = async () => {
      try {
        const members = await channel.presence.get();
        const next = new Map<string, PlayerState>();
        for (const member of members) {
          const state = member.data as Partial<PlayerState> | null;
          if (!member.clientId || member.clientId === id || !state) continue;
          next.set(member.clientId, {
            id: member.clientId,
            name: safeNickname(typeof state.name === "string" ? state.name : "Guest"),
            avatar: avatarChoices.some((choice) => choice.id === state.avatar) ? state.avatar as AvatarId : "visitor",
            x: Number.isFinite(state.x) ? Number(state.x) : 0,
            y: Number.isFinite(state.y) ? Number(state.y) : 0,
            z: Number.isFinite(state.z) ? Number(state.z) : 0,
            facing: Number.isFinite(state.facing) ? Number(state.facing) : 0,
          });
        }
        if(transport!=="ably")playersRef.current = next;
        setOnlineCount(members.length);
      } catch {
        // The presence snapshot is retried by later sync events.
      }
    };
    const presenceHandler = () => { void updatePeers(); };
    const moveHandler = (message: { data?: unknown; clientId?: string }) => {
      const payload = message.data as Partial<PlayerState> | null;
      if (!payload || !message.clientId || message.clientId === id) return;
      const current = playersRef.current.get(message.clientId);
      if (!current) return;
      current.x = Number.isFinite(payload.x) ? Number(payload.x) : current.x;
      current.y = Number.isFinite(payload.y) ? Math.max(0, Math.min(35, Number(payload.y))) : 0;
      current.z = Number.isFinite(payload.z) ? Number(payload.z) : current.z;
      current.facing = Number.isFinite(payload.facing) ? Number(payload.facing) : current.facing;
      current.pose=payload.pose;
    };

    channel.presence.subscribe(["enter", "leave", "update", "present"], presenceHandler);
    channel.subscribe("walk", moveHandler);
    channel.attach().then(async () => {
      const members = await channel.presence.get();
      if (members.length >= 50) {
        setConnection("full");
        return;
      }
      await channel.presence.enter({ id, name: guestName, avatar, ...positionRef.current });
      await updatePeers();
      setConnection("online");
    }).catch((error: unknown) => {
      const message = error instanceof Error ? error.message : "connection unavailable";
      setConnection("offline");
      showToast(language==="zh"?(message.includes("503") || message.includes("not configured") ? "多人房间尚未配置 Ably 密钥，当前可以单人逛集市。" : "暂时连不上集市房间，请稍后再试。"):(message.includes("503") || message.includes("not configured") ? "The live room is not configured; enjoy a solo stroll for now." : "The market room is unavailable. Please try again shortly."));
    });

    let lastSent = 0;
    let lastX = positionRef.current.x;
    let lastY = positionRef.current.y;
    let lastZ = positionRef.current.z;
    const positionTimer = window.setInterval(() => {
      const state = positionRef.current;
      const moved = Math.hypot(state.x - lastX, state.y - lastY, state.z - lastZ) > 0.06;
      if (!moved || channel.state !== "attached") return;
      if (Date.now() - lastSent < 160) return;
      lastX = state.x;
      lastY = state.y;
      lastZ = state.z;
      lastSent = Date.now();
      void channel.publish("walk", { ...state }).catch(() => {});
    }, 120);

    return () => {
      window.clearInterval(positionTimer);
      channel.presence.unsubscribe(["enter", "leave", "update", "present"], presenceHandler);
      channel.unsubscribe("walk", moveHandler);
      channel.unsubscribe("gift",giftHandler);
      channelRef.current=null;
      void channel.presence.leave().catch(() => {});
      realtime.close();
      playersRef.current.clear();
      setOnlineCount(0);
    };
  }, [joined, guestName, avatar, room, showToast,transport,language]);

  useEffect(() => {
    setMusic(audioEnabled && joined);
    return ()=>setMusic(false);
  },[audioEnabled,joined]);

  useEffect(()=>{
    if(activity!=="wheel")return;
    const context=new AudioContext();void context.resume();
    const boom=()=>{if(context.state!=="running")return;const duration=1.4,buffer=context.createBuffer(1,context.sampleRate*duration,context.sampleRate),samples=buffer.getChannelData(0);for(let i=0;i<samples.length;i++)samples[i]=(Math.random()*2-1)*Math.exp(-i/(context.sampleRate*.25));const source=context.createBufferSource();source.buffer=buffer;const filter=context.createBiquadFilter();filter.type="lowpass";filter.frequency.value=650;const gain=context.createGain();gain.gain.value=.16;source.connect(filter).connect(gain).connect(context.destination);source.start();};
    boom();const timer=setInterval(boom,1700);return()=>{clearInterval(timer);void context.close();};
  },[activity]);

  const enterMarket = () => {
    ensureSound();setConnection("connecting");
    const cleaned = safeNickname(nickname) || nicknames[Math.floor(Math.random() * nicknames.length)];
    setNickname(cleaned);
    setGuestName(cleaned);
    playerRef.current = { ...playerRef.current, name: cleaned, avatar };
    wheelRider.current = makeGuestId();
    wheelState.current = null;
    setWheelOccupancy(null);
    giftMotion.current=null;
    setPanel(null);see(null);setBagOpen(false);setJoined(true);
  };
  const buy = (index:number,now=false) => {
    if(now&&(portal.current.snack||activityRef.current)){showToast("请先吃完手上这份");return}
    const shop=vendors[index];
    const price=prices[index];
    if(wallet<price){showToast(language==="zh"?"余额不够，先去体验游乐项目赚一些吧。":"Not enough coins. Try an activity to earn some.");return;}
    portal.current.sales++;
    if(!tour&&index>0)portal.current.sale={index,serial:(portal.current.sale?.serial??0)+1};
    setWallet((value)=>value-price);
    if(now){eat(index);return}
    const item={id:makeGuestId(),title:shop.title,icon:shop.icon};
    setGifts((items)=>[...items,item]);
    if(index===2&&life.step===3){advance(3);return}
    showToast(language==="zh"?`${meals[index]??shop.title}已放入背包 · −${price} 金币`:`${vendorEnglish[index]} purchased · -$${price}`);
  };
  const reward=useRef(earn);
  useEffect(()=>{reward.current=earn},[earn]);
  const onActivityFinish = useCallback((kind:MarketActivity) => {
    setActivity(null);
    setLife(l=>({...l,xp:l.xp+(avatar==="visitor"?10:5),rides:l.rides+Number(kind!=="dance")}));
    if(kind==="coaster"){showToast("冰峰飞车 · 一圈完成！");chime()}
    else if(kind!=="carousel")reward.current(kind,kind==="ski"?5:kind==="slide"?3:2);
    const current=journey.current.step;
    if(kind==="carousel"&&current===5)advance(5);
    else if(kind==="dance"&&current===7)advance(7);
    else if(kind==="ski"&&current===8)advance(8);
    else if(kind==="carousel")showToast(avatar==="visitor"?"一圈结束 · +10 XP":"一圈结束 · +5 XP");
  }, [advance,showToast,avatar]);

  const wheelFinishMessage = useRef("");
  useEffect(()=>{wheelFinishMessage.current = language === "zh" ? "一圈结束，已回到摩天轮入口。" : "One lap complete. You’re back at the boarding platform."},[language]);
  const onWheelFinish = useCallback(() => {
    setActivity(null);
    if(journey.current.step===9)advance(9);else showToast(wheelFinishMessage.current);
    setLife(l=>({...l,rides:l.rides+1,xp:l.xp+(avatar==="visitor"?10:5)}));
  }, [showToast,advance,avatar]);

  const boardWheel = async () => {
    const controller = wheelRequests.current;
    if (!controller || boardingRef.current || activityRef.current || wheelOccupancy === CABIN_COUNT) return;
    boardingRef.current = true;
    setBoarding(true);
    try {
      const status = await requestWheel(controller.signal, "POST");
      if (controller.signal.aborted) return;
      if (status.ride) {
        activityRef.current = "wheel";
        setActivity("wheel");
      }
    } catch {
      if (!controller.signal.aborted) showToast(language === "zh" ? "暂时无法登舱，请重试。" : "Boarding is unavailable. Try again.");
    } finally {
      if (!controller.signal.aborted) {
        boardingRef.current = false;
        setBoarding(false);
      }
    }
  };

  const socialRequest=async(action:Record<string,unknown>)=>{
    const response=await fetch("/api/market-room",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({room,id:playerRef.current.id,name:guestName,avatar,...positionRef.current,action})});
    if(!response.ok)throw new Error("Social action unavailable");
    const data=await response.json() as {events:SocialEvent[];startsAt?:number;serverNow:number};socialReceive.current(data.events??[]);return data;
  };
  useEffect(()=>{socialReceive.current=(events)=>{for(const event of events){
    if(seenEvents.current.has(event.id))continue;seenEvents.current.add(event.id);ackEvents.current.push(event.id);
    if(event.kind==="chat")setMessages(items=>[...items,{id:event.id,name:event.name,text:event.text??""}].slice(-50));
    if(event.kind==="gift"&&event.item){const item=event.item;setGifts(items=>items.some(g=>g.id===item.id)?items:[...items,item]);giftMotion.current={id:event.id,peer:event.from,direction:"receive"};showToast(`${event.name} 🎁 ${item.title}`);}
    if(event.kind==="invite")setInvitations(items=>[...items,event].slice(-5));
  }};},[showToast]);
  const beginPlay=(kind:"ski"|"slide"|"dance")=>{
    if(activityRef.current)return;setQueueNotice("");activityRef.current=kind;setActivity(kind);

  };
  const play=async(kind:"ski"|"slide"|"dance")=>{
    if(activityRef.current||boardingRef.current||launchTimer.current)return;
    if(kind!=="slide"){beginPlay(kind);return;}
    const gate=portal.current;
    if(!gate.slideReady||gate.slideQueued)return;
    gate.slideQueued=true;
    setQueueNotice("正在安排雪圈…");
    const guest=playerRef.current.id;
    try{
      const data=await socialRequest({id:makeGuestId(),kind:"slide"});
      if(!gate.slideQueued||!gate.slideReady||guest!==playerRef.current.id){
        gate.slideQueued=false;setQueueNotice("");return;
      }
      const delay=Math.max(0,(data.startsAt??data.serverNow)-data.serverNow);
      setQueueNotice(language==="zh"?`雪圈已就位，约 ${Math.ceil(delay/1000)} 秒后出发`:`Slide in ${Math.ceil(delay/1000)}s`);
      launchTimer.current=setTimeout(()=>{
        launchTimer.current=null;
        const ready=gate.slideReady&&gate.slideQueued&&guest===playerRef.current.id;
        gate.slideQueued=false;setQueueNotice("");
        if(ready)beginPlay("slide");
      },delay);
    }catch{
      gate.slideQueued=false;setQueueNotice("");
      showToast(language==="zh"?"暂时无法排队，请重试":"Queue unavailable. Try again.");
    }
  };
  const sendGift=async(gift:Gift,to:string)=>{
    if(socialBusy)return;setSocialBusy(true);
    const transfer=giftTransfers.current.get(gift.id)??makeGuestId();giftTransfers.current.set(gift.id,transfer);
    try{await socialRequest({id:transfer,kind:"gift",to,item:gift});giftTransfers.current.delete(gift.id);setGifts(items=>items.filter(g=>g.id!==gift.id));giftMotion.current={id:transfer,peer:to,direction:"send"};setBagOpen(false);setChatOpen(false);showToast(language==="zh"?"礼物送到了！":"Gift delivered!");}catch{showToast(language==="zh"?"赠送未成功，对方可能已离线":"Gift failed. Your friend may be offline.");}finally{setSocialBusy(false);}
  };
  const sendChat=async()=>{
    const text=chatText.trim();if(!text||socialBusy)return;setSocialBusy(true);const id=makeGuestId();
    try{await socialRequest({id,kind:"chat",text});setMessages(items=>[...items,{id,name:guestName,text}].slice(-50));setChatText("");}catch{showToast(language==="zh"?"消息未发送，请重试":"Message not sent. Try again.");}finally{setSocialBusy(false);}
  };
  const invite=async(kind:"ski"|"slide"|"wheel")=>{
    if(socialBusy||!peers.length)return;setSocialBusy(true);
    try{const id=makeGuestId();const data=await socialRequest({id,kind:"invite",activity:kind});setInvitations(items=>[...items,{id,from:playerRef.current.id,name:guestName,kind:"invite",activity:kind,startsAt:data.startsAt}]);showToast(language==="zh"?"邀请已发出，等朋友加入后一起出发":"Invitation sent. Let your friends join, then start together.");}catch{showToast(language==="zh"?"邀请未发送":"Invitation failed");}finally{setSocialBusy(false);}
  };
  const joinInvitation=(invitation:SocialEvent,now:number)=>{
    if(invitation.startsAt && now>invitation.startsAt+15000){setInvitations(items=>items.filter(e=>e.id!==invitation.id));showToast(language==="zh"?"邀请已过期，请重新相约":"Invite expired. Send a new one.");return;}
    if(activityRef.current||launchTimer.current){showToast(language==="zh"?"请先完成当前项目":"Finish your current activity first");return;}
    setInvitations(items=>items.filter(e=>e.id!==invitation.id));
    if(invitation.activity==="wheel"){void boardWheel();return;}
    if(invitation.activity==="slide"){
      if(!portal.current.slideReady){visit("slide");showToast("沿楼梯走到顶端，再按 F 滑下");return}
      void play("slide");return;
    }
    const delay=Math.max(0,(invitation.startsAt??now)-now);setQueueNotice(language==="zh"?"已加入滑雪，等待一起出发":"Ski group joined · waiting for departure");launchTimer.current=setTimeout(()=>{launchTimer.current=null;beginPlay("ski");},delay);
  };

  const updateStick = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dz = event.clientY - (rect.top + rect.height / 2);
    const distance = Math.max(1, Math.hypot(dx, dz));
    const amount = Math.min(1, distance / 43);
    moveRef.current = { x: (dx / distance) * amount, z: (dz / distance) * amount };
    const knob = event.currentTarget.querySelector<HTMLElement>(".stick-knob");
    if (knob) knob.style.transform = `translate(calc(-50% + ${Math.max(-31, Math.min(31, dx * 0.58))}px), calc(-50% + ${Math.max(-31, Math.min(31, dz * 0.58))}px))`;
  };
  const pointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    updateStick(event);
  };
  const pointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    moveRef.current = { x: 0, z: 0 };
    const knob = event.currentTarget.querySelector<HTMLElement>(".stick-knob");
    if (knob) knob.style.transform = "translate(-50%,-50%)";
  };

  const table=useTable(tour?.id,wallet,prices,meal=>{
    setWallet(value=>value-meal.cost);
    portal.current.sales++;
  },meal=>{
    if(meal.gift){
      setGifts(gs=>[...gs,{id:makeGuestId(),title:meal.name,icon:meal.gift!}]);
      showToast(meal.name+" · 已放入背包");return;
    }
    creditSnack(meal.vendor,meal.name);
  },closeCabin);
  const takeSeat=(index=0)=>{
    if(!tour||!portal.current.ready||bagOpen||chatOpen||panel||vendorIndex!==null||cabin)return;
    setPhoto(false);
    if(tour.id==="cinema"){onCabin("cinema");return}
    table.sit(index);
  };
  const counter=()=>{
    if(!tour||!portal.current.ready||panel||cabin||vendorIndex!==null||bagOpen||chatOpen)return;
    if(tour.id==="restaurant"){takeSeat();return}
    const stall=vendorFor(tour.id);
    if(stall!==null)setVendorIndex(stall);
    else if(tour.id==="lodge"){
      portal.current.sales++;
      setLife(l=>({...l,warmUntil:Date.now()+90000}));
      showToast("热汤已喝完 · 暖身 90 秒，出门可上雪道");
    }else onCabin(tour.id as CabinId);
    setPhoto(false);moveRef.current={x:0,z:0,stop:true};
  };
  useEffect(()=>{
    portal.current.talking=vendorIndex!==null&&vendorIndex>0?vendorIndex:null;
    portal.current.snack=snack;
    portal.current.speed=(value)=>setSpeed(value);
    portal.current.coasterView=coasterView;
    portal.current.finishSnack=()=>{
      if(!snack||portal.current.snack?.id!==snack.id)return;
      portal.current.snack=null;setSnack(null);
      creditSnack(snack.index,snack.name);
    };
    portal.current.service=counter;portal.current.sitting=table.state;portal.current.sit=takeSeat;
    portal.current.ordering=vendorIndex!==null||!!cabin;
  });
  const streetId=nearby?.kind==="cabin"?vendorFor(nearby.cabin):null;
  const street=streetId!==null&&streetId>0?streetId:null;
  const food=streetId!==null&&meals[streetId]?streetId:null;
  const gesture=(action:"wave"|"stretch")=>{portal.current.gesture=action};
  const stand=()=>{portal.current.gesture=undefined;activityRef.current=null;setActivity(null)};
  const switchRideView=()=>{
    if(activity==="coaster")setCoasterView(v=>(v+1)%3);
    else window.dispatchEvent(new Event("jj-ride-camera"));
  };
  const blocked= !!(arriving||panel||person!==null||boardOpen||bagOpen||chatOpen||dialogue||vendorIndex!==null||cabin);
  useTownKeyboard(joined,blocked,next=>{moveRef.current=next},key=>{
    if(table.state){
      if(key==="h"){setPhoto(v=>!v);return true}
      if(photo){if(key==="escape")setPhoto(false);return true}
      return table.keys(key);
    }
    if(cabin||indoor.current){if(key==="escape"){closeCabin();return true}return false}
    if(key==="escape"){
      if(bagOpen)setBagOpen(false);
      else if(boardOpen)setBoardOpen(false);
      else if(chatOpen)setChatOpen(false);
      else if(person!==null)see(null);
      else if(panel)setPanel(null);
      else if(dialogue)setDialogue(null);
      else if(vendorIndex!==null)setVendorIndex(null);
      else if(photo)setPhoto(false);
      else if(tour)leaveRoom();
      else return false;
      return true;
    }
    if(boardOpen||chatOpen||arriving)return false;
    const interact=key==="f"||key==="e";
    if(bagOpen){if(key!=="b")return false;setBagOpen(false);return true}
    if(person!==null||dialogue){
      if(!interact)return false;
      actionRef.current?.click();return true;
    }
    if(activity==="rest"&&!panel&&!photo){
      if(key==="1"||key==="2"){gesture(key==="1"?"wave":"stretch");return true}
      if(key==="f"||key==="e"||key==="q"){stand();return true}
    }
    if(vendorIndex!==null){
      if(interact&&vendorIndex>0){setAsked(v=>!v);return true}
      if(key==="1"&&meals[vendorIndex])buy(vendorIndex,true);
      else if(key==="2")buy(vendorIndex);
      else return false;
      setVendorIndex(null);return true;
    }
    const menus={m:"map",j:"story",c:"wardrobe",k:"keys","?":"keys"} as const;
    if(key in menus&&!photo&&!activity){
      const next=menus[key as keyof typeof menus];
      setPanel(next===panel?null:next);return true;
    }
    if(panel)return false;
    if(key==="p"&&(activity==="wheel"||activity==="carousel"||activity==="slide"||activity==="coaster")){
      switchRideView();return true;
    }
    if(key==="h"){setPhoto(v=>!v);return true}
    if(key==="v"){ensureSound();setAudioEnabled(v=>!v);return true}
    if(!activity||activity==="rest"){
      if(key==="r"){moveRef.current.recenter=true;return true}
      if(["+","=","-","_"].includes(key)){
        window.dispatchEvent(new CustomEvent("jj-zoom",{detail:key==="+"||key==="="? -1.5:1.5}));
        return true;
      }
    }
    if(photo)return false;
    if(tour&&key==="q"){takeSeat();return true}
    if(tour&&(key==="1"||key==="2")){
      const i=vendorFor(tour.id);
      if(i!==null&&(key==="2"||meals[i])){buy(i,key==="1");return true}
    }
    if(!tour&&street!==null&&!activity){
      if(interact){enterRoom(stallId(street));return true}
      if(key==="1"&&food!==null){buy(street,true);return true}
      if(key==="2"){buy(street);return true}
    }
    if(!tour&&food!==null&&!activity){
      if(key==="e"){enterRoom(stallId(food));return true}
      if(key==="2"){buy(food);return true}
    }
    if(interact&&nearby?.kind==="stairs"){showToast("按住 W 上楼，走到顶端再按 F");return true}
    if(interact){
      if(actionRef.current)actionRef.current.click();
      else if(!activity)showToast("靠近镇民、摊位或设施后按 F 互动");
      return true;
    }
    if(activity||boarding)return false;
    if(key==="g"&&destination){visit(destination);return true}
    if(key==="b"){setBagOpen(true);return true}
    if(key==="t"){
      setChatOpen(true);
      requestAnimationFrame(()=>chatInput.current?.focus());
      return true;
    }
    return false;
  });

  return (
    <main data-seat={table.state?.index} data-meal={table.state?.phase} data-shopping={vendorIndex!==null||(!table.state&&!!cabin)||undefined} data-interior={tour?.id} data-location={tour?.name??(vendorIndex!==null?vendors[vendorIndex].title:joined?"集市广场":"角色选择")} data-entering={arriving||undefined} className="market-shell" data-photo={photo||undefined} data-activity={activity??undefined} data-riding={activity==="wheel" || undefined}>
      {joined && <Suspense fallback={<div className="scene-loading" role="status">{language==="zh"?"正在点亮集市…":"Lighting up the market…"}</div>}><MarketScene collect={collect} meet={meet} journey={journey} travel={travel} avatar={avatar} name={guestName} controls={moveRef} players={playersRef} portal={portal} onRoom={onRoom} enterRoom={enterRoom} onBoard={onBoard} indoor={indoor} onNearby={onNearby} activityRef={activityRef} wheelState={wheelState} onWheelFinish={onWheelFinish} onActivityFinish={onActivityFinish} onPosition={onPosition} giftMotion={giftMotion} /></Suspense>}
      {!joined && <div className="market-canvas market-empty-canvas" aria-hidden="true" />}
      <div className="scene-vignette" />

      {joined && (
        <>
          <header className="topbar">
            <div className="brand-lockup">
              <span className="brand-mark">✦</span>
              <span><span className="brand-name">JINGLE JUNCTION</span><span className="brand-sub">雪松镇 · 冬至灯会</span></span>
            </div>
            <div className="hud-actions">
              <button className="hud-pill" onClick={()=>setBagOpen(true)} aria-label={t.wallet} title={t.wallet}>{wallet} 金币 · 背包 {gifts.length}</button>
              <div className="hud-pill"><UsersRound size={15} aria-hidden="true" />{connection === "online" ? `${onlineCount} ${language==="zh"?"位访客":t.statusOnline}` : connection === "connecting" ? (language==="zh"?"正在找朋友…":t.statusConnecting) : connection === "full" ? (language==="zh"?"房间已满":t.statusFull) : (language==="zh"?"单人漫游":t.statusSolo)}</div>
              <button className="icon-button" aria-label={language==="zh"?(audioEnabled?"暂停圣诞音乐":"播放圣诞音乐"):(audioEnabled?"Pause Christmas music":"Play Christmas music")} title={audioEnabled?(language==="zh"?`正在播放：冬至夜`:`Now playing: 冬至夜`):(language==="zh"?"播放圣诞音乐":"Play Christmas music")} onClick={() => {ensureSound();setAudioEnabled((value) => !value)}}>{audioEnabled ? <Volume2 size={17}/> : <Music2 size={17}/>}</button>

              <button className="icon-button zoom-button" aria-label={language==="zh"?"缩小视角":"Zoom out"} title={language==="zh"?"缩小":"Zoom out"} onClick={() => window.dispatchEvent(new CustomEvent("jj-zoom", { detail: 3 }))}><Minus size={17}/></button>
              <button className="icon-button zoom-button" aria-label={language==="zh"?"放大视角":"Zoom in"} title={language==="zh"?"放大":"Zoom in"} onClick={() => window.dispatchEvent(new CustomEvent("jj-zoom", { detail: -3 }))}><Plus size={17}/></button>
              <button className="icon-button lang-button" aria-label="切换语言" onClick={()=>setLanguage(language==="zh"?"en":"zh")}>{t.language}</button>
              <button disabled={!!tour||!!activity||boarding} className="icon-button" aria-label={language==="zh"?"更换角色":"Change character"} title={language==="zh"?"更换角色":"Change character"} onClick={() => {
                activityRef.current = null;
                boardingRef.current = false;
                setActivity(null);
                setBoarding(false);
                setNearby(null);
                setBoardOpen(false);
                setJoined(false);
                setConnection("idle");
              }}><UserRound size={17}/></button>
              <TicketTools/>
            </div>
          </header>
          <button className="chat-toggle" onClick={()=>setChatOpen(!chatOpen)}>{language==="zh"?"在线聊天 / 结伴":"Chat / Together"} · {peers.length}</button>
          {!cabin && !boardOpen && !activity && <>
            <nav className="town-tools" aria-label="小镇菜单">
              <button aria-keyshortcuts="J" title="手记（J）" onClick={()=>setPanel("story")}>手记</button><button aria-keyshortcuts="M" title="地图（M）" onClick={()=>setPanel("map")}>地图</button><button aria-keyshortcuts="C" title="换装（C）" onClick={()=>setPanel("wardrobe")}>换装</button><button className="hotkey-menu" title="快捷键（K）" aria-keyshortcuts="K" onClick={()=>setPanel("keys")}>快捷键</button>
            </nav>
            {tour?<section className="room-title"><small>雪松镇　/　室内</small><b>{tour.name}</b><button onClick={leaveRoom}>出门 <kbd>Esc</kbd></button></section>:<aside className="task-pin">
              <button aria-keyshortcuts="J" title="手记（J）" onClick={()=>setPanel("story")}><small>LV. {level}　·　{life.xp} XP {warm>0?"　暖身 "+warm+"s":""}</small>
              <b>{chapter?.title??"雪松镇 · 灯火守护人"}</b>
              <span>{missingCookie?"请补买一份姜饼":chapter?.hint??"点灯工程完成，自由探索小镇吧"}</span></button>
              {destination&&<button className="fast" title="前往目的地（G）" aria-keyshortcuts="G" onClick={()=>visit(destination)}>前往 ↗</button>}
            </aside>}
          </>}
          {arriving&&<div className="opening-room" role="status">正在推开{tour?.name}的门…</div>}
          {table.panel}
          {tour&&!blocked&&!table.state&&<div className="nearby-action room-service">
            <button ref={actionRef} className="use-key" onClick={exitHint?leaveRoom:counter}>{exitHint?"返回广场":tour.id in serviceNames?serviceNames[tour.id as keyof typeof serviceNames]:"逛逛柜台"}</button>
            {tour.id!=="restaurant"&&tour.id!=="cinema"&&<button className="sit-here" aria-keyshortcuts="Q" onClick={()=>takeSeat()}>坐下点单 <kbd>Q</kbd></button>}
            {tour.id==="lodge"&&<button onClick={()=>visit("ski")}>去滑雪</button>}
          </div>}

          {(panel||person!==null)&&<div className="town-shade" onClick={()=>{setPanel(null);see(null)}}>
            <section className={panel==="wardrobe"?"town-panel tailor":panel==="keys"?"town-panel key-guide":"town-panel"} role="dialog" aria-modal="true" onClick={e=>e.stopPropagation()}>
              <button className="town-x" aria-label="关闭" onClick={()=>{setPanel(null);see(null)}}>×</button>
              <small>✦　JINGLE JUNCTION　 /　WINTER FESTIVAL</small>
              {panel==="keys"&&<KeyGuide/>}
              {person!==null&&<>
                <h2>{citizens[person].name}</h2>
                <p>{citizens[person].job}　·　好感 {life.bonds[person]}</p>
                <div className="town-talk"><img src={"/cinema/cast/"+citizens[person].look+".png"} alt=""/><p>{chapter?.person===person?(missingCookie?"听说诺拉烤了姜饼？能帮我去姜饼摊带一份过来吗？":chapter.story):citizens[person].greeting}</p></div>
                {missingCookie&&person===2?<button ref={actionRef} className="go use-key" onClick={()=>visit("bakery")}>去姜饼摊</button>:<button ref={actionRef} className="go use-key" onClick={()=>talk(person)}>{chapter?.person===person?chapter.action:"聊聊近况"}</button>}
              </>}
              {panel==="map"&&<><h2>雪松镇导览</h2><p>选地点直接抵达。街边按 F 和摊主聊聊，1 现吃，2 打包。滑梯需先沿木梯上楼。</p>
                <h3>广场与游乐</h3>
                <div className="town-grid">{(Object.keys(stops) as Stop[]).filter(k=>!["cafe","cinema","cocoa","bakery"].includes(k)).map(k=><button key={k} onClick={()=>visit(k)}>{stops[k][0]} <i>{destination===k?"◆":"↗"}</i></button>)}</div>
                <h3>圣诞美食街　{life.tasted.length} / {FOOD_TRAIL.length}</h3>
                <div className="town-grid fair-grid">{FOOD_TRAIL.map(i=><button key={i} onClick={()=>approach(stallId(i))}>{i===2?"姜饼摊":i===0?"热可可小屋":meals[i]}<i>{life.tasted.includes(i)?"✓":prices[i]+" 金币"}</i></button>)}</div>
                <h3>小屋</h3><div className="town-grid">{[...CABINS.map(c=>c.id),"lodge" as const].map(id=><button key={id} onClick={()=>approach(id)}>{roomTitle(id)}<i>↗</i></button>)}</div>
                <h3>街边店铺</h3><div className="town-grid">{vendors.map((v,i)=>meals[i]?null:<button key={i} onClick={()=>approach(stallId(i))}>{i===2?"姜饼摊":v.title}<i>↗</i></button>)}</div>
              </>}
              {panel==="wardrobe"&&<div className="fitting"><Suspense fallback={<div>正在整理衣装…</div>}><TailorPreview id={avatar} cape={life.cape}/></Suspense><div><h2>裁缝铺</h2><p>等级 {level}　·　{wallet} 金币　·　购入的披风可反复穿戴</p>{outfits.map((o,i)=>{
                const owned=life.owned.includes(i);
                return <button className="outfit" disabled={(i===4&&!owned)||level<o.level||(!owned&&wallet<cost(i))} key={i} onClick={()=>changeCape(i)}><span style={{background:o.color}}/>{o.name}<i>{i===life.cape?"穿戴中":i===4&&!owned?"集齐 5 颗星":level<o.level?"Lv. "+o.level+" 解锁":owned?"换上":cost(i)+" 金币 · 购买"}</i></button>})}<p>拖动角色，看看不同角度。</p></div></div>}
              {panel==="story"&&<><h2>{guestName} 的冬日手记</h2>
                <p>Lv. {level}　·　{life.xp} XP　·　游玩 {life.rides} 次　·　美食 {life.snacks} 份</p>
                <p>{traits[avatar]}</p>
                <progress max={chapters.length} value={life.step}/>
                <h3>{chapter?chapter.title:"✦  获得雪松纪念章"}</h3><p>{missingCookie?"去姜饼摊再买一份姜饼":chapter?.hint??"所有委托已完成。游乐园的灯会一直亮着。"}</p>
                {destination&&<button className="go" onClick={()=>visit(destination)}>前往{stops[destination][0]}</button>}
                <h3>星光游乐园　{life.step>6?"已亮灯":"修复中"}</h3>
                <p>{["送餐","试车","装灯"].map((t,i)=>(life.step>i+4?"✓ ":"○ ")+t).join("　　 ")}</p>
                <p>{citizens.map((c,i)=>c.name+" ♥ "+life.bonds[i]).join("　　 ")}</p>
                <h3>冬夜美食手册　{life.tasted.length} / {FOOD_TRAIL.length}</h3>
                <p>每尝过 3 种新口味，奖励 12 金币。点一道小吃，去摊位找找看。</p>
                <div className="town-grid fair-grid">{FOOD_TRAIL.map(i=><button key={i} onClick={()=>approach(stallId(i))}>{meals[i]}<i>{life.tasted.includes(i)?"✓":"↗"}</i></button>)}</div>
                <h3>寻星手册　{life.found.length} / {stars.length}</h3>
                <p>{life.found.length===stars.length?"寻星完成！金羽披风已经在衣橱里。":"靠近金星就能拾取。集齐可获得限定金羽披风。"}</p>
                {stars.map((v,i)=><div className="clue" key={v.hint}>{life.found.includes(i)?"★":"☆"}　{v.hint}</div>)}
                <p>每 50 XP 升一级。进食后跑得更快，滑雪、跳舞和滑梯能赚金币。进度自动保存在这个浏览器里。</p>
              </>}
            </section></div>}
          {narrow && !blocked && !table.state && <div className="mobile-stick" onPointerDown={pointerDown} onPointerMove={(event) => { if (event.buttons) updateStick(event); }} onPointerUp={pointerEnd} onPointerCancel={pointerEnd} onLostPointerCapture={pointerEnd}><div className="stick-knob">✦</div></div>}
          {connection === "offline" && <div className="connection-note">{language==="zh"?"实时房间暂不可用 · 你仍可以先逛一圈":t.offline}</div>}
        </>
      )}
      {joined&&snack&&!activity&&!blocked&&!table.state&&<div className="snack-now" role="status">正在享用 · {snack.name}</div>}
      {activity==="rest"&&<nav className="bench-tools" aria-label="长椅互动">
        <button onClick={()=>gesture("wave")}><kbd>1</kbd> 招手</button>
        <button onClick={()=>gesture("stretch")}><kbd>2</kbd> 伸懒腰</button>
        <button ref={actionRef} onClick={stand}><kbd>F</kbd> 起身</button>
      </nav>}
      {(activity==="wheel"||activity==="carousel"||activity==="slide"||activity==="coaster")&&<div className="ride-hud">
        <span>{activity==="coaster"?`冰峰飞车　${speed} km/h`:activity==="wheel"?"烟花摩天轮":activity==="slide"?"雪人滑梯":"星光旋转木马"}</span>
        <button aria-keyshortcuts="P" onClick={switchRideView}>{activity==="coaster"?["跟拍","第一人称","全景"][coasterView]+" · 换视角":"切换视角"} <kbd>P</kbd></button>
      </div>}
      {joined && nearby && !tour && !chatOpen && !panel && person===null && !activity && vendorIndex === null && !bagOpen && !dialogue && !cabin && !boardOpen && (
        nearby.kind==="stairs"?<div className="nearby-action stair-hint">{narrow?"摇杆向前上楼，向后下楼":"按住 W 上楼 · S 退下"} · 到顶后滑下</div>:
        street!==null?<div className="nearby-action food-offer street-offer">
          <span>{meals[street]??vendors[street].title} · {prices[street]} 金币</span>
          <button ref={actionRef} className="use-key" onClick={()=>enterRoom(stallId(street))}>与摊主对话</button>
          {food!==null&&<button disabled={!!snack} onClick={()=>buy(street,true)}><kbd>1</kbd> 现吃</button>}
          <button onClick={()=>buy(street)}><kbd>2</kbd> 打包</button>
        </div>:
        food!==null?<div className="nearby-action food-offer">
          <span>{meals[food]} · {prices[food]} 金币</span>
          <button ref={actionRef} className="use-key" disabled={!!snack} onClick={()=>buy(food,true)}>{snack?"享用中":"现买现吃"}</button>
          <button onClick={()=>buy(food)}><kbd>2</kbd> 打包</button>
          <button onClick={()=>enterRoom(stallId(food))}><kbd>E</kbd> 进店</button>
        </div>:
        nearby.kind==="coaster"?<div className="nearby-action"><span>冰峰飞车 · 过山车</span><button className="use-key" ref={actionRef} onClick={()=>{
          if(activityRef.current||launchTimer.current||boardingRef.current)return;
          setSpeed(0);setCoasterView(0);activityRef.current="coaster";setActivity("coaster");chime();
        }}>上车出发</button></div>:
        nearby.kind==="resident"?<div className="nearby-action"><span>{citizens[nearby.index!].name}</span><button ref={actionRef} className="use-key" onClick={()=>see(nearby.index!)}>对话</button></div>:
        nearby.kind==="carousel"?<div className="nearby-action"><span>星光旋转木马</span><button ref={actionRef} className="use-key" onClick={()=>{
          if(activityRef.current||boardingRef.current)return;
          if(life.step!==5){if(wallet<3){showToast("乘车需要 3 金币");return}setWallet(w=>w-3)}
          carouselTune();activityRef.current="carousel";setActivity("carousel");
        }}>{life.step===5?"免费试乘":"乘坐 · 3 金币"}</button></div>:
        nearby.kind === "cabin" ? (
          <div className="nearby-action"><span>{roomTitle(nearby.cabin)}</span><button ref={actionRef} className="use-key" onClick={()=>enterRoom(nearby.cabin)}>{language==="zh"?"进小屋":"Enter cabin"}</button></div>
        ) : nearby.kind === "board" ? (
          <div className="nearby-action"><span>{language==="zh"?"冬夜留言板":"Winter Notes"}</span><button ref={actionRef} className="use-key" onClick={onBoard}>{language==="zh"?"看留言":"Read notes"}</button></div>
        ) : nearby.kind === "wheel" ? (
          <div className="nearby-action">
            <span>{language === "zh" ? "烟花摩天轮" : "Fireworks Ferris Wheel"}{wheelOccupancy !== null && <small className="wheel-capacity"> {wheelOccupancy}/{CABIN_COUNT}</small>}</span>
            <button ref={actionRef} className="use-key" disabled={boarding || wheelOccupancy === CABIN_COUNT} onClick={() => void boardWheel()}>
              {wheelOccupancy === CABIN_COUNT
                ? (language === "zh" ? "当前满员，需要排队" : "Full · Please wait")
                : boarding ? (language === "zh" ? "正在登舱…" : "Boarding…")
                : (language === "zh" ? "坐摩天轮" : "Ride the Ferris wheel")}
            </button>
            <button className="wheel-note-action" onClick={onBoard}>{language==="zh"?"留言板":"Note board"}</button>
          </div>
        ) : (
          <div className="nearby-action">
            <span>{nearby.kind === "ski" ? t.skiName : nearby.kind === "slide" ? t.slideName : nearby.kind === "bench" ? (language==="zh"?"公园长椅":"Park bench") : nearby.kind === "tree" ? t.title : nearby.kind === "vendor" ? (language === "zh" ? vendors[nearby.index ?? 0].title : vendorEnglish[nearby.index ?? 0]) : t.npc}</span>
            <button ref={actionRef} className="use-key" onClick={() => {
              if (nearby.kind === "npc") {
                setDialogueStep(0);
                setDialogue((language === "zh" ? greetings : greetingsEn)[(nearby.index ?? 0) % greetings.length]);
              } else if (nearby.kind === "vendor") enterRoom(stallId(nearby.index ?? 0));
              else if(nearby.kind === "bench"){activityRef.current="rest";setActivity("rest");}
              else if (nearby.kind === "ski" || nearby.kind === "slide" || nearby.kind === "tree") play(nearby.kind === "tree" ? "dance" : nearby.kind);
            }}>{nearby.kind === "ski" ? t.ski : nearby.kind === "slide" ? t.slide : nearby.kind === "vendor" ? (language==="zh"?"进店":"Enter") : nearby.kind === "bench" ? (language==="zh"?"坐下休息":"Sit down") : nearby.kind === "tree" ? t.dance : t.greet}</button>
          </div>
        )
      )}
      {dialogue && <section className="dialogue-card game-dialogue" aria-label={t.conversation}>
        <button className="dialogue-end" aria-label={t.close} onClick={()=>setDialogue(null)}>×</button>
        <div className="eyebrow">{t.conversation}</div><h3>{nearby?.kind==="vendor"&&nearby.index!==undefined?(language==="zh"?vendors[nearby.index]?.title:vendorEnglish[nearby.index]):t.npc}</h3>
        <div className={`dialogue-line ${dialogueStep===1?"self-line":""}`}>
          {dialogueStep!==1 && <div className="dialogue-portrait" style={portraitStyle(crowd(avatar,nearby && "index" in nearby ? nearby.index??0 : 0))} />}
          <p className="speech-bubble">{dialogueStep===1?(language==="zh"?"你好呀，我想听听这里有什么有趣的地方。":"Hi! What should I explore around here?"):dialogue}</p>
          {dialogueStep===1 && <div className="dialogue-portrait self-portrait" style={portraitStyle(avatar)} />}
        </div>
        <button ref={actionRef} className="vendor-action use-key" onClick={()=>{if(dialogueStep===0){setDialogueStep(1);}else if(dialogueStep===1){setDialogueStep(2);setDialogue(language==="zh"?"沿着灯串往前走，雪坡、热苹果酒和礼物小屋都值得慢慢逛。":"Follow the lights for the ski hill, warm cider, and little gift cabins.");}else{setDialogue(null);earn("talk",2);}}}>{dialogueStep<2?t.next:(language==="zh"?"收下祝福 · 赚 2 金币":"Take the cheer · earn $2")}</button>
      </section>}
      {bagOpen && <div className="vendor-backdrop" onClick={()=>setBagOpen(false)}><section className="vendor-card bag-card" onClick={(event)=>event.stopPropagation()}><button className="vendor-close" onClick={()=>setBagOpen(false)}>×</button><div className="eyebrow">{language==="zh"?"冬日钱包":"YOUR WINTER WALLET"}</div><h3>{language==="zh"?`钱包 ${wallet} 金币 · 礼物背包`:`Wallet $${wallet} · Gift bag`}</h3><p>{language==="zh"?"滑雪、滑梯和与访客交谈都可以赚取集市币。每项活动每分钟可获得一次奖励。":"Earn market coins by skiing, riding the slide, and chatting. Activities reward once per minute."}</p><div className="gift-list">{gifts.length===0?<p>{language==="zh"?"还没有礼物，去小屋挑一件吧。":"No gifts yet. Pick one from a cabin."}</p>:gifts.map((gift)=><div className="gift-row" key={gift.id}><span>{gift.icon} {language==="zh"?gift.title:(vendorEnglish[vendors.findIndex(x=>x.title===gift.title)]??gift.title)}</span>{meals[vendors.findIndex(v=>v.title===gift.title)]&&<button disabled={socialBusy} className="eat" onClick={()=>eat(vendors.findIndex(v=>v.title===gift.title),gift)}>享用</button>}{peers.length>0?<select disabled={socialBusy} defaultValue="" onChange={(event)=>{if(event.target.value)sendGift(gift,event.target.value);}}><option value="" disabled>{language==="zh"?"送给朋友…":"Send to a friend…"}</option>{peers.map((peer)=><option key={peer.id} value={peer.id}>{peer.name}</option>)}</select>:<small>{language==="zh"?"朋友上线后可赠送":"Gift when friends are online"}</small>}</div>)}</div></section></div>}

      {cabin && cinemaGuest && <Suspense fallback={<div className="cabin-loading" role="status">{language==="zh"?"正在打开小屋…":"Opening cabin…"}</div>}>
        <MarketCabin watching={!!table.state} onRead={()=>{closeCabin();table.sit(0)}} onSeat={i=>{if(i==null)table.set(null);else table.sit(i)}} key={cabin} cabin={cabin} language={language} avatar={avatar} room={room} guest={cinemaGuest} wallet={wallet} onClose={closeCabin} checkout={checkoutCabin} />
      </Suspense>}
      {boardOpen && cabinGuest && <Suspense fallback={null}>
        <MarketNoteBoard language={language} guest={cabinGuest} name={guestName} onClose={()=>setBoardOpen(false)} />
      </Suspense>}
      {!joined && <MarketEntrance ready={loaded} language={language} avatar={avatar} choices={avatarChoices} nickname={nickname}
        onAvatar={setAvatar} onName={value=>setNickname(safeNickname(value))}
        onLanguage={()=>setLanguage(value=>value==="zh"?"en":"zh")}
        onRandomName={()=>setNickname(nicknames[Math.floor(Math.random()*nicknames.length)])} onEnter={enterMarket} />}

      {vendorIndex !== null && (
        <section className="order-slip vendor-game-dialogue" role="dialog" aria-labelledby="item-title">
          <header>
            <h3 id="item-title">{language==="zh"?(meals[vendorIndex]??vendors[vendorIndex].title):vendorEnglish[vendorIndex]}</h3>
            <button type="button" className="order-close" aria-label={t.close} onClick={()=>setVendorIndex(null)}>×</button>
          </header>
          {vendorIndex>0?<div className="stall-chat">
            <small>{language==="zh"?"摊主":"Vendor"}</small>
            <p>{greeting(vendorIndex,asked,language==="en",descriptionEnglish[vendorIndex])}</p>
            <button onClick={()=>setAsked(v=>!v)}><kbd>F</kbd> {language==="zh"?(asked?"再聊聊":"有什么推荐？"):(asked?"Back":"Your recommendation?")}</button>
          </div>:<p>{language==="zh"?vendors[vendorIndex].description:descriptionEnglish[vendorIndex]}</p>}
          <div className="order-price">
            <strong>{prices[vendorIndex]} {language==="zh"?"金币":"coins"}</strong>
            <span>{language==="zh"?"余额":"Wallet"} {wallet}</span>
          </div>
          {wallet<prices[vendorIndex]?<p role="status">{language==="zh"?"金币不足，去参加游乐项目赚一些吧。":"Try an activity to earn more coins."}</p>:
          <footer>
            {meals[vendorIndex]&&<button className="shop-food" disabled={!!snack} aria-keyshortcuts="1" onClick={()=>{buy(vendorIndex,true);setVendorIndex(null)}}>{language==="zh"?"当场享用":"Enjoy now"}</button>}
            <button className="shop-bag" aria-keyshortcuts="2" onClick={()=>{buy(vendorIndex);setVendorIndex(null)}}>{language==="zh"?"买入背包":"Pack to go"}</button>
          </footer>}
        </section>
      )}
      {joined && chatOpen && <section className="social-panel" aria-label={language==="zh"?"在线聊天":"Online chat"}>
        <header><strong>{language==="zh"?"集市里的朋友":"Market friends"}</strong><button onClick={()=>setChatOpen(false)} aria-label="Close">×</button></header>
        <p className="social-note">{language==="zh"?"聊天仅保留在本次在线会话，关闭后不恢复。":"Chat lasts only for this visit. It will not return after closing."}</p>
        <div className="social-peers">{peers.length?peers.map(peer=><span key={peer.id}>{peer.name}</span>):(language==="zh"?"等一位朋友进入同一房间":"Waiting for a friend in this room")}</div>
        <div className="social-invites">{(["wheel","slide","ski"] as const).map(kind=><button disabled={socialBusy||!peers.length} key={kind} onClick={()=>void invite(kind)}>{language==="zh"?({wheel:"约坐摩天轮",slide:"约滑滑梯",ski:"约滑雪"}[kind]):({wheel:"Invite: wheel",slide:"Invite: slide",ski:"Invite: ski"}[kind])}</button>)}</div>
        <div className="chat-messages" aria-live="polite">{messages.map(message=><p key={message.id}><b>{message.name}</b> {message.text}</p>)}</div>
        <form onSubmit={e=>{e.preventDefault();void sendChat();}}><input ref={chatInput} value={chatText} maxLength={200} onChange={e=>setChatText(e.target.value)} placeholder={language==="zh"?"和同房间的朋友说句话…":"Say hello to the room…"}/><button disabled={socialBusy||!chatText.trim()}>{language==="zh"?"发送":"Send"}</button></form>
        <button className="social-bag" onClick={()=>setBagOpen(true)}>{language==="zh"?"打开背包送礼物":"Open gifts to give"}</button>
      </section>}
      {joined && invitations.map(invitation=><div className="group-invitation" key={invitation.id}><span>{invitation.name} · {language==="zh"?({wheel:"邀请一起坐摩天轮",slide:"邀请一起滑滑梯",ski:"邀请一起滑雪"}[invitation.activity??"ski"]):`Let's ${invitation.activity} together`}</span><button onClick={()=>joinInvitation(invitation,Date.now())}>{language==="zh"?"加入":"Join"}</button><button onClick={()=>setInvitations(items=>items.filter(e=>e.id!==invitation.id))} aria-label="Dismiss">×</button></div>)}
      {joined && queueNotice && <div className="queue-notice">{queueNotice}</div>}
      {toast && <div className="toast" role="status">{toast}</div>}
    </main>
  );
}
