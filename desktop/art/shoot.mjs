// npm run widget:shoot: photographs every prop for the Windows app, into desktop/app/props
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { studio } from "./browser.mjs";

const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../app/props");
// name, frames, width, height. Keep in step with Props.cs.
const FILMS = [
  ["mended", 84, 460, 460],
  ["smash", 72, 500, 500],
  ["globe", 96, 400, 500],
  ["storm", 90, 448, 434],
  ["cup", 72, 408, 528],
  ["coin", 48, 448, 448],
  ["stumps", 84, 408, 514],
  ["eighteen", 72, 456, 448],
];
fs.rmSync(out, { recursive: true, force: true });
const s = await studio();
for (const [name, frames, w, h] of FILMS) {
  s.save(path.join(out, `${name}.png`), await s.run(`still("${name}", 0, ${w * 1.5}, ${h * 1.5})`));
  for (let i = name === "storm" ? 0 : 1; i < frames; i++) {
    const [c, a] = await s.run(`frame("${name}", ${i / frames}, ${w}, ${h})`);
    s.save(path.join(out, `${name}.${String(i).padStart(3, "0")}.jpg`), c);
    s.save(path.join(out, `${name}.${String(i).padStart(3, "0")}a.jpg`), a);
  }
  console.log(name, frames);
}
// the tank has no film: one picture for every level and every lean
for (let l = 0; l < 11; l++)
  for (let k = 0; k < 15; k++) {
    const [c, a] = await s.run(`tank(${l / 10}, ${(k / 7 - 1) * 0.42}, 400, 444)`);
    const n = String(l * 15 + k).padStart(3, "0");
    s.save(path.join(out, `tank.${n}.jpg`), c);
    s.save(path.join(out, `tank.${n}a.jpg`), a);
  }
console.log("tank");
s.save(path.join(out, "board.off.png"), await s.run("board(false, 882, 770)"));
s.save(path.join(out, "board.on.png"), await s.run("board(true, 882, 770)"));
fs.writeFileSync(path.join(out, "board.txt"), (await s.run("lamps(882, 770)")).join(" "));
s.close();
process.exit();
