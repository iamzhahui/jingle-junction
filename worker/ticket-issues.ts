import { claimAttachments, claimStatement } from "./ticket-files";

type User = { id:string; name:string; admin:boolean };
type Input = Record<string,unknown>;
type FileMeta = Awaited<ReturnType<typeof claimAttachments>>[number];
type Target = {
  id:string; selector:string; tagName:string; text:string; role:string; comment:string;
  rect:Record<string,number>|null; screenshotId:string|null; screenshot:FileMeta|null;
};
type Reactions = { emoji:string; users:string[]; count:number }[];
type Post = { id:string; author:string; authorAccount:string; attachments:FileMeta[]; reactions:Reactions; createdAt:string };
type Comment = Post & { body:string; replyToId:string|null; mentions:string[]; editedAt:string|null };
type Issue = Post & {
  title:string; description:string; module:string; category:string; importance:string; urgency:string;
  stage:string; status:string; assignee:string; claimIntent:string; watchers:string[]; stakeholders:string[];
  pageUrl:string; targets:Target[]; updatedAt:string; claimedAt:string|null; closedAt:string|null;
};
type Ticket = {
  issue:Issue; comments:Comment[]; fileIds:string[];
  activities:{ id:string; actor:string; action:string; detail:Input; createdAt:string }[];
  followUp:{revision:number; reminders:Record<string,string>; observation:Input|null; evolution:Input|null};
};
type Notice = {kind:string; summary:string; commentId:string|null};
type NoteMap = Map<string,Notice>;
type Row = {number:number; id:string; doc:string; revision:string};
const fields = {
  module:["overview","n1","n5","n4","n6","n8","other"],
  category:["bug","feature","suggestion","question","other","plan"],
  importance:["normal","important"], urgency:["normal","urgent"], claimIntent:["handle","evaluate"],
};
const stages:Record<string,string>={unclaimed:"待认领",repairing:"正在修复",planned:"未来计划",closed:"已关闭"};
const headers = {"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
const json=(body:unknown,status=200)=>Response.json(body,{status,headers});
const unique=(names:string[])=>[...new Set(names.filter(Boolean))];
const text=(s:unknown,max=64)=>typeof s==="string" ? s.trim().slice(0,max) : "";
const isObject=(a:unknown):a is Input=>!!a&&typeof a==="object"&&!Array.isArray(a);
const items=(a:unknown)=>Array.isArray(a) ? a as unknown[] : [];
const uuid=(prefix:string)=>prefix+"_"+crypto.randomUUID();
function fail(status:number,message:string):never {
  const code=({400:"INVALID_INPUT",403:"FORBIDDEN",404:"NOT_FOUND",409:"CONFLICT",413:"TOO_LARGE"} as Record<number,string>)[status]??"REQUEST_FAILED";
  throw Object.assign(new Error(message),{status,code});
}

const schemas=new WeakMap<D1Database,Promise<unknown>>();
async function init(db:D1Database) {
  if(!schemas.has(db)) {
    schemas.set(db,db.batch([
      db.prepare("CREATE TABLE IF NOT EXISTS ticket_issues (number INTEGER PRIMARY KEY AUTOINCREMENT,id TEXT NOT NULL UNIQUE,revision TEXT NOT NULL,doc TEXT NOT NULL,summary TEXT NOT NULL)"),
      db.prepare("CREATE TABLE IF NOT EXISTS ticket_notifications (id TEXT PRIMARY KEY,recipient TEXT NOT NULL,issue_id TEXT NOT NULL REFERENCES ticket_issues(id) ON DELETE CASCADE,issue_number INTEGER NOT NULL,actor TEXT NOT NULL,title TEXT NOT NULL,comment_id TEXT,kind TEXT NOT NULL,summary TEXT NOT NULL,created_at TEXT NOT NULL,is_read INTEGER NOT NULL DEFAULT 0)"),
      db.prepare("CREATE INDEX IF NOT EXISTS ticket_inbox ON ticket_notifications(recipient,is_read,issue_number)"),
      db.prepare("CREATE INDEX IF NOT EXISTS ticket_notice_issue ON ticket_notifications(issue_id)"),
    ]).catch(error=>{schemas.delete(db);throw error;}));
  }
  await schemas.get(db);
}
async function bodyOf(request:Request):Promise<Input> {
  if(request.method==="DELETE")return {};
  if(Number(request.headers.get("content-length"))>131072)fail(413,"工单正文过长");
  const stream=request.body?.getReader();
  const decoder=new TextDecoder();
  let length=0,raw="";
  while(stream){
    const part=await stream.read();
    if(part.done)break;
    length+=part.value.byteLength;
    if(length>131072) {
      await stream.cancel();
      fail(413,"工单正文过长");
    }
    raw+=decoder.decode(part.value,{stream:true});
  }
  raw+=decoder.decode();
  let payload:unknown;
  try { payload=JSON.parse(raw); } catch { fail(400,"请输入有效的 JSON"); }
  if(!isObject(payload))fail(400,"需要对象格式的请求");
  return payload;
}
async function directory(db:D1Database) {
  const result=await db.prepare("SELECT name FROM ticket_users ORDER BY name").all<{name:string}>();
  return result.results.map(row=>row.name);
}
function names(value:unknown,people:string[]) {
  const valid=new Set(people);
  return unique(items(value).map(v=>text(v).replace(/^@+/,"")).filter(n=>valid.has(n))).slice(0,30);
}
function mentions(body:string,explicit:unknown,people:string[]) {
  // Sites display names may contain spaces or a disambiguating suffix.
  // Match the longest complete registered name, never a prefix or an e-mail.
  const directory=new Set(people);
  const found=new Set(names(explicit,people));
  for(const mention of body.matchAll(/@/g)){
    if(found.size>=30)break;
    const start=mention.index!+1;
    if(start>1&&/[a-zA-Z0-9_.-]/.test(body[start-2]))continue;
    for(let end=Math.min(body.length,start+64);end>start;end--){
      const candidate=body.slice(start,end);
      if(!directory.has(candidate))continue;
      if(end<body.length&&/[\p{L}\p{M}\p{N}_-]/u.test(body[end]))continue;
      found.add(candidate);
      break;
    }
  }
  return [...found];
}
function stage(value:unknown) {
  const s=value==="in_progress"?"repairing":text(value);
  return Object.hasOwn(stages,s)?s:"";
}
function fileIds(value:unknown) {
  if(value===undefined)return [];
  const ids=items(value);
  if(!Array.isArray(value)||ids.length>10||ids.some(x=>typeof x!=="string"||!x||x.length>100))
    fail(400,"附件编号无效或数量过多");
  return unique(ids.map(id=>text(id,100)));
}
function targets(value:unknown):Target[] {
  if(items(value).length>10)fail(400,"每个工单最多点选 10 个位置");
  return items(value).filter(isObject).map(t=>{
    const rect:Record<string,number>={};
    if(isObject(t.rect))for(const field of ["x","y","width","height"]){
      const v=t.rect[field];
      if(typeof v==="number"&&Number.isFinite(v))rect[field]=v;
    }
    return {id:uuid("t"),selector:text(t.selector,1024),tagName:text(t.tagName),text:text(t.text,300),
      role:text(t.role),comment:text(t.comment,2000),rect:Object.keys(rect).length?rect:null,
      screenshotId:text(t.screenshotId,100)||null,screenshot:null};
  });
}
function activity(ticket:Ticket,user:User,action:string,detail:Input,ts:string) {
  ticket.issue.updatedAt=ts;
  ticket.activities.push({id:uuid("ima"),actor:user.name,action,detail,createdAt:ts});
}
function notify(map:NoteMap,recipients:string[],kind:string,summary:string,commentId:string|null=null) {
  for(const name of recipients)if(name&&!map.has(name))map.set(name,{kind,summary:summary.slice(0,240),commentId});
}
function post(user:User,ts:string,prefix:string):Post {
  return {id:uuid(prefix),author:user.name,authorAccount:user.id,createdAt:ts,reactions:[],attachments:[]};
}
function create(input:Input,user:User,people:string[],ts:string,notes:NoteMap):Ticket {
  const selections=targets(input.targets);
  const description=text(input.description,8000);
  if(!description&&!selections.length&&!fileIds(input.attachmentIds).length)fail(400,"请填写问题描述、点选组件或上传附件");
  const first=description.split(/\r?\n/)[0]||selections.find(t=>t.comment)?.comment;
  const component=selections.find(t=>t.text)?.text;
  const title=text(input.title,120)||first?.slice(0,60)||(component?"关于「"+component.slice(0,30)+"」的修改建议":"集市改进建议");
  const participants=mentions(description+"\n"+selections.map(s=>s.comment).join("\n"),input.mentions,people);
  const stakeholders=unique([...names(input.stakeholders,people),...participants]);
  const chosen=(key:keyof typeof fields,defaultValue:string)=>fields[key].includes(text(input[key]))?text(input[key]):defaultValue;
  const category=chosen("category","suggestion");
  let assignee=text(input.assignee);
  if(assignee&&!people.includes(assignee))fail(400,"请选择现有成员");
  const intended=stage(input.stage);
  const initial=intended&&intended!=="closed"?intended:category==="plan"?"planned":assignee?"repairing":"unclaimed";
  if(initial==="unclaimed")assignee="";
  if(initial==="repairing"&&!assignee)assignee=user.name;
  const page=text(input.pageUrl,512);
  const issue:Issue={
    ...post(user,ts,"imi"),title,description,category,stage:initial,status:"open",assignee,stakeholders,
    module:chosen("module","other"),urgency:chosen("urgency","normal"),importance:chosen("importance","normal"),
    claimIntent:chosen("claimIntent","handle"),watchers:unique([user.name,assignee,...stakeholders]),
    targets:selections,pageUrl:/^\/[\w/-]*(?:#[\w/-]+)?$/.test(page)&&!page.startsWith("//")?page:"/",
    updatedAt:ts,claimedAt:initial==="repairing"?ts:null,closedAt:null,
  };
  const ticket:Ticket={issue,fileIds:[],activities:[],comments:[],followUp:{revision:0,reminders:{},observation:null,evolution:null}};
  activity(ticket,user,"created",{stage:initial,assignee,category,urgency:issue.urgency,importance:issue.importance},ts);
  notify(notes,[assignee],"assign","指派给你");
  notify(notes,participants,"mention","在工单中提到了你");
  notify(notes,stakeholders,"status","将你添加为相关方");
  return ticket;
}

function summary({issue,comments}:Ticket) {
  const {targets,attachments,reactions,...info}=issue;
  const files=[...targets.flatMap(t=>t.screenshot?[t.screenshot]:[]),...attachments];
  return {...info,reactions,commentCount:comments.length,targetCount:targets.length,
    attachmentCount:new Set(files.map(f=>f.id)).size,previewUrl:files.find(f=>f.image)?.url??null};
}
function watching(issue:Pick<Issue,"watchers"|"stakeholders">,user:User){
  return issue.watchers.includes(user.name)||issue.stakeholders.includes(user.name);
}
function detail({issue,comments,activities,followUp}:Ticket,number:number,user:User){
  const following=watching(issue,user);
  const {reminders,...shared}=followUp;
  const personal={following,remindAt:reminders[user.id]??null};
  return {issue:{...issue,number,isWatching:following,followUp:{...shared,personal,stakeholders:issue.stakeholders}},comments,activities};
}
function canEdit(post:Post,user:User) {
  return post.authorAccount===user.id||user.admin;
}
function patch(ticket:Ticket,input:Input,user:User,people:string[],ts:string,notes:NoteMap) {
  const {issue,followUp}=ticket;
  const claim=!issue.assignee && issue.status==="open"&&input.assignee===user.name&&input.stage==="repairing";
  const release=issue.assignee===user.name&&issue.status==="open"&&input.assignee===""&&input.stage==="unclaimed";
  const selfOnly=(claim||release)&&Object.keys(input).every(k=>["assignee","stage","claimIntent","handoffNote","actor"].includes(k));
  if(!canEdit(issue,user)&&!selfOnly)fail(403,"仅作者或管理员可编辑此工单");
  const changes:Input={};
  const oldAssignee=issue.assignee,oldStage=issue.stage,oldStatus=issue.status;
  const previous=issue.stakeholders;
  if("title" in input) {
    const title=text(input.title,120);
    if(!title)fail(400,"工单标题不能为空");
    if(issue.title!==title){changes.title=[issue.title,title];issue.title=title;}
  }
  if("description" in input){
    const description=text(input.description,8000);
    if(description!==issue.description) {
      changes.description="updated";issue.description=description;
      const tagged=mentions(description,input.mentions,people);
      notify(notes,tagged.filter(n=>!previous.includes(n)),"mention","在工单中提到了你");
      issue.stakeholders=unique([...issue.stakeholders,...tagged]);
    }
  }
  for(const field of Object.keys(fields) as (keyof typeof fields)[]){
    if(!(field in input))continue;
    const value=text(input[field]);
    if(!fields[field].includes(value))fail(400,"工单属性无效");
    if(issue[field]!==value){changes[field]=[issue[field],value];issue[field]=value;}
  }
  if("assignee" in input) {
    const person=text(input.assignee);
    if(person&&!people.includes(person))fail(400,"请选择现有成员");
    issue.assignee=person;
  }
  if("stage" in input) {
    issue.stage=stage(input.stage);
    if(!issue.stage)fail(400,"工单阶段无效");
  } else if("status" in input) {
    if(input.status!=="open"&&input.status!=="closed")fail(400,"工单状态无效");
    if(input.status!==issue.status)issue.stage=input.status==="closed"?"closed":issue.assignee?"repairing":"unclaimed";
  } else if("assignee" in input&&issue.status==="open") {
    if(issue.assignee&&issue.stage==="unclaimed")issue.stage="repairing";
    if(!issue.assignee&&issue.stage==="repairing")issue.stage="unclaimed";
  }
  issue.status=issue.stage==="closed"?"closed":"open";
  if(issue.stage==="unclaimed")issue.assignee="";
  if(issue.stage==="repairing"&&!issue.assignee)issue.assignee=user.name;
  if(issue.status!==oldStatus){
    issue.closedAt=issue.status==="closed"?ts:null;
    changes.status=[oldStatus,issue.status];
  }
  let action="updated";
  if(issue.assignee!==oldAssignee) {
    issue.claimedAt=issue.assignee?ts:null;
    changes.assignee=[oldAssignee,issue.assignee];
    action=!issue.assignee?"unassigned":oldAssignee?"transferred":issue.assignee===user.name?"claimed":"assigned";
    if(text(input.handoffNote,500))changes.handoffNote=text(input.handoffNote,500);
    notify(notes,[issue.assignee],"assign","指派给你 "+text(input.handoffNote,500));
  }
  if(issue.stage!==oldStage)changes.stage=[oldStage,issue.stage];
  if("stakeholders" in input)issue.stakeholders=names(input.stakeholders,people);
  if(previous!==issue.stakeholders) {
    changes.stakeholders=issue.stakeholders;
    notify(notes,issue.stakeholders.filter(n=>!previous.includes(n)),"status","将你添加为相关方");
  }
  issue.watchers=unique([...issue.watchers,issue.assignee,...issue.stakeholders]);
  const follow=input.followUp;
  if(isObject(follow)){
    if("remindAt" in follow) {
      const when=text(follow.remindAt);
      if(when&&!Number.isFinite(Date.parse(when)))fail(400,"回访时间无效");
      if(when)followUp.reminders[user.id]=when;
      else delete followUp.reminders[user.id];
    }
    if("observation" in follow){
      const v=follow.observation;
      followUp.observation=isObject(v)?{enabled:!!v.enabled,focus:text(v.focus,2000),until:text(v.until),status:text(v.status)}:null;
    }
    if("evolution" in follow){
      const v=follow.evolution;
      followUp.evolution=isObject(v)?{enabled:!!v.enabled,nextStep:text(v.nextStep,2000),reviewAt:text(v.reviewAt)}:null;
    }
    followUp.revision++;
    changes.followUp="updated";
  }
  if(Object.keys(changes).length){
    activity(ticket,user,action,changes,ts);
    notify(notes,unique([...issue.watchers,issue.author,oldAssignee]),claim?"claim":"status",
      changes.stage?"已将工单改为"+stages[issue.stage]:changes.assignee?"已调整工单指派":"更新了工单");
  }
}

function react(target:Post,emoji:string,user:User,notes:NoteMap,commentId:string|null) {
  if(!/^[\p{Extended_Pictographic}\p{Emoji_Component}\p{Emoji_Presentation}]+$/u.test(emoji))fail(400,"请选择一个表情");
  const existing=target.reactions.find(r=>r.emoji===emoji);
  const reaction=existing??{emoji,count:0,users:[] as string[]};
  if(!existing)target.reactions.push(reaction);
  const i=reaction.users.indexOf(user.name);
  if(i!==-1)reaction.users.splice(i,1);
  else {
    reaction.users.push(user.name);
    notify(notes,[target.author],"reaction","对你的"+(commentId?"留言":"议题")+"回应了 "+emoji,commentId);
  }
  reaction.count=reaction.users.length;
  if(!reaction.count)target.reactions=target.reactions.filter(r=>r!==reaction);
}

function commentFor(ticket:Ticket,id:string) {
  return ticket.comments.find(c=>c.id===id)??fail(404,"找不到该留言");
}
function change(ticket:Ticket,method:string,action:string,commentId:string,input:Input,
    user:User,people:string[],ts:string,notes:NoteMap):Comment|undefined {
  const {issue,comments}=ticket;
  if(action==="watch"&&method==="POST"){
    const follow=input.following??!watching(issue,user);
    if(typeof follow!=="boolean")fail(400,"关注参数无效");
    issue.watchers=issue.watchers.filter(n=>n!==user.name);
    if(follow)issue.watchers.push(user.name);
    else issue.stakeholders=issue.stakeholders.filter(n=>n!==user.name);
    return;
  }
  if(action==="reactions"&&method==="POST"){
    const id=text(input.commentId);
    react(id?commentFor(ticket,id):issue,text(input.emoji,32),user,notes,id||null);
    return;
  }
  if(action==="comments"&&!commentId&&method==="POST"){
    const body=text(input.body,8000);
    if(!body&&!fileIds(input.attachmentIds).length)fail(400,"请输入留言或上传附件");
    const replyToId=text(input.replyToId)||null;
    const parent=replyToId?commentFor(ticket,replyToId):null;
    const tagged=mentions(body,input.mentions,people);
    const comment:Comment={...post(user,ts,"imc"),body,replyToId,mentions:tagged,editedAt:null};
    comments.push(comment);
    issue.stakeholders=unique([...issue.stakeholders,...tagged]);
    issue.watchers=unique([...issue.watchers,user.name,...tagged]);
    activity(ticket,user,"commented",{commentId:comment.id,replyToId,mentions:tagged},ts);
    const preview=body.replace(/\s+/g," ").slice(0,100)||"发送了附件";
    notify(notes,tagged,"mention","在留言中提到了你 · "+preview,comment.id);
    if(parent)notify(notes,[parent.author],"reply","回复了你的留言 · "+preview,comment.id);
    notify(notes,unique([...issue.watchers,issue.assignee,issue.author]),"reply",preview,comment.id);
    return comment;
  }
  if(action==="comments"&&commentId&&(method==="PATCH"||method==="DELETE")){
    const comment=commentFor(ticket,commentId);
    if(!canEdit(comment,user))fail(403,"仅留言人或管理员可修改此留言");
    if(method==="DELETE"){
      ticket.comments=comments.filter(c=>c!==comment);
      for(const c of comments)if(c.replyToId===comment.id)c.replyToId=null;
    }else{
      const body=text(input.body,8000);
      if(!body&&!comment.attachments.length)fail(400,"留言内容不能为空");
      const tagged=mentions(body,input.mentions,people);
      notify(notes,tagged.filter(n=>!comment.mentions.includes(n)),"mention","在留言中提到了你 · "+body.slice(0,100),comment.id);
      issue.stakeholders=unique([...issue.stakeholders,...tagged]);
      issue.watchers=unique([...issue.watchers,...tagged]);
      comment.body=body;
      comment.mentions=tagged;
      comment.editedAt=ts;
    }
    issue.updatedAt=ts;
    return;
  }
  if(!action&&method==="PATCH"){
    patch(ticket,input,user,people,ts,notes);
    return;
  }
  fail(405,"工单接口不支持该操作");
}

function allFiles(ticket:Ticket) {
  return unique([...ticket.issue.attachments.map(f=>f.id),...ticket.issue.targets.map(t=>t.screenshotId||""),
    ...ticket.comments.flatMap(c=>c.attachments.map(f=>f.id))]);
}

// The mutation UUID is the write token. Later statements see it only when the
// CAS won, so a revision retry never leaks a duplicate notification or claim.
async function save(db:D1Database,row:Row|null,ticket:Ticket,notes:NoteMap,user:User,ts:string,
    newFiles:string[],removedComment:string) {
  const {issue}=ticket;
  const revision=crypto.randomUUID();
  ticket.fileIds=allFiles(ticket);
  const doc=JSON.stringify(ticket),short=JSON.stringify(summary(ticket));
  if(new TextEncoder().encode(doc+short).byteLength>1850000)fail(413,"工单已接近存储上限，请另开工单");
  const write=row
    ? db.prepare("UPDATE ticket_issues SET revision=?,doc=?,summary=? WHERE id=? AND revision=? RETURNING number")
        .bind(revision,doc,short,row.id,row.revision)
    : db.prepare("INSERT INTO ticket_issues(id,revision,doc,summary) VALUES(?,?,?,?) RETURNING number")
        .bind(issue.id,revision,doc,short);
  const statements=[write];
  if(newFiles.length)statements.push(claimStatement(db,user,newFiles,issue.id,revision));
  if(removedComment)statements.push(db.prepare(`DELETE FROM ticket_notifications WHERE issue_id=? AND comment_id=?
    AND EXISTS (SELECT 1 FROM ticket_issues WHERE id=? AND revision=?)`).bind(issue.id,removedComment,issue.id,revision));
  notes.delete(user.name);
  if(notes.size) {
    const batch=[...notes].map(([name,notice])=>({name,...notice}));
    statements.push(db.prepare(`INSERT INTO ticket_notifications
      (id,recipient,issue_id,issue_number,actor,title,comment_id,kind,summary,created_at)
      SELECT 'imn_' || lower(hex(randomblob(16))),u.id,i.id,i.number,?,?,
             json_extract(n.value,'$.commentId'),json_extract(n.value,'$.kind'),json_extract(n.value,'$.summary'),?
      FROM ticket_issues i, json_each(?) AS n JOIN ticket_users u ON u.name=json_extract(n.value,'$.name')
      WHERE i.id=? AND i.revision=? AND u.id<>?`).bind(user.name,issue.title,ts,JSON.stringify(batch),issue.id,revision,user.id));
  }
  try {
    const [result]=await db.batch<{number:number}>(statements);
    return result.results[0]?.number;
  } catch(error) {
    if(newFiles.length && String(error).includes("ticket_file_claims"))fail(409,"附件已绑定或不可用，请重新上传");
    throw error;
  }
}

async function writeIssue(request:Request,db:D1Database,user:User,number:number,action:string,commentId:string) {
  const input=await bodyOf(request);
  const people=await directory(db);
  const attachments = request.method==="POST"&&(!number||action==="comments")?fileIds(input.attachmentIds):[];
  let files:FileMeta[]|undefined;
  for(let attempt=0;attempt<4;attempt++){
    const row=number?await getRow(db,number):null;
    if(row&&!action&&request.method==="DELETE"){
      const t=JSON.parse(row.doc) as Ticket;
      if(!canEdit(t.issue,user))fail(403,"仅作者或管理员可删除工单");
      const result=await db.prepare("DELETE FROM ticket_issues WHERE id=? AND revision=? RETURNING number")
        .bind(row.id,row.revision).first();
      if(!result)continue;
      return json({ok:true,number});
    }
    const notes:NoteMap=new Map(),ts=new Date().toISOString();
    const ticket=row?JSON.parse(row.doc) as Ticket:create(input,user,people,ts,notes);
    const newPost=row?change(ticket,request.method,action,commentId,input,user,people,ts,notes):ticket.issue;
    const photoIds=row?[]:ticket.issue.targets.flatMap(t=>t.screenshotId?[t.screenshotId]:[]);
    const ids=unique([...attachments,...photoIds]);
    if(newPost&&ids.length){
      files??=await claimAttachments(db,user,ids);
      const find=(id:string)=>files?.find(f=>f.id===id)??fail(409,"找不到有效的附件");
      newPost.attachments=attachments.map(find);
      if(!row)for(const target of ticket.issue.targets)if(target.screenshotId) {
        const screenshot=find(target.screenshotId);
        if(!screenshot.image)fail(400,"点选截图必须为图片");
        target.screenshot=screenshot;
      }
    }
    const saved=await save(db,row,ticket,notes,user,ts,ids,request.method==="DELETE"?commentId:"");
    if(saved)return json(detail(ticket,saved,user),newPost?201:200);
  }
  fail(409,"多人同时修改了工单，请刷新后重试");
}

async function getRow(db:D1Database,number:number) {
  return (await db.prepare("SELECT number,id,doc,revision FROM ticket_issues WHERE number=?").bind(number).first<Row>())
    ??fail(404,"找不到工单 #"+number);
}

function matches(issue:ReturnType<typeof summary>&{number:number},q:URLSearchParams,user:User){
  for(const field of ["status","stage","category","module","urgency","importance","assignee"] as const) {
    const value=q.get(field);
    if(!value||value==="all")continue;
    const match=field==="assignee"&&value==="__unassigned__"?"":field==="stage"?stage(value):value;
    if(issue[field]!==match)return false;
  }
  const scope=q.get("scope");
  if(scope==="created"&&issue.authorAccount!==user.id)return false;
  if(scope==="assigned"&&issue.assignee!==user.name)return false;
  if(scope==="watching"&&!watching(issue,user))return false;
  const query=q.get("q")?.trim().toLowerCase();
  return !query||query.replace(/^#/,"")===String(issue.number)||
    [issue.title,issue.description,issue.author,issue.assignee].some(value=>value.toLowerCase().includes(query));
}

async function list(db:D1Database,q:URLSearchParams,user:User) {
  const counts:Record<string,number>={all:0,open:0,closed:0,unclaimed:0,repairing:0,planned:0};
  const {results}=await db.prepare(`SELECT i.number,i.summary,COALESCE(u.n,0) AS unread
    FROM ticket_issues i LEFT JOIN (SELECT issue_id,COUNT(*) AS n FROM ticket_notifications
    WHERE recipient=? AND is_read=0 GROUP BY issue_id) u ON i.id=u.issue_id`).bind(user.id)
    .all<{number:number;summary:string;unread:number}>();
  const issues=results.flatMap(row=>{
    const i={...JSON.parse(row.summary) as ReturnType<typeof summary>,number:row.number};
    counts.all++;
    if(i.status==="open")counts.open++;
    counts[i.stage]++;
    return matches(i,q,user)?[{...i,unreadCount:row.unread,isWatching:watching(i,user)}]:[];
  });
  issues.sort((a,b)=>Number(a.status==="closed")-Number(b.status==="closed")||
    Number(b.urgency==="urgent")-Number(a.urgency==="urgent")||
    Number(b.importance==="important")-Number(a.importance==="important")||
    b.updatedAt.localeCompare(a.updatedAt)||b.number-a.number);
  return {counts,issues,people:await directory(db)};
}

async function exportMarkdown(db:D1Database,q:URLSearchParams,user:User) {
  if(!q.has("status"))q.set("status","open");
  const {issues}=await list(db,q,user);
  const lines=["# 圣诞集市工单（"+issues.length+"）"];
  const escaped=(s:string)=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll("![","\\![");
  const files=(fs:FileMeta[])=>fs.forEach(f=>lines.push("- "+escaped(f.name)+" · "+f.url));
  // Fetch selected documents in batches instead of one D1 query per issue.
  for(let n=0;n<issues.length;n+=10) {
    const group=issues.slice(n,n+10);
    const {results}=await db.prepare("SELECT id,doc FROM ticket_issues WHERE id IN (SELECT value FROM json_each(?))")
      .bind(JSON.stringify(group.map(i=>i.id))).all<{id:string;doc:string}>();
    for(const i of group) {
      const row=results.find(r=>r.id===i.id);
      if(!row)continue;
      const {issue,comments}=JSON.parse(row.doc) as Ticket;
      lines.push("","## #"+i.number+" "+escaped(issue.title),"",
        [stages[issue.stage],issue.author,issue.assignee||"待认领",issue.updatedAt].map(escaped).join(" · "),"",escaped(issue.description));
      for(const t of issue.targets) {
        lines.push("- "+escaped([t.selector,t.text,t.comment].filter(Boolean).join(" · ")));
        if(t.screenshot)files([t.screenshot]);
      }
      files(issue.attachments);
      for(const c of comments) {
        lines.push("","**"+escaped(c.author)+"** · "+c.createdAt,"",escaped(c.body));
        files(c.attachments);
      }
    }
  }
  return new Response(lines.join("\n"),{headers:{...headers,"Content-Type":"text/markdown; charset=utf-8",
    "Content-Disposition":'inline; filename="tickets-export.md"'}});
}

async function inbox(db:D1Database,q:URLSearchParams,user:User,input?:Input){
  if(input) {
    let filter="1";
    const params:(string|number)[]=[user.id];
    if(input.all!==true){
      const ids=items(input.ids).concat(input.id??[]).map(id=>text(id)).filter(Boolean);
      const numbers=items(input.issueNumbers).concat(input.issueNumber??[]).map(Number).filter(Number.isSafeInteger);
      if(!ids.length&&!numbers.length)fail(400,"请选择要标记已读的通知");
      filter=ids.length?"id IN (SELECT value FROM json_each(?))":"issue_number IN (SELECT value FROM json_each(?))";
      params.push(JSON.stringify(ids.length?ids:numbers));
    }
    await db.prepare("UPDATE ticket_notifications SET is_read=1 WHERE recipient=? AND is_read=0 AND "+filter)
      .bind(...params).run();
  }
  const unreadCount=await db.prepare("SELECT COUNT(*) AS n FROM ticket_notifications WHERE recipient=? AND is_read=0")
    .bind(user.id).first<number>("n");
  if(input)return json({ok:true,unreadCount});
  const kind=q.get("kind");
  const limit=Math.min(300,Math.max(1,Math.floor(Number(q.get("limit"))||120)));
  const filters=["recipient=?"];
  const bindings:string[]=[user.id];
  if(["1","true"].includes(q.get("unreadOnly")??""))filters.push("is_read=0");
  if(kind==="status")filters.push("kind IN ('assign','claim','status','follow_up')");
  else if(kind&&kind!=="all"){filters.push("kind=?");bindings.push(kind);}
  const {results}=await db.prepare(`SELECT id,actor,issue_id AS issueId,issue_number AS issueNumber,title AS issueTitle,
    comment_id AS commentId,kind,summary,is_read AS read,created_at AS createdAt FROM ticket_notifications
    WHERE ${filters.join(" AND ")} ORDER BY created_at DESC,rowid DESC LIMIT ?`).bind(...bindings,limit).all();
  return json({unreadCount,items:results.map(n=>({...n,recipient:user.name,read:!!n.read}))});
}

export async function handleTicketIssues(request:Request,db:D1Database,user:User):Promise<Response>{
  try{
    if(!user?.id||!user.name)fail(401,"请先登录工单中心");
    const {pathname,searchParams:q}=new URL(request.url);
    const method=request.method;
    const route=pathname.replace(/\/$/,"");
    const base="/api/v1/improvement-issues";
    await init(db);
    if(route==="/api/v1/directory"&&method==="GET")return json({people:await directory(db)});
    if(route==="/api/v1/notifications"&&method==="GET")return await inbox(db,q,user);
    if(route==="/api/v1/notifications/read"&&method==="POST")return await inbox(db,q,user,await bodyOf(request));
    if(route===base+"/export"&&method==="GET")return await exportMarkdown(db,q,user);
    if(route===base){
      if(method==="GET")return json(await list(db,q,user));
      if(method==="POST")return await writeIssue(request,db,user,0,"","");
    }
    const match=/^\/api\/v1\/improvement-issues\/([1-9]\d{0,14})(?:\/(watch|reactions|comments)(?:\/([\w-]+))?)?$/.exec(route);
    if(match&&(!match[3]||match[2]==="comments")){
      const number=Number(match[1]);
      if(method==="GET"&&!match[2]){
        const row=await getRow(db,number);
        return json(detail(JSON.parse(row.doc) as Ticket,number,user));
      }
      if(["POST","PATCH","DELETE"].includes(method))return await writeIssue(request,db,user,number,match[2]||"",match[3]||"");
    }
    return json({code:"NOT_FOUND",message:"未知的工单接口"},404);
  }catch(error){
    if(error instanceof Error&&"status" in error&&"code" in error&&typeof error.status==="number") {
      return json({code:error.code,message:error.message},error.status);
    }
    console.error("Ticket operation failed",error instanceof Error?error.name:"unknown error");
    return json({code:"INTERNAL_ERROR",message:"工单服务暂时不可用，请稍后重试"},500);
  }
}
