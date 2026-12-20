import { rejectsMarketNoteField } from "./market-note-policy";
import { CINEMA_SEATS, NOTE_LIFETIME, type CinemaStatus, type MarketNotes } from "../lib/market-cabins";

const noCache = { "Cache-Control": "no-store" };
const seatTimeout = 55_000;
const guestId = /^[a-zA-Z0-9-]{8,64}$/;
const notePageSize = 80;

const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: noCache });
const sameOrigin = (request: Request) => request.headers.get("Origin") === new URL(request.url).origin;

export async function handleCinema(request: Request, db: D1Database | undefined, rooms: Set<string>) {
  if (!["GET", "POST"].includes(request.method)) return reply({ error: "method" }, 405);
  if (request.method === "POST" && !sameOrigin(request)) return reply({ error: "origin" }, 403);
  if (!db) return reply({ error: "unavailable" }, 503);
  const { searchParams } = new URL(request.url);
  const room = searchParams.get("room") ?? "";
  const guest = searchParams.get("guest") ?? "";
  if (!rooms.has(room) || !guestId.test(guest)) return reply({ error: "guest" }, 400);
  await db.prepare(`
    CREATE TABLE IF NOT EXISTS cinema_seats (
      room TEXT NOT NULL, seat INTEGER NOT NULL, guest TEXT NOT NULL, expires INTEGER NOT NULL,
      PRIMARY KEY (room, seat), UNIQUE (room, guest)
    )
  `).run();
  const now = Date.now();
  const clean = db.prepare("DELETE FROM cinema_seats WHERE room = ? AND expires <= ?").bind(room,now);
  const read = db.prepare("SELECT seat, guest FROM cinema_seats WHERE room = ? AND expires > ? ORDER BY seat").bind(room,now);
  let results: { seat: number; guest: string }[];
  let expectedSeat: number | undefined;
  let heartbeat = false;
  if (request.method === "POST") {
    const body = await request.json<{ action?: string; seat?: number }>().catch(() => null);
    if (!body) return reply({ error: "body" }, 400);
    let change: D1PreparedStatement;
    if (body.action === "leave") {
      change = db.prepare("DELETE FROM cinema_seats WHERE room = ? AND guest = ?").bind(room,guest);
    } else if (body.action === "heartbeat") {
      heartbeat = true;
      change = db.prepare("UPDATE cinema_seats SET expires = ? WHERE room = ? AND guest = ? AND expires > ?")
        .bind(now+seatTimeout,room,guest,now);
    } else if (body.action === "sit" && Number.isInteger(body.seat) && body.seat! >= 0 && body.seat! < CINEMA_SEATS) {
      expectedSeat = body.seat!;
      change = db.prepare(`
        INSERT INTO cinema_seats (room, seat, guest, expires) VALUES (?, ?, ?, ?)
        ON CONFLICT DO NOTHING
      `).bind(room,expectedSeat,guest,now+seatTimeout);
    } else {
      return reply({ error: "seat" }, 400);
    }
    results = (await db.batch<{ seat: number; guest: string }>([clean,change,read]))[2].results;
  } else {
    results = (await db.batch<{ seat: number; guest: string }>([clean,read]))[1].results;
  }
  const seat = results.find(row => row.guest === guest)?.seat ?? null;
  const data: CinemaStatus = { seat, occupied:results.map(row=>row.seat) };
  const conflict = (expectedSeat !== undefined && seat !== expectedSeat) || (heartbeat && seat === null);
  return reply(data, conflict ? 409 : 200);
}

function prepareNotes(db: D1Database) {
  return db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS market_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT, guest TEXT NOT NULL, name TEXT NOT NULL,
      text TEXT NOT NULL, created_at INTEGER NOT NULL
    )`),
    db.prepare("CREATE INDEX IF NOT EXISTS market_notes_age ON market_notes (created_at)"),
    db.prepare("CREATE INDEX IF NOT EXISTS market_notes_guest_age ON market_notes (guest, created_at)"),
  ]);
}

let nextNotesCleanup = 0;
export async function pruneMarketNotes(db: D1Database | undefined) {
  const now=Date.now();
  if (!db || now < nextNotesCleanup) return;
  nextNotesCleanup=now+15*60*1000;
  try {
    await prepareNotes(db);
    await db.prepare("DELETE FROM market_notes WHERE created_at <= ?").bind(now-NOTE_LIFETIME).run();
  } catch (error) {
    nextNotesCleanup=now+60_000;
    console.error("Market note cleanup failed",error);
  }
}

export async function handleMarketNotes(request: Request, db: D1Database | undefined, extraTerms?: string) {
  if (!["GET", "POST"].includes(request.method)) return reply({ error: "method" }, 405);
  if (request.method === "POST" && !sameOrigin(request)) return reply({ error: "origin" }, 403);
  if (!db) return reply({ error: "unavailable" }, 503);
  const { searchParams } = new URL(request.url);
  const before = searchParams.get("before");
  if (before !== null && (!/^\d+$/.test(before) || !Number.isSafeInteger(Number(before)))) {
    return reply({ error:"cursor" },400);
  }
  await prepareNotes(db);
  const now = Date.now();
  const cutoff = now-NOTE_LIFETIME;
  const clean = db.prepare("DELETE FROM market_notes WHERE created_at <= ?").bind(cutoff);
  const read = db.prepare(`
    SELECT id, name, text, created_at AS createdAt FROM market_notes
    WHERE created_at > ? AND id < ? ORDER BY id DESC LIMIT ?
  `).bind(cutoff,before === null ? Number.MAX_SAFE_INTEGER : Number(before),notePageSize+1);
  const format = (notes: MarketNotes["notes"]): MarketNotes => ({
    notes: notes.slice(0,notePageSize),
    olderThan: notes.length > notePageSize ? notes[notePageSize-1].id : null,
  });
  if (request.method === "GET") {
    const results = await db.batch<MarketNotes["notes"][number]>([clean,read]);
    return reply(format(results[1].results));
  }
  const body = await request.json<{ name?: string; guest?: string; text?: string }>().catch(() => null);
  if (!body || typeof body.name !== "string" || typeof body.text !== "string" ||
      typeof body.guest !== "string" || !guestId.test(body.guest)) return reply({ error:"note" },400);
  const name = body.name.trim();
  const text = body.text.trim();
  if (!name || name.length > 12 || !text || text.length > 160) return reply({ error:"note" },400);
  if (rejectsMarketNoteField(name, extraTerms) || rejectsMarketNoteField(text, extraTerms)) return reply({ error:"note_rejected" },422);
  const write = db.prepare(`
    INSERT INTO market_notes (guest, name, text, created_at)
    SELECT ?, ?, ?, ?
    WHERE NOT EXISTS (SELECT 1 FROM market_notes WHERE guest = ? AND created_at > ?)
  `).bind(body.guest,name,text,now,body.guest,now-5000);
  const results = await db.batch<MarketNotes["notes"][number]>([clean,write,read]);
  if (!results[1].meta.changes) return reply({ error:"rate" },429);
  return reply(format(results[2].results),201);
}
