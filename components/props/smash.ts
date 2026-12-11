import * as THREE from "three";
import { makeBall } from "../ball/ball";
import { clear, type Prop, type Rooms } from "./kit";

/** A six, straight through your screen. At rest the ball is stuck in the glass; played with, it goes back and does it again. */
const RAYS = 27;
const HIT = 0.45; // when in the film it lands
const R = 0.46; // the ball

const clamp = (t: number) => Math.min(1, Math.max(0, t));

export function makeSmash(env: Rooms, small: boolean): Prop {
  let s = 2016;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

  // where the glass broke: spokes from the impact, joined by webs that tighten near the middle
  const rings = [0.36, 0.5, 0.58, 0.69, 0.83, 1.03, 1.28, 1.55];
  const spokes = Array.from({ length: RAYS }, (_, i) => ({ a: ((i + (rnd() - 0.5) * 0.75) / RAYS) * Math.PI * 2, reach: 0.85 + rnd() * 0.7, bend: (rnd() - 0.5) * 0.13 }));
  const node = spokes.map((k) => rings.map((r, j) => {
    const rr = Math.min(k.reach, r * (1 + (rnd() - 0.5) * 0.24));
    const a = k.a + k.bend * j * 0.35 + (rnd() - 0.5) * 0.035;
    return new THREE.Vector2(Math.cos(a) * rr, Math.sin(a) * rr);
  }));

  const pane: { p: number[]; n: number[]; r: number[] } = { p: [], n: [], r: [] };
  const line: { p: number[]; n: number[]; r: number[]; u: number[]; k: number[] } = { p: [], n: [], r: [], u: [], k: [] };
  const shard = (pts: THREE.Vector2[]) => {
    const c = pts.reduce((a, b) => a.add(b), new THREE.Vector2()).divideScalar(pts.length);
    const d = c.length();
    const lean = 0.75 * Math.exp(-d * 1.5) + 0.12;
    const n = new THREE.Vector3((rnd() - 0.5) * lean * 2 + (c.x / d) * lean * 0.5, (rnd() - 0.5) * lean * 2 + (c.y / d) * lean * 0.5, 1).normalize();
    for (let i = 1; i < pts.length - 1; i++)
      for (const v of [pts[0], pts[i], pts[i + 1]]) {
        // the pane tips about its own middle, dished in towards the hole
        pane.p.push(v.x, v.y, -((v.x - c.x) * n.x + (v.y - c.y) * n.y) / n.z - 0.1 * Math.exp(-d * 3));
        pane.n.push(n.x, n.y, n.z);
        pane.r.push(v.length());
      }
  };
  // a crack is a hair of broken edge that catches the light along its length
  const crack = (a: THREE.Vector2, b: THREE.Vector2, w0: number, w1: number, power: number) => {
    const d = b.clone().sub(a);
    const l = d.length();
    if (l < 1e-4) return;
    const n = new THREE.Vector2(-d.y / l, d.x / l);
    const at = [[a, w0, -1], [b, w1, -1], [b, w1, 1], [a, w0, -1], [b, w1, 1], [a, w0, 1]] as [THREE.Vector2, number, number][];
    const tilt = rnd() * 6.28;
    for (const [v, w, side] of at) {
      line.p.push(v.x + n.x * w * side, v.y + n.y * w * side, 0.012);
      line.n.push(n.x * Math.cos(tilt), n.y * Math.cos(tilt), Math.sin(tilt));
      line.r.push(v.length());
      line.u.push(side);
      line.k.push(power);
    }
  };
  const wide = (r: number) => 0.0024 + 0.0105 * Math.exp(-r * 2.6);
  for (let i = 0; i < RAYS; i++) {
    const A = node[i];
    const B = node[(i + 1) % RAYS];
    for (let j = 0; j < rings.length - 1; j++) {
      const ends = A[j].distanceTo(A[j + 1]) < 0.004;
      if (!ends) {
        const mid = A[j].clone().lerp(A[j + 1], 0.5).add(new THREE.Vector2((rnd() - 0.5) * 0.02, (rnd() - 0.5) * 0.02));
        crack(A[j], mid, wide(A[j].length()), wide(mid.length()), 1);
        crack(mid, A[j + 1], wide(mid.length()), j > 4 ? 0.0004 : wide(A[j + 1].length()), 1);
        // splinters that start and give up
        if (rnd() < 0.7) crack(mid, mid.clone().multiplyScalar(1.13 + rnd() * 0.12).add(new THREE.Vector2((rnd() - 0.5) * 0.16, (rnd() - 0.5) * 0.16)), 0.0024, 0.0003, 0.7);
      }
      if (!ends && B[j].distanceTo(B[j + 1]) > 0.004) shard([A[j], A[j + 1], B[j + 1], B[j]]);
      if (j < 7 && rnd() < [1, 1, 1, 0.96, 0.8, 0.55, 0.3][j]) {
        const m = A[j].clone().lerp(B[j], 0.5).multiplyScalar(0.94 + rnd() * 0.05);
        crack(A[j], m, wide(A[j].length()), wide(m.length()) * 0.8, 0.85);
        crack(m, B[j], wide(m.length()) * 0.8, wide(B[j].length()), 0.85);
      }
    }
  }
  const geo = (d: Record<string, [number[], number]>) => {
    const g = new THREE.BufferGeometry();
    for (const [k, [a, n]] of Object.entries(d)) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), n));
    return g;
  };

  const reach = { value: 9 };
  const flash = { value: 0 };
  const grow = (m: THREE.MeshPhysicalMaterial) => {
    const before = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => {
      before.call(m, sh, r);
      sh.uniforms.uReach = reach;
      sh.vertexShader = sh.vertexShader.replace("void main() {", "attribute float aR; varying float vR;\nvoid main() {\nvR = aR;");
      sh.fragmentShader = sh.fragmentShader.replace("void main() {", "varying float vR; uniform float uReach;\nvoid main() {\nif (vR > uReach) discard;").replace("/*fade*/", "* smoothstep(1.35, 0.35, vR)");
    };
    return m;
  };
  const glass = grow(clear({ ...env, gloss: env.metal }, 0.05, 0.75));
  glass.customProgramCacheKey = () => "smashed";
  glass.side = THREE.DoubleSide;
  const panes = new THREE.Mesh(geo({ position: [pane.p, 3], normal: [pane.n, 3], aR: [pane.r, 1] }), glass);

  const edges = new THREE.Mesh(
    geo({ position: [line.p, 3], normal: [line.n, 3], aR: [line.r, 1], aU: [line.u, 1], aK: [line.k, 1] }),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { uReach: reach, uFlash: flash },
      vertexShader: "attribute float aR, aU, aK; varying float vR, vU, vK; varying vec3 vN, vP; void main() { vR = aR; vU = aU; vK = aK; vN = normalMatrix * normal; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `varying float vR, vU, vK; varying vec3 vN, vP; uniform float uReach, uFlash;
        float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main() {
          if (vR > uReach) discard;
          vec3 n = normalize(vN);
          float shine = pow(abs(dot(n, normalize(vec3(0.45, 0.8, 0.4)))), 5.0) + 0.6 * pow(abs(dot(n, normalize(vec3(-0.9, 0.1, 0.4)))), 7.0);
          float grit = 0.6 + 0.4 * h(floor(vP.xy * 90.0));
          float lead = uReach < 8.0 ? smoothstep(0.3, 0.0, uReach - vR) : 0.0;
          float v = (0.30 + 0.95 * shine) * grit * vK + lead;
          // a dark lip on one side, so it still reads on a pale desktop
          float dark = smoothstep(0.1, 0.9, -vU) * 0.4;
          float a = clamp(v * (1.0 - abs(vU) * 0.55) + dark, 0.0, 1.0) * smoothstep(1.62, 0.8, vR);
          vec3 c = mix(vec3(0.93, 0.97, 1.0), vec3(0.03, 0.02, 0.03), dark / (dark + v + 0.02)) + vec3(1.0, 0.6, 0.3) * (lead + uFlash) * 0.5;
          gl_FragColor = vec4(c, a);
        }`,
    })
  );
  // ground glass where it went in
  const dust = new THREE.Mesh(
    new THREE.RingGeometry(R * 0.6, R * 1.6, 90, 12),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uReach: reach },
      vertexShader: "varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `varying vec2 vP; uniform float uReach;
        float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main() {
          float r = length(vP), a = atan(vP.y, vP.x);
          if (r > uReach) discard;
          // crushed, in facets, not powdered
          float far = 0.50 + 0.10 * n(vP * 8.0) + 0.06 * n(vP * 21.0);
          vec2 g = vP * 46.0; float a1 = 9.0, b1 = 9.0; vec2 id = vec2(0.0);
          for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = floor(g) + vec2(x, y); vec2 q = c + vec2(h(c), h(c + 17.0)) - g; float l = dot(q, q); if (l < a1) { b1 = a1; a1 = l; id = c; } else if (l < b1) b1 = l; }
          float k = smoothstep(far + 0.02, far - 0.10, r);
          float facet = pow(h(id + 3.0), 3.0), edge = smoothstep(0.10, 0.0, sqrt(b1) - sqrt(a1));
          gl_FragColor = vec4(mix(vec3(0.62, 0.66, 0.72), vec3(1.0), facet), k * (0.14 + 0.62 * facet + 0.30 * edge));
        }`,
    })
  );
  dust.position.z = 0.006;

  const { ball } = makeBall(env.gloss, small, true);
  const spin = new THREE.Group();
  spin.add(ball);
  const REST = new THREE.Euler(0.95, 0.15, 0.5);
  // the glass bites into it: a dark line of contact where leather meets the hole
  const grip = new THREE.Mesh(new THREE.RingGeometry(R * 0.9, R * 1.12, 72), new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    vertexShader: "varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec2 vP; void main() { float r = length(vP) / ${R.toFixed(3)}; gl_FragColor = vec4(0.02, 0.0, 0.0, 0.7 * smoothstep(1.12, 1.0, r)); }`,
  }));
  grip.renderOrder = -1;

  // splinters thrown out towards you
  const CHIPS = 130;
  const chips = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1, 0), clear({ ...env, gloss: env.metal }, 0.2, 1.2), CHIPS);
  const fly = Array.from({ length: CHIPS }, () => {
    const a = rnd() * Math.PI * 2;
    const v = 0.5 + rnd() * 1.5;
    return { x: Math.cos(a), y: Math.sin(a), v, up: rnd() * 0.5, z: rnd() * 2.4, s: 0.010 + rnd() * rnd() * 0.05, w: (rnd() - 0.5) * 30, ax: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize() };
  });
  const root = new THREE.Group();
  root.add(grip, spin, dust, panes, edges, chips);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const from = new THREE.Euler();

  return {
    root,
    frame: [1.36, 1.36],
    pose(t) {
      const after = clamp((t - HIT) / (1 - HIT));
      const rest = t <= 0 || t >= 1;
      // the break runs back into the hole, then bursts out again
      reach.value = rest || t > HIT + 0.08 ? 9 : t < HIT ? (t < 0.16 ? 1.7 * Math.pow(1 - t / 0.16, 1.5) : -1) : 1.75 * Math.pow((t - HIT) / 0.08, 0.6);
      flash.value = t > HIT ? Math.exp(-(t - HIT) * 40) : 0;
      let size = 1;
      if (!rest && t < HIT) size = t < 0.24 ? Math.pow(1 - t / 0.24, 1.7) : 1 / (1 + (HIT - t) * 60);
      // a squash of give in the glass as it lands
      if (t > HIT && !rest) size = 1 + 0.07 * Math.exp(-(t - HIT) * 26) * Math.cos((t - HIT) * 70);
      spin.visible = grip.visible = size > 0.015;
      spin.scale.setScalar(R * size);
      grip.visible = rest || t > HIT;
      spin.position.z = 0.1;
      const back = t < HIT ? HIT - t : 0;
      const wind = rest ? 0 : t < HIT ? back * 34 : (1 - Math.pow(1 - clamp(after / 0.5), 3) - 1) * 0.9;
      from.set(REST.x - wind, REST.y, REST.z);
      spin.rotation.copy(from);
      const on = t > HIT && after < 0.62;
      chips.visible = on;
      if (!on) return;
      const u = after * 1.5;
      fly.forEach((f, i) => {
        const d = 0.2 + f.v * (1 - Math.exp(-u * 2.6)) * 0.95;
        q.setFromAxisAngle(f.ax, f.w * u);
        m.compose(new THREE.Vector3(f.x * d, f.y * d + f.up * u - 2.3 * u * u, 0.15 + f.z * u), q, new THREE.Vector3(1, 0.35, 1.5).multiplyScalar(f.s * (1 + f.z * u * 0.6) * clamp((0.62 - after) * 7)));
        chips.setMatrixAt(i, m);
      });
      chips.instanceMatrix.needsUpdate = true;
    },
  };
}
