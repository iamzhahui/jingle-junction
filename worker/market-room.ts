import { roomSocial } from "./room-social";
// Small shared-room fallback when an Ably account has not been configured.
export async function handleMarketRoom(request:Request, db:D1Database|undefined, rooms:Set<string>){
 const headers={"Cache-Control":"no-store"};
 if(request.method!=="POST") return new Response("Method not allowed",{status:405,headers});
 if(request.headers.get("Origin")!==new URL(request.url).origin) return new Response("Invalid origin",{status:403,headers});
 if(!db) return Response.json({error:"Room unavailable"},{status:503,headers});
 let body:Record<string,unknown>;try{body=await request.json();}catch{return new Response("Invalid JSON",{status:400,headers});}
 const {room,id,name,avatar}=body;
 if(typeof room!=="string"||!rooms.has(room)||typeof id!=="string"||!/^[a-zA-Z0-9-]{8,64}$/.test(id)||typeof name!=="string"||name.length>24||typeof avatar!=="string"||!["santa","elf","visitor","snowman","gingerbread","reindeer"].includes(avatar)) return new Response("Invalid player",{status:400,headers});
 const x=Number(body.x),y=Number(body.y),z=Number(body.z),facing=Number(body.facing);
 if(![x,y,z,facing].every(Number.isFinite)||Math.abs(x)>90||Math.abs(z)>90||y<-.55||y>35) return new Response("Invalid position",{status:400,headers});
 await db.prepare("CREATE TABLE IF NOT EXISTS market_guests (room TEXT NOT NULL,id TEXT NOT NULL,name TEXT NOT NULL,avatar TEXT NOT NULL,x REAL,y REAL,z REAL,facing REAL,pose TEXT,seen INTEGER,PRIMARY KEY(room,id))").run();
 const now=Date.now();
 const result=await db.batch([
 db.prepare("DELETE FROM market_guests WHERE seen < ?").bind(now-20000),
 db.prepare("INSERT INTO market_guests(room,id,name,avatar,x,y,z,facing,pose,seen) VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(room,id) DO UPDATE SET name=excluded.name,avatar=excluded.avatar,x=excluded.x,y=excluded.y,z=excluded.z,facing=excluded.facing,pose=excluded.pose,seen=excluded.seen").bind(room,id,name,avatar,x,y,z,facing,["coaster","carousel","rest","wheel","ski","slide"].includes(String(body.pose))?String(body.pose):"walk",now),
 db.prepare("SELECT id,name,avatar,x,y,z,facing,pose FROM market_guests WHERE room=? AND seen>=? ORDER BY id LIMIT 50").bind(room,now-20000)]);
 try{const social=await roomSocial(db,room,id,name,body,now);return Response.json({players:result[2].results,...social,serverNow:now},{headers});}catch{return Response.json({error:"Unable to complete social action"},{status:400,headers});}
}
