export const CABINS = [
  { id: "restaurant", zh: "松木餐厅", en: "Pine Table", sign: "PINE TABLE", x: -24, z: -19, yaw: 1.20, wall: 0x985145, roof: 0x6e252e, trim: 0xffbe75 },
  { id: "vintage", zh: "铃铛中古店", en: "Bell & Bauble", sign: "BELL & BAUBLE", x: -19, z: 18, yaw: 1.98, wall: 0x4d7b62, roof: 0x244939, trim: 0xffd18b },
  { id: "cinema", zh: "星光电影院", en: "Starlight Cinema", sign: "STARLIGHT", x: 17, z: 19, yaw: -1.70, wall: 0x644b71, roof: 0x3b2857, trim: 0xffc278 },
  { id: "workshop", zh: "礼物工坊", en: "Gift Workshop", sign: "GIFT WORKSHOP", x: 12, z: -12, yaw: -1.08, wall: 0xb18147, roof: 0x8a4a2b, trim: 0xffdb96 },
  { id: "reading", zh: "炉边阅览室", en: "Fireside Library", sign: "FIRESIDE", x: -16, z: 33, yaw: 1.26, wall: 0x517990, roof: 0x263e66, trim: 0xffe4b0 },
] as const;

export type CabinId = typeof CABINS[number]["id"];
export type MarketLanguage = "zh" | "en";
export const CINEMA_SEATS = 12;
export const NOTE_LIFETIME = 3 * 24 * 60 * 60 * 1000;

export type CinemaStatus = { occupied: number[]; seat: number | null };
export type MarketNote = { id: number; name: string; text: string; createdAt: number };
export type MarketNotes = { notes: MarketNote[]; olderThan: number | null };

export function cabinName(id: CabinId, language: MarketLanguage) {
  return CABINS.find(cabin => cabin.id === id)![language];
}
