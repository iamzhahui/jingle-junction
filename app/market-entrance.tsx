"use client";

import { useEffect, useState, type CSSProperties } from "react";
import type { AvatarId } from "./market-scene";
import type { MarketLanguage } from "../lib/market-cabins";

type Choice = { id: AvatarId; title: string; subtitle: string };
type EntranceProps = {
  language: MarketLanguage;
  avatar: AvatarId;
  choices: Choice[];
  nickname: string;
  onAvatar: (avatar: AvatarId) => void;
  onName: (name: string) => void;
  onLanguage: () => void;
  onRandomName: () => void;
  onEnter: () => void;
  entering?: boolean;
  launchFailed?: boolean;
};

const singaporeOffset = 8 * 60 * 60 * 1000;
const day = 24 * 60 * 60 * 1000;

function ChristmasClock({ zh }: { zh: boolean }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const year = now === null ? null : new Date(now + singaporeOffset).getUTCFullYear();
  let christmas = year === null ? null : Date.UTC(year, 11, 25) - singaporeOffset;
  const celebrating = now !== null && christmas !== null && now >= christmas && now < christmas + day;
  if (now !== null && christmas !== null && now >= christmas + day) {
    christmas = Date.UTC(year! + 1, 11, 25) - singaporeOffset;
  }
  const seconds = christmas === null || now === null ? null : Math.max(0, Math.ceil((christmas - now) / 1000));
  const values = seconds === null ? null : [
    Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60,
  ];
  const units = zh ? ["天", "时", "分", "秒"] : ["Days", "Hours", "Mins", "Secs"];
  return <section className="entrance-countdown" aria-label={zh ? "圣诞倒计时" : "Christmas countdown"}>
    <div className="entrance-countdown-head">
      <span>{zh ? "距离圣诞节" : "Until Christmas"}</span>
      <span>{zh ? "12 月 25 日 · 新加坡时间" : "Dec 25 · Singapore time"}</span>
    </div>
    {celebrating
      ? <p className="entrance-christmas">{zh ? "圣诞快乐！" : "Merry Christmas!"}</p>
      : <div className="entrance-countdown-digits" role="timer" aria-live="off">
        {units.map((unit, index) => <div key={unit}>
          <strong>{values ? String(values[index]).padStart(2, "0") : "–"}</strong><span>{unit}</span>
        </div>)}
      </div>}
  </section>;
}

function WinterDecor() {
  return <div className="entrance-decor" aria-hidden="true">
    <div className="entrance-moon" />
    <div className="entrance-lights">
      {Array.from({ length: 23 }, (_, i) => <i key={i} style={{
        left: `${i * 4.6 - .6}%`,
        top: `${82 - ((i - 11) / 11) ** 2 * 41}%`,
        color: ["#ffe3a0", "#efb982", "#ce784f", "#ffe9b0"][i % 4],
      }} />)}
    </div>
    <div className="entrance-snow">
      {Array.from({ length: 42 }, (_, i) => {
        const duration = 11 + i % 13;
        return <i key={i} style={{
          left: `${(i * 37.13 + 7) % 100}%`,
          "--flake-size": `${1.5 + i % 5 * .7}px`,
          "--flake-time": `${duration}s`,
          "--flake-delay": `${-((i * 1.37) % duration)}s`,
          "--flake-opacity": .29 + i % 6 * .11,
          "--flake-drift": `${i % 2 ? 55 : -35}px`,
        } as CSSProperties} />;
      })}
    </div>
  </div>;
}

export default function MarketEntrance({ language, avatar, choices, nickname, onAvatar, onName, onLanguage, onRandomName, onEnter, entering, launchFailed }: EntranceProps) {
  const zh = language === "zh";
  return <div className="market-entrance">
    <WinterDecor />
    <header className="entrance-header">
      <span className="entrance-brand"><span aria-hidden="true">✦</span> Jingle Junction</span>
      <button type="button" className="entrance-language" onClick={onLanguage} aria-label={zh ? "Switch to English" : "切换到中文"}>{zh ? "English" : "中文"}</button>
    </header>
    <div className="entrance-content">
      <section className="entrance-intro" aria-labelledby="entrance-title">
        <p className="entrance-kicker">{zh ? "一场冬夜里的在线集市" : "An online winter market"}</p>
        <h1 id="entrance-title">{zh ? "雪落下的时候，" : "When snow falls,"}<br /><em>{zh ? "来集市碰个面。" : "meet at the market."}</em></h1>
        <p className="entrance-description">{zh ? "选一个节日角色，和朋友一起逛亮着灯的小摊、交换礼物，去摩天轮下看烟花。" : "Pick a holiday character and meet your friends for lantern-lit stalls, little gifts, and fireworks above the Ferris wheel."}</p>
        <ChristmasClock zh={zh} />
      </section>
      <section className="entrance-ticket" aria-labelledby="ticket-title">
        <div className="entrance-ticket-heading">
          <div><p className="entrance-ticket-kind">{zh ? "冬夜入场券" : "Winter market ticket"}</p>
            <h2 id="ticket-title">{zh ? "今晚，你想扮成谁？" : "Who will you be tonight?"}</h2></div>
          <span className="entrance-ticket-stamp" aria-hidden="true">✶</span>
        </div>
        <form onSubmit={event => { event.preventDefault(); if(!entering)onEnter(); }} aria-busy={entering||undefined}>
          <fieldset className="entrance-characters" disabled={entering}>
            <legend>{zh ? "选择角色" : "Choose your character"}</legend>
            <div className="entrance-character-grid">
              {choices.map(choice => <label key={choice.id} className="entrance-character">
                <input type="radio" name="market-character" value={choice.id} checked={avatar === choice.id} onChange={() => onAvatar(choice.id)} />
                <img src={`/entrance/${choice.id}.webp`} alt="" width={240} height={300} draggable={false} />
                <span>{zh ? choice.subtitle : choice.title}</span>
              </label>)}
            </div>
          </fieldset>
          <label className="entrance-name-label" htmlFor="guest-name">{zh ? "你的昵称" : "Your nickname"}</label>
          <div className="entrance-name-row">
            <input id="guest-name" value={nickname} onChange={event => onName(event.target.value)}
              disabled={entering} maxLength={12} autoComplete="nickname" aria-describedby="entrance-name-hint" />
            <button type="button" className="entrance-random" disabled={entering} onClick={onRandomName}>{zh ? "换一个" : "Surprise me"}</button>
          </div>
          <p className="entrance-name-hint" id="entrance-name-hint">{zh ? "同房间的朋友会看到这个昵称。" : "Friends in your room will see this name."}</p>
          <button type="submit" className="entrance-enter" disabled={entering}>{entering ? (zh ? "正在进入集市…" : "Entering the market…") : (zh ? "进入集市" : "Enter the market")}</button>
          {launchFailed&&<p role="alert" className="entrance-name-hint">{zh?"暂时进不去，请再试一次。":"Could not enter. Please try again."}</p>}
        </form>
      </section>
    </div>
  </div>;
}
