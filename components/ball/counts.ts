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

/** The way down into the ground, after the seasons and before the legends, in screens of scroll. */
export const DIVE = 2.4;
/** From the rope to the middle of the field, in the 3D ground. */
const FIELD = 680;
export const diveFov = (tall: boolean) => (tall ? 51.24 : 42);
/**
 * How far the camera is from the pitch, `d` of the way down. It sets out from
 * wherever makes the 3D field as big as the one in the picture: `r` is the
 * radius of that, as a share of the height of the screen. The picture is grown
 * by the same numbers, so one can take over from the other in mid air.
 */
export const diveFrom = (d: number, r: number, tall: boolean) => {
  const far = FIELD / (2 * r * Math.tan((diveFov(tall) * Math.PI) / 360));
  return { far, at: far * Math.pow(110 / far, smooth(d, 0, 1)) };
};
/** How much of the picture has given way to the 3D, by how far off it is. */
export const diveInto = (at: number) => 1 - smooth(at, 1350, 2500);
