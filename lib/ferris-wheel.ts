export const CABIN_COUNT = 15;
export const RIDE_DURATION = 26_000;

export type WheelRide = {
  seat: number;
  startedAt: number;
  endsAt: number;
};

export type WheelStatus = {
  occupied: number[];
  epoch: number;
  movingUntil: number;
  serverNow: number;
  ride: WheelRide | null;
};
