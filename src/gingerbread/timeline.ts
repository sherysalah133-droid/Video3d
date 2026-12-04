/**
 * Choreography for the gingerbread chase.
 *
 * Pure math with no Remotion/React imports, so the same timing drives both the
 * 3D animation and the sound-effects generator (scripts/make-gingerbread-audio.mjs).
 * All times are in seconds.
 */

export const GB_FPS = 30;
export const GB_SECONDS = 7.5;
export const GB_DURATION = Math.round(GB_SECONDS * GB_FPS);

/** Running strides per second (one stride = left + right step). */
export const STRIDE_HZ = 2.3;

// ---- helpers ----
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => v * v * (3 - 2 * v); // smoothstep

/** Piecewise-smooth keyframe interpolation (eases between every pair of keys). */
export const keys = (t: number, times: number[], values: number[]) => {
  if (t <= times[0]) return values[0];
  for (let i = 0; i < times.length - 1; i++) {
    if (t <= times[i + 1]) {
      const k = (t - times[i]) / (times[i + 1] - times[i]);
      return values[i] + (values[i + 1] - values[i]) * smooth(k);
    }
  }
  return values[values.length - 1];
};

/** Linear keyframes, for positions along the run (keeps the speed steady). */
const linearKeys = (t: number, times: number[], values: number[]) => {
  if (t <= times[0]) return values[0];
  for (let i = 0; i < times.length - 1; i++) {
    if (t <= times[i + 1]) {
      const k = (t - times[i]) / (times[i + 1] - times[i]);
      return values[i] + (values[i + 1] - values[i]) * k;
    }
  }
  return values[values.length - 1];
};

// ---- the cookie's route ----
export const HOP = { start: 1.35, end: 1.85, height: 0.42 };
export const DODGE = { start: 3.2, end: 3.5 }; // sidestep away from the 2nd hand
export const TAUNT = { start: 3.85, end: 4.75 }; // stops, faces camera, waves

const PATH_T = [0, 1.35, 1.85, 3.2, 3.85, 4.75, 7.5];
const PATH_X = [-3.3, -1.35, -0.6, 0.45, 0.95, 0.95, 4.4];

export const cookiePath = (t: number) => {
  const x = linearKeys(t, PATH_T, PATH_X);
  // gentle diagonal toward the camera, plus a quick sidestep during DODGE
  const zBase = linearKeys(t, [0, 7.5], [-1.5, 0.7]);
  const z = zBase + keys(t, [DODGE.start, DODGE.end], [0, 0.5]);
  const hopK = (t - HOP.start) / (HOP.end - HOP.start);
  const y = hopK > 0 && hopK < 1 ? HOP.height * Math.sin(Math.PI * hopK) : 0;
  return { x, y, z };
};

/** 1 while running, 0 while standing still to taunt. */
export const runAmount = (t: number) =>
  keys(t, [TAUNT.start - 0.12, TAUNT.start, TAUNT.end, TAUNT.end + 0.12], [1, 0, 0, 1]);

/** 1 while taunting (waving at the camera). */
export const tauntAmount = (t: number) =>
  keys(t, [TAUNT.start - 0.1, TAUNT.start + 0.1, TAUNT.end - 0.15, TAUNT.end], [0, 1, 1, 0]);

export const isHopping = (t: number) => t > HOP.start && t < HOP.end;

/** Run-cycle phase: advances only while running (integrated, so it never jumps). */
export const runPhase = (t: number) => {
  const dt = 1 / 240;
  let phase = 0;
  for (let s = 0; s < t; s += dt) phase += 2 * Math.PI * STRIDE_HZ * runAmount(s) * dt;
  return phase;
};

/** Moments a foot hits the table (for crumbs and footstep sounds). */
export const footSteps = (): { t: number; side: 1 | -1 }[] => {
  const steps: { t: number; side: 1 | -1 }[] = [];
  const dt = 1 / 240;
  let phase = 0;
  let lastHalf = 0;
  for (let s = 0; s < GB_SECONDS; s += dt) {
    phase += 2 * Math.PI * STRIDE_HZ * runAmount(s) * dt;
    const half = Math.floor(phase / Math.PI);
    if (half !== lastHalf) {
      lastHalf = half;
      if (!isHopping(s) && runAmount(s) > 0.5) steps.push({ t: s, side: half % 2 === 0 ? 1 : -1 });
    }
  }
  // the landing after the hop is a big two-foot thump
  steps.push({ t: HOP.end, side: 1 }, { t: HOP.end + 0.01, side: -1 });
  return steps.sort((a, b) => a.t - b.t);
};

// ---- the kids' hands ----
export type Grab = {
  /** when the reach starts, the hand arrives, starts closing, and is gone again */
  reach: number;
  arrive: number;
  close: number;
  leave: number;
  /** where the cookie WAS when the kid aimed (so the hand closes on empty air) */
  aimAt: number;
  /** offset of the shoulder (start point) from the target */
  from: [number, number, number];
};

export const GRAB_A: Grab = {
  reach: 0.55, arrive: 1.45, close: 1.5, leave: 2.6, aimAt: 1.42, from: [-2.4, 1.7, 2.6],
};
export const GRAB_B: Grab = {
  reach: 2.35, arrive: 3.22, close: 3.27, leave: 4.3, aimAt: 3.2, from: [2.3, 1.6, -2.4],
};

export const handState = (t: number, g: Grab) => {
  const target = cookiePath(g.aimAt);
  const tx = target.x;
  const ty = 0.42;
  const tz = target.z;
  // 0 = at the shoulder (off screen), 1 = at the target
  const reach = keys(t, [g.reach, g.arrive, g.close + 0.35, g.leave], [0, 1, 1, 0]);
  // a little overshoot "slam" down onto the table when the hand arrives
  const slam = keys(t, [g.arrive - 0.08, g.arrive + 0.05, g.arrive + 0.3], [0, -0.22, -0.12]);
  const curl = keys(t, [g.close, g.close + 0.18, g.leave - 0.35, g.leave], [0, 1, 1, 0.2]);
  return {
    x: tx + g.from[0] * (1 - reach),
    y: ty + g.from[1] * (1 - reach) + slam * reach,
    z: tz + g.from[2] * (1 - reach),
    curl: clamp01(curl),
    dir: [-g.from[0], -g.from[1] * 0.6, -g.from[2]] as [number, number, number],
  };
};
