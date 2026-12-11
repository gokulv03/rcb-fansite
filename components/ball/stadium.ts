import * as THREE from "three";
import { anek, canvasTexture, clayTexture, wicketParts } from "./ground";

/**
 * The whole ground at night. Units are 10 cm at true scale: striker's stumps
 * at the origin, ropes 68 m out, the stands just behind them.
 */

export const ROPE = 680;
const STAND = 760;

/** Same numbers every visit, so the innings never changes. */
export function dice(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Round, soft-edged lights. `extra` supplies the glsl that decides colour and size. */
export function lights(attrs: Record<string, [Float32Array, number]>, uniforms: Record<string, THREE.IUniform>, head: string, body: string) {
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
export function drones(text: string, n: number, height: number, weight = 800) {
  const g = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  const face = (px: number) => {
    g.font = `${weight} ${px}px ${anek()}`;
    g.fontStretch = "condensed";
    return g.measureText(text);
  };
  const m = face(400);
  const px0 = (400 * 480) / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent);
  const { width } = face(px0);
  const W = (g.canvas.width = Math.ceil(width) + 40);
  const H = (g.canvas.height = 520);
  const top = face(px0).actualBoundingBoxAscent;
  g.fillText(text, 20, 20 + top);
  const px = g.getImageData(0, 0, W, H).data;
  const lay = (s: number) => {
    const out: [number, number][] = [];
    for (let j = 0, y = s / 2; y < H; y += s * 0.866, j++)
      for (let x = j % 2 ? s : s / 2; x < W; x += s) if (px[((y | 0) * W + (x | 0)) * 4 + 3] > 128) out.push([x, y]);
    return out;
  };
  let lo = 4;
  let hi = 60;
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

export async function buildGround(scene: THREE.Scene, env: THREE.Texture, small: boolean, roll: () => number, breathe: () => Promise<unknown>) {
  const trash: { dispose: () => void }[] = [];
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

  return { field, rope, crowd, lamps, halos, stumps, bails, live, bailMat, led, key, seat, trash };
}
