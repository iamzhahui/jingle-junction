// Frozen subset of lib/market-cabins.ts and app/market-landmarks.ts from ae6ee24.
const CABINS = [
  { id: "restaurant", zh: "松木餐厅", en: "Pine Table", sign: "PINE TABLE", x: -14, z: 31, yaw: .69, wall: 0x9b603a, roof: 0x65352a, trim: 0xffbe75 },
  { id: "vintage", zh: "铃铛中古店", en: "Bell & Bauble", sign: "BELL & BAUBLE", x: -28.3, z: 13.9, yaw: 1.30, wall: 0x4d7b62, roof: 0x244939, trim: 0xffd18b },
  { id: "cinema", zh: "星光电影院", en: "Starlight Cinema", sign: "STARLIGHT", x: 14, z: 31, yaw: -.72, wall: 0x8f323b, roof: 0x5f2332, trim: 0xffc278 },
  { id: "workshop", zh: "礼物工坊", en: "Gift Workshop", sign: "GIFT WORKSHOP", x: 17.5, z: -18, yaw: -0.94, wall: 0xb18147, roof: 0x8a4a2b, trim: 0xffdb96 },
  { id: "reading", zh: "炉边阅览室", en: "Fireside Library", sign: "FIRESIDE", x: -16.7, z: -20.4, yaw: 1.06, wall: 0x517990, roof: 0x263e66, trim: 0xffe4b0 },
  { id: "bakery", zh: "姜饼面包房", en: "Gingerbread Bakehouse", sign: "GINGERBREAD", x: -27.5, z: 25.7, yaw: 1.42, wall: 0x9a5835, roof: 0x7d262a, trim: 0xffbe73 },
  { id: "toyshop", zh: "星铃玩具店", en: "Starbell Toy Shop", sign: "STARBELL TOYS", x: 27.3, z: 22.5, yaw: -1.29, wall: 0x386451, roof: 0x8a2938, trim: 0xffca78 },
];
const PLAZA_RADIUS = 16;
const MARKET_SPAWN = { x: .2, z: 31.5 };
const WHEEL_X = 0;
const WHEEL_Z = -40;
const WHEEL_BOARD_Z = -35.3;
const MARKET_LANES = [
  { from: [0,-38], to:[0,41.3], width:9.2 },
  { from: [-30,2.5],to:[30,2.5],width:6 },
  { from: [-13,0],to:[-25,-8.4],width:4.9 },
  { from: [23,2.5],to:[34,15],width:4.4 },
  { from: [-8,27],to:[-26,21.5],width:4 },
  { from: [8,27],to:[25,21],width:4.1 },
  { from: [WHEEL_X,-34.4],to:[9,-34.4],width:4.2 },
];
module.exports = { CABINS, PLAZA_RADIUS, MARKET_SPAWN, WHEEL_X, WHEEL_Z, WHEEL_BOARD_Z, MARKET_LANES };
