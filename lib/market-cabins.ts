export const CABINS = [
  { id: "restaurant", zh: "松木餐厅", en: "Pine Table", sign: "PINE TABLE", x: -11, z: 25, yaw: .69, wall: 0x9b603a, roof: 0x65352a, trim: 0xffbe75 },
  { id: "vintage", zh: "铃铛中古店", en: "Bell & Bauble", sign: "BELL & BAUBLE", x: -21, z: 10, yaw: 1.30, wall: 0x4d7b62, roof: 0x244939, trim: 0xffd18b },
  { id: "cinema", zh: "星光电影院", en: "Starlight Cinema", sign: "STARLIGHT", x: 11, z: 25, yaw: -.72, wall: 0x8f323b, roof: 0x5f2332, trim: 0xffc278 },
  { id: "workshop", zh: "礼物工坊", en: "Gift Workshop", sign: "GIFT WORKSHOP", x: 15, z: -15, yaw: -0.94, wall: 0xb18147, roof: 0x8a4a2b, trim: 0xffdb96 },
  { id: "reading", zh: "炉边阅览室", en: "Fireside Library", sign: "FIRESIDE", x: -15, z: -17, yaw: 1.06, wall: 0x517990, roof: 0x263e66, trim: 0xffe4b0 },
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
