"use client";

import { Realtime } from "ably";
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import type { AvatarId, GiftMotion, MarketActivity, NearbyTarget, PlayerState, WheelState } from "./market-scene";
const MarketScene = lazy(()=>import("./market-scene"));
import { cabinName, type CabinId } from "../lib/market-cabins";
const MarketCabin = lazy(()=>import("./market-cabins"));
const MarketNoteBoard = lazy(()=>import("./market-note-board"));
import { CABIN_COUNT, type WheelStatus } from "../lib/ferris-wheel";

const avatarChoices: { id: AvatarId; title: string; subtitle: string; icon: string }[] = [
  { id: "santa", title: "Santa", subtitle: "圣诞老人", icon: "🎅" },
  { id: "elf", title: "Elf", subtitle: "圣诞精灵", icon: "🧝" },
  { id: "reindeer", title: "Reindeer", subtitle: "驯鹿伙伴", icon: "🦌" },
  { id: "snowman", title: "Snowman", subtitle: "雪人朋友", icon: "☃️" },
  { id: "gingerbread", title: "Gingerbread", subtitle: "姜饼人", icon: "🍪" },
  { id: "visitor", title: "Cozy visitor", subtitle: "冬日游客", icon: "🧣" },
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
];

const playlist = [
  { title: "Jingle Bells", src: "https://commons.wikimedia.org/wiki/Special:Redirect/file/JingleBells-Instrumental-.ogg" },
  { title: "Deck the Halls", src: "https://commons.wikimedia.org/wiki/Special:Redirect/file/Deck_the_Halls_(USAFB_Concert_Band)_-_abridged.ogg" },
  { title: "We Wish You a Merry Christmas", src: "https://commons.wikimedia.org/wiki/Special:Redirect/file/Anonimo_-_We_Wish_You_a_Merry_Christmas.ogg" },
];
const prices = [7,12,5,9,8,6,15,5,11,8,10,5];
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
function portraitStyle(index: number) {
  return {
    backgroundPosition: `${(index % 3) * 50}% ${Math.floor(index / 3) * 100}%`,
  } as React.CSSProperties;
}

const nicknames = ["Merry", "Noel", "Juniper", "Peppermint", "Cocoa", "Jingle", "Snowbell", "Pinecone"];
const vendorEnglish = ["Hot Cocoa & Cider","Handmade Gifts","Gingerbread Bakery","Winter Knits","Christmas Ornaments","Pretzels & Roasts","Toy Workshop","Candy Apples","Winter Storybooks","Pine Candles","Snow Globes","Roasted Chestnuts"];
const descriptionEnglish = ["Fresh cocoa, cinnamon cider, and toasted marshmallows warm a winter walk.","Carved animals, knitted toys, and thoughtful little gifts, wrapped by hand.","Gingerbread people, candy canes, and cinnamon rolls fresh from the oven.","Plaid scarves, knitted caps, and mittens with tiny stitched stars.","Glass baubles, wooden stars, and silver bells for a tree keepsake.","Golden pretzels, roasted nuts, and steaming soup from the cabin.","Wooden horses, wind-up trains, and handmade toys fill the counter.","Candy-coated apples glow beneath the lanterns.","Stories of snowy kingdoms and reindeer await by the fireplace.","Pine, orange peel, and vanilla candles scent the winter lane.","Shake the globe and watch a tiny winter town fill with snow.","Warm paper bags of roasted chestnuts, perfect for a stroll."];
const translations = {
  zh: { language:"EN", choose:"先挑个节日造型", intro:"选好角色和名字，就去圣诞树下逛一圈。", name:"给自己起个名字", enter:"进入集市", title:"圣诞树下的主广场", subtitle:"十二间小屋 · 冰场 · 冬夜音乐", move:"W A S D / 方向键移动 · 点击摊位逛逛", wallet:"打开钱包和礼物背包", greet:"打个招呼", vendor:"看看摊位", tree:"在树下跳支舞", ski:"开始滑雪 · 赚 $5", slide:"滑下去 · 赚 $3", conversation:"集市里的偶遇", next:"听听", buy:"购买一份", seller:"摊主 · 欢迎来到我的小屋", close:"结束对话", npc:"集市里的访客", dance:"跳一支舞", skiName:"雪松滑雪坡", slideName:"雪人滑梯", joinNote:"你的名字会显示给同房间的访客。请用昵称，不要填写个人联系方式。", statusOnline:"位访客", statusConnecting:"正在找朋友…", statusFull:"房间已满", statusSolo:"单人漫游", offline:"实时房间暂不可用 · 你仍可以先逛一圈" },
  en: { language:"中文", choose:"Choose a winter look", intro:"Pick a character and name, then wander beneath the tree.", name:"Choose your name", enter:"Enter the market", title:"The square beneath the tree", subtitle:"12 cabins · skating rink · winter music", move:"W A S D / arrows to move · click a stall to browse", wallet:"Open wallet and gift bag", greet:"Say hello", vendor:"Visit stall", tree:"Dance beneath the tree", ski:"Ski · earn $5", slide:"Take a ride · earn $3", conversation:"A market encounter", next:"Listen", buy:"Buy one", seller:"STALLKEEPER · WELCOME IN", close:"End conversation", npc:"Market visitor", dance:"Dance", skiName:"Cedar Ski Hill", slideName:"Snowman Slide", joinNote:"Your name is visible to visitors in this room. Use a nickname, not contact details.", statusOnline:"visitors here", statusConnecting:"Finding friends…", statusFull:"Room is full", statusSolo:"Solo stroll", offline:"Live room unavailable · enjoy a solo stroll" }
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
  const cabinGuest = useRef<string | null>(null);
  const cinemaGuest = useRef<string | null>(null);
  const [avatar, setAvatar] = useState<AvatarId>("visitor");
  const [language,setLanguage]=useState<"zh"|"en">("zh");
  const t=translations[language];
  const [nickname, setNickname] = useState("Merry");
  const [guestName, setGuestName] = useState("");
  const [joined, setJoined] = useState(false);
  const [room, setRoom] = useState("main-square");
  const [vendorIndex, setVendorIndex] = useState<number | null>(null);
  const [toast, setToast] = useState("");
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [connection, setConnection] = useState<"idle" | "connecting" | "online" | "offline" | "full">("idle");
  const [onlineCount, setOnlineCount] = useState(0);
  const [narrow, setNarrow] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const moveRef = useRef({ x: 0, z: 0 });
  const playerRef = useRef<PlayerState>({ id: "self", name: "", avatar: "visitor", x: 0.2, z: 3.3, facing: 0 });
  const playersRef = useRef<Map<string, PlayerState>>(new Map());
  const positionRef = useRef({ x: 0.2, y: 0, z: 21, facing: 0 });
  const audioRef = useRef<HTMLAudioElement>(null);
  const [trackIndex, setTrackIndex] = useState(0);
  const [wallet, setWallet] = useState(50);
  const [gifts, setGifts] = useState<Gift[]>([]);
  const [bagOpen, setBagOpen] = useState(false);
  const [nearby, setNearby] = useState<NearbyTarget | null>(null);
  const [dialogue, setDialogue] = useState<string|null>(null);
  const [dialogueStep, setDialogueStep] = useState(0);
  const [drink, setDrink] = useState(false);
  const giftMotion=useRef<GiftMotion|null>(null);
  const activityRef = useRef<MarketActivity | null>(null);
  const [activity, setActivity] = useState<MarketActivity | null>(null);
  const [wheelOccupancy, setWheelOccupancy] = useState<number | null>(null);
  const [boarding, setBoarding] = useState(false);
  const boardingRef = useRef(false);
  const wheelRider = useRef("");
  const wheelState = useRef<WheelState | null>(null);
  const earnedAtRef = useRef<Record<string,number>>({});
  const [transport,setTransport]=useState<"checking"|"ably"|"http">("checking");
  const channelRef = useRef<ReturnType<Realtime["channels"]["get"]>|null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2600);
  }, []);

  const onVendor = useCallback((index: number) => setVendorIndex(index), []);
  const onCabin = useCallback((id: CabinId) => {
    if(activityRef.current || indoor.current) return;
    cinemaGuest.current=makeGuestId();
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
    if(activityRef.current || indoor.current) return;
    cabinGuest.current ??= makeGuestId();
    setChatOpen(false);
    setBoardOpen(true);
  }, []);
  const checkoutCabin = (title:string,icon:string,price:number,gift:boolean) => {
    if(wallet < price) return false;
    setWallet(value=>value-price);
    if(gift)setGifts(items=>[...items,{id:makeGuestId(),title,icon}]);
    return true;
  };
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
    const saved = window.localStorage.getItem("jj-market-profile");
    if(saved) try {
      const profile = JSON.parse(saved) as {wallet?:number;gifts?:Gift[]};
      if(Number.isFinite(profile.wallet)) setWallet(Math.max(0,Math.min(1000,profile.wallet!)));
      if(Array.isArray(profile.gifts)) setGifts(profile.gifts.slice(0,100));
    } catch {}
  }, []);
  useEffect(() => {
    window.localStorage.setItem("jj-market-profile",JSON.stringify({wallet,gifts}));
  },[wallet,gifts]);

  useEffect(() => {
    setNarrow(window.matchMedia("(max-width: 760px)").matches);
    const params = new URLSearchParams(window.location.search);
    const requestedRoom = params.get("room") ?? "main-square";
    if (requestedRoom === "main-square" || /^market-(0[1-9]|[12][0-9]|3[0-2])$/.test(requestedRoom)) setRoom(requestedRoom);
  }, []);

  useEffect(() => {
    if (!joined) return;
    const pressed = new Set<string>();
    const keyDown = (event: KeyboardEvent) => {
      if (indoor.current || ["input", "textarea", "select"].includes((event.target as HTMLElement)?.tagName?.toLowerCase())) return;
      const key = event.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"].includes(key)) {
        event.preventDefault();
        pressed.add(key);
      }
    };
    const keyUp = (event: KeyboardEvent) => pressed.delete(event.key.toLowerCase());
    const syncKeys = window.setInterval(() => {
      const left = pressed.has("a") || pressed.has("arrowleft");
      const right = pressed.has("d") || pressed.has("arrowright");
      const up = pressed.has("w") || pressed.has("arrowup");
      const down = pressed.has("s") || pressed.has("arrowdown");
      moveRef.current = { x: Number(right) - Number(left), z: Number(down) - Number(up) };
    }, 40);
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    window.addEventListener("blur", () => { pressed.clear(); moveRef.current = { x: 0, z: 0 }; });
    return () => {
      window.clearInterval(syncKeys);
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      pressed.clear();
      moveRef.current = { x: 0, z: 0 };
    };
  }, [joined]);

  useEffect(()=>{
    if(!joined)return;
    let cancelled=false; const id=makeGuestId(); playerRef.current.id=id;
    fetch(`/api/ably-token?room=${encodeURIComponent(room)}&clientId=${id}`).then(r=>{if(!cancelled)setTransport(r.ok?"ably":"http");}).catch(()=>{if(!cancelled)setTransport("http");});
    return()=>{cancelled=true;setTransport("checking");};
  },[joined,room]);
  useEffect(()=>{
    if(!joined||transport==="checking")return;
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
    window.addEventListener("pagehide",leave);
    return()=>{leave();window.removeEventListener("pagehide",leave);controller.abort();clearTimeout(timer);playersRef.current.clear();setPeers([]);setMessages([]);setInvitations([]);seenEvents.current.clear();ackEvents.current=[];if(launchTimer.current)clearTimeout(launchTimer.current);launchTimer.current=null;setQueueNotice("");};
  },[joined,transport,room,guestName,avatar]);
  useEffect(() => {
    if (!joined || transport!=="ably") return;
    const id = playerRef.current.id;
    playerRef.current = { id, name: guestName, avatar, x: positionRef.current.x, z: positionRef.current.z, facing: 0 };
    setConnection("connecting");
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
  }, [joined, guestName, avatar, room, showToast,transport]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audioEnabled) void audio.play().catch(() => setAudioEnabled(false));
    else audio.pause();
  }, [audioEnabled, trackIndex]);

  useEffect(()=>{
    if(activity!=="wheel")return;
    const context=new AudioContext();void context.resume();
    const boom=()=>{if(context.state!=="running")return;const duration=1.4,buffer=context.createBuffer(1,context.sampleRate*duration,context.sampleRate),samples=buffer.getChannelData(0);for(let i=0;i<samples.length;i++)samples[i]=(Math.random()*2-1)*Math.exp(-i/(context.sampleRate*.25));const source=context.createBufferSource();source.buffer=buffer;const filter=context.createBiquadFilter();filter.type="lowpass";filter.frequency.value=650;const gain=context.createGain();gain.gain.value=.16;source.connect(filter).connect(gain).connect(context.destination);source.start();};
    boom();const timer=setInterval(boom,1700);return()=>{clearInterval(timer);void context.close();};
  },[activity]);

  const enterMarket = () => {
    const cleaned = safeNickname(nickname) || nicknames[Math.floor(Math.random() * nicknames.length)];
    setNickname(cleaned);
    setGuestName(cleaned);
    playerRef.current = { ...playerRef.current, name: cleaned, avatar };
    wheelRider.current = makeGuestId();
    wheelState.current = null;
    setWheelOccupancy(null);
    giftMotion.current=null;
    setJoined(true);
  };
  const earn = (key:string, amount:number) => {
    if(Date.now()-(earnedAtRef.current[key]??0)<60000){showToast(language==="zh"?"这项活动休息一会儿，还可以去逛别处。":"Take a short break from this activity and explore elsewhere.");return;}
    earnedAtRef.current[key]=Date.now();
    setWallet((value)=>value+amount);
    showToast(`完成活动，赚到了 $${amount}！`);
  };
  const buy = (index:number) => {
    const shop=vendors[index];
    const price=prices[index];
    if(wallet<price){showToast(language==="zh"?"余额不够，先去体验游乐项目赚一些吧。":"Not enough coins. Try an activity to earn some.");return;}
    setWallet((value)=>value-price);
    const item={id:makeGuestId(),title:shop.title,icon:shop.icon};
    setGifts((items)=>[...items,item]);
    if(index===0) setDrink(true);
    showToast(language==="zh"?`买到${shop.title} · -$${price}`:`${vendorEnglish[index]} purchased · -$${price}`);
  };
  const onActivityFinish = useCallback(() => {
    setActivity(null);
  }, []);

  const wheelFinishMessage = useRef("");
  wheelFinishMessage.current = language === "zh" ? "一圈结束，已回到摩天轮入口。" : "One lap complete. You’re back at the boarding platform.";
  const onWheelFinish = useCallback(() => {
    setActivity(null);
    showToast(wheelFinishMessage.current);
  }, [showToast]);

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
  socialReceive.current=(events)=>{for(const event of events){
    if(seenEvents.current.has(event.id))continue;seenEvents.current.add(event.id);ackEvents.current.push(event.id);
    if(event.kind==="chat")setMessages(items=>[...items,{id:event.id,name:event.name,text:event.text??""}].slice(-50));
    if(event.kind==="gift"&&event.item){const item=event.item;setGifts(items=>items.some(g=>g.id===item.id)?items:[...items,item]);giftMotion.current={id:event.id,peer:event.from,direction:"receive"};showToast(`${event.name} 🎁 ${item.title}`);}
    if(event.kind==="invite")setInvitations(items=>[...items,event].slice(-5));
  }};
  const beginPlay=(kind:"ski"|"slide"|"dance")=>{
    if(activityRef.current)return;setQueueNotice("");activityRef.current=kind;setActivity(kind);
    window.setTimeout(()=>earn(kind,kind==="ski"?5:kind==="slide"?3:2),kind==="ski"?7000:4500);
  };
  const play=async(kind:"ski"|"slide"|"dance")=>{
    if(activityRef.current||boardingRef.current||launchTimer.current)return;
    if(kind!=="slide"){beginPlay(kind);return;}
    try{const data=await socialRequest({id:makeGuestId(),kind:"slide"});const delay=Math.max(0,(data.startsAt??data.serverNow)-data.serverNow);setQueueNotice(language==="zh"?`滑梯已排队，约 ${Math.ceil(delay/1000)} 秒后出发`:`Slide queued · departing in ${Math.ceil(delay/1000)}s`);launchTimer.current=setTimeout(()=>{launchTimer.current=null;beginPlay("slide");},delay);}catch{showToast(language==="zh"?"暂时无法排队，请重试":"Queue unavailable. Try again.");}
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
  const joinInvitation=(invitation:SocialEvent)=>{
    if(invitation.startsAt && Date.now()>invitation.startsAt+15000){setInvitations(items=>items.filter(e=>e.id!==invitation.id));showToast(language==="zh"?"邀请已过期，请重新相约":"Invite expired. Send a new one.");return;}
    if(activityRef.current||launchTimer.current){showToast(language==="zh"?"请先完成当前项目":"Finish your current activity first");return;}
    setInvitations(items=>items.filter(e=>e.id!==invitation.id));
    if(invitation.activity==="wheel"){void boardWheel();return;}
    if(invitation.activity==="slide"){void play("slide");return;}
    const delay=Math.max(0,(invitation.startsAt??Date.now())-Date.now());setQueueNotice(language==="zh"?"已加入滑雪，等待一起出发":"Ski group joined · waiting for departure");launchTimer.current=setTimeout(()=>{launchTimer.current=null;beginPlay("ski");},delay);
  };

  const pointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    updateStick(event);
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
  const pointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    moveRef.current = { x: 0, z: 0 };
    const knob = event.currentTarget.querySelector<HTMLElement>(".stick-knob");
    if (knob) knob.style.transform = "translate(-50%,-50%)";
  };

  return (
    <main className="market-shell" data-riding={activity==="wheel" || undefined}>
      <audio ref={audioRef} src={playlist[trackIndex].src} preload="none" onEnded={() => setTrackIndex((index) => (index + 1) % playlist.length)} />
      {joined && <Suspense fallback={<div className="scene-loading" role="status">{language==="zh"?"正在点亮集市…":"Lighting up the market…"}</div>}><MarketScene avatar={avatar} name={guestName} controls={moveRef} players={playersRef} onVendor={onVendor} onCabin={onCabin} onBoard={onBoard} indoor={indoor} onNearby={onNearby} activityRef={activityRef} wheelState={wheelState} onWheelFinish={onWheelFinish} onActivityFinish={onActivityFinish} onPosition={onPosition} giftMotion={giftMotion} /></Suspense>}
      {!joined && <div className="market-canvas market-empty-canvas" aria-hidden="true" />}
      <div className="scene-vignette" />

      {joined && (
        <>
          <header className="topbar">
            <div className="brand-lockup">
              <span className="brand-mark">✦</span>
              <span><span className="brand-name">JINGLE JUNCTION</span><span className="brand-sub">A little Christmas market</span></span>
            </div>
            <div className="hud-actions">
              <button className="hud-pill" onClick={()=>setBagOpen(true)} aria-label={t.wallet}>💰 ${wallet} · 🎁 {gifts.length}</button>
              <div className="hud-pill"><i className={`status-dot ${connection === "online" ? "online" : ""}`} />{connection === "online" ? `${onlineCount} ${language==="zh"?"位访客":t.statusOnline}` : connection === "connecting" ? (language==="zh"?"正在找朋友…":t.statusConnecting) : connection === "full" ? (language==="zh"?"房间已满":t.statusFull) : (language==="zh"?"单人漫游":t.statusSolo)}</div>
              <button className="icon-button" aria-label={language==="zh"?(audioEnabled?"暂停圣诞音乐":"播放圣诞音乐"):(audioEnabled?"Pause Christmas music":"Play Christmas music")} title={audioEnabled?(language==="zh"?`正在播放：${playlist[trackIndex].title}`:`Now playing: ${playlist[trackIndex].title}`):(language==="zh"?"播放圣诞音乐":"Play Christmas music")} onClick={() => setAudioEnabled((value) => !value)}>{audioEnabled ? "♫" : "♪"}</button>

              <button className="icon-button zoom-button" aria-label={language==="zh"?"缩小视角":"Zoom out"} title={language==="zh"?"缩小":"Zoom out"} onClick={() => window.dispatchEvent(new CustomEvent("jj-zoom", { detail: 3 }))}>−</button>
              <button className="icon-button zoom-button" aria-label={language==="zh"?"放大视角":"Zoom in"} title={language==="zh"?"放大":"Zoom in"} onClick={() => window.dispatchEvent(new CustomEvent("jj-zoom", { detail: -3 }))}>＋</button>
              <button className="icon-button lang-button" aria-label="切换语言" onClick={()=>setLanguage(language==="zh"?"en":"zh")}>{t.language}</button>
              <button className="icon-button" aria-label={language==="zh"?"更换角色":"Change character"} title={language==="zh"?"更换角色":"Change character"} onClick={() => {
                activityRef.current = null;
                boardingRef.current = false;
                setActivity(null);
                setBoarding(false);
                setNearby(null);
                setBoardOpen(false);
                setJoined(false);
                setConnection("idle");
              }}>♙</button>
            </div>
          </header>
          <button className="chat-toggle" onClick={()=>setChatOpen(!chatOpen)}>{language==="zh"?"在线聊天 / 结伴":"Chat / Together"} · {peers.length}</button>
          <div className="bottom-hud">
            <div className="market-card"><span className="eyebrow">{language==="zh"?"今夜 · 集市广场":"TONIGHT AT THE SQUARE"}</span><h2>{room === "main-square" ? t.title : `${language==="zh"?"集市小屋":"Market Cabin"} ${room.slice(-2)}`}</h2><p>{t.subtitle}</p></div>

          </div>
          {narrow && <div className="mobile-stick" onPointerDown={pointerDown} onPointerMove={(event) => { if (event.buttons) updateStick(event); }} onPointerUp={pointerEnd} onPointerCancel={pointerEnd}><div className="stick-knob">✦</div></div>}
          {connection === "offline" && <div className="connection-note">{language==="zh"?"实时房间暂不可用 · 你仍可以先逛一圈":t.offline}</div>}
        </>
      )}
      {activity === "rest" && <button className="stand-alone-action" onClick={()=>{activityRef.current=null;setActivity(null);}}>{language==="zh"?"起身继续逛":"Stand up"}</button>}
      {activity === "wheel" && (
        <div className="nearby-action wheel-view-caption" role="status">{language === "zh" ? "摩天轮观景 · 一圈后返回入口" : "Fireworks ride · One lap"}</div>
      )}
      {joined && nearby && !activity && vendorIndex === null && !bagOpen && !dialogue && !cabin && !boardOpen && (
        nearby.kind === "cabin" ? (
          <div className="nearby-action"><span>{cabinName(nearby.cabin,language)}</span><button onClick={()=>onCabin(nearby.cabin)}>{language==="zh"?"进小屋":"Enter cabin"}</button></div>
        ) : nearby.kind === "board" ? (
          <div className="nearby-action"><span>{language==="zh"?"冬夜留言板":"Winter Notes"}</span><button onClick={onBoard}>{language==="zh"?"看留言":"Read notes"}</button></div>
        ) : nearby.kind === "wheel" ? (
          <div className="nearby-action">
            <span>{language === "zh" ? "烟花摩天轮" : "Fireworks Ferris Wheel"}{wheelOccupancy !== null && <small className="wheel-capacity"> {wheelOccupancy}/{CABIN_COUNT}</small>}</span>
            <button disabled={boarding || wheelOccupancy === CABIN_COUNT} onClick={() => void boardWheel()}>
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
            <button onClick={() => {
              if (nearby.kind === "npc") {
                setDialogueStep(0);
                setDialogue((language === "zh" ? greetings : greetingsEn)[(nearby.index ?? 0) % greetings.length]);
              } else if (nearby.kind === "vendor") setVendorIndex(nearby.index ?? 0);
              else if(nearby.kind === "bench"){activityRef.current="rest";setActivity("rest");}
              else if (nearby.kind === "ski" || nearby.kind === "slide" || nearby.kind === "tree") play(nearby.kind === "tree" ? "dance" : nearby.kind);
            }}>{nearby.kind === "ski" ? t.ski : nearby.kind === "slide" ? t.slide : nearby.kind === "vendor" ? t.vendor : nearby.kind === "bench" ? (language==="zh"?"坐下休息":"Sit down") : nearby.kind === "tree" ? t.dance : t.greet}</button>
          </div>
        )
      )}
      {dialogue && <section className="dialogue-card game-dialogue" aria-label={t.conversation}>
        <button className="dialogue-end" aria-label={t.close} onClick={()=>setDialogue(null)}>×</button>
        <div className="eyebrow">{t.conversation}</div><h3>{nearby?.kind==="vendor"&&nearby.index!==undefined?(language==="zh"?vendors[nearby.index]?.title:vendorEnglish[nearby.index]):t.npc}</h3>
        <div className={`dialogue-line ${dialogueStep===1?"self-line":""}`}>
          {dialogueStep!==1 && <div className="dialogue-portrait" style={portraitStyle((nearby && "index" in nearby ? nearby.index??0 : 0)%6)} />}
          <p className="speech-bubble">{dialogueStep===1?(language==="zh"?"你好呀，我想听听这里有什么有趣的地方。":"Hi! What should I explore around here?"):dialogue}</p>
          {dialogueStep===1 && <div className="dialogue-portrait self-portrait" style={portraitStyle(avatarChoices.findIndex(x=>x.id===avatar))} />}
        </div>
        <button className="vendor-action" onClick={()=>{if(dialogueStep===0){setDialogueStep(1);}else if(dialogueStep===1){setDialogueStep(2);setDialogue(language==="zh"?"沿着灯串往前走，雪坡、热苹果酒和礼物小屋都值得慢慢逛。":"Follow the lights for the ski hill, warm cider, and little gift cabins.");}else{setDialogue(null);earn("talk",2);}}}>{dialogueStep<2?t.next:(language==="zh"?"收下祝福 · 赚 $2":"Take the cheer · earn $2")}</button>
      </section>}
      {drink && <div className="drink-action"><span>🍷 {language==="zh"?"热红酒在手":"Mulled wine in hand"}</span><button onClick={()=>{setDrink(false);showToast(language==="zh"?"举杯、轻轻抿一口，肉桂香暖到了心里。":"You raise your cup and savor the cinnamon warmth.");}}>{language==="zh"?"举杯喝一口":"Take a sip"}</button></div>}
      {bagOpen && <div className="vendor-backdrop" onClick={()=>setBagOpen(false)}><section className="vendor-card bag-card" onClick={(event)=>event.stopPropagation()}><button className="vendor-close" onClick={()=>setBagOpen(false)}>×</button><div className="eyebrow">{language==="zh"?"冬日钱包":"YOUR WINTER WALLET"}</div><h3>{language==="zh"?`钱包 $${wallet} · 礼物背包`:`Wallet $${wallet} · Gift bag`}</h3><p>{language==="zh"?"滑雪、滑梯和与访客交谈都可以赚取集市币。每项活动每分钟可获得一次奖励。":"Earn market coins by skiing, riding the slide, and chatting. Activities reward once per minute."}</p><div className="gift-list">{gifts.length===0?<p>{language==="zh"?"还没有礼物，去小屋挑一件吧。":"No gifts yet. Pick one from a cabin."}</p>:gifts.map((gift)=><div className="gift-row" key={gift.id}><span>{gift.icon} {language==="zh"?gift.title:(vendorEnglish[vendors.findIndex(x=>x.title===gift.title)]??gift.title)}</span>{peers.length>0?<select disabled={socialBusy} defaultValue="" onChange={(event)=>{if(event.target.value)sendGift(gift,event.target.value);}}><option value="" disabled>{language==="zh"?"送给朋友…":"Send to a friend…"}</option>{peers.map((peer)=><option key={peer.id} value={peer.id}>{peer.name}</option>)}</select>:<small>{language==="zh"?"朋友上线后可赠送":"Gift when friends are online"}</small>}</div>)}</div></section></div>}

      {cabin && cinemaGuest.current && <Suspense fallback={<div className="cabin-loading" role="status">{language==="zh"?"正在打开小屋…":"Opening cabin…"}</div>}>
        <MarketCabin key={cabin} cabin={cabin} language={language} avatar={avatar} room={room} guest={cinemaGuest.current} wallet={wallet} onClose={closeCabin} checkout={checkoutCabin} />
      </Suspense>}
      {boardOpen && cabinGuest.current && <Suspense fallback={null}>
        <MarketNoteBoard language={language} guest={cabinGuest.current} name={guestName} onClose={()=>setBoardOpen(false)} />
      </Suspense>}
      {!joined && (
        <div className="join-backdrop">
          <section className="join-card" role="dialog" aria-modal="true" aria-labelledby="join-title">
            <div className="join-top">
              <div><button className="join-language" onClick={()=>setLanguage(language==="zh"?"en":"zh")}>{t.language}</button><div className="join-kicker">JINGLE JUNCTION · WINTER 2026</div><h1 id="join-title">{t.choose}</h1><p className="join-copy">{t.intro}</p></div>
              <svg className="join-tree" viewBox="0 0 90 100" aria-hidden="true"><path d="M45 5 20 40h13L12 61h24L15 81h60L54 61h24L57 40h13L45 5Z" fill="#31584a"/><path d="M45 5 20 40h13L12 61h24L15 81h60L54 61h24L57 40h13L45 5Z" fill="none" stroke="#d8bd86" strokeWidth="1.5"/><path d="M38 81h14v14H38z" fill="#795339"/><path d="M45 11v67" stroke="#f1c66f" strokeWidth="2" strokeDasharray="2 7"/><circle cx="45" cy="5" r="4" fill="#f2c878"/></svg>
            </div>
            <div className="avatar-grid" role="radiogroup" aria-label={language==="zh"?"选择节日角色":"Choose a holiday character"}>
              {avatarChoices.map((choice) => <button key={choice.id} type="button" role="radio" aria-checked={avatar === choice.id} className={`avatar-choice ${avatar === choice.id ? "selected" : ""}`} onClick={() => setAvatar(choice.id)}><span className="avatar-art">{choice.icon}</span><strong>{choice.title}</strong><small>{language==="zh"?choice.subtitle:({santa:"Santa Claus",elf:"Christmas elf",reindeer:"Reindeer pal",snowman:"Snow friend",gingerbread:"Gingerbread",visitor:"Winter guest"}[choice.id])}</small></button>)}
            </div>
            <label className="name-label" htmlFor="guest-name">{t.name}</label>
            <div className="name-row"><input ref={inputRef} id="guest-name" className="name-input" maxLength={12} value={nickname} onChange={(event) => setNickname(safeNickname(event.target.value))} onKeyDown={(event) => { if (event.key === "Enter") enterMarket(); }} placeholder={language==="zh"?"比如：Merry、Noel、松果":"e.g. Merry, Noel, Pinecone"} autoComplete="nickname" /><button className="random-name" type="button" aria-label={language==="zh"?"随机生成名字":"Generate a name"} title={language==="zh"?"随机起名":"Random name"} onClick={() => setNickname(nicknames[Math.floor(Math.random() * nicknames.length)])}>✣</button></div>
            <button className="enter-button" type="button" onClick={enterMarket}>{t.enter} <span>→</span></button>
            <p className="join-foot">{t.joinNote}</p>
          </section>
        </div>
      )}

      {vendorIndex !== null && (
        <section className="dialogue-card game-dialogue vendor-game-dialogue" role="dialog" aria-modal="false">
          <div className="dialogue-portrait" style={portraitStyle((vendorIndex+1)%6)} aria-hidden="true" />
          <div className="vendor-dialogue-content">
            <button className="dialogue-end" aria-label={t.close} onClick={() => setVendorIndex(null)}>×</button>
            <div className="eyebrow">{language==="zh"?"集市小站":"A LITTLE MARKET STOP"}</div>
            <h3>{language==="zh"?vendors[vendorIndex]?.title:vendorEnglish[vendorIndex]}</h3>
            <p className="dialogue-role">{t.seller}</p>
            <p className="vendor-description">{language==="zh"?vendors[vendorIndex]?.description:descriptionEnglish[vendorIndex]}</p>
            <button className="vendor-action" onClick={() => { buy(vendorIndex); setVendorIndex(null); }}>{t.buy} · ${prices[vendorIndex]}</button>
          </div>
        </section>
      )}
      {joined && chatOpen && <section className="social-panel" aria-label={language==="zh"?"在线聊天":"Online chat"}>
        <header><strong>{language==="zh"?"集市里的朋友":"Market friends"}</strong><button onClick={()=>setChatOpen(false)} aria-label="Close">×</button></header>
        <p className="social-note">{language==="zh"?"聊天仅保留在本次在线会话，关闭后不恢复。":"Chat lasts only for this visit. It will not return after closing."}</p>
        <div className="social-peers">{peers.length?peers.map(peer=><span key={peer.id}>{peer.name}</span>):(language==="zh"?"等一位朋友进入同一房间":"Waiting for a friend in this room")}</div>
        <div className="social-invites">{(["wheel","slide","ski"] as const).map(kind=><button disabled={socialBusy||!peers.length} key={kind} onClick={()=>void invite(kind)}>{language==="zh"?({wheel:"约坐摩天轮",slide:"约滑滑梯",ski:"约滑雪"}[kind]):({wheel:"Invite: wheel",slide:"Invite: slide",ski:"Invite: ski"}[kind])}</button>)}</div>
        <div className="chat-messages" aria-live="polite">{messages.map(message=><p key={message.id}><b>{message.name}</b> {message.text}</p>)}</div>
        <form onSubmit={e=>{e.preventDefault();void sendChat();}}><input value={chatText} maxLength={200} onChange={e=>setChatText(e.target.value)} placeholder={language==="zh"?"和同房间的朋友说句话…":"Say hello to the room…"}/><button disabled={socialBusy||!chatText.trim()}>{language==="zh"?"发送":"Send"}</button></form>
        <button className="social-bag" onClick={()=>setBagOpen(true)}>{language==="zh"?"打开背包送礼物":"Open gifts to give"}</button>
      </section>}
      {joined && invitations.map(invitation=><div className="group-invitation" key={invitation.id}><span>{invitation.name} · {language==="zh"?({wheel:"邀请一起坐摩天轮",slide:"邀请一起滑滑梯",ski:"邀请一起滑雪"}[invitation.activity??"ski"]):`Let's ${invitation.activity} together`}</span><button onClick={()=>joinInvitation(invitation)}>{language==="zh"?"加入":"Join"}</button><button onClick={()=>setInvitations(items=>items.filter(e=>e.id!==invitation.id))} aria-label="Dismiss">×</button></div>)}
      {joined && queueNotice && <div className="queue-notice">{queueNotice}</div>}
      {toast && <div className="toast" role="status">{toast}</div>}
    </main>
  );
}
