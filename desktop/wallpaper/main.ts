import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { studio } from "../../components/ball/ball";
import { buildGround, dice, drones, lights } from "../../components/ball/stadium";
import { daysHome } from "../../lib/days";

/**
 * The night ground as a live wallpaper. 973 lights leave the stands, spell
 * something worth looking up at, and go home again.
 *
 * It is a background, so it is frugal: 30 frames while the lights are moving,
 * half that while they hang still, and it stops completely when the app asks (window in front, running on battery).
 */

const LIGHTS = 973;
const RISE = 5.5;
const HOLD = 24;
const REST = 7;
const LOOP = REST + RISE + HOLD + RISE;

// for stills and testing: ?t=seconds freezes the clock, ?days=n sets the count
const query = new URLSearchParams(location.search);
const frozen = query.has("t") ? Number(query.get("t")) : null;

const ease = (t: number) => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};

async function start() {
  await Promise.all([document.fonts.load('800 40px "Anek"', "0123456789"), document.fonts.load('800 40px "Anek"', "ಈಸಲಕಪ್ನಮ್ದೇ")]);

  const canvas = document.querySelector("canvas")!;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "low-power" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#030303");
  const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 5000);
  const roll = dice(18);
  const ground = await buildGround(scene, studio(renderer), false, roll, () => Promise.resolve());

  ground.crowd.u.uA.value = 0.85;
  ground.crowd.u.uRoar.value = 0.5;
  ground.lamps.u.uA.value = 0.34;
  (ground.halos.material as THREE.PointsMaterial).opacity = 0.24;
  ground.field.material.color.setScalar(0.42);
  // swing the towers round so they frame the sky evenly
  ground.lamps.pts.rotation.y = ground.halos.rotation.y = -0.105;
  ground.rope.material.uniforms.uLit.value = 0;
  // light the near wicket, the one the picture is built around
  ground.key.position.set(16, 30, 225);
  ground.key.target.position.set(0, 2, 201);
  ground.key.intensity = 2.1;
  const sc = ground.key.shadow.camera;
  sc.left = sc.bottom = -16;
  sc.right = sc.top = 16;
  sc.updateProjectionMatrix();

  // ── the lights
  const home = new Float32Array(LIGHTS * 3);
  const from = Array.from({ length: LIGHTS }, () => ground.seat((roll() - 0.5) * 1.9, new THREE.Vector3())).sort(
    (a, b) => Math.atan2(a.x, 100 - a.z) - Math.atan2(b.x, 100 - b.z)
  );
  from.forEach((v, i) => v.toArray(home, i * 3));
  const aim = new Float32Array(LIGHTS * 3);
  const seed = Float32Array.from({ length: LIGHTS }, roll);
  const swarm = lights(
    { position: [home, 3], aTo: [aim, 3], aSeed: [seed, 1] },
    { uLift: { value: 0 } },
    "attribute vec3 aTo; attribute float aSeed; uniform float uLift;",
    /* glsl */ `
      float k = clamp(uLift * 1.8 - aSeed * 0.8, 0.0, 1.0); k = k * k * (3.0 - 2.0 * k);
      q = mix(position, aTo, k);
      q.y += sin(k * 3.14159) * 70.0 * (aSeed - 0.2);
      q += vec3(sin(uTime * 0.8 + aSeed * 40.0), cos(uTime * 0.6 + aSeed * 70.0), 0.0) * 0.9 * k;
      float tw = pow(0.5 + 0.5 * sin(uTime * (0.7 + aSeed) + aSeed * 90.0), 10.0);
      c = mix(vec3(1.0, 0.82, 0.55), vec3(1.0, 0.62, 0.22), k) * (1.0 + k * 0.45 + tw * 0.9);
      a = 0.95; size = mix(4.6, 5.6, k) + tw * 2.5; least = 1.8;`
  );
  scene.add(swarm.pts);

  const spell = (turn: number) => {
    const days = query.get("days") ?? String(daysHome());
    const words: [string, number][] = [[days, 225], ["18", 235], ["2025", 215], ["2026", 215], ["ಈ ಸಲ ಕಪ್ ನಮ್ದೇ", 138]];
    const [text, tall] = words[turn % words.length];
    drones(text, LIGHTS, tall, tall < 200 ? 620 : 800)
      .sort((a, b) => a[0] - b[0])
      .forEach(([x, y], i) => aim.set([x, 312 + y, -430], i * 3));
    swarm.pts.geometry.attributes.aTo.needsUpdate = true;
  };

  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 2 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.3, 0.6, 0.72);
  const size = bloom.setSize.bind(bloom);
  bloom.setSize = (w, h) => size(w / 2, h / 2);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const fit = () => {
    const w = innerWidth || 1;
    const h = innerHeight || 1;
    const dpr = Math.min(devicePixelRatio || 1, Math.sqrt(2.1e6 / (w * h)));
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(dpr);
    composer.setSize(w, h);
    camera.aspect = w / h;
    for (const l of [ground.crowd, ground.lamps, swarm]) l.u.uPx.value = h * dpr;
  };
  fit();

  let turn = -1;
  const draw = (t: number) => {
    const now = Math.floor(t / LOOP);
    const s = t - now * LOOP;
    if (now !== turn) spell((turn = now));
    swarm.u.uLift.value = s < REST ? 0 : s < REST + RISE + HOLD ? ease((s - REST) / RISE) : 1 - ease((s - REST - RISE - HOLD) / RISE);
    for (const l of [ground.crowd, ground.lamps, swarm]) l.u.uTime.value = t;
    camera.position.set(-9 + Math.sin(t / 31) * 5, 12 + Math.sin(t / 23) * 1.2, 247);
    camera.lookAt(0, 112, -430);
    camera.updateProjectionMatrix();
    composer.render();
    // true while a word is fully formed: the moment to hold on battery
    return s > REST + RISE && s < REST + RISE + HOLD;
  };

  if (frozen !== null) {
    draw(frozen);
    addEventListener("resize", () => (fit(), draw(frozen)));
    document.title = "ready";
    return;
  }

  // begin with the lights about to lift
  let clock = REST - 2;
  let last = 0;
  let still = false;
  let hanging = false;
  let raf = 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = now - last;
    if (dt < (hanging ? 64 : 31)) return;
    last = now;
    clock += Math.min(dt, 100) / 1000;
    const s = clock % LOOP;
    const formed = draw(clock);
    hanging = formed || s < REST - 0.2;
    if (still && formed) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
  raf = requestAnimationFrame(frame);
  addEventListener("resize", () => {
    fit();
    if (!raf) draw(clock);
  });

  const host = (window as unknown as { chrome?: { webview?: EventTarget } }).chrome?.webview;
  host?.addEventListener("message", (e) => {
    still = (e as MessageEvent).data === "still";
    if (!still && !raf) raf = requestAnimationFrame(frame);
  });
}

start();
