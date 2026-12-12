import type { Vector3 } from "three";
import { MARKET_STALLS } from "./market-landmarks";

// The merchant stands opposite the larger display, leaving room for a handoff.
export const sellerSide = (index: number) => index % 2 ? -1 : 1;

// Look across the outdoor counter, leaving space for the receipt beside the
// seller on desktop and below their face on a narrow phone.
export function frameCounter(index: number, aspect: number, eye: Vector3, aim: Vector3) {
  const [x, z, yaw] = MARKET_STALLS[index];
  const s = Math.sin(yaw), c = Math.cos(yaw);
  const portrait = aspect < 1;
  const offset = sellerSide(index) * (portrait ? .33 : .48) + (portrait ? 0 : .39);
  const dist = portrait ? 3.55 : 2.96;
  aim.set(x + c * offset, portrait ? 1.04 : 1.53, z - s * offset);
  eye.set(x + c * offset + s * dist, 2.17, z - s * offset + c * dist);
}
