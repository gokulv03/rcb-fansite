import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { makeBall, studio } from "./ball";
import { anek, canvasTexture, clamp01, clayTexture, lerp, smooth, wicketParts } from "./ground";

/**
 * Four legends, one night at the ground, no cut between them.
 *
 * Units are 10 cm at true scale. The striker's stumps are at the origin, the
 * bowler runs in from +z. The ropes are 68 m out and the stands begin behind
 * them. Nothing here is a likeness: each player is drawn by what the ball did.
 */

/** Where each act sits in the scroll. The captions use the same marks. */
export const ACTS = {
  gayle: [0, 0.27],
  abd: [0.27, 0.51],
  chahal: [0.51, 0.75],
  kohli: [0.75, 1],
} as const;

export const SIXES = 17;
export const RUNS = 973;

const ROPE = 680;
const STAND = 760;
const R = 0.36;

const within = (p: number, [a, b]: readonly [number, number]) => clamp01((p - a) / (b - a));
/** How many of the seventeen have cleared the rope, 0..17. */
export const sixesAt = (p: number) => SIXES * clamp01((within(p, ACTS.gayle) - 0.1) / 0.68);
export const degreesAt = (p: number) => 360 * smooth(within(p, ACTS.abd), 0.14, 0.82);
export const wicketsAt = (p: number) => 139 * clamp01((within(p, ACTS.chahal) - 0.2) / 0.56);
export const runsAt = (p: number) => RUNS * smooth(within(p, ACTS.kohli), 0.08, 0.48);

/** Same numbers every visit, so the innings never changes. */
function dice(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Path {
  at: (t: number) => THREE.Vector3;
  born: number;
  dur: number;
  color: THREE.Color;
  width: number;
  dash?: number;
}

/** Light left in the air by a moving ball: ribbons that always face the lens. */
function trails(paths: Path[], seg: number, hot = 1, over = false) {
  const pos: number[] = [];
  const next: number[] = [];
  const info: number[] = [];
  const col: number[] = [];
  const fx: number[] = [];
  const idx: number[] = [];
  paths.forEach((path) => {
    const pts = Array.from({ length: seg + 2 }, (_, i) => path.at(i / seg));
    for (let i = 0; i <= seg; i++) {
      for (const side of [-1, 1]) {
        pos.push(...pts[i].toArray());
        next.push(...pts[i + 1].toArray());
        info.push(i / seg, side, path.born, path.dur);
        col.push(path.color.r, path.color.g, path.color.b);
        fx.push(path.dash ?? 0, path.width);
      }
      if (i < seg) {
        const k = pos.length / 3 - 2;
        idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("aNext", new THREE.Float32BufferAttribute(next, 3));
  geo.setAttribute("aInfo", new THREE.Float32BufferAttribute(info, 4));
  geo.setAttribute("aCol", new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute("aFx", new THREE.Float32BufferAttribute(fx, 2));
  geo.setIndex(idx);
  const u = { uP: { value: 0 }, uA: { value: 0 }, uHot: { value: hot }, uRes: { value: new THREE.Vector2(1, 1) } };
  const mesh = new THREE.Mesh(
    geo,
    new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      depthTest: !over,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute vec3 aNext, aCol; attribute vec4 aInfo; attribute vec2 aFx;
        uniform float uP; uniform vec2 uRes;
        varying vec3 vCol; varying vec2 vS; varying float vHead, vOn, vGap;
        void main() {
          float t = aInfo.x;
          float run = (uP - aInfo.z) / aInfo.w;
          float grow = clamp(run, 0.0, 1.0);
          vec4 a = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          vec4 b = projectionMatrix * modelViewMatrix * vec4(aNext, 1.0);
          vec2 d = normalize((b.xy / b.w - a.xy / a.w) * uRes + vec2(1e-5, 0.0));
          float cool = 1.0 - smoothstep(1.0, 1.7, run);
          vHead = exp(-(grow - t) * 9.0) * cool;
          vGap = smoothstep(0.0, 0.07, grow - t);
          vOn = step(t, grow) * step(0.0001, grow) * step(0.5, a.w);
          vS = vec2(aInfo.y, t * aFx.x);
          vCol = aCol;
          float px = clamp(aFx.y * uRes.y * projectionMatrix[1][1] * 0.5 / a.w, 1.6, 8.0) * (1.0 + vHead * 0.9);
          a.xy += vec2(-d.y, d.x) * aInfo.y * px / uRes * a.w;
          gl_Position = a;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uA, uHot; varying vec3 vCol; varying vec2 vS; varying float vHead, vOn, vGap;
        void main() {
          if (vOn < 0.99 || fract(vS.y) > 0.55) discard;
          float edge = 1.0 - vS.x * vS.x;
          gl_FragColor = vec4(mix(vCol, vec3(1.0, 0.93, 0.8), vHead * 0.7 * uHot) * (0.75 + vHead * 2.0 * uHot), edge * uA * mix(vGap, 1.0, step(0.5, uHot)));
        }`,
    })
  );
  mesh.frustumCulled = false;
  return { mesh, u };
}

/** Round, soft-edged lights. `extra` supplies the glsl that decides colour and size. */
function lights(attrs: Record<string, [Float32Array, number]>, uniforms: Record<string, THREE.IUniform>, head: string, body: string) {
  const geo = new THREE.BufferGeometry();
  Object.entries(attrs).forEach(([k, [a, n]]) => geo.setAttribute(k, new THREE.BufferAttribute(a, n)));
  const u: Record<string, THREE.IUniform> = { uTime: { value: 0 }, uPx: { value: 900 }, uA: { value: 1 }, ...uniforms };
  const pts = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        uniform float uTime, uPx, uA; varying vec3 vC; varying float vA;
        ${head}
        void main() {
          vec3 q = position; vec3 c = vec3(1.0); float a = 1.0; float size = 3.0; float least = 1.4;
          ${body}
          vec4 mv = modelViewMatrix * vec4(q, 1.0);
          vC = c; vA = a * uA;
          gl_PointSize = clamp(size * uPx * projectionMatrix[1][1] * 0.5 / -mv.z, least, 160.0);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        varying vec3 vC; varying float vA;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          if (vA < 0.004) discard;
          gl_FragColor = vec4(vC, smoothstep(1.0, 0.35, d) * vA);
        }`,
    })
  );
  pts.frustumCulled = false;
  return { pts, u };
}

/** Exactly n points laid evenly inside a shape of heavy type. */
function drones(text: string, n: number, height: number) {
  const g = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  const W = (g.canvas.width = 640);
  const H = (g.canvas.height = 520);
  g.font = `800 600px ${anek()}`;
  g.fontStretch = "condensed";
  const m = g.measureText(text);
  const k = 480 / m.actualBoundingBoxAscent;
  g.font = `800 ${600 * k}px ${anek()}`;
  g.fontStretch = "condensed";
  const wide = g.measureText(text);
  g.fillText(text, (W - wide.width) / 2, 500);
  const px = g.getImageData(0, 0, W, H).data;
  const lay = (s: number) => {
    const out: [number, number][] = [];
    for (let j = 0, y = s / 2; y < H; y += s * 0.866, j++)
      for (let x = j % 2 ? s : s / 2; x < W; x += s) if (px[((y | 0) * W + (x | 0)) * 4 + 3] > 128) out.push([x, y]);
    return out;
  };
  let lo = 4;
  let hi = 40;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (lay(mid).length >= n) lo = mid;
    else hi = mid;
  }
  const pts = lay(lo);
  // drop the few spare ones at even intervals
  while (pts.length > n) pts.splice(Math.floor((pts.length * 0.618 * pts.length) % pts.length), 1);
  return pts.map(([x, y]) => [((x - W / 2) / 480) * height, ((260 - y) / 480) * height]);
}

/** Camera moves through its marks without stopping at any of them. */
function rail(keys: number[][]) {
  const n = keys[0].length;
  const slope = keys.map((k, i) => {
    const a = keys[Math.max(0, i - 1)];
    const b = keys[Math.min(keys.length - 1, i + 1)];
    return k.map((_, j) => (i === 0 || i === keys.length - 1 ? 0 : (b[j] - a[j]) / (b[0] - a[0])));
  });
  const out = new Array<number>(n).fill(0);
  return (p: number) => {
    let i = 0;
    while (i < keys.length - 2 && p > keys[i + 1][0]) i++;
    const a = keys[i];
    const b = keys[i + 1];
    const h = b[0] - a[0];
    const t = clamp01((p - a[0]) / h);
    const t2 = t * t;
    const t3 = t2 * t;
    for (let j = 1; j < n; j++)
      out[j] = (2 * t3 - 3 * t2 + 1) * a[j] + (t3 - 2 * t2 + t) * h * slope[i][j] + (-2 * t3 + 3 * t2) * b[j] + (t3 - t2) * h * slope[i + 1][j];
    return out;
  };
}

export interface Moment {
  p: number;
  time: number;
  mx: number;
  my: number;
}

/** Built in short steps: the opening may be playing while this is set up. */
export async function createMoments(canvas: HTMLCanvasElement, small: boolean) {
  const breathe = () => new Promise((r) => setTimeout(r, 40));
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  // asking for shader logs forces a wait on the driver
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#030303");
  const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 5000);
  const env = studio(renderer);
  const trash: { dispose: () => void }[] = [env];
  const roll = dice(175);

  await breathe();

  // ── the field: mown in bands, with the light falling off towards the rope
  const turf = canvasTexture(1024, 1024, (g) => {
    const img = g.createImageData(1024, 1024);
    for (let y = 0; y < 1024; y++)
      for (let x = 0; x < 1024; x++) {
        const dx = (x - 512) / 512;
        const dy = (y - 512) / 512;
        const d = Math.hypot(dx, dy);
        const band = Math.sin(((x + 8) / 1024) * Math.PI * 22) > 0 ? 1 : 0.76;
        const v = (0.3 + 0.7 * Math.exp(-d * d * 2.6)) * band * (0.9 + Math.random() * 0.2);
        const k = (y * 1024 + x) * 4;
        img.data[k] = 34 * v;
        img.data[k + 1] = 58 * v;
        img.data[k + 2] = 30 * v;
        img.data[k + 3] = 255;
      }
    g.putImageData(img, 0, 0);
  });
  trash.push(turf);
  const fieldMat = new THREE.MeshBasicMaterial({ map: turf });
  const field = new THREE.Mesh(new THREE.CircleGeometry(STAND - 14, 96), fieldMat);
  field.rotation.x = -Math.PI / 2;
  field.position.set(0, -0.4, 100);
  scene.add(field);

  await breathe();

  const clay = clayTexture();
  clay.wrapT = THREE.MirroredRepeatWrapping;
  clay.repeat.set(1, 2.5);
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(30.5, 236), new THREE.MeshStandardMaterial({ map: clay, bumpMap: clay, bumpScale: 3, roughness: 0.92 }));
  strip.rotation.x = -Math.PI / 2;
  strip.position.z = 100.6;
  strip.receiveShadow = true;
  scene.add(strip);
  const paint = new THREE.MeshStandardMaterial({ color: "#d8d2c4", roughness: 0.95, transparent: true, opacity: 0.82 });
  for (const [w, h, x, z] of [
    [26.4, 0.5, 0, 0], [30.5, 0.5, 0, 12.2], [0.5, 24, -13.2, 6], [0.5, 24, 13.2, 6],
    [26.4, 0.5, 0, 201.2], [30.5, 0.5, 0, 189], [0.5, 24, -13.2, 195], [0.5, 24, 13.2, 195],
  ]) {
    const l = new THREE.Mesh(new THREE.PlaneGeometry(w, h), paint);
    l.rotation.x = -Math.PI / 2;
    l.position.set(x, 0.02, z);
    l.receiveShadow = true;
    scene.add(l);
  }

  // ── both wickets
  const { wood, glowMap, stumpGeo, bailGeo } = wicketParts();
  trash.push(wood, glowMap);
  const dull = new THREE.MeshPhysicalMaterial({ map: wood, roughness: 0.42, clearcoat: 0.8, clearcoatRoughness: 0.16, envMap: env, envMapIntensity: 0.5 });
  const live = dull.clone();
  live.emissive.set("#ff0d06");
  live.emissiveMap = glowMap;
  live.emissiveIntensity = 0;
  const bailMat = new THREE.MeshPhysicalMaterial({ color: "#b98d54", roughness: 0.4, clearcoat: 0.8, envMap: env, envMapIntensity: 0.5, emissive: "#ff1008", emissiveIntensity: 0 });
  const stumps: THREE.Mesh[] = [];
  for (const z of [0, 201.2])
    for (const x of [-0.95, 0, 0.95]) {
      const m = new THREE.Mesh(stumpGeo, z ? dull : live);
      m.position.set(x, 0, z);
      m.castShadow = true;
      scene.add(m);
      if (!z) stumps.push(m);
    }
  const bails = [
    { x: -0.475, v: [-4, 24, -9], w: [9, 5, 12] },
    { x: 0.475, v: [6, 21, -5], w: [-7, 4, -10] },
  ].map((b) => {
    const m = new THREE.Mesh(bailGeo, bailMat);
    scene.add(m);
    return { ...b, m };
  });

  // ── rope, and the boards around it
  const ringMat = (color: string, k: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide, transparent: true });
  const ropeU = { uTurn: { value: 0 }, uLit: { value: 0 } };
  const rope = new THREE.Mesh(
    new THREE.TorusGeometry(ROPE, 1.7, 6, 260),
    new THREE.ShaderMaterial({
      uniforms: ropeU,
      transparent: true,
      side: THREE.DoubleSide,
      vertexShader: `varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uTurn, uLit; varying vec2 vP;
        void main() {
          float a = fract(atan(vP.x, vP.y) / 6.2831853 + 1.0);
          float on = step(a, uTurn) * uLit;
          float tip = exp(-(uTurn - a) * 60.0) * on;
          gl_FragColor = vec4(mix(vec3(0.3, 0.28, 0.25), vec3(1.5, 0.84, 0.3) * (1.0 + tip * 2.0), on), 1.0);
        }`,
    })
  );
  rope.rotation.x = -Math.PI / 2;
  rope.position.set(0, 2.4, 100);
  const boards = new THREE.Mesh(new THREE.CylinderGeometry(STAND - 14, STAND - 14, 9, 160, 1, true), ringMat("#ffffff", 1));
  const boardMap = canvasTexture(4, 64, (g) => {
    const k = g.createLinearGradient(0, 0, 0, 64);
    k.addColorStop(0, "#b3122a");
    k.addColorStop(0.16, "#5c0813");
    k.addColorStop(1, "#14020a");
    g.fillStyle = k;
    g.fillRect(0, 0, 4, 64);
  });
  boards.material.map = boardMap;
  trash.push(boardMap);
  boards.position.set(0, 5, 100);
  scene.add(rope, boards);
  // tier edges: just enough line to read as a building
  for (const [r, y, k] of [[STAND + 118, 92, 0.16], [STAND + 152, 130, 0.22], [STAND + 330, 262, 0.2], [STAND + 338, 300, 0.12]]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 3.4, 160, 1, true), ringMat("#d3a860", k));
    t.position.set(0, y, 100);
    scene.add(t);
  }

  /** A seat somewhere in the bowl, at a bearing in radians from -z. */
  const seat = (bearing: number, out: THREE.Vector3) => {
    const upper = roll() > 0.42;
    const row = roll();
    const r = upper ? STAND + 156 + row * 170 : STAND + row * 114;
    const y = upper ? 138 + row * 120 : 16 + row * 72;
    return out.set(Math.sin(bearing) * r, y, 100 - Math.cos(bearing) * r);
  };
  const tmp = new THREE.Vector3();

  // ── the crowd, in the dark, with the odd phone raised
  const N = small ? 3200 : 7600;
  const cp = new Float32Array(N * 3);
  const cs = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    seat(roll() * Math.PI * 2, tmp).toArray(cp, i * 3);
    cs[i] = roll();
  }
  const crowd = lights(
    { position: [cp, 3], aSeed: [cs, 1] },
    { uRoar: { value: 0 } },
    "attribute float aSeed; uniform float uRoar;",
    /* glsl */ `
      float tw = pow(0.5 + 0.5 * sin(uTime * (0.5 + aSeed * 2.0) + aSeed * 90.0), 14.0);
      c = mix(vec3(0.85, 0.13, 0.1), vec3(0.95, 0.7, 0.42), step(0.6, fract(aSeed * 7.0)));
      a = 0.13 + 0.1 * fract(aSeed * 13.0) + tw * (0.16 + uRoar * 0.7);
      size = 3.2 + tw * 1.5;`
  );
  scene.add(crowd.pts);

  // ── floodlights
  const lampPos: number[] = [];
  const haloPos: number[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.42;
    const c = new THREE.Vector3(Math.sin(a) * 1130, 470, 100 - Math.cos(a) * 1130);
    const right = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    haloPos.push(...c.toArray());
    for (let x = -2.5; x <= 2.5; x++) for (let y = -1.5; y <= 1.5; y++) lampPos.push(c.x + right.x * x * 15, c.y + y * 15, c.z + right.z * x * 15);
  }
  const lamps = lights({ position: [new Float32Array(lampPos), 3] }, {}, "", "c = vec3(1.5, 1.42, 1.25); a = 0.9; size = 11.0;");
  const halos = new THREE.Points(
    new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(haloPos, 3)),
    new THREE.PointsMaterial({
      size: 620,
      map: canvasTexture(128, 128, (g) => {
        const k = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        k.addColorStop(0, "rgba(255,236,206,0.5)");
        k.addColorStop(0.25, "rgba(255,226,190,0.13)");
        k.addColorStop(1, "rgba(255,220,180,0)");
        g.fillStyle = k;
        g.fillRect(0, 0, 128, 128);
      }),
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
    })
  );
  trash.push((halos.material as THREE.PointsMaterial).map!);
  scene.add(lamps.pts, halos);

  // ── Gayle: seventeen over the rope, most of them to the leg side
  const gold = new THREE.Color(1, 0.56, 0.16);
  const red = new THREE.Color(1, 0.1, 0.07);
  const ivory = new THREE.Color(1, 0.86, 0.66);
  const lob = (deg: number, far: number, apex: number, land: number): Path["at"] => {
    const a = (deg * Math.PI) / 180;
    return (t) => new THREE.Vector3(Math.sin(a) * far * t, 8 + (land - 8) * t + 4 * apex * t * (1 - t), Math.cos(a) * far * t);
  };
  const [g0, g1] = ACTS.gayle;
  const gap = ((g1 - g0) * 0.68) / SIXES;
  const DUR = gap * 3.4;
  const bearings = [-38, -8, -62, 14, -24, -81, 33, -49, -2, -70, 52, -31, -93, 21, -56, -14, -43];
  const landing: number[] = [];
  const sixes = bearings.map((deg, i): Path => {
    const at = lob(deg, 850 + roll() * 130, 190 + roll() * 150, 60 + roll() * 120);
    // counted as it lands, so start it one flight early
    const born = g0 + (g1 - g0) * 0.1 + gap * (i + 1) - DUR;
    landing.push(...at(1).toArray(), born + DUR);
    return { at, born, dur: DUR, width: 2.6, color: i === SIXES - 1 ? ivory : i % 4 === 2 ? red : gold };
  });
  const gayle = trails(sixes, small ? 40 : 72);
  const landPos = new Float32Array(SIXES * 3);
  const landAt = new Float32Array(SIXES);
  for (let i = 0; i < SIXES; i++) {
    landPos.set(landing.slice(i * 4, i * 4 + 3), i * 3);
    landAt[i] = landing[i * 4 + 3];
  }
  const cheers = lights(
    { position: [landPos, 3], aAt: [landAt, 1] },
    { uP: { value: 0 } },
    "attribute float aAt; uniform float uP;",
    "float s = uP - aAt; a = step(0.0, s) * (0.25 + exp(-s * 130.0)); size = 14.0 + 90.0 * exp(-s * 130.0); c = vec3(1.5, 0.95, 0.5);"
  );

  // ── De Villiers: all the way round the dial
  const [a0, a1] = ACTS.abd;
  const SHOTS = small ? 40 : 60;
  const round = trails(
    Array.from({ length: SHOTS }, (_, i): Path => {
      const turn = (i + 0.2 + roll() * 0.6) / SHOTS;
      const six = roll() > 0.6;
      // when the sweep passes this bearing
      let k = 0;
      while (k < 1 && smooth(k, 0.14, 0.82) < turn) k += 0.004;
      return {
        at: six ? lob(turn * 360, 860 + roll() * 90, 120 + roll() * 130, 60 + roll() * 70) : lob(turn * 360, ROPE * (0.97 + roll() * 0.03), 3 + roll() * 26, 1),
        born: a0 + (a1 - a0) * (k - 0.05),
        dur: 0.018,
        width: six ? 2.4 : 1.7,
        color: six ? gold : i % 3 ? ivory : red,
      };
    }),
    small ? 30 : 48,
    1,
    true
  );

  // ── Chahal: what it looked like, and what it did
  const [c0, c1] = ACTS.chahal;
  const T_PITCH = 0.62; // share of the flight before it lands
  const FROM = new THREE.Vector3(-2.6, 21, 182);
  const PITCH = new THREE.Vector3(-2.7, R, 31);
  const END = new THREE.Vector3(0.1, 5.6, 0.55);
  const FOOL = new THREE.Vector3(-5.9, 6, 0.55);
  const spinPath = (end: THREE.Vector3) => (t: number) => {
    const o = new THREE.Vector3();
    if (t <= T_PITCH) {
      const k = t / T_PITCH;
      // tossed up, and drifting before it dips
      o.lerpVectors(FROM, PITCH, k);
      o.y = lerp(FROM.y, R, k * k) + 10 * k * (1 - k);
      o.x += Math.sin(k * Math.PI) * 1.1;
    } else {
      const k = (t - T_PITCH) / (1 - T_PITCH);
      o.lerpVectors(PITCH, end, k);
      o.y = R + (end.y - R) * (1 - Math.pow(1 - Math.min(1, k), 1.7));
    }
    return o;
  };
  const googly = spinPath(END);
  const legBreak = spinPath(FOOL);
  const C_GO = c0 + (c1 - c0) * 0.2;
  const C_HIT = c0 + (c1 - c0) * 0.76;
  const flown = (p: number) => Math.pow(clamp01((p - C_GO) / (C_HIT - C_GO)), 0.92);
  const real = trails([{ at: googly, born: 0, dur: 1, width: 0.12, color: red }], 160, 0.12);
  const ghost = trails([{ at: (t) => legBreak(T_PITCH + t * (1 - T_PITCH) * 1.15), born: 0, dur: 1, width: 0.11, color: ivory, dash: 13 }], 120, 0);
  await breathe();
  const { ball, dispose: disposeBall } = makeBall(env, small);
  ball.scale.setScalar(R);
  scene.add(ball);
  await breathe();

  // ── Kohli: a light for every run, and then his number
  const shape = drones("18", RUNS, 290).sort((a, b) => a[0] - b[0]);
  const seats = shape
    .map(() => {
      const o = seat((roll() - 0.5) * 2.1, new THREE.Vector3());
      return { o, a: Math.atan2(o.x, 100 - o.z) };
    })
    .sort((a, b) => a.a - b.a);
  const kp = new Float32Array(RUNS * 3);
  const kt = new Float32Array(RUNS * 3);
  const kn = new Float32Array(RUNS);
  const ks = new Float32Array(RUNS);
  const order = Array.from({ length: RUNS }, (_, i) => i).sort(() => roll() - 0.5);
  for (let i = 0; i < RUNS; i++) {
    seats[i].o.toArray(kp, i * 3);
    kt.set([shape[i][0], 372 + shape[i][1], -430], i * 3);
    kn[i] = order[i];
    ks[i] = roll();
  }
  const runs = lights(
    { position: [kp, 3], aTo: [kt, 3], aNo: [kn, 1], aSeed: [ks, 1] },
    { uRuns: { value: 0 }, uLift: { value: 0 } },
    "attribute vec3 aTo; attribute float aNo, aSeed; uniform float uRuns, uLift;",
    /* glsl */ `
      float since = uRuns - aNo;
      float on = step(0.5, since);
      float k = clamp(uLift * 1.7 - aSeed * 0.7, 0.0, 1.0); k = k * k * (3.0 - 2.0 * k);
      q = mix(position, aTo, k);
      q.y += sin(k * 3.14159) * 60.0 * (aSeed - 0.2);
      q.xyz += vec3(sin(uTime * 0.9 + aSeed * 40.0), cos(uTime * 0.7 + aSeed * 70.0), 0.0) * 0.9 * k;
      float pop = exp(-max(since, 0.0) * 0.03);
      c = mix(vec3(1.0, 0.8, 0.5), vec3(1.0, 0.62, 0.22), k) * (1.0 + pop * 1.2 + k * 0.5);
      a = on * 0.95; size = mix(5.0, 6.4, k) + pop * 9.0; least = 2.0;`
  );
  scene.add(gayle.mesh, cheers.pts, round.mesh, real.mesh, ghost.mesh, runs.pts);

  // ── light
  const key = new THREE.DirectionalLight("#fff0dc", 1.3);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 60;
  key.shadow.bias = -0.0006;
  const rim = new THREE.DirectionalLight("#a9c0ff", 1.8);
  rim.position.set(-14, 16, -22);
  const led = new THREE.PointLight("#ff2a16", 0, 60, 1.6);
  led.position.set(0, 7.4, 1.6);
  scene.add(key, key.target, rim, led, new THREE.HemisphereLight("#56617c", "#1a120a", 0.35));

  // ── post
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 2 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.3, 0.6, 0.72);
  composer.addPass(bloom);
  const bloomSize = bloom.setSize.bind(bloom);
  bloom.setSize = (bw, bh) => bloomSize(bw / 2, bh / 2);
  composer.addPass(new OutputPass());

  let w = 1;
  let h = 1;
  const resize = (cw: number, ch: number, quality = 1) => {
    w = Math.max(1, cw);
    h = Math.max(1, ch);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1.7e6 / (w * h))) * quality;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(dpr);
    composer.setSize(w, h);
    camera.aspect = w / h;
    for (const t of [gayle, round, real, ghost]) t.u.uRes.value.set(w * dpr, h * dpr);
    for (const l of [crowd, lamps, cheers, runs]) l.u.uPx.value = h * dpr;
  };

  // p, eye xyz, look xyz, fov
  const path = rail([
    [0, 13, 5, -30, -6, 14, 40, 42],
    [0.09, 26, 14, -78, -30, 46, 110, 44],
    [0.235, 150, 190, -520, -70, 70, 190, 44],
    [0.33, 620, 760, -700, 0, 0, 90, 44],
    [0.43, 1180, 900, 60, 0, 0, 90, 44],
    [0.49, 760, 560, 760, 0, 0, 110, 40],
    [0.56, 30, 46, 250, -2, 16, 150, 34],
    [0.755, 6, 14, 60, 0, 12, 0, 34],
    [0.82, 0, 22, 190, 0, 110, -420, 40],
    [0.89, 0, 30, 330, 0, 246, -430, 42],
    [1, 0, 34, 430, 0, 262, -430, 42],
  ]);
  const eye = new THREE.Vector3();
  const look = new THREE.Vector3();
  const bp = new THREE.Vector3();

  const render = ({ p, time, mx, my }: Moment) => {
    const portrait = w / h < 0.85;
    const [, ex, ey, ez, lx, ly, lz, fov] = path(p);
    eye.set(ex, ey, ez);
    look.set(lx, ly, lz);

    // Chahal's ball, and a camera that rides in behind it
    const u = flown(p);
    const tau = clamp01((p - C_HIT) / 0.05) * 0.4;
    const hit = p >= C_HIT ? 1 : 0;
    bp.copy(googly(u));
    if (hit) bp.add(tmp.set(5 * tau, 6 * tau - 18 * tau * tau, -30 * tau));
    ball.position.copy(bp);
    ball.rotation.set(0.5 - u * 30 - tau * 14, 0.5 + u * 9, 0.7 + Math.min(u, T_PITCH) * 14);
    const ride = smooth(p, c0 - 0.005, c0 + 0.035) * (1 - smooth(p, C_HIT + 0.022, C_HIT + 0.07));
    ball.visible = ride > 0.02;
    if (ride > 0) {
      const settle = smooth(u, 0.02, 0.72);
      const back = lerp(4.6, portrait ? 34 : 27, settle);
      const drop = smooth(u, 0.2, 0.75);
      tmp.set(lerp(bp.x + 1.3, -1.6, settle), lerp(bp.y + 0.5, 8.6, drop), Math.max(bp.z + back, portrait ? 46 : 36));
      eye.lerp(tmp, ride);
      const ahead = smooth(u, 0.25, 0.8);
      tmp.set(lerp(bp.x + (portrait ? 0 : 0.55), -1.7, ahead), lerp(bp.y - 0.4, 3.4, ahead), lerp(bp.z, 0, ahead));
      look.lerp(tmp, ride);
    }
    const reach = clamp01(eye.length() / 900);
    eye.x += mx * lerp(0.4, 26, reach);
    eye.y -= my * lerp(0.2, 14, reach);
    eye.y = Math.max(0.8, eye.y);
    if (portrait) {
      // a tall frame sees less to the side: stand further back for the wide views
      const wide = (1 - ride) * smooth(p, 0.06, 0.3);
      tmp.copy(eye).sub(look).multiplyScalar(1 + 0.42 * wide);
      eye.copy(look).add(tmp);
      eye.y = Math.max(9, eye.y);
    }
    camera.position.copy(eye);
    camera.up.set(0, 1, 0);
    camera.lookAt(look);
    camera.fov = lerp(fov, 30, ride) * (portrait ? 1.22 : 1);
    // keep the picture clear of the words at the foot of the frame
    camera.setViewOffset(w, h, 0, h * (portrait ? 0.1 : 0.04), w, h);
    camera.updateProjectionMatrix();

    gayle.u.uP.value = cheers.u.uP.value = p;
    gayle.u.uA.value = cheers.u.uA.value = 1 - smooth(p, g1 - 0.015, g1 + 0.025);
    round.u.uP.value = p;
    round.u.uA.value = 0.9 * (1 - smooth(p, a1 - 0.03, a1 + 0.005));
    ropeU.uTurn.value = degreesAt(p) / 360;
    ropeU.uLit.value = 1 - smooth(p, a1 - 0.02, a1 + 0.02);
    gayle.mesh.visible = cheers.pts.visible = gayle.u.uA.value > 0.001;
    round.mesh.visible = round.u.uA.value > 0.001 && p > a0;

    real.u.uP.value = u;
    real.u.uA.value = ride * (p > C_GO ? 1 : 0);
    // the ghost shows what the batter played for, once it is too late
    ghost.u.uP.value = clamp01((u - T_PITCH) / (1 - T_PITCH)) * 1.05;
    ghost.u.uA.value = ride * 0.85;
    real.mesh.visible = ghost.mesh.visible = ride > 0.01;

    const on = hit * Math.min(1, 0.4 + tau * 20) * (1 - smooth(p, 0.8, 0.84));
    live.emissiveIntensity = on * 1.3;
    bailMat.emissiveIntensity = on * 3;
    led.intensity = on * 110;
    const push = hit * (1 - Math.exp(-tau * 9));
    stumps[1].rotation.x = -0.5 * push;
    stumps[2].rotation.set(-0.1 * push, 0, -0.07 * push);
    bails.forEach(({ m, x, v, w: av }) => {
      m.position.set(x + v[0] * tau, 7.17 + v[1] * tau - 30 * tau * tau, v[2] * tau);
      m.rotation.set(av[0] * tau, av[1] * tau, av[2] * tau);
    });

    runs.u.uRuns.value = runsAt(p);
    runs.u.uLift.value = smooth(within(p, ACTS.kohli), 0.42, 0.7);
    runs.pts.visible = p > ACTS.kohli[0];
    // the rest of the house goes dark for him
    const hush = smooth(p, ACTS.kohli[0] - 0.02, ACTS.kohli[0] + 0.07);
    const dim = lerp(1, 0.42, hush);
    crowd.u.uA.value = dim;
    crowd.u.uRoar.value = p < a0 ? sixesAt(p) / SIXES : 0.25;
    lamps.u.uA.value = lerp(1, 0.14, hush);
    (halos.material as THREE.PointsMaterial).opacity = lerp(0.5, 0.06, hush);
    fieldMat.color.setScalar(lerp(1, 0.5, hush));
    for (const l of [crowd, lamps, cheers, runs]) l.u.uTime.value = time;

    key.intensity = lerp(1.5, 0.9, hush);
    const focus = tmp.set(0, 3, 0).lerp(bp, ride * (hit ? 0 : 1) * 0.999);
    key.target.position.copy(focus);
    key.position.copy(focus).add(new THREE.Vector3(5, 24, 12));
    const span = lerp(12, 3.2, ride * (1 - smooth(u, 0.6, 0.9)));
    const sc = key.shadow.camera;
    sc.left = sc.bottom = -span;
    sc.right = sc.top = span;
    sc.updateProjectionMatrix();

    composer.render();
  };

  /** Compile every shader off the main thread, before anything is drawn. */
  const warm = async () => {
    const post = new THREE.Scene();
    const card = new THREE.PlaneGeometry(1, 1);
    for (const m of [bloom.materialHighPassFilter, ...bloom.separableBlurMaterials, bloom.compositeMaterial, bloom.blendMaterial]) post.add(new THREE.Mesh(card, m));
    // programs differ by what they draw into, so aim at the film's own target
    renderer.setRenderTarget(target);
    const jobs = [renderer.compileAsync(scene, camera), renderer.compileAsync(post, camera)];
    renderer.setRenderTarget(null);
    await Promise.all(jobs);
    card.dispose();
  };

  const dispose = () => {
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose());
    });
    trash.forEach((t) => t.dispose());
    disposeBall();
    composer.dispose();
    target.dispose();
    renderer.dispose();
  };

  return { resize, render, warm, dispose };
}
