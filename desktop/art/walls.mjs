// npm run wallpapers [names]: paints the wallpapers, for phones and for 4K screens. Takes about half an hour.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { studio } from "./browser.mjs";

const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../public/wallpapers");
const only = process.argv[2]?.split(",");
// light paths per pixel: the fog needs the most
const WALLS = [["lights", 24], ["silk", 420], ["planet", 420], ["namde", 800]].filter(([n]) => !only || only.includes(n));
const s = await studio();
for (const [kind, w, h] of [["phone", 1290, 2796], ["desktop", 3840, 2160]])
  for (const [name, samples] of WALLS) {
    const t = Date.now();
    const file = path.join(out, `${name}-${kind}.jpg`);
    s.save(file, await s.run(`wall("${name}", ${w}, ${h}, ${kind === "phone" ? samples : Math.ceil(samples * 0.55)}, 0.9)`));
    console.log(name, kind, `${((Date.now() - t) / 60000).toFixed(1)} min`, `${(fs.statSync(file).size / 1e6).toFixed(1)} MB`);
  }
s.close();
process.exit();
