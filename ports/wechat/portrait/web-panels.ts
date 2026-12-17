type Action={label:string;hint?:string;run:()=>void};
type Panel={title:string;subtitle?:string;body?:string;image?:any;groups?:{title:string;items:Action[]}[];actions?:Action[]};
type Hit={x:number;y:number;w:number;h:number;run:()=>void};
export function webPanels(redraw:()=>void){
 let item:Panel|null=null, hits:Hit[]=[], scroll=0,max=0,touch:{y:number;offset:number}|null=null;
 function close(){item=null;hits=[];redraw();}
 return {get open(){return !!item},close,set(v:Panel){item=v;scroll=0;redraw()},
 paint(c:any,w:number,h:number,top:number,bot:number){
  if(!item)return;
  const p=item,image=p.image?.drawable,pw=Math.min(430,w-24),bx=(w-pw)/2,x=bx+19,iw=pw-38;
  const fill=(x:number,y:number,w:number,h:number,r:number,bg:string)=>{c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();c.fillStyle=bg;c.fill();};
  const text=(s:string,x:number,y:number,font:string,color:string,w:number)=>{c.font=font;c.fillStyle=color;c.textAlign="left";c.textBaseline="top";c.fillText(s,x,y,w);};
  const tx=image?x+iw*.35:x, tw=x+iw-tx, rows:string[]=[];c.font="14px sans-serif";
  if(p.body)for(const raw of p.body.split("\n")){let l="";for(const ch of raw){if(l&&c.measureText(l+ch).width>tw){rows.push(l);l=ch;}else l+=ch;}rows.push(l);}
  const body=Math.max(image?106:0,rows.length*23);
  const tall=108+Number(!!p.subtitle)*23+body+(p.groups??[]).reduce((n,g)=>n+35+Math.ceil(g.items.length/2)*56,0)+(p.actions?.length??0)*50;
  const ph=Math.min(tall,bot-top-14),y=(top+bot-ph)/2;
  max=Math.max(0,tall-ph);scroll=Math.min(scroll,max);hits=[];
  c.fillStyle="rgba(0,0,0,.5)";c.fillRect(0,0,w,h);fill(bx,y,pw,ph,21,"#0b1a2b");
  c.save();c.beginPath();c.rect(x,y+9,iw,ph-18);c.clip();
  let yy=y+17-scroll;
  text("✦ JINGLE JUNCTION / WINTER FESTIVAL",x,yy,"bold 10px Georgia","#f7ca83",iw-30);yy+=24;
  text(p.title,x,yy,"bold 26px Songti SC, serif","#fff4e0",iw-28);yy+=37;
  if(p.subtitle){text(p.subtitle,x,yy,"14px sans-serif","#d4dce4",iw);yy+=24;}
  if(image?.width&&image?.height)c.drawImage(p.image,x,yy,iw*.30,Math.min(body,iw*.30*p.image.height/p.image.width));
  rows.forEach((l,i)=>text(l,tx,yy+i*23,"14px sans-serif","#d4dce4",tw));
  yy+=body+9;
  const button=(a:Action,x:number,yb:number,w:number,primary:boolean)=>{fill(x,yb,w,45,primary?20:10,primary?"#f7ce8d":"#213043");text(a.label,x+9,yb+(a.hint?7:13),"bold 13px sans-serif",primary?"#201808":"#fff4e0",w-18);if(a.hint)text(a.hint,x+9,yb+25,"11px sans-serif","#f2ca86",w-18);
    const t=Math.max(y+9,yb),end=Math.min(y+ph-9,yb+45);if(end>t)hits.push({x,y:t,w,h:end-t,run:a.run});};
  for(const g of p.groups??[]){text(g.title,x,yy,"bold 16px sans-serif","#fff4e0",iw);yy+=35;const cw=(iw-8)/2;g.items.forEach((a,i)=>button(a,x+i%2*(cw+8),yy+Math.floor(i/2)*56,cw,false));yy+=Math.ceil(g.items.length/2)*56;}
  for(const a of p.actions??[]){button(a,x,yy,iw,true);yy+=50;}
  c.restore();fill(x+iw-34,y+7,39,39,13,"#0b1a2b");text("×",x+iw-24,y+12,"25px sans-serif","#fff4e0",39);hits.push({x:x+iw-34,y:y+7,w:39,h:39,run:close});
 },
 touch(phase:string,x:number,y:number){if(!item)return false;if(phase==="pointerdown")touch={y,offset:scroll};
  else if(phase==="pointermove"&&touch){scroll=Math.max(0,Math.min(max,touch.offset+touch.y-y));redraw();}
  else if(phase==="pointerup"){const down=touch;touch=null;if(down&&Math.abs(down.y-y)<9)hits.slice().reverse().find(v=>x>=v.x&&x<=v.x+v.w&&y>=v.y&&y<=v.y+v.h)?.run();}
  else touch=null;return true;}
 };
}
