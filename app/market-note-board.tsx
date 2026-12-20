"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { NOTE_LIFETIME, type MarketLanguage, type MarketNote, type MarketNotes } from "../lib/market-cabins";

export default function MarketNoteBoard({ language, guest, name, onClose }: {
  language: MarketLanguage; guest: string; name: string; onClose: () => void;
}) {
  const zh = language === "zh";
  const [latest,setLatest] = useState<MarketNotes | null>(null);
  const [cutoff,setCutoff] = useState(() => Date.now()-NOTE_LIFETIME);
  const [older,setOlder] = useState<MarketNote[]>([]);
  const [olderCursor,setOlderCursor] = useState<number | null>(null);
  const [text,setText] = useState("");
  const [busy,setBusy] = useState(false);
  const [paused,setPaused] = useState(false);
  const [status,setStatus] = useState<"read" | "send" | "rate" | "rejected" | "posted" | null>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const touching = useRef(false);
  const revision = useRef(0);
  const close = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    close.current?.focus();
    const abort = new AbortController();
    let pending = false;
    async function refresh() {
      if (pending) return;
      pending = true;
      const started = revision.current;
      try {
        const response = await fetch("/api/market-notes",{ signal:abort.signal, cache:"no-store" });
        if (!response.ok) throw new Error();
        const data: MarketNotes = await response.json();
        if (started === revision.current) setLatest(data);
        setStatus(current=>current==="read"?null:current);
      } catch {
        if (!abort.signal.aborted) setStatus("read");
      } finally { pending = false; }
    }
    void refresh();
    const timer = window.setInterval(() => {
      setCutoff(Date.now()-NOTE_LIFETIME);
      void refresh();
    },4000);
    return () => { window.clearInterval(timer); abort.abort(); };
  },[]);

  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let next = 0;
    let prior = 0;
    let distance = 0;
    let resumeAt = performance.now()+1800;
    const step = (time: number) => {
      const panel = scroll.current;
      const dt = Math.min(48,time-prior);
      prior = time;
      if (panel && !touching.current && time > resumeAt && panel.scrollHeight > panel.clientHeight) {
        distance += dt*.024;
        if (distance >= 1) {
          panel.scrollTop += Math.floor(distance);
          distance %= 1;
        }
        if (panel.scrollTop+panel.clientHeight >= panel.scrollHeight-2) {
          panel.scrollTop=0;
          resumeAt=time+2300;
        }
      }
      next = requestAnimationFrame(step);
    };
    next = requestAnimationFrame(step);
    return () => cancelAnimationFrame(next);
  },[paused]);

  const cursor = older.length ? olderCursor : latest?.olderThan;
  const notes = [...new Map([...(latest?.notes??[]),...older]
    .filter(note=>note.createdAt>cutoff).map(note=>[note.id,note])).values()]
    .sort((a,b)=>b.id-a.id);
  const time = new Intl.DateTimeFormat(zh?"zh-CN":"en",{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"});

  async function post(event: FormEvent) {
    event.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    try {
      const response=await fetch("/api/market-notes",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({guest,name,text})});
      if (response.status===422) { setStatus("rejected"); return; }
      if (response.status===429) { setStatus("rate"); return; }
      if (!response.ok) throw new Error();
      revision.current++;
      setLatest(await response.json());
      setText("");
      setStatus("posted");
      scroll.current?.scrollTo({top:0});
    } catch { setStatus("send"); }
    finally { setBusy(false); }
  }

  async function loadOlder() {
    if (!cursor || busy) return;
    setPaused(true);
    setBusy(true);
    try {
      const response=await fetch(`/api/market-notes?before=${cursor}`,{cache:"no-store"});
      if (!response.ok) throw new Error();
      const result: MarketNotes=await response.json();
      setOlder(items=>[...items,...result.notes]);
      setOlderCursor(result.olderThan);
    } catch { setStatus("read"); }
    finally { setBusy(false); }
  }

  return <aside className="market-noteboard" role="dialog" aria-labelledby="market-noteboard-title" onKeyDown={event=>{
    if(event.key==="Escape"){event.stopPropagation();onClose();}
  }}>
    <header>
      <div><span className="cabin-kicker">{zh?"摩天轮旁":"BY THE FERRIS WHEEL"}</span>
        <h2 id="market-noteboard-title">{zh?"冬夜留言板":"Winter Notes"}</h2>
        <p>{zh?"所有房间共享 · 留言保留 72 小时":"Shared across rooms · Notes last 72 hours"}</p></div>
      <button ref={close} className="cabin-close" aria-label={zh?"关闭留言板":"Close note board"} onClick={onClose}>×</button>
    </header>
    <div className="note-scroll-controls">
      <button type="button" onClick={()=>setPaused(value=>!value)}>{paused?(zh?"继续滚动":"Resume scrolling"):(zh?"暂停滚动":"Pause scrolling")}</button>
    </div>
    <div ref={scroll} className="note-stream" tabIndex={0} aria-label={zh?"访客留言":"Guest notes"}
      onPointerEnter={event=>{if(event.pointerType==="mouse")touching.current=true;}}
      onPointerLeave={()=>{touching.current=false;}} onTouchStart={()=>{setPaused(true);}}
      onFocus={()=>{touching.current=true;}} onBlur={()=>{touching.current=false;}}>
      {notes.length===0 && <p className="notes-empty">{latest?(zh?"木板还是空的。留一句冬夜祝福吧。":"The board is empty. Leave a winter wish."):(zh?"正在读取留言…":"Loading notes…")}</p>}
      {notes.map(note=><article key={note.id} className="sticky-note" data-tint={note.id%4}>
        <p>{note.text}</p><footer><strong>{note.name}</strong><time dateTime={new Date(note.createdAt).toISOString()}>{time.format(note.createdAt)}</time></footer>
      </article>)}
      {!!cursor && <button className="cabin-secondary" onClick={()=>void loadOlder()} disabled={busy}>{zh?"加载更早留言":"Load earlier notes"}</button>}
    </div>
    <form className="note-form" onSubmit={post}>
      <label htmlFor="market-note">{zh?"写一张便利贴":"Write a sticky note"}</label>
      <textarea id="market-note" maxLength={160} rows={2} value={text} onChange={event=>setText(event.target.value)} />
      <div><output aria-label={zh?"字数":"Character count"}>{text.length}/160</output><button className="cabin-primary" disabled={busy||!text.trim()}>{zh?"贴上留言":"Post note"}</button></div>
      {status && <p role="status">{({
        read:zh?"暂时读不到留言，正在重试。":"Could not load notes. Retrying…",
        send:zh?"发送失败，请再试一次。":"Could not post your note. Try again.",
        rate:zh?"等几秒再贴下一张吧。":"Wait a few seconds before posting again.",
        rejected:zh?"留言未通过内容检查，未发布。请修改后重试。":"Your note wasn’t published. Please edit it and try again.",
        posted:zh?"留言已贴上。":"Your note is on the board.",
      })[status]}</p>}
    </form>
  </aside>;
}
