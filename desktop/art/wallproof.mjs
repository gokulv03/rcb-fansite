// node wallproof.mjs outdir planet,silk 960x540 [samples]: quick looks at the wallpapers
import { studio } from "./browser.mjs";
const [out, names, size, samples = "40"] = process.argv.slice(2);
const [w, h] = size.split("x").map(Number);
const s = await studio();
for (const n of names.split(",")) {
  const t = Date.now();
  try {
    s.save(`${out}/${n}_${size}.jpg`, await s.run(`wall("${n}", ${w}, ${h}, ${samples})`));
    console.log(n, size, ((Date.now() - t) / 1000).toFixed(1) + "s");
  } catch (e) {
    console.log(n, String(e).slice(0, 900));
  }
}
s.close();
process.exit();
