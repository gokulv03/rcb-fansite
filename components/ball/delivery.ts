import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { makeBall, studio } from "./ball";

/**
 * One delivery, from the bowler's hand to the stumps.
 *
 * Units are 10 cm, at true scale: the ball is 0.36 in radius, the stumps
 * 7.1 tall. The wicket stands at z = 0 and the ball comes down from z = 60.
 * Every frame is a pure function of scroll progress, so it runs backwards as
 * cleanly as it runs forwards.
 */

const R = 0.36;
const START = new THREE.Vector3(0, 3, 60);
const BOUNCE_Z = 20;
const HIT = new THREE.Vector3(-0.95, 5.9, 0.54);
const T_GO = 0.14; // ball released
const T_HIT = 0.52; // ball meets stump
const SLOW = 0.46; // real seconds shown between the hit and the end
const G = 98;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const smooth = (p: number, a: number, b: number) => {
  const t = clamp01((p - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const anek = () => getComputedStyle(document.documentElement).getPropertyValue("--font-anek") || "sans-serif";

/** Lines of heavy type, each stretched to the same measure. */
function typePlane(lines: string[], width: number, metal = false) {
  const W = 2048;
  const probe = document.createElement("canvas").getContext("2d")!;
  const font = (px: number) => `800 ${px}px ${anek()}`;
  const set = lines.map((text) => {
    probe.font = font(400);
    probe.fontStretch = "condensed";
    const m = probe.measureText(text);
    const px = (400 * W) / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight);
    const k = px / 400;
    return { text, px, left: m.actualBoundingBoxLeft * k, up: m.actualBoundingBoxAscent * k };
  });
  const gap = 70;
  const H = Math.ceil(set.reduce((s, l) => s + l.up, 0) + gap * (set.length - 1) + 8);
  const map = canvasTexture(W, H, (g) => {
    g.fillStyle = "#fff";
    if (metal) {
      // a polished face: bright shoulder, a dark horizon, warm foot
      const k = g.createLinearGradient(0, 0, W * 0.12, H);
      k.addColorStop(0, "#fff6e0");
      k.addColorStop(0.34, "#f0d6a4");
      k.addColorStop(0.5, "#a98656");
      k.addColorStop(0.56, "#f6e3bd");
      k.addColorStop(1, "#8f6a3c");
      g.fillStyle = k;
    }
    let y = 0;
    for (const l of set) {
      y += l.up;
      g.font = font(l.px);
      g.fontStretch = "condensed";
      g.fillText(l.text, l.left, y);
      y += gap;
    }
  });
  const mat = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, (width * H) / W), mat);
  return { mesh, mat, height: (width * H) / W };
}

/** Particles thrown from a point: position follows from time alone. */
function burst(n: number, spread: THREE.Vector3, lift: number, size: number, color: string, additive: boolean) {
  const vel = new Float32Array(n * 3);
  const seed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.pow(Math.random(), 0.6);
    vel.set([Math.cos(a) * r * spread.x, (Math.random() * 0.9 + 0.1) * lift, (Math.sin(a) * r - 0.25) * spread.z], i * 3);
    seed[i] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(vel, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  const u = { uT: { value: 0 }, uG: { value: 0 }, uA: { value: 0 }, uSize: { value: size }, uPx: { value: 900 }, uCol: { value: new THREE.Color(color) } };
  const pts = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: /* glsl */ `
        attribute float aSeed; uniform float uT, uG, uSize, uPx; varying float vS;
        void main() {
          vS = aSeed;
          float drag = (1.0 - exp(-uT * 5.0)) / 5.0;
          vec3 q = position * drag; q.y -= 0.5 * uG * uT * uT * (0.4 + aSeed);
          vec4 mv = modelViewMatrix * vec4(q, 1.0);
          gl_PointSize = min(uPx * uSize * (0.35 + aSeed) / -mv.z, 220.0);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uCol; uniform float uA; varying float vS;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float a = smoothstep(1.0, 0.0, d);
          gl_FragColor = vec4(uCol * (0.5 + vS), a * a * uA);
        }`,
    })
  );
  pts.frustumCulled = false;
  return { pts, u };
}

export interface Frame {
  p: number;
  time: number;
  /** 0..1 arrival on page load */
  intro: number;
  /** spin added by hand, radians */
  spinX: number;
  spinY: number;
  /** pointer, -1..1 */
  mx: number;
  my: number;
}

export function createDelivery(canvas: HTMLCanvasElement, small: boolean) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#050404");
  scene.fog = new THREE.Fog("#050404", 14, 70);
  const camera = new THREE.PerspectiveCamera(22, 1, 0.1, 260);
  const env = studio(renderer);
  const trash: { dispose: () => void }[] = [env];

  // ── ball
  const { ball, dispose: disposeBall } = makeBall(env, small);
  ball.scale.setScalar(R);
  ball.rotation.order = "YXZ";
  const ballMats: THREE.MeshStandardMaterial[] = [];
  ball.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) ballMats.push(m.material as THREE.MeshStandardMaterial);
  });
  scene.add(ball);

  // ── the strip: baked clay, worn and cracked, with the creases painted on
  const clay = canvasTexture(768, 1536, (g) => {
    const W = 768;
    const H = 1536;
    const C = 26;
    const rnd = (x: number, y: number) => {
      const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
      return v - Math.floor(v);
    };
    const noise = (x: number, y: number) => {
      const xi = Math.floor(x);
      const yi = Math.floor(y);
      const fx = x - xi;
      const fy = y - yi;
      const u = fx * fx * (3 - 2 * fx);
      const v = fy * fy * (3 - 2 * fy);
      return lerp(lerp(rnd(xi, yi), rnd(xi + 1, yi), u), lerp(rnd(xi, yi + 1), rnd(xi + 1, yi + 1), u), v);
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
            const d = Math.hypot(cx + rnd(cx, cy) - wx, cy + rnd(cy + 7, cx) - wy);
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
  trash.push(clay);
  const strip = new THREE.Mesh(
    new THREE.PlaneGeometry(30.5, 92),
    new THREE.MeshStandardMaterial({ map: clay, bumpMap: clay, bumpScale: 3, roughness: 0.92 })
  );
  strip.rotation.x = -Math.PI / 2;
  strip.position.z = 30;
  strip.receiveShadow = true;
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshStandardMaterial({ color: "#0f1d0c", roughness: 1 }));
  grass.rotation.x = -Math.PI / 2;
  grass.position.y = -0.03;
  scene.add(strip, grass);
  const paint = new THREE.MeshStandardMaterial({ color: "#d8d2c4", roughness: 0.95, transparent: true, opacity: 0.82 });
  for (const [w, h, x, z] of [[26.4, 0.5, 0, 0], [30.5, 0.5, 0, 12.2], [0.5, 24, -13.2, 6], [0.5, 24, 13.2, 6]]) {
    const l = new THREE.Mesh(new THREE.PlaneGeometry(w, h), paint);
    l.rotation.x = -Math.PI / 2;
    l.position.set(x, 0.012, z);
    l.receiveShadow = true;
    scene.add(l);
  }

  // ── wicket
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
  trash.push(wood, glowMap);
  const stumpMat = new THREE.MeshPhysicalMaterial({
    map: wood, roughness: 0.42, clearcoat: 0.8, clearcoatRoughness: 0.16, envMap: env, envMapIntensity: 0.5,
    emissive: "#ff0d06", emissiveMap: glowMap, emissiveIntensity: 0,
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
  const stumps = [-0.95, 0, 0.95].map((x) => {
    const m = new THREE.Mesh(stumpGeo, stumpMat);
    m.position.x = x;
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
    return m;
  });
  const bailMat = new THREE.MeshPhysicalMaterial({ color: "#b98d54", roughness: 0.4, clearcoat: 0.8, envMap: env, envMapIntensity: 0.5, emissive: "#ff1008", emissiveIntensity: 0 });
  const bailGeo = new THREE.LatheGeometry(
    [[0, -0.5], [0.045, -0.5], [0.05, -0.36], [0.1, -0.33], [0.085, -0.24], [0.115, -0.12], [0.12, 0], [0.115, 0.12], [0.085, 0.24], [0.1, 0.33], [0.05, 0.36], [0.045, 0.5], [0, 0.5]].map(
      ([x, y]) => new THREE.Vector2(x, y)
    ),
    28
  );
  bailGeo.rotateZ(Math.PI / 2);
  const bails = [
    { x: -0.475, v: [-6, 25, -7], w: [9, 5, 13] },
    { x: 0.475, v: [5, 22, -3], w: [-6, 4, -11] },
  ].map((b) => {
    const m = new THREE.Mesh(bailGeo, bailMat);
    m.castShadow = true;
    scene.add(m);
    return { ...b, m };
  });

  // ── splinters
  const CHIPS = small ? 36 : 80;
  const chips = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.03, 0.3, 0.018),
    new THREE.MeshStandardMaterial({ color: "#d9b27a", roughness: 0.7 }),
    CHIPS
  );
  chips.frustumCulled = false;
  const chipData = Array.from({ length: CHIPS }, () => {
    const a = Math.random() * Math.PI * 2;
    const s = 3 + Math.random() * 15;
    return { v: new THREE.Vector3(Math.cos(a) * s, Math.random() * 20 - 3, Math.sin(a) * s * 0.8 - 5), ax: new THREE.Vector3().randomDirection(), w: 8 + Math.random() * 30, k: 0.3 + Math.random() };
  });
  scene.add(chips);

  const puff = burst(small ? 120 : 260, new THREE.Vector3(9, 1, 9), 7, 1.3, "#a98a5e", false);
  puff.pts.position.set(0, 0.1, BOUNCE_Z);
  const sparks = burst(small ? 140 : 320, new THREE.Vector3(34, 1, 30), 30, 0.11, "#ff7a3c", true);
  sparks.pts.position.copy(HIT);
  scene.add(puff.pts, sparks.pts);

  // ── the stands: out-of-focus lights that all go off together at the hit
  const N = small ? 420 : 900;
  const cp = new Float32Array(N * 3);
  const cs = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const a = (Math.random() - 0.5) * 2.5;
    const tier = Math.random();
    const d = 92 + tier * 34;
    cp.set([Math.sin(a) * d, 7 + tier * 26 + Math.random() * 2, -Math.cos(a) * d + 10], i * 3);
    cs[i] = Math.random();
  }
  const crowdGeo = new THREE.BufferGeometry();
  crowdGeo.setAttribute("position", new THREE.BufferAttribute(cp, 3));
  crowdGeo.setAttribute("aSeed", new THREE.BufferAttribute(cs, 1));
  const crowdU = { uTime: { value: 0 }, uOn: { value: 0 }, uPx: { value: 900 } };
  const crowd = new THREE.Points(
    crowdGeo,
    new THREE.ShaderMaterial({
      uniforms: crowdU,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute float aSeed; uniform float uTime, uOn, uPx; varying vec3 vC; varying float vA;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float tw = pow(0.5 + 0.5 * sin(uTime * (0.6 + aSeed * 2.4) + aSeed * 80.0), mix(2.0, 5.0, uOn));
          vC = mix(vec3(1.0, 0.16, 0.12), vec3(1.0, 0.72, 0.36), step(0.55, aSeed));
          vC = mix(vC, vec3(1.0, 0.95, 0.88), step(0.86, aSeed));
          vA = tw * mix(0.07, 0.5, uOn) * step(aSeed * 0.75, 0.35 + uOn);
          gl_PointSize = uPx * (0.9 + fract(aSeed * 17.0) * 2.1) / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vC; varying float vA;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          // a lens disc, a touch brighter at its rim
          float a = smoothstep(1.0, 0.9, d) * (0.55 + 0.45 * d * d);
          gl_FragColor = vec4(vC, a * vA);
        }`,
    })
  );
  crowd.frustumCulled = false;
  scene.add(crowd);

  // ── type that stands in the world
  const title = typePlane(["EE SALA CUP", "NAMDE"], 10);
  title.mesh.position.set(0, START.y, 47);
  const y25 = typePlane(["2025"], 23, true);
  const y26 = typePlane(["2026"], 23, true);
  // Numbers have a body: the same cut-out stacked backwards, unlit, so the
  // edge catches the orbit like a block of gold.
  const LAYERS = 14;
  const numbersAt = [y25, y26].map((t) => {
    t.mesh.position.set(-6.5, t.height / 2 + 0.5, -14);
    t.mesh.rotation.y = 0.36;
    t.mat.alphaTest = 0.5;
    t.mat.transparent = false;
    t.mat.depthWrite = true;
    const side = new THREE.MeshBasicMaterial({ map: t.mat.map, alphaTest: 0.5, fog: false });
    const stack = new THREE.InstancedMesh(t.mesh.geometry, side, LAYERS);
    const lm = new THREE.Matrix4();
    for (let i = 0; i < LAYERS; i++) {
      stack.setMatrixAt(i, lm.makeTranslation(0, 0, -(i + 1) * (2.2 / LAYERS)));
      const d = 1 - (i / LAYERS) * 0.75;
      stack.setColorAt(i, new THREE.Color(d, d, d));
    }
    t.mesh.add(stack);
    return { ...t, side };
  });
  scene.add(title.mesh, y25.mesh, y26.mesh);
  [title, y25, y26].forEach((t) => trash.push(t.mat.map!));

  // ── light
  const key = new THREE.DirectionalLight("#fff0dc", 1.4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 40;
  key.shadow.bias = -0.0005;
  const rim = new THREE.DirectionalLight("#a9c0ff", 0);
  rim.position.set(-14, 16, -22);
  const led = new THREE.PointLight("#ff2a16", 0, 60, 1.6);
  led.position.set(0, 7.4, 1.2);
  const numbers = new THREE.PointLight("#ffb257", 0, 90, 1.5);
  numbers.position.set(-3, 6, -10);
  const pool = new THREE.SpotLight("#ffe3bd", 0, 80, 0.36, 0.9, 1.2);
  pool.position.set(6, 30, 14);
  pool.target.position.set(0, 1, 0);
  scene.add(pool, pool.target);
  scene.add(key, key.target, rim, led, numbers, new THREE.HemisphereLight("#56617c", "#1a120a", 0.25));

  // ── post
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 2 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.2, 0.55, 0.9);
  composer.addPass(bloom);
  // glow is soft by nature: work it out at half size and nobody can tell
  const bloomSize = bloom.setSize.bind(bloom);
  bloom.setSize = (bw, bh) => bloomSize(bw / 2, bh / 2);
  composer.addPass(new OutputPass());

  let w = 1;
  let h = 1;
  /** quality 0..1 scales resolution, for machines that need the help */
  const resize = (cw: number, ch: number, quality = 1) => {
    w = Math.max(1, cw);
    h = Math.max(1, ch);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1.7e6 / (w * h))) * quality;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(dpr);
    composer.setSize(w, h);
    camera.aspect = w / h;
    puff.u.uPx.value = sparks.u.uPx.value = crowdU.uPx.value = h * dpr;
  };

  const bp = new THREE.Vector3();
  const cam = new THREE.Vector3();
  const look = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);

  /** Where the ball is for a given travel 0..1. */
  const flight = (u: number, out: THREE.Vector3) => {
    const z = lerp(START.z, HIT.z, u);
    if (z > BOUNCE_Z) {
      const k = (START.z - z) / (START.z - BOUNCE_Z);
      out.set(0.35 * Math.sin(k * 2.2) * k, lerp(START.y, R, k * k), z);
    } else {
      const k = (BOUNCE_Z - z) / (BOUNCE_Z - HIT.z);
      const x0 = 0.35 * Math.sin(2.2);
      // it seams away off the pitch, and takes the top of off stump
      out.set(lerp(x0, HIT.x, k), R + (HIT.y - R) * (1 - Math.pow(1 - k, 1.5)), z);
    }
    return out;
  };

  const render = (f: Frame) => {
    const { p, time } = f;
    const portrait = w / h < 0.85;
    const arrive = 1 - Math.pow(1 - clamp01(f.intro), 3);
    const go = clamp01((p - T_GO) / (T_HIT - T_GO));
    const u = Math.pow(go, 1.35);
    const tau = clamp01((p - T_HIT) / (1 - T_HIT)) * SLOW;
    const hit = p >= T_HIT ? 1 : 0;
    const fade = 1 - smooth(p, 0.94, 1);

    // ball
    flight(u, bp);
    if (hit) bp.add(tmp.set(-13 * tau, 5 * tau - 0.5 * G * 0.25 * tau * tau, -26 * tau));
    else bp.z -= (1 - arrive) * 11;
    ball.position.copy(bp);
    const leave = smooth(p, 0.06, T_GO + 0.03);
    const hand = 1 - leave;
    ball.rotation.set(
      lerp(0.5, 0, leave) + f.spinX * hand - (1 - arrive) * 9 - u * 46 - tau * 22,
      lerp(-0.2, 0.12, leave) + f.spinY * hand + Math.sin(time / 5) * 0.06 * hand,
      lerp(0.36, Math.PI / 2 - 0.16, leave)
    );

    // camera: sits with the ball, chases it, then breaks away to circle the wicket
    const chase = smooth(p, T_GO - 0.04, 0.34);
    const heroD = (portrait ? 5 : 3.6) + 0.9 * smooth(p, 0.02, T_GO);
    cam.set(bp.x * 0.6 + lerp(0, 0.9, chase), lerp(START.y + 0.1, bp.y + 0.95, chase), bp.z + lerp(heroD, 5, chase));
    if (!hit && p < T_GO) cam.z = START.z + heroD;
    look.set(bp.x * (1 - 0.4 * chase), lerp(START.y, lerp(bp.y, 3.6, 0.5), chase), bp.z - 4 * chase);
    if (p < T_GO) look.z = START.z;

    const orbit = smooth(p, 0.465, 0.555);
    const az = lerp(1.05, 0.2, smooth(p, 0.46, 1));
    const dist = (portrait ? 1.5 : 1) * (8.2 + 11.5 * smooth(p, T_HIT + 0.015, 0.67) + 2 * smooth(p, 0.74, 1));
    tmp.set(Math.sin(az) * dist, lerp(5.2, 3.1, smooth(p, T_HIT, 0.74)), Math.cos(az) * dist);
    cam.lerp(tmp, orbit);
    const wide = smooth(p, T_HIT + 0.015, 0.67);
    look.lerp(tmp.set(lerp(-0.4, portrait ? -1.5 : -2.4, wide), lerp(6.2, portrait ? 2.6 : 4.5, wide), lerp(0, -2, wide)), orbit);
    look.lerp(bp, hit ? 0 : 0.35 * (1 - smooth(p, 0.49, T_HIT)) * orbit);

    // pointer parallax, and a jolt as the stump goes
    const shake = hit * Math.exp(-tau * 26) * 0.35;
    cam.x += f.mx * lerp(0.07, 0.7, orbit) + Math.sin(tau * 260) * shake;
    cam.y += -f.my * lerp(0.05, 0.4, orbit) + Math.cos(tau * 310) * shake;
    camera.position.copy(cam);
    camera.lookAt(look);
    const fov = lerp(lerp(22, 40, chase), 38, orbit);
    camera.fov = portrait ? fov * 1.12 : fov;
    const sx = (portrait ? 0 : 0.03) * (1 - leave);
    const sy = (portrait ? -0.04 : -0.3) * (1 - leave);
    camera.setViewOffset(w, h, (-sx * w) / 2, (sy * h) / 2, w, h);
    camera.updateProjectionMatrix();

    // title hangs behind the ball, sized to the frame, until the ball goes through it
    {
      const d = START.z + (portrait ? 5 : 3.6) - title.mesh.position.z;
      const vh = 2 * Math.tan((11 * (portrait ? 1.12 : 1) * Math.PI) / 180) * d;
      const vw = vh * camera.aspect;
      const k = (vw * 0.92) / 10;
      const cap = (vh * 0.68) / title.height;
      title.mesh.scale.setScalar(Math.min(k, cap));
      title.mesh.position.x = (-sx * vw) / 2;
      title.mesh.position.y = START.y + 0.1 + (-sy * vh) / 2 + vh * (portrait ? 0.2 : 0);
      const through = smooth(p, 0.15, 0.27);
      title.mat.opacity = arrive * (1 - through);
      title.mat.color.setRGB(0.8, 0.74, 0.64).multiplyScalar(1 + through * 0.6);
      title.mesh.visible = through < 1;
    }

    // wicket
    const on = hit * Math.min(1, 0.35 + tau * 30) * (0.86 + 0.14 * Math.sin(time * 9)) * fade;
    stumpMat.emissiveIntensity = on * 1.5;
    bailMat.emissiveIntensity = on * 3.2;
    led.intensity = on * 120;
    const back = 1 - Math.exp(-tau * 7);
    stumps[0].rotation.set(-1.15 * back, 0, 0.32 * back);
    stumps[0].position.set(-0.95 - 1.3 * back, 1.1 * Math.sin(back * Math.PI * 0.8), -2.6 * back);
    stumps[1].rotation.set(-0.16 * (1 - Math.exp(-tau * 16)), 0, -0.05 * back);
    bails.forEach(({ m, x, v, w: av }) => {
      m.position.set(x + v[0] * tau, 7.17 + v[1] * tau - 0.5 * G * tau * tau, v[2] * tau);
      m.rotation.set(av[0] * tau, av[1] * tau, av[2] * tau);
    });

    chips.visible = hit === 1;
    if (hit) {
      chipData.forEach((c, i) => {
        const dr = (1 - Math.exp(-tau * 4)) / 4;
        tmp.copy(c.v).multiplyScalar(dr).add(HIT);
        tmp.y -= 0.5 * G * 0.5 * tau * tau;
        q.setFromAxisAngle(c.ax, c.w * tau);
        m4.compose(tmp, q, one).scale(tmp.setScalar(c.k));
        chips.setMatrixAt(i, m4);
      });
      chips.instanceMatrix.needsUpdate = true;
    }
    sparks.u.uT.value = tau;
    sparks.u.uG.value = G * 0.5;
    sparks.u.uA.value = hit * Math.exp(-tau * 4.5) * 1.6 * fade;

    // dust where it pitched
    const since = Math.max(0, (BOUNCE_Z - bp.z) / 26);
    puff.u.uT.value = since * 1.4;
    puff.u.uG.value = 2;
    puff.u.uA.value = since > 0 ? 0.2 * Math.exp(-since * 2.2) * (1 - orbit) : 0;

    // numbers strike like a floodlight: a stutter, then full
    const lit = hit * clamp01(tau * 22) * (tau < 0.05 ? 0.55 + 0.45 * Math.sign(Math.sin(tau * 420)) : 1);
    const swap = smooth(p, 0.765, 0.8);
    numbersAt.forEach((t, i) => {
      const a = lit * (i ? swap : 1 - swap) * fade;
      t.mat.color.setRGB(1.18, 0.72, 0.26).multiplyScalar(a);
      t.side.color.setRGB(0.42, 0.17, 0.04).multiplyScalar(a);
      // on a phone the numbers come in closer together to fit the frame
      t.mesh.scale.setScalar(portrait ? 0.62 : 1);
      t.mesh.position.x = portrait ? (i ? -6 : -10.2) : -7.5;
      t.mesh.position.y = (t.height / 2) * (portrait ? 0.62 : 1) + 0.5;
      t.mesh.visible = hit === 1 && (i ? swap >= 0.5 : swap < 0.5);
    });
    numbers.intensity = lit * 150 * fade;
    crowdU.uTime.value = time;
    crowdU.uOn.value = hit * smooth(tau, 0, 0.07) * fade;

    // light
    const hero = 1 - chase;
    ballMats.forEach((m) => {
      m.envMapIntensity = arrive * lerp(0.5, 1, hero);
      m.envMapRotation.set(0, 0.15 + Math.sin(time / 6) * 0.15 + f.mx * 0.25 + (1 - arrive) * 2, 0);
    });
    key.intensity = arrive * lerp(lerp(1.5, 0.9, orbit), 1.4, hero) * fade;
    const focus = tmp.set(0, 3, 0).lerp(bp, 1 - orbit);
    key.target.position.copy(focus);
    key.position.copy(focus).add(new THREE.Vector3(1.4, lerp(13, 4, hero), lerp(5, 2.6, hero)));
    const span = lerp(lerp(3.4, 0.42, hero), 11, orbit);
    const sc = key.shadow.camera;
    sc.left = sc.bottom = -span;
    sc.right = sc.top = span;
    sc.updateProjectionMatrix();
    rim.intensity = chase * 2.4 * fade;
    pool.intensity = chase * lerp(150, 90, hit) * fade;
    bloom.strength = lerp(0.08, 0.3, hit);

    composer.render();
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

  return { resize, render, dispose };
}
