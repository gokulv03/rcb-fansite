/** Days since the cup first came home, counted in the reader's own calendar. */
export const CUP_HOME = { y: 2025, m: 6, d: 3 };

export function daysHome(now = new Date()) {
  const a = Date.UTC(CUP_HOME.y, CUP_HOME.m - 1, CUP_HOME.d);
  const b = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((b - a) / 86_400_000);
}

/** The 2027 final is due soon after this; from then on, "champions" is not ours to assume. */
const TITLE_SAFE_UNTIL = new Date(2027, 4, 20);

export const daysLabel = (now = new Date()) => (now < TITLE_SAFE_UNTIL ? "days as champions" : "days since the cup");
