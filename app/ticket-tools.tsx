"use client";
import {useEffect, useState} from "react";
import {Bell, MessageSquarePlus, Tickets} from "lucide-react";

type Channel="pick"|"issues"|"notif";
type DockState={open:number;unread:number};
declare global {
  interface Window {
    marketTickets?:{counts:DockState;open:(channel:Channel)=>void};
  }
}

export default function TicketTools(){
  const [counts,setCounts]=useState<DockState|null>(null);
  useEffect(()=>{
    function sync(){setCounts(window.marketTickets?.counts??null)}
    sync();
    window.addEventListener("market-tickets-ready",sync);
    return ()=>window.removeEventListener("market-tickets-ready",sync);
  },[]);
  const buttons=[
    {channel:"pick",title:"提意见",icon:MessageSquarePlus,value:0},
    {channel:"issues",title:"工单中心",icon:Tickets,value:counts?.open??0},
    {channel:"notif",title:"通知",icon:Bell,value:counts?.unread??0},
  ] as const;
  return <span role="group" className="ticket-tools" aria-label="工单与通知" data-m0-pick-ignore="1" data-local-development-ui="1">
    {buttons.map(({channel,title,icon:Icon,value})=>{
      const label=title+(value?" · "+value+(channel==="notif"?" 条未读":" 个未关闭"):"");
      return <button key={channel} type="button" id={"m0-dock-"+channel}
        className={"ticket-tool ticket-"+channel} title={channel==="pick"?"提意见 · Shift+C":label}
        aria-label={label} disabled={counts===null} onClick={()=>window.marketTickets?.open(channel)}>
        <Icon size={17} strokeWidth={1.7} aria-hidden="true"/>
      </button>
    })}
  </span>;
}
