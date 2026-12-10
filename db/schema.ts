import { integer, primaryKey, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const wheelSeats = sqliteTable("wheel_seats", {
  room: text().notNull(),
  seat: integer().notNull(),
  rider: text().notNull(),
  started_at: integer().notNull(),
  ends_at: integer().notNull(),
  epoch: integer().notNull(),
}, (table) => [
  primaryKey({ columns: [table.room, table.seat] }),
  uniqueIndex("wheel_seats_room_rider").on(table.room, table.rider),
]);
