import { CABIN_COUNT, RIDE_DURATION, type WheelStatus } from "../lib/ferris-wheel";

type SeatRow = {
  seat: number;
  rider: string;
  started_at: number;
  ends_at: number;
  epoch: number;
};

const reserveSeat = `
  WITH RECURSIVE cabins(seat) AS (
    VALUES(0) UNION ALL SELECT seat + 1 FROM cabins WHERE seat + 1 < ?1
  ), last_ride AS (
    SELECT epoch, ends_at FROM wheel_seats WHERE room = ?2
    ORDER BY ends_at DESC LIMIT 1
  )
  INSERT INTO wheel_seats (room, seat, rider, started_at, ends_at, epoch)
  SELECT ?2, cabins.seat, ?3, ?4, ?4 + ?5, COALESCE(
    (SELECT CASE WHEN ends_at > ?4 THEN epoch
                 ELSE ?4 - ((ends_at - epoch) % ?5) END FROM last_ride), ?4)
  FROM cabins LEFT JOIN wheel_seats AS existing ON existing.room = ?2 AND existing.seat = cabins.seat
  WHERE (existing.ends_at IS NULL OR existing.ends_at <= ?4)
    AND NOT EXISTS (SELECT 1 FROM wheel_seats WHERE room = ?2 AND rider = ?3 AND ends_at > ?4)
  ORDER BY CASE WHEN existing.rider = ?3 THEN 0 ELSE 1 END, cabins.seat
  LIMIT 1
  ON CONFLICT (room, seat) DO UPDATE SET rider = excluded.rider,
    started_at = excluded.started_at, ends_at = excluded.ends_at, epoch = excluded.epoch
  WHERE wheel_seats.ends_at <= ?4
`;

export async function handleFerrisWheel(request: Request, db: D1Database | undefined, allowedRooms: Set<string>) {
  const headers = { "Cache-Control": "no-store" };
  if (request.method !== "GET" && request.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: { ...headers, Allow: "GET, POST" } });
  }
  if (request.method === "POST" && request.headers.get("Origin") !== new URL(request.url).origin) {
    return Response.json({ error: "Invalid origin" }, { status: 403, headers });
  }
  const params = new URL(request.url).searchParams;
  const room = params.get("room") ?? "";
  const rider = params.get("rider") ?? "";
  if (!allowedRooms.has(room) || !/^[a-zA-Z0-9-]{8,64}$/.test(rider)) {
    return Response.json({ error: "Invalid room or rider" }, { status: 400, headers });
  }
  if (!db) return Response.json({ error: "Wheel is unavailable" }, { status: 503, headers });

  const now = Date.now();
  const read = db.prepare("SELECT seat, rider, started_at, ends_at, epoch FROM wheel_seats WHERE room = ? ORDER BY ends_at DESC").bind(room);
  const rows = request.method === "POST"
    ? (await db.batch<SeatRow>([db.prepare(reserveSeat).bind(CABIN_COUNT, room, rider, now, RIDE_DURATION), read]))[1].results
    : (await read.all<SeatRow>()).results;
  const active = rows.filter((seat) => seat.ends_at > now);
  const booking = active.find((seat) => seat.rider === rider);
  const status: WheelStatus = {
    serverNow: now,
    occupied: active.map(({ seat }) => seat),
    epoch: rows[0]?.epoch ?? 0,
    movingUntil: rows[0]?.ends_at ?? 0,
    ride: booking ? { seat: booking.seat, startedAt: booking.started_at, endsAt: booking.ends_at } : null,
  };
  return Response.json(status, { headers, status: request.method === "POST" && !booking ? 409 : 200 });
}
