import {timingSafeEqual} from "node:crypto";
import {handleTicketFiles} from "./ticket-files";
import {handleTicketIssues} from "./ticket-issues";

type Bindings = Cloudflare.Env & {
  JJ_TICKETS_TOKEN?:string;
  JJ_TICKETS_IDENTITY?:string;
};
const session = "/api/auth/me";
const uploads = "/api/v1/platform-feedback/attachments";
const agent = {id:"cli:codex",name:"Codex",admin:true};
const privateHeaders={"cache-control":"private, no-store","x-content-type-options":"nosniff"};
const respond=(status:number,message:string,extra:Record<string,unknown>={})=>
  Response.json({message,...extra},{status,headers:privateHeaders});

export function ticketPath(path:string){
  return path===session||/^\/api\/v1\/(directory|improvement-issues|notifications|platform-feedback\/attachments)(\/|$)/.test(path);
}

async function digest(value:string){
  return new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value)));
}

const registries=new WeakMap<D1Database,Promise<unknown>>();
function registry(db:D1Database){
  if(!registries.has(db)){
    registries.set(db,db.batch([
      db.prepare("CREATE TABLE IF NOT EXISTS ticket_users(id TEXT PRIMARY KEY NOT NULL,name TEXT NOT NULL UNIQUE)"),
      db.prepare("INSERT OR IGNORE INTO ticket_users(id,name) VALUES(?,?)").bind(agent.id,agent.name),
    ]).catch(e=>{registries.delete(db);throw e}));
  }
  return registries.get(db)!;
}

// Identity is supplied by the Sites dispatcher, never by a game nickname,
// the development-only name selector, or fields in a submitted ticket.
async function member(db:D1Database,headers:Headers,subject:string){
  const hash=Array.from(await digest(subject),b=>b.toString(16).padStart(2,"0")).join("");
  const id="site:"+hash;
  const find=()=>db.prepare("SELECT name FROM ticket_users WHERE id=?").bind(id).first<string>("name");
  let name=await find();
  if(!name){
    let display="";
    if(headers.get("oai-authenticated-user-full-name-encoding")==="percent-encoded-utf-8"){
      try{display=decodeURIComponent(headers.get("oai-authenticated-user-full-name")||"")}catch{}
    }
    const base=display.normalize("NFC").trim().replace(/[^\p{L}\p{M}\p{N} _.-]/gu,"").trim().slice(0,42);
    const label=base||("访客-"+hash.slice(0,8));
    for(const candidate of [label,label+"-"+hash.slice(0,12)]){
      await db.prepare("INSERT OR IGNORE INTO ticket_users(id,name) VALUES(?,?)").bind(id,candidate).run();
      name=await find();
      if(name)break;
    }
  }
  if(!name)throw new Error("Member registration unavailable");
  return {id,name,admin:false};
}

export async function handleTickets(request:Request,env:Bindings){
  try {
    const url=new URL(request.url);
    const db=env.DB;
    if(!db)return respond(503,"工单数据库尚未绑定");
    const headers=request.headers;
    const auth=headers.get("Authorization");
    const subject=headers.get("oai-authenticated-user-id");
    const origin=headers.get("origin");
    if((origin&&origin!==url.origin)||headers.get("sec-fetch-site")==="cross-site")
      return respond(403,"请在本站使用工单中心");
    if(auth!==null){
      const token=env.JJ_TICKETS_TOKEN;
      if(!token||token.length<32||!auth.startsWith("Bearer ")||
          !timingSafeEqual(await digest(token),await digest(auth.slice(7))))
        return respond(401,"工单 CLI 认证失败");
    }else{
      // Do not trust public clients forwarding identity headers to a standalone Worker.
      if(!import.meta.env.DEV && env.JJ_TICKETS_IDENTITY!=="sites")
        return respond(503,"工单中心尚未配置受信任的站点登录");
      if(!subject||!headers.get("oai-authenticated-user-email"))
        return respond(401,"请登录后使用工单中心",{loginUrl:"/signin-with-chatgpt"});
      if(!["GET","HEAD"].includes(request.method)&&origin!==url.origin)
        return respond(403,"请从本站提交工单");
    }
    await registry(db);
    const user=auth!==null?agent:await member(db,headers,subject!);
    if(url.pathname===session){
      if(request.method!=="GET")return respond(405,"仅支持查询");
      return Response.json({user:{name:user.name,role:user.admin?"owner":"reviewer",verifiedAccount:user.id},
        isLocalPreview:false},{headers:privateHeaders});
    }
    return url.pathname.startsWith(uploads)
      ?await handleTicketFiles(request,db,user)
      :await handleTicketIssues(request,db,user);
  }catch(error){
    console.error("Tickets unavailable",error instanceof Error?error.name:"error");
    return respond(503,"工单服务暂时不可用");
  }
}
