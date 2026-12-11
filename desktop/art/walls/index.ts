import { makeLab, type Wall } from "./lib";
import { lights } from "./lights";
import { namde } from "./namde";
import { planet } from "./planet";
import { silk } from "./silk";

const WALLS: Record<string, Wall> = { planet, silk, namde, lights };
let paint: ReturnType<typeof makeLab> | undefined;
export const wall = (name: string, w: number, h: number, samples?: number, quality?: number) => (paint ??= makeLab())(WALLS[name], w, h, samples, quality);
