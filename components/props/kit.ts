import * as THREE from "three";
import { anek } from "../ball/ground";

/**
 * Shared by every prop in the dressing room. The same models are shown live on
 * the site, photographed for the Windows widgets (desktop/art) and shot for the
 * phone lock screens, so they only have to be right once.
 */
export interface Prop {
  root: THREE.Group;
  /** Half the width and height it needs on camera. */
  frame: [number, number];
  /** Where it is in its party piece, 0 to 1. Both ends are the rest pose. */
  pose: (t: number) => void;
  /** For the ones that are never quite still: called after `pose`, with the time in seconds. */
  live?: (time: number) => void;
}

/** What things reflect. Gold wants a bright room; lacquer and leather want a dark one. */
export interface Rooms {
  metal: THREE.Texture;
  gloss: THREE.Texture;
}

export const GOLD = "#e0a545";

export const gold = (env: Rooms, roughness = 0.2) =>
  new THREE.MeshPhysicalMaterial({ color: GOLD, metalness: 1, roughness, envMap: env.metal, envMapIntensity: 1 });

/** Crimson lacquer: deep colour under a coat of gloss. */
export const lacquer = (env: Rooms, color = "#8d0a1a") =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.06, envMap: env.gloss, envMapIntensity: 1.2 });

export const steel = (env: Rooms, color = "#2b2a2c", roughness = 0.45) =>
  new THREE.MeshStandardMaterial({ color, metalness: 0.9, roughness, envMap: env.gloss });

/**
 * Clear glass. Nothing shows but what it reflects, and the more it reflects the
 * more solid it is, so it looks right over a web page or a desktop.
 */
export function clear(env: Rooms, body = 0.02, shine = 1.4) {
  const m = new THREE.MeshPhysicalMaterial({ color: "#120a0b", roughness: 0.03, metalness: 0, ior: 1.6, envMap: env.gloss, envMapIntensity: shine, transparent: true, depthWrite: false });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      "#include <opaque_fragment>",
      `float seen = clamp(max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)) * 1.1 + ${body.toFixed(4)}, 0.0, 0.94) /*fade*/;
       gl_FragColor = vec4(outgoingLight / max(0.06, seen), seen);`,
    );
  };
  m.customProgramCacheKey = () => `clear${body}`;
  return m;
}

type Draw = (g: CanvasRenderingContext2D, n: number) => void;

function sheet(w: number, h: number, draw: Draw, fill: string) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.fillStyle = fill;
  g.fillRect(0, 0, w, h);
  g.fillStyle = g.strokeStyle = "#fff";
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  draw(g, w);
  return c;
}

const texture = (c: HTMLCanvasElement) => {
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 16;
  return t;
};

/**
 * Struck metal. White in `draw` stands proud as polished gold; black is the
 * sunken field, filled with enamel (or left as darker gold when `field` is null).
 */
export function struck(env: Rooms, w: number, h: number, draw: Draw, field: string | null, depth = 5) {
  const mask = sheet(w, h, draw, "#000");
  const soft = document.createElement("canvas");
  soft.width = w;
  soft.height = h;
  const b = soft.getContext("2d", { willReadFrequently: true })!;
  b.filter = "blur(3px)";
  b.drawImage(mask, 0, 0);
  const a = b.getImageData(0, 0, w, h).data;
  const m = mask.getContext("2d")!.getImageData(0, 0, w, h).data;
  const normals = b.createImageData(w, h);
  const colour = b.createImageData(w, h);
  const surface = b.createImageData(w, h);
  const sf = new THREE.Color(field ?? "#7a5118").getRGB({ r: 0, g: 0, b: 0 }, THREE.SRGBColorSpace);
  const sh = new THREE.Color(GOLD).getRGB({ r: 0, g: 0, b: 0 }, THREE.SRGBColorSpace);
  const at = (x: number, y: number) => a[(Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))) * 4] / 255;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const dx = (at(x - 1, y) - at(x + 1, y)) * depth;
      const dy = (at(x, y + 1) - at(x, y - 1)) * depth;
      const l = Math.hypot(dx, dy, 1);
      normals.data.set([(dx / l) * 127 + 128, (dy / l) * 127 + 128, (1 / l) * 127 + 128, 255], i);
      const k = m[i] / 255;
      const ao = 1 - 0.55 * Math.max(0, a[i] / 255 - k); // shadow at the foot of the relief
      colour.data.set([(sf.r + (sh.r - sf.r) * k) * 255 * ao, (sf.g + (sh.g - sf.g) * k) * 255 * ao, (sf.b + (sh.b - sf.b) * k) * 255 * ao, 255], i);
      surface.data.set([0, (field ? 0.42 - 0.2 * k : 0.5 - 0.28 * k) * 255, (field ? k : 1) * 255, 255], i);
    }
  const put = (d: ImageData) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    c.getContext("2d")!.putImageData(d, 0, 0);
    return texture(c);
  };
  const map = put(colour);
  map.colorSpace = THREE.SRGBColorSpace;
  const rough = put(surface);
  return new THREE.MeshPhysicalMaterial({
    map,
    normalMap: put(normals),
    roughnessMap: rough,
    metalnessMap: rough,
    roughness: 1,
    metalness: 1,
    envMap: env.metal,
    envMapIntensity: 1,
  });
}

export function type(g: CanvasRenderingContext2D, text: string, x: number, y: number, px: number, weight = 700, spacing = 0) {
  g.font = `${weight} ${px}px ${anek()}`;
  g.letterSpacing = `${spacing}px`;
  g.fillText(text, x + spacing / 2, y);
}

/** A soft light that also sits correctly on a transparent background. */
export function glow(color: string, size: number) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const k = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  [[0, 1], [0.12, 0.62], [0.3, 0.24], [0.6, 0.06], [1, 0]].forEach(([at, v]) => k.addColorStop(at, `rgba(255,255,255,${v})`));
  g.fillStyle = k;
  g.fillRect(0, 0, 128, 128);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), color, transparent: true, depthWrite: false, toneMapped: false }));
  s.scale.setScalar(size);
  return s;
}

/**
 * The room metal is shot in. Polished gold only ever looks like what is around
 * it, so this is all gradients: bright overhead, warm at the front, crimson
 * underfoot, with two hard strips for the edges.
 */
export function showroom(renderer: THREE.WebGLRenderer) {
  const s = new THREE.Scene();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(20, 48, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: "varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `varying vec3 d;
        float soft(float a, float b, float x) { return smoothstep(a, b, x); }
        void main() {
          vec3 n = normalize(d);
          vec3 c = mix(vec3(0.05, 0.012, 0.012), vec3(0.16, 0.11, 0.08), soft(-0.5, 0.35, n.y));
          // a broad silk straight ahead, brighter towards the top left, so flat faces catch a sweep
          float front = soft(0.1, 0.95, n.z);
          c += vec3(1.0, 0.86, 0.68) * front * (0.16 + 0.95 * soft(-0.25, 0.75, n.y * 0.9 - n.x * 0.55));
          // the big box overhead
          c += vec3(1.0, 0.95, 0.88) * 5.5 * soft(0.62, 0.9, n.y);
          // strips at either side, one warm and one cool
          c += vec3(1.0, 0.8, 0.58) * 9.0 * soft(0.06, 0.0, abs(n.x + 0.9 + n.z * 0.12)) * soft(0.8, 0.5, abs(n.y - 0.1));
          c += vec3(0.8, 0.86, 1.0) * 5.0 * soft(0.07, 0.0, abs(n.x - 0.86 - n.z * 0.1)) * soft(0.85, 0.5, abs(n.y)) * soft(0.5, -0.2, n.z);
          // red carpet
          c += vec3(0.55, 0.05, 0.05) * soft(-0.2, -0.9, n.y);
          gl_FragColor = vec4(c, 1.0);
        }`,
    })
  );
  s.add(dome);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0.004, 0.1, 100);
  pm.dispose();
  dome.geometry.dispose();
  dome.material.dispose();
  return rt.texture;
}

/** Key and rim, on top of what the studio already reflects. */
export function lamps(scene: THREE.Scene) {
  const key = new THREE.DirectionalLight("#fff0dc", 1.5);
  key.position.set(1.6, 4, 3);
  const rim = new THREE.DirectionalLight("#ffd9b8", 1.1);
  rim.position.set(-4, 1.5, -2);
  scene.add(key, rim);
}
