export const PLAZA_RADIUS = 16;
export const ENTRY_Z = 35;
export const MAIN_STREET_END = 41.3;
export const MARKET_SPAWN = { x: .2, z: 31.5 };
export const COASTER_BOARD = { x: -9.45, z: -12.12, yaw: .47 };
export const SLIDE_SITE = { x: -33, z: -14.7, yaw: 1.07 };
export const FOUNTAIN_SITE = { x: 0, z: 46.4 };
export const WHEEL_X = 0;
export const WHEEL_Z = -40;
export const WHEEL_BOARD_Z = -35.3;
export const BOARD_SITE = { x: 8.5, z: WHEEL_BOARD_Z + .9 };

type Point = readonly [number, number];

export const MARKET_LANES = [
  { from: [0,-38], to:[0,MAIN_STREET_END], width:9.2 },
  { from: [-30,2.5],to:[30,2.5],width:6 },
  { from: [-13,0],to:[-25,-8.4],width:4.9 },
  { from: [23,2.5],to:[34,15],width:4.4 },
  { from: [-8,27],to:[-26,21.5],width:4 },
  { from: [8,27],to:[25,21],width:4.1 },
  { from: [WHEEL_X,-34.4],to:[9,-34.4],width:4.2 },
] as const;

// Keep persistent shop IDs stable for existing gifts and quests. The café
// occupies two pitches on the west side between the waffle and cookie stalls.
export const MARKET_STALLS = [
  [-6.6,22,1.25],[6.6,-22.8,-1.25],[-6.15,15.78,1.42],[15.1,11.8,-2.03],[-15,11.6,2.03],[6.15,29.38,-1.42],
  [-6.6,-22.8,1.25],[6.15,21.64,-1.42],[-22.6,7.5,2.83],[21.6,-3.1,-.12],[-16.7,-9.1,.20],[6.15,10.03,-1.42],
  [-6.15,29.38,1.42],[-28.7,.4,1.33],[6.15,13.9,-1.42],[17.5,21,-.28],[-19.2,20.8,.38],[26.9,11.75,-.92],
  [6.15,33.25,-1.42],[-6.15,33.25,1.42],[6.15,25.51,-1.42],[-6.15,11.89,1.42],[6.15,17.77,-1.42],
] as const;

export const MARKET_FENCES: readonly (readonly Point[])[] = [
  [[-5.5,37.4],[-13.8,37.4],[-22.5,35.8],[-28.8,31.9],[-34,25.7],[-35.6,16.9],[-35.6,6.9]],
  [[5.5,37.4],[14,37.4],[23.3,35.1],[30.9,31.8],[36.9,26.9],[38.3,21.3]],
  [[-35.5,1],[-39.2,-5.4],[-39.1,-16],[-35.9,-23.3],[-28.5,-28.1],[-19.8,-33.3],[-13.0,-36.3],[-14.2,-42.7]],
  [[7.4,-41.8],[12.3,-39.1],[18.6,-34.9],[24.7,-32.2],[32.1,-29.5]],
  [[-14,15.4],[-17.5,13.0],[-19.6,10.1]],
  [[14.5,15.6],[17.8,12.6],[19.2,10.5]],
];

export function marketFenceBlocks(x:number,z:number,nextX:number,nextZ:number) {
  for(const line of MARKET_FENCES) for(let i=1;i<line.length;i++){
    const [ax,az]=line[i-1], [bx,bz]=line[i];
    const dx=nextX-x,dz=nextZ-z,sx=bx-ax,sz=bz-az;
    const determinant=dx*sz-dz*sx;
    if(Math.abs(determinant)<1e-6)continue;
    const t=((ax-x)*sz-(az-z)*sx)/determinant;
    const u=((ax-x)*dz-(az-z)*dx)/determinant;
    if(t>0&&t<=1&&u>=0&&u<=1)return true;
  }
  return false;
}

export const ARCADE_Z=27.735;
export const garlandPosts=(side:number)=> side<0?[9.86,14.13,18.57,ARCADE_Z,31.61]:[8.48,12.25,16.13,19.98,23.84,ARCADE_Z,31.61];
