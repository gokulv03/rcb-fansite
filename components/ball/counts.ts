// How far each legend has got at any point in the scroll. Kept apart from the
// scene so that the captions can count along without loading any 3D.
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const smooth = (n: number, a: number, b: number) => {
  const t = clamp01((n - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Where each act sits in the scroll. The captions use the same marks. */
export const ACTS = {
  gayle: [0, 0.27],
  abd: [0.27, 0.51],
  chahal: [0.51, 0.75],
  kohli: [0.75, 1],
} as const;

export const SIXES = 17;
export const RUNS = 973;

export const within = (p: number, [a, b]: readonly [number, number]) => clamp01((p - a) / (b - a));
/** How many of the seventeen have cleared the rope, 0..17. */
export const sixesAt = (p: number) => SIXES * clamp01((within(p, ACTS.gayle) - 0.1) / 0.68);
export const degreesAt = (p: number) => 360 * smooth(within(p, ACTS.abd), 0.14, 0.82);
export const wicketsAt = (p: number) => 139 * clamp01((within(p, ACTS.chahal) - 0.2) / 0.56);
export const runsAt = (p: number) => RUNS * smooth(within(p, ACTS.kohli), 0.08, 0.48);

/** The opening film: how much of it is the delivery, and the rest is the climb through the seasons. */
export const BOWLED = 0.53;
/** Moments in the climb, 0..1: over the top, the ground is in place, the ball is down. */
export const CLIMB = { top: 0.7, home: 0.86, land: 0.94 };
