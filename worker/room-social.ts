type Guest = {id:string;name:string};
export async function roomSocial(db:D1Database,room:string,id:string,name:string,body:Record<string,unknown>,now:number){
 await db.batch([
 db.prepare("CREATE TABLE IF NOT EXISTS market_mail (event TEXT,recipient TEXT,room TEXT,sender TEXT,payload TEXT,expires INTEGER,PRIMARY KEY(event,recipient))"),
 db.prepare("CREATE TABLE IF NOT EXISTS slide_queue (room TEXT,rider TEXT,starts INTEGER,PRIMARY KEY(room,rider))")]);
 await db.prepare("DELETE FROM market_mail WHERE expires<? OR recipient NOT IN (SELECT id FROM market_guests WHERE seen>=?)").bind(now,now-20000).run();
 if(body.leave===true){await db.batch([db.prepare("DELETE FROM market_guests WHERE room=? AND id=?").bind(room,id),db.prepare("DELETE FROM market_mail WHERE room=? AND (recipient=? OR sender=?)").bind(room,id,id),db.prepare("DELETE FROM slide_queue WHERE room=? AND rider=? AND starts>?").bind(room,id,now)]);return {events:[]};}
 if(Array.isArray(body.ack))for(const event of body.ack.slice(0,40))if(typeof event==="string")await db.prepare("DELETE FROM market_mail WHERE event=? AND recipient=? AND room=?").bind(event,id,room).run();
 const action=body.action as Record<string,unknown>|undefined;
 let startsAt:number|undefined;
 if(action){
  if(typeof action.id!=="string"||!/^[\w-]{8,80}$/.test(action.id))throw new Error("Invalid event");
  const guests=(await db.prepare("SELECT id,name FROM market_guests WHERE room=? AND seen>=?").bind(room,now-20000).all<Guest>()).results;
  const payload:Record<string,unknown>={id:action.id,from:id,name,kind:action.kind};
  if(action.kind==="chat"){
   if(typeof action.text!=="string"||!action.text.trim()||action.text.length>200)throw new Error("Invalid message");payload.text=action.text.trim();
  }else if(action.kind==="gift"){
   const item=action.item as Record<string,unknown>;
   if(!item||typeof item.id!=="string"||typeof item.title!=="string"||item.title.length>80||typeof item.icon!=="string"||item.icon.length>12)throw new Error("Invalid gift");
   if(!guests.some(g=>g.id===action.to&&g.id!==id))throw new Error("Recipient offline");payload.item=item;
  }else if(action.kind==="invite"){
   if(!["ski","slide","wheel"].includes(String(action.activity)))throw new Error("Invalid activity");payload.activity=action.activity;startsAt=now+12000;payload.startsAt=startsAt;
  }else if(action.kind==="slide"){
   await db.batch([db.prepare("DELETE FROM slide_queue WHERE starts<?").bind(now-6000),db.prepare("INSERT INTO slide_queue(room,rider,starts) SELECT ?,?,MAX(?,COALESCE(MAX(starts)+2000,?)) FROM slide_queue WHERE room=? ON CONFLICT(room,rider) DO UPDATE SET starts=excluded.starts WHERE slide_queue.starts<?").bind(room,id,now+900,now+900,room,now-5000)]);
   const reservation=await db.prepare("SELECT starts FROM slide_queue WHERE room=? AND rider=?").bind(room,id).first<{starts:number}>();startsAt=reservation?.starts;
  }else throw new Error("Unknown action");
  if(action.kind!=="slide"){
   const recipients=guests.filter(g=>g.id!==id&&(!action.to||action.to===g.id));
   if(recipients.length)await db.batch(recipients.map(g=>db.prepare("INSERT OR IGNORE INTO market_mail(event,recipient,room,sender,payload,expires) VALUES(?,?,?,?,?,?)").bind(action.id,g.id,room,id,JSON.stringify(payload),now+30000)));
  }
 }
 const rows=await db.prepare("SELECT payload FROM market_mail WHERE room=? AND recipient=? AND expires>=? ORDER BY rowid LIMIT 40").bind(room,id,now).all<{payload:string}>();
 return {events:rows.results.map(r=>JSON.parse(r.payload)),startsAt};
}
