import * as THREE from "three";

/** The parts of a cricket ground both films are shot on. Units are 10 cm. */

export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
export const smooth = (p: number, a: number, b: number) => {
  const t = clamp01((p - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export const anek = () => getComputedStyle(document.documentElement).getPropertyValue("--font-anek") || "sans-serif";

let clay: HTMLCanvasElement | null = null;

/** Baked clay, worn and cracked. Slow to bake, so it is kept. */
export function clayTexture() {
  if (clay) {
    const again = new THREE.CanvasTexture(clay);
    again.colorSpace = THREE.SRGBColorSpace;
    again.anisotropy = 8;
    return again;
  }
  const t = canvasTexture(768, 1536, (g) => {
    const W = 768;
    const H = 1536;
    const C = 26;
    const rnd = (x: number, y: number) => {
      const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
      return v - Math.floor(v);
    };
    // the same few thousand corners are asked for forty-odd million times: look them up
    const S = 512;
    const grid = new Float64Array(S * S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) grid[y * S + x] = rnd(x - 4, y - 4);
    const at = (x: number, y: number) => grid[(y + 4) * S + x + 4];
    const noise = (x: number, y: number) => {
      const xi = Math.floor(x);
      const yi = Math.floor(y);
      const fx = x - xi;
      const fy = y - yi;
      const u = fx * fx * (3 - 2 * fx);
      const v = fy * fy * (3 - 2 * fy);
      return lerp(lerp(at(xi, yi), at(xi + 1, yi), u), lerp(at(xi, yi + 1), at(xi + 1, yi + 1), u), v);
    };
    const img = g.createImageData(W, H);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        // dried clay splits into plates: the cracks are the cell borders
        const wx = x / C + noise(x / 18, y / 18) * 0.7;
        const wy = y / C + noise(x / 18 + 40, y / 18) * 0.7;
        let d1 = 9;
        let d2 = 9;
        for (let j = -1; j <= 1; j++)
          for (let i = -1; i <= 1; i++) {
            const cx = Math.floor(wx) + i;
            const cy = Math.floor(wy) + j;
            const d = Math.hypot(cx + at(cx, cy) - wx, cy + at(cy + 7, cx) - wy);
            if (d < d1) {
              d2 = d1;
              d1 = d;
            } else if (d < d2) d2 = d;
          }
        const worn = noise(x / 120, y / 260) * 0.6 + noise(x / 34, y / 60) * 0.4;
        const crack = Math.max(0, 1 - (d2 - d1) / 0.07) * clamp01(worn * 2.6 - 1);
        const tone = 0.62 + worn * 0.42 + (rnd(x, y) - 0.5) * 0.16 + (noise(x / 5, y / 5) - 0.5) * 0.12 - crack * 0.42;
        const k = (y * W + x) * 4;
        img.data[k] = 158 * tone;
        img.data[k + 1] = 122 * tone;
        img.data[k + 2] = 80 * tone;
        img.data[k + 3] = 255;
      }
    g.putImageData(img, 0, 0);
  });
  clay = t.image as HTMLCanvasElement;
  return t;
}

/** Painted wood and turned profiles for stumps and bails. */
export function wicketParts() {
  const wood = canvasTexture(256, 1024, (g) => {
    g.fillStyle = "#c59a5f";
    g.fillRect(0, 0, 256, 1024);
    for (let i = 0; i < 340; i++) {
      g.strokeStyle = Math.random() > 0.5 ? `rgba(92,54,22,${Math.random() * 0.28})` : `rgba(240,208,150,${Math.random() * 0.25})`;
      g.lineWidth = Math.random() * 2.6;
      const x = Math.random() * 256;
      g.beginPath();
      g.moveTo(x, 0);
      g.bezierCurveTo(x + 9, 300, x - 9, 700, x + Math.random() * 8, 1024);
      g.stroke();
    }
    // three painted bands under the bails
    g.fillStyle = "#9c0f22";
    g.fillRect(0, 92, 256, 120);
    g.fillStyle = "#d3a860";
    g.fillRect(0, 84, 256, 8);
    g.fillRect(0, 212, 256, 8);
  });
  const glowMap = canvasTexture(8, 512, (g) => {
    const k = g.createLinearGradient(0, 0, 0, 512);
    k.addColorStop(0, "#fff");
    k.addColorStop(0.22, "#b4b4b4");
    k.addColorStop(0.5, "#2a2a2a");
    k.addColorStop(1, "#000");
    g.fillStyle = k;
    g.fillRect(0, 0, 8, 512);
  });
  // turned profile: pointed foot in the ground, domed top with a bail groove
  const stumpGeo = new THREE.LatheGeometry(
    [[0, 0], [0.18, 0], [0.18, 6.86], [0.172, 6.98], [0.14, 7.06], [0.07, 7.09], [0, 7.09]].map(([x, y]) => new THREE.Vector2(x, y)),
    40
  );
  {
    const uv = stumpGeo.attributes.uv as THREE.BufferAttribute;
    const ps = stumpGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setY(i, ps.getY(i) / 7.1);
  }
  const bailGeo = new THREE.LatheGeometry(
    [[0, -0.5], [0.045, -0.5], [0.05, -0.36], [0.1, -0.33], [0.085, -0.24], [0.115, -0.12], [0.12, 0], [0.115, 0.12], [0.085, 0.24], [0.1, 0.33], [0.05, 0.36], [0.045, 0.5], [0, 0.5]].map(
      ([x, y]) => new THREE.Vector2(x, y)
    ),
    28
  );
  bailGeo.rotateZ(Math.PI / 2);
  return { wood, glowMap, stumpGeo, bailGeo };
}
