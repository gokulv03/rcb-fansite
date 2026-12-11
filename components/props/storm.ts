import * as THREE from "three";
import { gold, steel, type Prop, type Rooms } from "./kit";

/**
 * Bengaluru in one object: a thundercloud standing over twenty-two yards. The
 * cloud is marched through a block of noise, lit by a low sun and, now and
 * then, from the inside.
 */
export interface Storm extends Prop {
  /** 0 dry, 1 pouring, whatever the film is doing. */
  rain: (k: number) => void;
}

const clamp = (t: number) => Math.min(1, Math.max(0, t));
let block: Uint8Array | null = null;

/** Tiling billows: worley cells turned inside out, three sizes on top of one another. */
function billows(n: number) {
  if (block) return block;
  let s = 77;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const layers = [4, 8, 16].map((c) => ({ c, p: Array.from({ length: c * c * c }, () => [rnd(), rnd(), rnd()]) }));
  const out = new Uint8Array(n * n * n);
  let w = 0;
  for (let z = 0; z < n; z++)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        let v = 0;
        layers.forEach(({ c, p }, l) => {
          const [a, b, d] = [(x / n) * c, (y / n) * c, (z / n) * c];
          const [i, j, k] = [Math.floor(a), Math.floor(b), Math.floor(d)];
          let m = 9;
          for (let dz = -1; dz <= 1; dz++)
            for (let dy = -1; dy <= 1; dy++)
              for (let dx = -1; dx <= 1; dx++) {
                const q = p[((k + dz + c) % c) * c * c + ((j + dy + c) % c) * c + ((i + dx + c) % c)];
                const e = (i + dx + q[0] - a) ** 2 + (j + dy + q[1] - b) ** 2 + (k + dz + q[2] - d) ** 2;
                if (e < m) m = e;
              }
          v += (1 - Math.min(1, Math.sqrt(m))) * [0.58, 0.28, 0.14][l];
        });
        out[w++] = v * 255;
      }
  return (block = out);
}

export function makeStorm(env: Rooms, small: boolean): Storm {
  const root = new THREE.Group();
  const size = 48;
  const noise = new THREE.Data3DTexture(billows(size) as Uint8Array<ArrayBuffer>, size, size, size);
  noise.format = THREE.RedFormat;
  noise.minFilter = noise.magFilter = THREE.LinearFilter;
  noise.wrapS = noise.wrapT = noise.wrapR = THREE.RepeatWrapping;
  noise.unpackAlignment = 1;
  noise.needsUpdate = true;

  const u = { uNoise: { value: noise }, uT: { value: 0 }, uBolt: { value: 0 }, uAt: { value: new THREE.Vector3() }, uWet: { value: 0 } };
  const cloud = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 1.5, 1.7),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      premultipliedAlpha: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: u,
      defines: { STEPS: small ? 44 : 64 },
      vertexShader: "varying vec3 vP, vO; void main() { vP = position; vO = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `precision highp sampler3D;
        varying vec3 vP, vO; uniform sampler3D uNoise; uniform float uT, uBolt, uWet; uniform vec3 uAt;
        float ball(vec3 p, vec3 c, float r) { return length(p - c) / r; }
        float shape(vec3 p) {
          // a flat base with towers heaped on it
          float d = ball(p, vec3(0.02, 0.02, 0.0), 0.60);
          d = min(d, ball(p, vec3(-0.52, -0.16, 0.06), 0.44));
          d = min(d, ball(p, vec3(0.55, -0.14, 0.02), 0.46));
          d = min(d, ball(p, vec3(0.24, 0.22, -0.06), 0.42));
          d = min(d, ball(p, vec3(-0.26, 0.15, 0.10), 0.40));
          d = min(d, ball(p, vec3(0.86, -0.24, 0.05), 0.25));
          d = min(d, ball(p, vec3(-0.84, -0.25, 0.00), 0.25));
          return min(1.0 - d, (p.y + 0.43) * 2.6);
        }
        float density(vec3 p, bool fine) {
          float s = shape(p);
          if (s < -0.34) return 0.0;
          vec3 drift = 0.07 * vec3(cos(uT), sin(uT) * 0.5, sin(uT));  // a full circle, so the film loops
          float n = texture(uNoise, p * 0.62 + drift).r * 0.68;
          if (fine) n += texture(uNoise, p * 1.75 - drift * 1.6).r * 0.32; else n += 0.17;
          return clamp((s * 1.15 - 0.16 + (n - 0.40) * 1.5) * 4.2, 0.0, 1.0);
        }
        float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main() {
          vec3 d = normalize(vP - vO), b = vec3(1.25, 0.75, 0.85), o = vO;
          vec3 a1 = (-b - o) / d, a2 = (b - o) / d, lo = min(a1, a2), hi = max(a1, a2);
          float t = max(max(lo.x, lo.y), max(lo.z, 0.0)), far = min(hi.x, min(hi.y, hi.z));
          float ds = (far - t) / float(STEPS);
          t += ds * h(gl_FragCoord.xy);
          vec3 sun = normalize(vec3(-0.62, 0.58, 0.38));
          vec3 sum = vec3(0.0); float T = 1.0;
          float face = dot(d, sun);
          for (int i = 0; i < STEPS; i++) {
            vec3 p = o + d * t;
            float n = density(p, true);
            if (n > 0.01) {
              float s = 0.0;
              for (int j = 1; j <= 4; j++) s += density(p + sun * 0.085 * float(j) * (1.0 + 0.25 * float(j)), false);
              float light = exp(-s * 1.5) * 0.9 + exp(-s * 0.4) * 0.1;
              float powder = 1.0 - exp(-n * 3.0 - s * 0.6);
              float high = smoothstep(-0.5, 0.5, p.y);
              vec3 c = vec3(1.15, 0.30, 0.15) * pow(light, 1.35) * mix(0.35, 1.0, powder) * 0.5;   // last of the sun
              c += mix(vec3(0.006, 0.003, 0.008), vec3(0.030, 0.015, 0.030), high);          // what the sky gives back
              c += vec3(0.50, 0.03, 0.035) * smoothstep(0.25, -0.45, p.y) * 0.05;          // red off the ground
              float r = length(p - uAt);
              c += (vec3(1.0, 0.72, 0.42) * 1.5 / (0.09 + r * r * 22.0) + vec3(1.0, 0.30, 0.14) * 0.16 * exp(-r * 2.6)) * uBolt;
              float a = 1.0 - exp(-n * ds * 17.0);
              sum += T * a * c; T *= 1.0 - a;
              if (T < 0.015) break;
            }
            t += ds;
            if (t > far) break;
          }
          float A = 1.0 - T;
          if (A < 0.004) discard;
          vec3 c = sum / max(A, 1e-3);
          c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14);
          gl_FragColor = vec4(pow(c, vec3(1.0 / 2.2)) * A, A);
        }`,
    })
  );
  cloud.position.y = 0.46;
  cloud.renderOrder = 4;
  root.add(cloud);

  // the ground: one disc of outfield with the pitch across it
  const DISC = -0.98;
  const cnv = document.createElement("canvas");
  cnv.width = cnv.height = 1024;
  const g = cnv.getContext("2d")!;
  for (let i = 0; i < 16; i++) {
    g.fillStyle = i % 2 ? "#215f28" : "#184a1e";
    g.fillRect(i * 64, 0, 64, 1024);
  }
  g.fillStyle = "#bb9560";
  g.fillRect(396, 120, 232, 784);
  g.fillStyle = "#fff";
  for (const y of [236, 780]) g.fillRect(372, y, 280, 9);
  for (let i = 0; i < 60000; i++) {
    const x = Math.random() * 1024;
    const y = Math.random() * 1024;
    g.fillStyle = Math.random() < 0.5 ? "rgba(0,0,0,.16)" : "rgba(255,240,190,.07)";
    g.fillRect(x, y, 2, 5);
  }
  const map = new THREE.CanvasTexture(cnv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 16;
  const wet = new THREE.MeshPhysicalMaterial({ map, roughness: 0.8, clearcoat: 0.01, clearcoatRoughness: 0.05, envMap: env.gloss, envMapIntensity: 1.3 });
  wet.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uT: u.uT, uWet: u.uWet, uBolt: u.uBolt });
    sh.vertexShader = sh.vertexShader.replace("void main() {", "varying vec2 vQ;\nvoid main() {\nvQ = position.xy;");
    sh.fragmentShader = sh.fragmentShader
      .replace("void main() {", `varying vec2 vQ; uniform float uT, uWet, uBolt;
        float hh(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        // rings spreading from where each drop landed; every one a whole number of times a loop
        vec2 rings(vec2 p) {
          vec2 s = vec2(0.0);
          for (int k = 0; k < 2; k++) {
            vec2 g = p * (k == 0 ? 7.0 : 11.0) + float(k) * 3.7, i = floor(g);
            vec2 c = i + 0.3 + 0.4 * vec2(hh(i), hh(i + 5.0)), d = g - c;
            float t = fract(uT / 6.28318 * (7.0 + floor(hh(i + 9.0) * 5.0)) + hh(i + 2.0)), r = length(d);
            s += d / max(r, 0.01) * sin((r - t * 0.55) * 46.0) * smoothstep(0.10, 0.0, abs(r - t * 0.55)) * (1.0 - t) * smoothstep(0.5, 0.4, r);
          }
          return s;
        }
        void main() {`)
      .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb *= mix(1.0, 0.45, uWet);")
      .replace("#include <clearcoat_normal_fragment_maps>", "{ vec2 r = rings(vQ) * uWet * 0.35; clearcoatNormal = normalize(nonPerturbedNormal + vec3(r.x, r.y * 0.4, 0.0)); }")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.7, 0.45) * uBolt * 1.6;");
  };
  const top = new THREE.Mesh(new THREE.CircleGeometry(0.78, 96), wet);
  top.rotation.x = -Math.PI / 2;
  top.position.y = DISC + 0.001;
  top.receiveShadow = true;
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.72, 0.13, 96), steel(env, "#1c0c0b", 0.6));
  soil.position.y = DISC - 0.066;
  const trim = gold(env, 0.18);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.782, 0.014, 16, 160), trim);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = DISC;
  root.add(top, soil, ring);
  // the last of the evening on the grass
  const dusk = new THREE.DirectionalLight("#ffb080", 2.2);
  dusk.position.set(-3, 2.4, 2);
  root.add(dusk);
  // two wickets nobody has taken in yet
  const wood = new THREE.MeshPhysicalMaterial({ color: "#d8b27a", roughness: 0.4, clearcoat: 0.6, envMap: env.gloss });
  for (const z of [-0.43, 0.39])
    for (const x of [-0.034, 0, 0.034]) {
      const s = new THREE.Mesh(new THREE.CapsuleGeometry(0.0095, 0.2, 6, 12), wood);
      s.position.set(x, DISC + 0.105, z);
      s.castShadow = true;
      root.add(s);
    }

  // rain, as streaks that each fall a whole number of times in one loop
  const DROPS = small ? 170 : 260;
  let s = 5;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const geo = new THREE.PlaneGeometry(0.0075, 1);
  const inst = new THREE.InstancedBufferGeometry();
  inst.index = geo.index;
  inst.setAttribute("position", geo.attributes.position);
  const seed = new Float32Array(DROPS * 4);
  for (let i = 0; i < DROPS; i++) {
    const a = rnd() * 6.283;
    const r = Math.sqrt(rnd()) * 0.7;
    seed.set([Math.cos(a) * r, Math.sin(a) * r, rnd(), 5 + Math.floor(rnd() * 4)], i * 4);
  }
  inst.setAttribute("aS", new THREE.InstancedBufferAttribute(seed, 4));
  inst.instanceCount = DROPS;
  const rain = new THREE.Mesh(
    inst,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: u,
      vertexShader: `attribute vec4 aS; uniform float uT, uWet; varying float vY, vA;
        void main() {
          float t = fract(uT / 6.28318 * aS.w * 2.0 + aS.z), len = 0.15 + 0.10 * fract(aS.z * 7.0);
          vec4 c = modelViewMatrix * vec4(aS.x, mix(0.16, ${DISC.toFixed(2)}, t), aS.y, 1.0);
          c.xy += vec2(position.x, position.y * len + len * 0.5);
          vY = position.y + 0.5; vA = step(fract(aS.z * 31.7), uWet) * smoothstep(0.0, 0.14, t);
          gl_Position = projectionMatrix * c;
        }`,
      fragmentShader: "varying float vY, vA; uniform float uBolt; void main() { gl_FragColor = vec4(mix(vec3(0.86, 0.84, 0.9), vec3(1.0, 0.85, 0.6), min(1.0, uBolt)), vA * (0.10 + 0.55 * (1.0 - vY)) * (0.8 + uBolt)); }",
    })
  );
  rain.frustumCulled = false;
  rain.renderOrder = 3;
  root.add(rain);

  // the bolt: three forks, shown one at a time
  const bolts = [0, 1, 2].map((k) => {
    let b = 31 + k * 17;
    const r = () => ((b = (b * 16807) % 2147483647) - 1) / 2147483646;
    const start = new THREE.Vector3([-0.28, 0.3, 0.02][k], 0.28, 0.12);
    const p: number[] = [];
    const path = (from: THREE.Vector3, to: THREE.Vector3, w: number, n: number, fork: boolean) => {
      let a = from.clone();
      for (let i = 1; i <= n; i++) {
        const c = from.clone().lerp(to, i / n);
        if (i < n) c.add(new THREE.Vector3((r() - 0.5) * 0.17, (r() - 0.5) * 0.04, (r() - 0.5) * 0.08));
        const w0 = w * (1 - ((i - 1) / n) * 0.6);
        const w1 = w * (1 - (i / n) * 0.6);
        p.push(a.x - w0, a.y, a.z, a.x + w0, a.y, a.z, c.x + w1, c.y, c.z, a.x - w0, a.y, a.z, c.x + w1, c.y, c.z, c.x - w1, c.y, c.z);
        if (fork && (i === 3 || i === 6)) path(c, c.clone().add(new THREE.Vector3((r() - 0.5) * 0.7, -0.28 - r() * 0.2, 0)), w * 0.45, 5, false);
        a = c;
      }
    };
    path(start, new THREE.Vector3(start.x * 1.5 + 0.05, DISC, 0.05), 0.011, 11, true);
    const bg = new THREE.BufferGeometry();
    bg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(p), 3));
    const m = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.5, 1.9), transparent: true, side: THREE.DoubleSide, toneMapped: false }));
    m.visible = false;
    root.add(m);
    return { m, start };
  });
  const flare = new THREE.PointLight("#ffc888", 0, 5, 1.2);
  root.add(flare);

  let always = 0;
  const STRIKES = [[0.17, 0], [0.235, 0], [0.47, 1], [0.66, 2], [0.7, 2]];
  const prop: Storm = {
    root,
    frame: [1.26, 1.29],
    rain: (k) => void (always = k),
    live: (time) => void (u.uT.value = ((time / 6.5) % 1) * Math.PI * 2),
    pose(t) {
      u.uT.value = t * Math.PI * 2;
      const on = t > 0 && t < 1;
      const film = on ? clamp((t - 0.03) / 0.1) * clamp((0.97 - t) / 0.16) : 0;
      u.uWet.value = Math.max(always, film);
      wet.clearcoat = Math.max(0.01, u.uWet.value);
      let power = 0;
      bolts.forEach((b) => (b.m.visible = false));
      if (on)
        for (const [at, k] of STRIKES) {
          const d = t - at;
          if (d < 0 || d > 0.09) continue;
          const p = Math.exp(-d * 60) * (d > 0.012 && d < 0.02 ? 0.35 : 1);
          if (p < power) continue;
          power = p;
          u.uAt.value.copy(bolts[k].start).sub(cloud.position);
          bolts[k].m.visible = d < 0.035;
          (bolts[k].m.material as THREE.MeshBasicMaterial).opacity = Math.min(1, p * 1.4);
          flare.position.copy(bolts[k].start).setY(-0.35);
        }
      u.uBolt.value = power;
      flare.intensity = power * 7;
    },
  };
  return prop;
}
