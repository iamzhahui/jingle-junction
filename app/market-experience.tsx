"use client";

import { Realtime } from "ably";
import { useCallback, useEffect, useRef, useState } from "react";
import MarketScene, { type AvatarId, type PlayerState } from "./market-scene";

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

const nicknames = ["Merry", "Noel", "Juniper", "Peppermint", "Cocoa", "Jingle", "Snowbell", "Pinecone"];

function safeNickname(value: string) {
  return value.replace(/[\u0000-\u001f\u007f<>]/g, "").trim().slice(0, 18);
}

function makeGuestId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `guest-${Math.random().toString(36).slice(2)}`;
}

export default function MarketExperience() {
  const [avatar, setAvatar] = useState<AvatarId>("visitor");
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
  const positionRef = useRef({ x: 0.2, z: 21, facing: 0 });
  const audioRef = useRef<HTMLAudioElement>(null);
  const [trackIndex, setTrackIndex] = useState(0);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2600);
  }, []);

  const onVendor = useCallback((index: number) => setVendorIndex(index), []);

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
      if (["input", "textarea"].includes((event.target as HTMLElement)?.tagName?.toLowerCase())) return;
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

  useEffect(() => {
    if (!joined) return;
    const id = makeGuestId();
    playerRef.current = { id, name: guestName, avatar, x: positionRef.current.x, z: positionRef.current.z, facing: 0 };
    setConnection("connecting");
    const authUrl = `/api/ably-token?room=${encodeURIComponent(room)}&clientId=${encodeURIComponent(id)}`;
    const realtime = new Realtime({ authUrl, authMethod: "GET", clientId: id, disconnectedRetryTimeout: 3000 });
    const channel = realtime.channels.get(`market:${room}`);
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
            z: Number.isFinite(state.z) ? Number(state.z) : 0,
            facing: Number.isFinite(state.facing) ? Number(state.facing) : 0,
          });
        }
        playersRef.current = next;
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
      current.z = Number.isFinite(payload.z) ? Number(payload.z) : current.z;
      current.facing = Number.isFinite(payload.facing) ? Number(payload.facing) : current.facing;
    };

    channel.presence.subscribe(["enter", "leave", "update", "present"], presenceHandler);
    channel.subscribe("walk", moveHandler);
    channel.attach().then(async () => {
      const members = await channel.presence.get();
      if (members.length >= 50) {
        setConnection("full");
        return;
      }
      await channel.presence.enter({ id, name: guestName, avatar, x: positionRef.current.x, z: positionRef.current.z, facing: 0 });
      await updatePeers();
      setConnection("online");
    }).catch((error: unknown) => {
      const message = error instanceof Error ? error.message : "connection unavailable";
      setConnection("offline");
      showToast(message.includes("503") || message.includes("not configured") ? "多人房间尚未配置 Ably 密钥，当前可以单人逛集市。" : "暂时连不上集市房间，请稍后再试。");
    });

    let lastSent = 0;
    let lastX = positionRef.current.x;
    let lastZ = positionRef.current.z;
    const positionTimer = window.setInterval(() => {
      const state = positionRef.current;
      const moved = Math.hypot(state.x - lastX, state.z - lastZ) > 0.06;
      if (!moved || channel.state !== "attached") return;
      lastX = state.x;
      lastZ = state.z;
      if (Date.now() - lastSent < 160) return;
      lastSent = Date.now();
      void channel.publish("walk", { x: state.x, z: state.z, facing: state.facing }).catch(() => {});
    }, 120);

    return () => {
      window.clearInterval(positionTimer);
      channel.presence.unsubscribe(["enter", "leave", "update", "present"], presenceHandler);
      channel.unsubscribe("walk", moveHandler);
      void channel.presence.leave().catch(() => {});
      realtime.close();
      playersRef.current.clear();
      setOnlineCount(0);
    };
  }, [joined, guestName, avatar, room, showToast]);

  useEffect(() => {
    if (!joined) return;
    const id = window.setInterval(() => {
      const input = moveRef.current;
      if (Math.hypot(input.x, input.z) < 0.05) return;
      positionRef.current.x = Math.max(-27, Math.min(27, positionRef.current.x + input.x * 0.12));
      positionRef.current.z = Math.max(-30, Math.min(31, positionRef.current.z + input.z * 0.12));
      positionRef.current.facing = Math.atan2(input.x, input.z);
      playerRef.current = { ...playerRef.current, x: positionRef.current.x, z: positionRef.current.z, facing: positionRef.current.facing };
    }, 40);
    return () => window.clearInterval(id);
  }, [joined]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audioEnabled) void audio.play().catch(() => setAudioEnabled(false));
    else audio.pause();
  }, [audioEnabled, trackIndex]);

  const enterMarket = () => {
    const cleaned = safeNickname(nickname) || nicknames[Math.floor(Math.random() * nicknames.length)];
    setNickname(cleaned);
    setGuestName(cleaned);
    playerRef.current = { ...playerRef.current, name: cleaned, avatar };
    setJoined(true);
  };

  const shareMarket = async () => {
    try {
      if (navigator.share) await navigator.share({ title: "Jingle Junction · 叮铃集市", text: "来一起逛圣诞集市！", url: window.location.href });
      else {
        await navigator.clipboard.writeText(window.location.href);
        showToast("集市链接已复制，发给朋友一起来逛吧。");
      }
    } catch {
      // Share sheet may be dismissed without an error toast.
    }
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
    <main className="market-shell">
      <audio ref={audioRef} src={playlist[trackIndex].src} preload="none" onEnded={() => setTrackIndex((index) => (index + 1) % playlist.length)} />
      {joined && <MarketScene avatar={avatar} name={guestName} controls={moveRef} players={playersRef} onVendor={onVendor} />}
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
              <div className="hud-pill"><i className={`status-dot ${connection === "online" ? "online" : ""}`} />{connection === "online" ? `${onlineCount} 位访客` : connection === "connecting" ? "正在找朋友…" : connection === "full" ? "房间已满" : "单人漫游"}</div>
              <button className="icon-button" aria-label={audioEnabled ? "暂停圣诞音乐" : "播放圣诞音乐"} title={audioEnabled ? `正在播放：${playlist[trackIndex].title}` : "播放圣诞音乐"} onClick={() => setAudioEnabled((value) => !value)}>{audioEnabled ? "♫" : "♪"}</button>
              <button className="icon-button" aria-label="下一首圣诞音乐" title="下一首" onClick={() => setTrackIndex((index) => (index + 1) % playlist.length)}>↠</button>
              <button className="icon-button" aria-label="分享集市" title="分享" onClick={() => void shareMarket()}>↗</button>
              <button className="icon-button" aria-label="更换角色" title="更换角色" onClick={() => { setJoined(false); setConnection("idle"); }}>♙</button>
            </div>
          </header>
          <div className="bottom-hud">
            <div className="market-card"><span className="eyebrow">TONIGHT AT THE SQUARE</span><h2>{room === "main-square" ? "圣诞树下的主广场" : `集市小屋 ${room.slice(-2)}`}</h2><p>十二间小屋 · 冰场 · 冬夜音乐</p></div>
            <div className="control-hint">W A S D / 方向键移动 · 点击摊位逛逛</div>
            {connection === "online" && <div className="online-stack"><div className="online-avatars"><span>🎅</span><span>🧝</span><span>🧣</span></div><span>和朋友一起过节</span></div>}
          </div>
          {narrow && <div className="mobile-stick" onPointerDown={pointerDown} onPointerMove={(event) => { if (event.buttons) updateStick(event); }} onPointerUp={pointerEnd} onPointerCancel={pointerEnd}><div className="stick-knob">✦</div></div>}
          {connection === "offline" && <div className="connection-note">实时房间暂不可用 · 你仍可以先逛一圈</div>}
        </>
      )}

      {!joined && (
        <div className="join-backdrop">
          <section className="join-card" role="dialog" aria-modal="true" aria-labelledby="join-title">
            <div className="join-top">
              <div><div className="join-kicker">JINGLE JUNCTION · WINTER 2026</div><h1 id="join-title">先挑个节日造型</h1><p className="join-copy">选好角色和名字，就去圣诞树下逛一圈。</p></div>
              <svg className="join-tree" viewBox="0 0 90 100" aria-hidden="true"><path d="M45 5 20 40h13L12 61h24L15 81h60L54 61h24L57 40h13L45 5Z" fill="#31584a"/><path d="M45 5 20 40h13L12 61h24L15 81h60L54 61h24L57 40h13L45 5Z" fill="none" stroke="#d8bd86" strokeWidth="1.5"/><path d="M38 81h14v14H38z" fill="#795339"/><path d="M45 11v67" stroke="#f1c66f" strokeWidth="2" strokeDasharray="2 7"/><circle cx="45" cy="5" r="4" fill="#f2c878"/></svg>
            </div>
            <div className="avatar-grid" role="radiogroup" aria-label="选择节日角色">
              {avatarChoices.map((choice) => <button key={choice.id} type="button" role="radio" aria-checked={avatar === choice.id} className={`avatar-choice ${avatar === choice.id ? "selected" : ""}`} onClick={() => setAvatar(choice.id)}><span className="avatar-art">{choice.icon}</span><strong>{choice.title}</strong><small>{choice.subtitle}</small></button>)}
            </div>
            <label className="name-label" htmlFor="guest-name">给自己起个名字</label>
            <div className="name-row"><input ref={inputRef} id="guest-name" className="name-input" maxLength={18} value={nickname} onChange={(event) => setNickname(safeNickname(event.target.value))} onKeyDown={(event) => { if (event.key === "Enter") enterMarket(); }} placeholder="比如：Merry、Noel、松果" autoComplete="nickname" /><button className="random-name" type="button" aria-label="随机生成名字" title="随机起名" onClick={() => setNickname(nicknames[Math.floor(Math.random() * nicknames.length)])}>✣</button></div>
            <button className="enter-button" type="button" onClick={enterMarket}>进入集市 <span>→</span></button>
            <p className="join-foot">你的名字会显示给同房间的访客。请用昵称，不要填写个人联系方式。</p>
          </section>
        </div>
      )}

      {vendorIndex !== null && (
        <div className="vendor-backdrop" onClick={() => setVendorIndex(null)}>
          <section className="vendor-card" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}>
            <button className="vendor-close" aria-label="关闭摊位介绍" onClick={() => setVendorIndex(null)}>×</button>
            <div className="vendor-icon">{vendors[vendorIndex]?.icon}</div><div className="eyebrow">A LITTLE MARKET STOP</div><h3>{vendors[vendorIndex]?.title}</h3><p>{vendors[vendorIndex]?.description}</p>
            <button className="vendor-action" onClick={() => { setVendorIndex(null); showToast("收下这份圣诞祝福，继续逛逛吧。 🎄"); }}>收下节日祝福</button>
          </section>
        </div>
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </main>
  );
}
