"use client";

import { useEffect,useEffectEvent } from "react";

export type GameInput = {
  x:number; z:number;
  yaw?:number; pitch?:number; sprint?:boolean;
  recenter?:boolean; stop?:boolean;
};
const heldKeys=new Set(["w","a","s","d","arrowleft","arrowright","arrowup","arrowdown","shift"]);
const field="input,textarea,select,[contenteditable]:not([contenteditable=false]),[role=textbox]";
const reviewOpen=()=>document.body.classList.contains("m0-workspace-open")||
  !!document.querySelector(".m0-pick-banner,.m0-notif-modal,.m0-code-fs-overlay");

export function useTownKeyboard(
  joined:boolean, blocked:boolean, publish:(next:GameInput)=>void,
  handle:(key:string)=>boolean
){
  const shortcut=useEffectEvent(handle);
  const update=useEffectEvent(publish);
  useEffect(()=>{
    if(!joined)return;
    const pressed=new Set<string>();
    const reset=()=>{
      pressed.clear();
      update({x:0,z:0,stop:true});
    };
    const refresh=()=>{
      const axis=(positive:string,negative:string)=>Number(pressed.has(positive))-Number(pressed.has(negative));
      update({
        x:axis("d","a"),z:axis("s","w"),
        yaw:axis("arrowleft","arrowright"),pitch:axis("arrowdown","arrowup"),
        sprint:pressed.has("shift")
      });
    };
    const down=(event:KeyboardEvent)=>{
      if(event.defaultPrevented||event.isComposing||event.metaKey||event.ctrlKey||event.altKey||reviewOpen())return;
      const key=event.key.toLowerCase();
      if(key!=="escape" && (event.target as Element)?.closest?.(field))return;
      if(heldKeys.has(key)){
        if(blocked)return;
        if(key!=="shift")event.preventDefault();
        if(event.repeat)return;
        pressed.add(key);refresh();
        return;
      }
      if(!event.repeat && shortcut(key))event.preventDefault();
    };
    const up=(event:KeyboardEvent)=>{
      if(pressed.delete(event.key.toLowerCase()))refresh();
    };
    const focus=(event:FocusEvent)=>{if((event.target as Element)?.closest?.(field))reset()};
    const observeReview=new MutationObserver(()=>{if(reviewOpen())reset()});
    observeReview.observe(document.body,{attributes:true,attributeFilter:["class"],childList:true});
    window.addEventListener("blur",reset);
    window.addEventListener("focusin",focus);
    window.addEventListener("keydown",down);
    window.addEventListener("keyup",up,true);
    document.addEventListener("visibilitychange",reset);
    if(blocked)reset();
    return ()=>{
      observeReview.disconnect();
      window.removeEventListener("blur",reset);
      window.removeEventListener("focusin",focus);
      window.removeEventListener("keydown",down);
      window.removeEventListener("keyup",up,true);
      document.removeEventListener("visibilitychange",reset);
      reset();
    };
  },[joined,blocked]);
}

const bindings=[
  ["W A S D","前进、左移、后退、右移"],["Shift","按住加速跑"],
  ["← →","左右旋转视角"],["↑ ↓","抬头、低头"],
  ["R","镜头回到角色背后"],["− / +","拉远、拉近"],
  ["F","互动、对话、滑下"],["1 / 2","摊位现吃、打包"],["1 / 2","长椅招手、伸懒腰"],["W / S","楼梯上楼、后退"],
  ["G","前往当前任务点"],["M","小镇地图"],
  ["J","冬日手记"],["B","背包与钱包"],
  ["C","换装"],["T","聊天，回车发送"],
  ["Q","入座点单、起身"],["P","切换乘坐视角"],
  ["V","音乐开关"],["H","隐藏或恢复界面"],
  ["K / ?","快捷键"],["Esc","关闭当前面板"],
];
export function KeyGuide(){
  return <><h2>快捷键</h2><div className="key-list">
    {bindings.map(([key,label])=><div key={label}><kbd>{key}</kbd>{label}</div>)}
  </div><p>也可以拖动鼠标转向，滚轮缩放。输入文字或处理工单时，游戏按键暂停。</p></>;
}
