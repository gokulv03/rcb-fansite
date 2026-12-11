import * as THREE from "three";
import { clear, glow, gold, steel, struck, type, type Prop, type Rooms } from "./kit";

/** The Chinnaswamy at night, under glass. Shake it and the final whistle goes again: red and gold everywhere. */
const FLOOR = -0.22;

const clamp = (t: number) => Math.min(1, Math.max(0, t));

function turf() {
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const g = c.getContext("2d")!;
  g.fillStyle = "#12401a";
  g.fillRect(0, 0, 1024, 1024);
  // mown in rings, the way they cut it for a final
  for (let r = 520, i = 0; r > 0; r -= 40, i++) {
    g.fillStyle = i % 2 ? "#174f20" : "#0f3a17";
    g.beginPath();
    g.arc(512, 512, r, 0, 7);
    g.fill();
  }
  g.strokeStyle = "#fff6e6";
  g.lineWidth = 7;
  g.beginPath();
  g.arc(512, 512, 484, 0, 7);
  g.stroke();
  g.setLineDash([13, 15]);
  g.lineWidth = 4;
  g.globalAlpha = 0.8;
  g.beginPath();
  g.ellipse(512, 512, 218, 262, 0, 0, 7);
  g.stroke();
  g.setLineDash([]);
  g.globalAlpha = 1;
  g.fillStyle = "#c9a267";
  g.fillRect(488, 408, 48, 208);
  g.fillStyle = "#fff";
  for (const y of [424, 596]) g.fillRect(482, y, 60, 4);
  for (let i = 0; i < 26000; i++) {
    g.fillStyle = i % 2 ? "rgba(0,0,0,.10)" : "rgba(190,255,160,.06)";
    g.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  return t;
}

export function makeGlobe(env: Rooms, small: boolean): Prop {
  let s = 560;
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const root = new THREE.Group();
  const orb = new THREE.Group();
  orb.position.y = 0.34;
  root.add(orb);

  const ground = new THREE.Group();
  ground.position.y = FLOOR;
  ground.rotation.x = 0.4;
  ground.scale.setScalar(0.94); // leant towards you, so the grass is in view
  orb.add(ground);
  const grass = new THREE.Mesh(new THREE.CircleGeometry(0.47, 96), new THREE.MeshStandardMaterial({ map: turf(), roughness: 0.9, emissive: "#2c7a32", emissiveMap: null, emissiveIntensity: 0.08 }));
  grass.rotation.x = -Math.PI / 2;
  grass.receiveShadow = true;
  ground.add(grass);

  // two tiers, a roof that only covers the back rows, and the wall outside
  const dark = steel(env, "#3a1014", 0.55);
  dark.side = THREE.DoubleSide;
  const bowl = new THREE.Mesh(new THREE.LatheGeometry([[0.475, 0], [0.478, 0.018], [0.62, 0.095], [0.622, 0.135], [0.765, 0.225], [0.768, 0.292], [0.79, 0.292], [0.798, 0.0]].map(([x, y]) => new THREE.Vector2(x, y)), 160), dark);
  bowl.castShadow = bowl.receiveShadow = true;
  const roof = new THREE.Mesh(new THREE.LatheGeometry([[0.69, 0.300], [0.80, 0.318], [0.806, 0.306], [0.69, 0.290]].map(([x, y]) => new THREE.Vector2(x, y)), 160), steel(env, "#6d1018", 0.42));
  roof.castShadow = true;
  ground.add(bowl, roof);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.6215, 0.6215, 0.026, 160, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.22, 0.12), side: THREE.DoubleSide }));
  band.position.y = 0.117;
  ground.add(band);

  // everyone who could get a ticket
  const CROWD = small ? 5200 : 9000;
  const seats = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.0062, 0), new THREE.MeshStandardMaterial({ roughness: 0.7, emissive: "#ffffff", emissiveIntensity: 0.0 }), CROWD);
  const m = new THREE.Matrix4();
  const col = new THREE.Color();
  const shirts = ["#e0182b", "#c4101f", "#ff3038", "#8f0b17", "#f2b34a", "#fff0da"];
  for (let i = 0; i < CROWD; i++) {
    const up = rnd() < 0.46;
    const k = Math.floor(rnd() * 12) / 12;
    const a = rnd() * Math.PI * 2;
    const r = up ? 0.632 + k * 0.13 : 0.488 + k * 0.126;
    const y = up ? 0.142 + k * 0.084 : 0.026 + k * 0.07;
    m.makeScale(1, 1.5 + rnd() * 0.5, 1).setPosition(Math.cos(a) * r, y + 0.006, Math.sin(a) * r);
    seats.setMatrixAt(i, m);
    const p = Math.pow(rnd(), 1.7);
    seats.setColorAt(i, col.set(shirts[Math.floor(p * 6)]).multiplyScalar(0.25 + rnd() * 0.85));
  }
  ground.add(seats);
  // a few hundred of them have their phones out
  const N = 420;
  const tp = new Float32Array(N * 3);
  const ph = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const a = rnd() * Math.PI * 2;
    const up = rnd() < 0.5;
    const k = rnd();
    const r = up ? 0.632 + k * 0.13 : 0.488 + k * 0.126;
    tp.set([Math.cos(a) * r, (up ? 0.16 + k * 0.084 : 0.045 + k * 0.07), Math.sin(a) * r], i * 3);
    ph[i] = rnd() * 6.28;
  }
  const phones = new THREE.BufferGeometry();
  phones.setAttribute("position", new THREE.BufferAttribute(tp, 3));
  phones.setAttribute("aPh", new THREE.BufferAttribute(ph, 1));
  const now = { value: 0 };
  const px = { value: 600 };
  const spark = new THREE.Points(phones, new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uT: now, uPx: px },
    vertexShader: "attribute float aPh; uniform float uT, uPx; varying float vA; void main() { vA = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uT * 6.2832 * 3.0 + aPh), 3.0); vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = max(1.5, 0.03 * projectionMatrix[1][1] * uPx / -p.z); }",
    fragmentShader: "varying float vA; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(1.0, 0.93, 0.8, (exp(-r * r * 9.0) + 0.25 * exp(-r * r * 2.5)) * smoothstep(1.0, 0.8, r) * vA); }",
  }));
  spark.onBeforeRender = (r) => void (px.value = r.getDrawingBufferSize(new THREE.Vector2()).y / 2);
  ground.add(spark);

  // four towers, all on
  const mast = steel(env, "#4a4745", 0.5);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const t = new THREE.Group();
    t.position.set(Math.cos(a) * 0.775, 0, Math.sin(a) * 0.775);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.011, 0.62, 8), mast);
    pole.position.y = 0.31;
    const head = new THREE.Group();
    head.position.y = 0.66;
    head.lookAt(new THREE.Vector3(-Math.cos(a) * 5, -2.2, -Math.sin(a) * 5));
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.1, 0.012), mast);
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0115, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.5, 3.7) }), 15);
    for (let b = 0; b < 15; b++) bulbs.setMatrixAt(b, m.makeTranslation(((b % 5) - 2) * 0.0285, (Math.floor(b / 5) - 1) * 0.0295, 0.011));
    const g = glow("#fff0d2", 0.52);
    g.position.z = 0.03;
    g.material.opacity = 0.75;
    head.add(frame, bulbs, g);
    t.add(pole, head);
    ground.add(t);
  }
  const lamp = new THREE.SpotLight("#fff0d6", 12, 4, 0.9, 0.7, 1.4);
  lamp.position.set(0.3, 1.25, 0.35);
  lamp.target = grass;
  ground.add(lamp);

  // land round the ground, rising to meet the glass
  const land = new THREE.Mesh(new THREE.LatheGeometry([[0.79, 0.0], [0.87, -0.008], [0.885, -0.03], [0.80, -0.26], [0.50, -0.50], [0.0, -0.62]].map(([x, y]) => new THREE.Vector2(x, y)), 120), new THREE.MeshStandardMaterial({ color: "#1a0a0a", roughness: 0.85, side: THREE.DoubleSide, envMap: env.gloss }));
  ground.add(land);

  // the confetti
  const FLAKES = small ? 420 : 760;
  const paper = new THREE.MeshPhysicalMaterial({ metalness: 0.75, roughness: 0.3, envMap: env.metal, envMapIntensity: 1.5, side: THREE.DoubleSide, emissive: "#ffffff", emissiveIntensity: 0 });
  const flakes = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.021, 0.034), paper, FLAKES);
  const bits = Array.from({ length: FLAKES }, (_, i) => {
    flakes.setColorAt(i, col.set(["#f3b447", "#e8202f", "#ffd98a", "#c9101f"][i % 4]));
    const a = rnd() * 6.283;
    const r = Math.sqrt(rnd()) * 0.76;
    return { a, r, high: 0.25 + rnd() * 1.05, late: rnd() * 0.12, turn: 2 + rnd() * 4.5, wide: 0.15 + rnd() * 0.7, fall: 0.55 + rnd() * 0.42, w: 6 + rnd() * 18, ax: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), f: rnd() * 6.28 };
  });
  flakes.frustumCulled = false;
  orb.add(flakes);

  // the glass, thick at its rim, and everything the room puts on it
  const glass = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), clear(env, 0.015, 1.25));
  glass.renderOrder = 5;
  const rim = new THREE.Mesh(new THREE.SphereGeometry(0.999, 96, 64), new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    vertexShader: "varying vec3 vN; varying vec3 vV; varying vec3 vO; void main() { vN = normalMatrix * normal; vec4 p = modelViewMatrix * vec4(position, 1.0); vV = -p.xyz; vO = position; gl_Position = projectionMatrix * p; }",
    fragmentShader: "varying vec3 vN, vV, vO; void main() { float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); vec3 c = mix(vec3(0.10, 0.012, 0.024), vec3(0.36, 0.05, 0.06), smoothstep(0.1, -0.5, vO.y)); gl_FragColor = vec4(c * (0.5 + 0.8 * pow(f, 2.0)), 0.5 + 0.46 * pow(f, 2.2)); }",
  }));
  rim.renderOrder = -2;
  orb.add(rim, glass);

  // stand: black lacquer, gold rings, and where it is
  const black = new THREE.MeshPhysicalMaterial({ color: "#120607", roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, envMap: env.gloss, envMapIntensity: 1.5 });
  const base = new THREE.Mesh(new THREE.LatheGeometry([[0.0, -1.08], [0.86, -1.08], [0.87, -1.06], [0.83, -1.0], [0.76, -0.72], [0.72, -0.62], [0.66, -0.56], [0.5, -0.56]].map(([x, y]) => new THREE.Vector2(x, y)), 160), black);
  const ring = (r: number, y: number, w: number) => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(r, w, 20, 160), gold(env, 0.16));
    t.rotation.x = Math.PI / 2;
    t.position.y = y;
    return t;
  };
  root.add(base, ring(0.7, -0.585, 0.03), ring(0.862, -1.055, 0.02));
  const plate = new THREE.CylinderGeometry(0.784, 0.826, 0.155, 80, 1, true, -0.62, 1.24);
  const sign = new THREE.Mesh(plate, struck(env, 2048, 256, (g) => {
    g.lineWidth = 9;
    g.strokeRect(24, 24, 2000, 208);
    type(g, "CHINNASWAMY", 1024, 178, 148, 700, 34);
  }, "#3d0309", 4));
  sign.position.y = -0.85;
  root.add(sign);

  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const one = new THREE.Vector3();
  return {
    root,
    frame: [1.12, 1.4],
    live: (time) => void (now.value = (time / 6) % 1),
    pose(t) {
      now.value = t;
      bits.forEach((b, i) => {
        // thrown up by the shake, then turning down through the water
        const u = clamp((t - b.late) / (1 - b.late));
        const up = 1 - Math.pow(1 - clamp(u / 0.2), 3);
        const down = clamp((u - 0.16) / b.fall);
        const k = t <= 0 || t >= 1 ? 0 : up * (1 - down * down * (1.6 - 0.6 * down));
        const r = b.r + (b.wide - b.r) * Math.sin(Math.min(1, k * 1.5) * 1.57) * 0.8;
        const a = b.a + b.turn * (1 - Math.pow(1 - u, 2)) * (t > 0 ? 1 : 0);
        const seat = r < 0.47 ? 0.006 : r < 0.62 ? 0.03 + (r - 0.48) * 0.55 : r < 0.69 ? 0.15 + (r - 0.63) * 0.65 : 0.325;
        v.set(Math.cos(a) * r, seat, Math.sin(a) * r).multiplyScalar(0.94).applyEuler(ground.rotation);
        v.y += FLOOR + k * b.high;
        const l = v.length();
        if (l > 0.93) v.multiplyScalar(0.93 / l);
        q.setFromAxisAngle(b.ax, b.f + b.w * u * (k > 0 ? 1 : 1));
        m.compose(v, q, one.setScalar(k > 0.001 ? 1 : 0.55));
        flakes.setMatrixAt(i, m);
      });
      flakes.instanceMatrix.needsUpdate = true;
      // the shake itself
      const j = Math.exp(-t * 14) * Math.sin(t * 95) * (t > 0 && t < 1 ? 1 : 0);
      root.children.forEach((c) => (c.position.x = j * 0.07));
      orb.rotation.z = j * 0.06;
    },
  };
}
