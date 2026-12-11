// npm run widget:shoot runs this too: the thumbnails and phone lock screens the site uses
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { studio } from "./browser.mjs";

const pub = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../public");
const s = await studio();
const LOCKS = [
  ["mended", "mended", ["#7d0f22", "#8a4a12", "#3a0510"], 1.36, 0.6],
  ["smash", "smash", ["#4a0d18", "#1c2438", "#20060c"], 2.1, 0.6],
  ["globe", "home", ["#7c0f1e", "#7a4414", "#2c0610"], 1.3, 0.61],
  ["tank", "bleed", ["#8a0b1a", "#9a4514", "#3c0410"], 1.14, 0.6],
  ["storm", "rain", ["#33202c", "#6a2a16", "#12182a"], 1.22, 0.6],
  ["ball", "bold", ["#7d0f22", "#5c1a0c", "#3a0510"], 1.0, 0.6],
  ["cup", "champs", ["#8f4f12", "#8c1620", "#4a1206"], 1.3, 0.6],
  ["coin", "toss", ["#7a1a10", "#8a4a16", "#36060c"], 1.02, 0.6],
  ["stumps", "bowled", ["#a5140c", "#5c0a06", "#3c0407"], 1.32, 0.62],
  ["floodlight", "lights", ["#1c3a60", "#5a3413", "#0a1830"], 1.2, 0.62],
  ["eighteen", "king", ["#a00d20", "#b8601c", "#4a0610"], 1.0, 0.6],
];
for (const [name, word, glow, size, drop] of LOCKS) {
  if (name === "floodlight") await s.run("years()");
  s.save(path.join(pub, "lockscreens", `namde-${name}.jpg`), await s.run(`lock("${name}", "${word}", ${JSON.stringify(glow)}, ${size}, ${drop})`));
  // the cracks run wide; the thumbnail is cropped in to the ball
  const wide = name === "smash" ? 1.8 : 1;
  const px = Math.round(220 * wide);
  const file = path.join(pub, "widget", `${name}.webp`);
  s.save(file, await s.run(`still("${name}", 0, ${px}, ${px}, "image/webp")`));
  if (wide > 1) {
    const round = Buffer.from('<svg width="220" height="220"><radialGradient id="g"><stop offset=".78" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><rect width="220" height="220" fill="url(#g)"/></svg>');
    const cut = Math.round((px - 220) / 2);
    const out = await sharp(await readFile(file)).extract({ left: cut, top: cut, width: 220, height: 220 }).composite([{ input: round, blend: "dest-in" }]).webp({ quality: 90 }).toBuffer();
    await writeFile(file, out);
  }
}
s.save(path.join(pub, "widget", "ground.webp"), await s.run(`still("ground", 0, 1400, 1087, "image/webp")`));
s.close();
process.exit();
