import * as T from "three";
import type { AvatarSkin, CastId } from "./market-avatar-skin";

type Gesture = "wave" | "stretch";
const { smoothstep, damp, lerp } = T.MathUtils;
const pulse = (t: number, a: number, b: number, c: number, d: number) =>
  smoothstep(t, a, b) * (1 - smoothstep(t, c, d));
const state = new WeakMap<T.Group, BenchFrame>();

export type BenchFrame = {
  progress: number;
  time: number;
  action?: Gesture;
  elapsed: number;
  folded: number;
  settled: number;
  brace: number;
  glance: number;
  gaze: number;
  wave: number;
  stretch: number;
  waveSide: number;
  swing: number;
  rub: number;
  breathe: number;
  toe: number;
};

// A single command starts a whole gesture; the key need not stay down.
// The same short transition plays backwards when the player stands up.
export function benchFrame(root: T.Group, pose: string | null | undefined, dt: number) {
  let f = state.get(root);
  const sitting = pose === "rest";
  if (!sitting && (!f || pose)) {
    if (f) state.delete(root);
    return;
  }
  if (!f) {
    f = {
      progress: 0,
      time: 0,
      elapsed: 0,
      folded: 0,
      settled: 0,
      brace: 0,
      glance: 0,
      gaze: 0,
      wave: 0,
      stretch: 0,
      waveSide: 1,
      swing: 0,
      rub: 0,
      breathe: 0,
      toe: 0,
    };
    state.set(root, f);
  }
  const command = root.userData.benchGesture;
  if (command === "wave" || command === "stretch") {
    delete root.userData.benchGesture;
    if (sitting) {
      f.action = command;
      f.elapsed = 0;
      // The hand opposite the companion has more space to wave.
      f.waveSide = root.userData.benchLook === 1 ? -1 : 1;
    }
  }
  f.progress = T.MathUtils.clamp(f.progress + dt * (sitting ? 1 / 0.47 : -1 / 0.42), 0, 1);
  if (!f.progress && !sitting) {
    state.delete(root);
    return;
  }
  const p = f.progress;
  f.brace = Math.sin(Math.PI * p);
  f.folded = smoothstep(p, 0.02, 0.72);
  f.settled = smoothstep(p, 0.12, 1);
  if (sitting && p > 0.68) {
    f.time += dt;
    f.elapsed += dt;
  }
  const { elapsed: e, time: t } = f;
  const strength = f.settled;
  const greet = f.action === "wave" ? pulse(e, 0, 0.37, 1.73, 2.15) : 0;
  const extend = f.action === "stretch" ? pulse(e, 0, 0.74, 2.18, 3.1) : 0;
  f.wave = damp(f.wave, greet, 17, dt) * strength;
  f.stretch = damp(f.stretch, extend, 16, dt) * strength;
  f.swing = Math.sin(e * 10.8);
  const free = strength * (1 - Math.max(f.wave, f.stretch));
  const partner = root.userData.benchLook === 1 ? 1 : root.userData.benchLook === -1 ? -1 : 0;
  const rhythm = (t + (root.id % 4) * 0.38) % 13.4;
  const around =
    (partner || 1) * pulse(rhythm, 0.33, 1.19, 2.58, 3.5) - (partner || 1) * pulse(rhythm, 6.61, 7.47, 8.79, 9.9);
  f.glance = damp(f.glance, around * free, 6, dt);
  f.rub = free * pulse(rhythm, 3.52, 4.41, 5.82, 6.52);
  f.breathe = Math.sin(t * 2.072 + root.id) * strength;
  f.gaze = free * pulse(rhythm, 8.91, 10.2, 11.56, 13.23);
  f.toe =
    free * (0.13 + 0.45 * pulse(rhythm, 0.2, 1.14, 3.62, 4.52) + 0.39 * pulse(rhythm, 7.52, 8.71, 10.9, 12.38));
  return f;
}

export function benchBody(f: BenchFrame, skin: AvatarSkin, id: CastId) {
  const { spine, head, eyes } = skin.rig;
  const deer = id === "reindeer",
    snow = id === "snowman";
  const turn = f.glance * 0.59 + f.waveSide * f.wave * 0.14;
  const tilt = f.rub * 0.162 - f.gaze * 0.289 - f.stretch * 0.226 + f.wave * 0.056 * Math.cos(f.elapsed * 8.31);
  // Rotate from the hip, keeping the seated pelvis planted. The two low
  // silhouettes tuck or bounce into position instead of bending at a waist.
  skin.model.position.y = f.brace * (snow ? 0.17 : deer ? 0.138 : 0.057);
  skin.model.position.z = f.brace * (snow ? 0.065 : deer ? 0.183 : 0.241);
  if (snow) skin.model.scale.y = 1 - 0.044 * f.settled - 0.071 * f.brace + 0.026 * f.stretch;
  const roll = f.breathe * 0.026 + f.wave * 0.048 * f.waveSide + f.stretch * 0.095 * Math.sin(f.elapsed * 3.24);
  if (snow || deer) {
    spine.rotation.set(0.048 * f.brace, turn * 0.095, roll * 0.18);
  } else {
    spine.rotation.set(
      0.331 * f.brace - 0.044 * f.settled + 0.068 * f.rub - 0.077 * f.stretch + 0.018 * f.breathe,
      turn * 0.25,
      roll,
    );
  }
  head.rotation.set(
    tilt - 0.129 * f.brace + 0.041 * f.breathe,
    turn + (deer ? 0.088 : 0.044) * f.breathe,
    -roll * 0.83 - 0.065 * f.glance,
  );
  if (eyes) eyes.scale.y *= 1 - 0.61 * f.stretch;
}

const identity = new T.Quaternion();
const axis = new T.Vector3();
export function benchFeet(
  f: BenchFrame,
  leg: AvatarSkin["rig"]["legs"][number],
  side: number,
  deer: boolean,
  front: boolean,
) {
  const { upper, lower, tip } = leg;
  const w = f.folded;
  upper.position.z = lerp(upper.userData.hipForward, upper.position.z, w);
  if (deer) {
    if (front) {
      // Lift one foreleg to greet the player or extend both in a low bow.
      const wave = side === f.waveSide ? f.wave : 0;
      upper.rotateX(-0.61 * wave - 0.069 * f.stretch);
      lower.rotateX((2.03 + f.swing * 0.285) * wave + 3.11 * f.stretch);
      tip.rotateX(0.448 * wave + 0.35 * f.stretch);
    }
  } else {
    const step = 0.5 + 0.5 * Math.sin(f.time * 3.43 + (side * Math.PI) / 2);
    const kick = 0.872 * f.stretch + f.toe * step + 0.164 * f.wave * (1 - step);
    lower.rotateX(-kick);
    tip.rotateX(0.194 * kick - 0.084 * f.toe * Math.cos(f.time * 4 + side));
  }
  // Neither the shin nor the foot should snap straight on leaving the seat.
  upper.quaternion.slerp(identity, 1 - w);
  lower.quaternion.slerp(identity, 1 - w);
  tip.quaternion.slerp(identity, 1 - w);
}

// The resting hands move together to warm up, then settle above the knees.
// For gestures we follow an arc out around the face rather than through it.
export function benchHand(
  f: BenchFrame,
  arm: AvatarSkin["rig"]["arms"][number],
  side: number,
  id: CastId,
  contact: number,
  target: T.Vector3,
) {
  const isCookie = id === "gingerbread",
    santa = id === "santa";
  const wave = side === f.waveSide ? f.wave : 0;
  const stretch = f.stretch;
  const lifting = Math.max(wave, stretch);
  if (id === "snowman") {
    const swing = wave * (0.88 + 0.45 * f.swing) + stretch * 0.988;
    arm.upper.rotation.set(
      -0.28 + 0.08 * f.breathe,
      side * (-0.82 + 0.64 * stretch + 0.46 * wave),
      side * (-1.02 + swing) * f.settled,
    );
    arm.lower.rotation.set(-0.166, side * 0.113 * f.breathe, side * (wave * 0.24 * f.swing + 0.16 * stretch));
    arm.tip.rotation.set(-0.19, 0, side * (wave * 0.55 * f.swing - 0.236 * stretch));
    return false;
  }
  const rub = f.rub,
    pass = Math.sin(14 * f.time) * side;
  const width = (santa ? 0.246 : 0.174) + 0.018 * f.breathe * side;
  target.set(
    side * lerp(width, 0.083 + pass * 0.012, rub),
    contact + 0.236 + 0.025 * f.breathe + rub * (0.141 + 0.024 * pass),
    lerp(0.285, 0.356, rub) + 0.039 * f.brace,
  );
  const lateral = wave * 0.09 * f.swing + stretch * 0.095 * Math.sin(f.elapsed * 2.8);
  const rise = (isCookie ? 0.975 : 1.208) + 0.041 * wave * Math.cos(f.elapsed * 10.8) + 0.152 * stretch;
  const wide = (isCookie ? 0.366 : santa ? 0.458 : 0.391) + lateral;
  target.x = lerp(target.x, side * wide, lifting) + side * Math.sin(lifting * Math.PI) * 0.112;
  target.y = lerp(target.y, rise, lifting);
  target.z = lerp(target.z, isCookie ? 0.237 : 0.18, lifting);
  target.lerp(arm.restTip, 1 - smoothstep(f.progress, 0.015, 0.66));
  return true;
}

const wristQ = new T.Quaternion(),
  bodyQ = new T.Quaternion(),
  elbowQ = new T.Quaternion();
export function benchWrist(
  f: BenchFrame,
  arm: AvatarSkin["rig"]["arms"][number],
  model: T.SkinnedMesh,
  side: number,
) {
  const wave = side === f.waveSide ? f.wave : 0;
  const up = Math.max(wave, f.stretch);
  // Keep the mitten continuous with the forearm, but rock it visibly at the wrist.
  arm.lower.getWorldQuaternion(elbowQ);
  model.getWorldQuaternion(bodyQ);
  wristQ.setFromAxisAngle(axis.set(1, 0, 0), -Math.PI + 0.115);
  wristQ.premultiply(bodyQ).premultiply(elbowQ.invert());
  arm.tip.quaternion.slerp(wristQ, up);
  arm.tip.rotateZ(side * (0.626 * wave * f.swing + 0.245 * f.stretch));
}
