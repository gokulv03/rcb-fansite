// node proof.mjs out.jpg '[["cup",0],...]' [size] [cols]: a contact sheet, for checking the models
import { studio } from "./browser.mjs";
const [out, list, size = 620, cols = 3] = process.argv.slice(2);
const s = await studio();
s.save(out, await s.run(`proof(${list},${size},${cols})`));
s.close();
process.exit();
