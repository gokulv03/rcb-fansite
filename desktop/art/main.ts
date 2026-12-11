import * as THREE from "three";
import { studio } from "../../components/ball/ball";
import { build, frameUp, REST, type PropName } from "../../components/props";
import { lamps, showroom, type Prop } from "../../components/props/kit";
import { clockFace, LAMPS, type Floodlight } from "../../components/props/props";
import type { Storm } from "../../components/props/storm";
import type { Tank } from "../../components/props/tank";
import { wall } from "./walls";

/**
 * The photographer: shoots every prop against nothing, for the Windows widgets,
 * the phone lock screens and the stills on the site. Driven by shoot.mjs.
 */
const canvas = document.createElement("canvas");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
renderer.setPixelRatio(1);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const env = { metal: showroom(renderer), gloss: studio(renderer) };
const sets = new Map<PropName, { scene: THREE.Scene; prop: Prop }>();
const camera = new THREE.PerspectiveCamera();

function on(name: PropName) {
  let s = sets.get(name);
  if (!s) {
    const scene = new THREE.Scene();
    lamps(scene);
    const prop = build(name, env, false, true);
    prop.root.rotation.set(REST[name][0], REST[name][1], 0);
    scene.add(prop.root);
    sets.set(name, (s = { scene, prop }));
  }
  return s;
}

/** One frame at w by h, drawn at twice the size and brought down. */
function take(name: PropName, t: number, w: number, h: number, room = 1) {
  const { scene, prop } = on(name);
  prop.pose(t);
  renderer.setSize(w * 2, h * 2, false);
  frameUp(camera, prop, w / h, room);
  renderer.render(scene, camera);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  g.imageSmoothingQuality = "high";
  g.drawImage(canvas, 0, 0, w, h);
  return c;
}

const api = window as any;
api.proof = (list: [PropName, number][], size = 620, cols = 3) => {
  const c = document.createElement("canvas");
  c.width = size * cols;
  c.height = size * Math.ceil(list.length / cols);
  const g = c.getContext("2d")!;
  list.forEach(([n, t], i) => {
    const x = (i % cols) * size;
    const y = Math.floor(i / cols) * size;
    const k = g.createRadialGradient(x + size / 2, y + size * 0.2, 0, x + size / 2, y + size * 0.3, size * 0.8);
    k.addColorStop(0, "#7d1022");
    k.addColorStop(1, "#0a0909");
    g.fillStyle = k;
    g.fillRect(x, y, size, size);
    if (n === "floodlight") (on(n).prop as Floodlight).light(clockFace("19:30"));
    g.drawImage(take(n, t, size, size), x, y);
  });
  return c.toDataURL("image/jpeg", 0.9);
};
/** Colour over black, and its transparency as a second picture. */
function pair(c: HTMLCanvasElement, quality: number) {
  const { width: w, height: h } = c;
  const g = c.getContext("2d")!;
  const px = g.getImageData(0, 0, w, h);
  const mask = new ImageData(w, h);
  for (let i = 0; i < px.data.length; i += 4) {
    const a = px.data[i + 3];
    mask.data.set([a, a, a, 255], i);
  }
  g.globalCompositeOperation = "destination-over";
  g.fillStyle = "#000";
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = "source-over";
  const colour = c.toDataURL("image/jpeg", quality);
  g.putImageData(mask, 0, 0);
  return [colour, c.toDataURL("image/jpeg", 0.8)];
}
/** A frame for the app. The storm is filmed in the wet; the app fades it in over a dry still. */
api.frame = (name: PropName, t: number, w: number, h: number, quality = 0.86) => {
  if (name === "storm") (on(name).prop as Storm).rain(1);
  const out = pair(take(name, t, w, h), quality);
  if (name === "storm") (on(name).prop as Storm).rain(0);
  return out;
};
/** The tank at one level and one lean. */
api.tank = (level: number, lean: number, w: number, h: number) => {
  const { prop } = on("tank");
  const keep = prop.pose;
  (prop as Tank).fill(level);
  prop.pose = () => (prop as Tank).lean(lean, lean * 0.3, Math.abs(lean) * 1.2, 2 + lean * 6);
  const out = pair(take("tank", 0, w, h), 0.86);
  prop.pose = keep;
  return out;
};
/** One sharp still with real transparency. */
api.still = (name: PropName, t: number, w: number, h: number, kind = "image/png", room = 1) => take(name, t, w, h, room).toDataURL(kind, 0.9);
/** The floodlight, every lamp off or on, and where each lamp lands in the picture. */
api.board = (lit: boolean, w: number, h: number) => {
  const f = on("floodlight").prop as Floodlight;
  f.light(() => (lit ? 1 : 0));
  f.root.getObjectByName("halo")!.visible = false;
  const out = take("floodlight", 0, w, h).toDataURL("image/png");
  f.root.getObjectByName("halo")!.visible = true;
  return out;
};
api.lamps = (w: number, h: number) => {
  take("floodlight", 0, w, h);
  const f = on("floodlight").prop as Floodlight;
  const out: number[] = [];
  for (let r = 0; r < LAMPS.rows; r++)
    for (let c = 0; c < LAMPS.cols; c++) {
      const p = f.lamp(c, r).project(camera);
      out.push(+(p.x / 2 + 0.5).toFixed(5), +(0.5 - p.y / 2).toFixed(5));
    }
  return out;
};
api.clock = (text: string) => (on("floodlight").prop as Floodlight).light(clockFace(text));
/**
 * A lock screen. The top third is left calm for the clock; the word is big
 * enough to run off both sides; the object sits where a thumb would reach.
 */
api.lock = (name: PropName, word: string, [a, b, c]: string[], size = 1.16, drop = 0.6) => {
  const W = 1290;
  const H = 2796;
  const out = document.createElement("canvas");
  out.width = W;
  out.height = H;
  const g = out.getContext("2d")!;
  g.fillStyle = "#060505";
  g.fillRect(0, 0, W, H);
  const pool = (x: number, y: number, r: number, col: string, sy = 1) => {
    g.save();
    g.translate(x, y);
    g.scale(1, sy);
    const k = g.createRadialGradient(0, 0, 0, 0, 0, r);
    const t = new THREE.Color(col);
    // many stops on an eased curve, so the fall-off shows no edge
    for (let i = 0; i <= 12; i++) k.addColorStop(i / 12, `rgba(${t.getStyle().slice(4, -1)},${Math.pow(1 - i / 12, 2.2)})`);
    g.fillStyle = k;
    g.fillRect(-r, -r, r * 2, r * 2);
    g.restore();
  };
  pool(W * 0.5, H * (drop - 0.08), 1500, a, 1.1);
  pool(W * 1.05, H * 0.8, 1150, b);
  pool(W * -0.05, H * 0.42, 900, c);
  g.textAlign = "center";
  g.font = `800 1000px Anek`;
  const px = (1000 * W * 1.34) / g.measureText(word).width;
  g.font = `800 ${Math.min(px, 1250)}px Anek`;
  g.letterSpacing = `${-Math.min(px, 1250) * 0.04}px`;
  g.fillStyle = "#ffe9d6";
  g.globalAlpha = 0.16;
  g.fillText(word, W / 2, H * (drop - 0.125));
  g.globalAlpha = 1;
  const s = W * size;
  const pic = take(name, 0, Math.round(s), Math.round(s));
  g.drawImage(pic, (W - s) / 2, H * drop - s / 2);
  // film grain, so the dark gradients do not band on a phone screen
  const px2 = g.getImageData(0, 0, W, H);
  let r = 7;
  for (let i = 0; i < px2.data.length; i += 4) {
    r = (r * 16807) % 2147483647;
    const n = (r / 2147483647 - 0.5) * 7;
    px2.data[i] += n;
    px2.data[i + 1] += n;
    px2.data[i + 2] += n;
  }
  g.putImageData(px2, 0, 0);
  return out.toDataURL("image/jpeg", 0.9);
};
/** Numbers only, across the whole board: the two years, side by side. */
api.years = () => {
  const l = clockFace("20:26");
  (on("floodlight").prop as Floodlight).light((c, r) => (c === 12 ? 0 : l(c, r)));
};
api.wall = wall;
// every script and weight, or the canvas quietly falls back to whatever Windows has
Promise.all([...["500", "600", "700"].map((w) => document.fonts.load(`${w} 40px Anek`, "18 ಈ ಸಲ ಕಪ್ ನಮ್ದೇ")), document.fonts.load("800 40px Anek", "ನಮ್ದೇ")]).then(() => (document.title = "ready"));
