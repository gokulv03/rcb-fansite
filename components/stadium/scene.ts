import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/**
 * A miniature Chinnaswamy, modelled entirely in code (no downloaded assets).
 * `update` is a pure function of scroll progress, so scrubbing backwards
 * always lands on exactly the frame that was there before.
 */

export interface FilmState {
  /** 0..1 through the whole film */
  p: number;
  /** 0..1, share of the stand that is lit. Comes from the season's mood. */
  mood: number;
  time: number;
}

const OVAL = 1.14; // the ground is wider than it is deep
const CRIMSON = new THREE.Color("#c8102e");
const GOLD = new THREE.Color("#e2b13c");

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
export const ramp = (p: number, a: number, b: number) => {
  const t = clamp01((p - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// Camera path. az/r/y place the camera on a cylinder round the pitch;
// tr/ty aim it (tr > 0 looks past the centre to the far stand);
// shift slides the model off-centre to leave room for type.
interface Key { p: number; az: number; r: number; y: number; tr: number; ty: number; fov: number; shift: number }
const PATH: Key[] = [
  // start and finish square-on, between two towers rather than behind one
  { p: 0.0, az: -0.12, r: 62, y: 33, tr: 0, ty: 3, fov: 36, shift: 1 },
  { p: 0.1, az: 0.15, r: 48, y: 25, tr: 0, ty: 3, fov: 37, shift: 0.8 },
  { p: 0.2, az: 1.0, r: 8, y: 3.4, tr: 14, ty: 4.4, fov: 58, shift: 0 },
  { p: 0.64, az: 6.3, r: 6, y: 1.9, tr: 14, ty: 4.2, fov: 58, shift: 0 },
  { p: 0.72, az: 6.6, r: 7, y: 1.5, tr: 0, ty: 2.3, fov: 46, shift: 0 },
  { p: 0.84, az: 7.1, r: 8.5, y: 2.7, tr: 0, ty: 2.1, fov: 44, shift: 0.75 },
  { p: 1.0, az: 7.85, r: 60, y: 31, tr: 0, ty: 3, fov: 36, shift: 1 },
];

function cameraAt(p: number): Key {
  let i = 0;
  while (i < PATH.length - 2 && p > PATH[i + 1].p) i++;
  const a = PATH[i];
  const b = PATH[i + 1];
  const t = clamp01((p - a.p) / (b.p - a.p));
  const s = t * t * (3 - 2 * t);
  // the lap of the ground turns at constant speed; everything else eases
  const k = i === 2 ? t : s;
  const mix = (x: number, y: number) => x + (y - x) * k;
  return {
    p, az: mix(a.az, b.az), r: mix(a.r, b.r), y: mix(a.y, b.y), tr: mix(a.tr, b.tr),
    ty: mix(a.ty, b.ty), fov: mix(a.fov, b.fov), shift: mix(a.shift, b.shift),
  };
}

function outfieldTexture() {
  const S = 1024;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  for (let r = 15; r > 0; r--) {
    g.fillStyle = r % 2 ? "#2f6b2a" : "#3a7d33";
    g.beginPath();
    g.arc(S / 2, S / 2, (r / 15) * (S / 2), 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = "rgba(255,255,255,.75)";
  g.lineWidth = 2.5;
  g.setLineDash([9, 9]);
  g.beginPath();
  g.ellipse(S / 2, S / 2, S * 0.19, S * 0.23, 0, 0, Math.PI * 2);
  g.stroke();
  g.setLineDash([]);
  g.fillStyle = "#5c8a3c";
  g.fillRect(S / 2 - 46, S / 2 - 78, 92, 156);
  g.fillStyle = "#cfae78";
  g.fillRect(S / 2 - 15, S / 2 - 74, 30, 148);
  g.fillStyle = "#fff";
  for (const y of [-58, 54]) g.fillRect(S / 2 - 19, S / 2 + y, 38, 2.5);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.1, "rgba(255,246,224,.5)");
  grad.addColorStop(0.35, "rgba(255,242,216,.1)");
  grad.addColorStop(1, "rgba(255,240,210,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/** Wordmark that wraps the boundary boards. */
function boardTexture() {
  const c = document.createElement("canvas");
  c.width = 2048;
  c.height = 64;
  const g = c.getContext("2d")!;
  g.fillStyle = "#a80d26";
  g.fillRect(0, 0, 2048, 64);
  g.fillStyle = "#ffe9c4";
  // next/font hashes the family name, so read it back off the document
  const anek = getComputedStyle(document.documentElement).getPropertyValue("--font-anek") || "sans-serif";
  g.font = `800 40px ${anek}`;
  g.textBaseline = "middle";
  for (let x = 24; x < 2048; x += 512) g.fillText("EE SALA CUP NAMDE", x, 35);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.x = 4;
  t.anisotropy = 8;
  return t;
}

const CROWD_VERT = /* glsl */ `
  attribute float aSeed;
  attribute float aAng;
  attribute vec3 aCol;
  uniform float uTime, uMood, uWin, uScale;
  varying vec3 vCol;
  varying float vA;
  void main() {
    vec3 pos = position;
    float wave = pow(max(0.0, cos(aAng - uTime * 0.9)), 18.0) * uWin;
    pos.y += wave * 0.38 + uWin * 0.05 * sin(uTime * 5.0 + aSeed * 60.0);
    float torch = step(aSeed, uMood);
    float tw = 0.65 + 0.35 * sin(uTime * (1.0 + aSeed * 2.5) + aSeed * 90.0);
    vec3 phone = vec3(1.0, 0.9, 0.72);
    vCol = mix(mix(aCol * 0.16, phone * tw, torch), aCol * (1.0 + wave), uWin);
    vA = mix(mix(0.75, 1.0, torch), 1.0, uWin);
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = clamp(uScale * mix(0.17, 0.2, uWin) / -mv.z, 1.0, 26.0);
    gl_Position = projectionMatrix * mv;
  }`;
const CROWD_FRAG = /* glsl */ `
  varying vec3 vCol;
  varying float vA;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    gl_FragColor = vec4(vCol, vA * smoothstep(0.5, 0.3, d));
    #include <colorspace_fragment>
  }`;

function trophy() {
  const g = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: "#e0a52e", metalness: 1, roughness: 0.2, envMapIntensity: 1.5 });
  const dark = new THREE.MeshStandardMaterial({ color: "#17110e", roughness: 0.35, metalness: 0.3 });
  const prof = [
    [0, 0.34], [0.3, 0.34], [0.32, 0.4], [0.15, 0.5], [0.1, 0.68], [0.17, 0.78], [0.12, 0.86],
    [0.3, 1.0], [0.5, 1.2], [0.58, 1.46], [0.56, 1.72], [0.63, 1.78], [0.63, 1.84], [0.5, 1.87],
    [0.4, 2.0], [0.2, 2.12], [0.08, 2.18], [0.1, 2.28], [0, 2.34],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 64), gold));
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.52, 0.34, 48), dark);
  base.position.y = 0.17;
  g.add(base);
  for (const s of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.56, 1.7, 0), new THREE.Vector3(s * 0.9, 1.72, 0),
      new THREE.Vector3(s * 0.9, 1.35, 0), new THREE.Vector3(s * 0.66, 1.12, 0), new THREE.Vector3(s * 0.42, 1.1, 0),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.045, 10), gold));
  }
  return g;
}

export function createStadium(canvas: HTMLCanvasElement, small: boolean) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#07080d");
  scene.fog = new THREE.Fog("#07080d", 90, 160);
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 200);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const ground = new THREE.Group();
  ground.scale.x = OVAL;
  scene.add(ground);

  const std = (color: string, roughness = 0.8, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const concrete = std("#24262d", 0.85);
  const seats = std("#5d0c1a", 0.9);
  seats.side = THREE.DoubleSide;
  const brass = std("#b98a35", 0.35, 0.9);
  brass.envMap = env;

  const lathe = (pts: number[][], mat: THREE.Material) => {
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 128), mat);
    ground.add(m);
    return m;
  };

  // plinth, so it reads as a model on a table rather than a game level
  const plinthMat = std("#121319", 0.5, 0.2);
  plinthMat.side = THREE.DoubleSide;
  lathe([[0, -0.05], [20.6, -0.05], [21, -0.25], [21.4, -2.2], [0, -2.2]], plinthMat);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(21.2, 0.06, 8, 160), brass);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = -1.1;
  ground.add(rim);

  const fieldTex = outfieldTexture();
  const field = new THREE.Mesh(new THREE.CircleGeometry(10.4, 96), new THREE.MeshStandardMaterial({ map: fieldTex, roughness: 1 }));
  field.rotation.x = -Math.PI / 2;
  ground.add(field);

  const boardTex = boardTexture();
  const boards = new THREE.Mesh(
    new THREE.CylinderGeometry(10.55, 10.55, 0.55, 128, 1, true),
    new THREE.MeshBasicMaterial({ map: boardTex, side: THREE.BackSide })
  );
  // the inside of a cylinder shows its texture mirrored
  boardTex.repeat.x = -4;
  boards.position.y = 0.28;
  ground.add(boards);

  // two stepped tiers
  const tier = (r0: number, y0: number, r1: number, y1: number, rows: number) => {
    const pts: number[][] = [];
    for (let i = 0; i <= rows; i++) {
      const r = r0 + ((r1 - r0) * i) / rows;
      const y = y0 + ((y1 - y0) * i) / rows;
      pts.push([r, y]);
      if (i < rows) pts.push([r, y0 + ((y1 - y0) * (i + 1)) / rows]);
    }
    return pts;
  };
  const T1 = { r0: 11, y0: 0.6, r1: 13.8, y1: 2.6, rows: 10 };
  const T2 = { r0: 13.9, y0: 3.7, r1: 17, y1: 6.5, rows: 12 };
  lathe(tier(T1.r0, T1.y0, T1.r1, T1.y1, T1.rows), seats);
  lathe(tier(T2.r0, T2.y0, T2.r1, T2.y1, T2.rows), seats);
  const shell = concrete.clone();
  shell.side = THREE.DoubleSide;
  lathe([[10.7, 0], [10.7, 0.6], [11, 0.6]], shell);
  lathe([[13.8, 2.6], [13.8, 3.3]], shell);
  lathe([[13.7, 3.2], [13.7, 3.75], [13.9, 3.75]], shell);
  lathe([[17, 6.5], [17.6, 6.5], [17.6, 0]], shell);
  const ribbon = new THREE.Mesh(
    new THREE.CylinderGeometry(13.68, 13.68, 0.2, 128, 1, true),
    new THREE.MeshBasicMaterial({ color: "#e2b13c", side: THREE.BackSide })
  );
  ribbon.position.y = 3.48;
  ground.add(ribbon);

  // roof ring
  const roof = std("#2c2f38", 0.55, 0.25);
  roof.side = THREE.DoubleSide;
  lathe([[14.9, 8.0], [18.2, 8.5], [18.2, 8.2], [14.9, 7.85], [14.9, 8.0]], roof);

  // façade: pillars, red bays and warm windows
  const BAYS = 64;
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const ring = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number, r: number, y: number, off = 0) => {
    const im = new THREE.InstancedMesh(geo, mat, n);
    for (let i = 0; i < n; i++) {
      const a = ((i + off) / n) * Math.PI * 2;
      q.setFromAxisAngle(up, a);
      m4.compose(new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r), q, new THREE.Vector3(1, 1, 1));
      im.setMatrixAt(i, m4);
    }
    ground.add(im);
    return im;
  };
  ring(new THREE.BoxGeometry(0.34, 8.2, 0.5), std("#8e1023", 0.6), BAYS, 17.85, 4.1);
  const windowMat = new THREE.MeshBasicMaterial({ color: "#ffb55e" });
  for (const y of [1.2, 3.0, 4.8]) ring(new THREE.BoxGeometry(0.8, 0.75, 0.1), windowMat, BAYS, 17.64, y, 0.5);

  // crowd
  const COUNT = small ? 6500 : 15000;
  const pos = new Float32Array(COUNT * 3);
  const seed = new Float32Array(COUNT);
  const ang = new Float32Array(COUNT);
  const col = new Float32Array(COUNT * 3);
  const shades = [CRIMSON, CRIMSON, new THREE.Color("#e8243f"), new THREE.Color("#8d0f24"), GOLD, new THREE.Color("#f4e6cf")];
  for (let i = 0; i < COUNT; i++) {
    const t = i % 5 < 2 ? T1 : T2;
    const row = Math.floor(Math.random() * t.rows);
    const f = (row + 0.5) / t.rows;
    const a = Math.random() * Math.PI * 2;
    const r = t.r0 + (t.r1 - t.r0) * f;
    pos.set([Math.sin(a) * r, t.y0 + (t.y1 - t.y0) * ((row + 1) / t.rows) + 0.13, Math.cos(a) * r], i * 3);
    seed[i] = Math.random();
    ang[i] = a;
    const c = shades[Math.floor(Math.random() * shades.length)];
    col.set([c.r, c.g, c.b], i * 3);
  }
  const crowdGeo = new THREE.BufferGeometry();
  crowdGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  crowdGeo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  crowdGeo.setAttribute("aAng", new THREE.BufferAttribute(ang, 1));
  crowdGeo.setAttribute("aCol", new THREE.BufferAttribute(col, 3));
  const crowdU = { uTime: { value: 0 }, uMood: { value: 0 }, uWin: { value: 0 }, uScale: { value: 900 } };
  const crowd = new THREE.Points(
    crowdGeo,
    new THREE.ShaderMaterial({ uniforms: crowdU, vertexShader: CROWD_VERT, fragmentShader: CROWD_FRAG, transparent: true, depthWrite: false })
  );
  crowd.frustumCulled = false;
  ground.add(crowd);

  // floodlights
  const glow = glowTexture();
  const steel = std("#8b9099", 0.5, 0.6);
  const towers: { lamp: THREE.MeshBasicMaterial; halo: THREE.SpriteMaterial; spot: THREE.SpotLight }[] = [];
  const lampGeo = new THREE.SphereGeometry(0.16, 8, 6);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    const t = new THREE.Group();
    t.position.set(Math.sin(a) * 19.2 * OVAL, 0, Math.cos(a) * 19.2);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.26, 15, 10), steel);
    pole.position.y = 7.5;
    t.add(pole);
    const head = new THREE.Group();
    head.position.y = 15.8;
    head.add(new THREE.Mesh(new THREE.BoxGeometry(2.6, 2, 0.14), steel));
    const lamp = new THREE.MeshBasicMaterial({ color: "#000" });
    const lamps = new THREE.InstancedMesh(lampGeo, lamp, 20);
    for (let k = 0; k < 20; k++) {
      m4.makeTranslation(-1 + (k % 5) * 0.5, -0.7 + Math.floor(k / 5) * 0.47, 0.14);
      lamps.setMatrixAt(k, m4);
    }
    head.add(lamps);
    const halo = new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 });
    const sp = new THREE.Sprite(halo);
    sp.scale.setScalar(8);
    sp.position.z = 0.4;
    head.add(sp);
    t.add(head);
    scene.add(t);
    head.lookAt(0, 2, 0);
    const spot = new THREE.SpotLight("#fff1d8", 0, 0, 0.75, 0.7, 0);
    spot.position.set(t.position.x, 15.8, t.position.z);
    spot.target.position.set(0, 0, 0);
    scene.add(spot, spot.target);
    towers.push({ lamp, halo, spot });
  }

  const hemi = new THREE.HemisphereLight("#8fa4d8", "#2a1014", 0.6);
  const moon = new THREE.DirectionalLight("#9db4ee", 0.9);
  moon.position.set(-20, 30, 12);
  // follows the camera, so the outer wall is never a black hole behind the type
  const front = new THREE.DirectionalLight("#ffd9b0", 0);
  scene.add(hemi, moon, front, front.target);

  // wickets at both ends of the strip
  const wood = std("#e9c98d", 0.5);
  for (const z of [-1.12, 1.12])
    for (const x of [-0.07, 0, 0.07]) {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.4, 8), wood);
      s.position.set(x, 0.2, z);
      scene.add(s);
    }

  const cup = trophy();
  cup.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh) (mesh.material as THREE.MeshStandardMaterial).envMap = env;
  });
  scene.add(cup);
  const cupHalo = new THREE.SpriteMaterial({ map: glow, color: "#ffc860", blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 });
  const cupGlow = new THREE.Sprite(cupHalo);
  cupGlow.scale.setScalar(9);
  scene.add(cupGlow);

  let w = 1;
  let h = 1;
  const resize = (width: number, height: number) => {
    w = width;
    h = height;
    const dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    crowdU.uScale.value = h * dpr;
    camera.aspect = w / h;
  };

  const look = new THREE.Vector3();
  const update = ({ p, mood, time }: FilmState) => {
    const k = cameraAt(p);
    const portrait = w / h < 0.9;
    const far = portrait && k.r > 20 ? 1.75 : 1;
    const az = k.az + (k.r > 20 ? Math.sin(time * 0.12) * 0.06 : 0);
    camera.position.set(Math.sin(az) * k.r * far, k.y * far, Math.cos(az) * k.r * far);
    look.set(-Math.sin(az) * k.tr, k.ty, -Math.cos(az) * k.tr);
    camera.lookAt(look);
    camera.fov = k.fov + (portrait ? 8 : 0);
    if (portrait) camera.setViewOffset(w, h, 0, k.shift * h * 0.16, w, h);
    else camera.setViewOffset(w, h, -k.shift * w * 0.2, 0, w, h);
    camera.updateProjectionMatrix();

    const title = 1 - ramp(p, 0.08, 0.19);
    const black = ramp(p, 0.64, 0.685) * (1 - ramp(p, 0.72, 0.75));
    const win = ramp(p, 0.73, 0.82);
    crowdU.uTime.value = time;
    crowdU.uMood.value = Math.max(title * 0.5, mood * 0.55 * (1 - black)) * (1 - black);
    crowdU.uWin.value = Math.max(win, title * 0.55);
    windowMat.color.set("#ffb55e").multiplyScalar(Math.max(0.25, title, win) * (1 - black));
    (boards.material as THREE.MeshBasicMaterial).color.setScalar(Math.max(0.35 + mood * 0.25, title, win) * (1 - black * 0.95));
    (ribbon.material as THREE.MeshBasicMaterial).color.set("#e2b13c").multiplyScalar(Math.max(0.25, title, win) * (1 - black));
    hemi.intensity = 0.5 * (1 - black * 0.9) + win * 0.5 + title * 0.4;
    moon.intensity = 0.8 * (1 - black);

    front.position.set(Math.sin(az + 0.7) * 30, 16, Math.cos(az + 0.7) * 30);
    front.intensity = Math.max(title, ramp(p, 0.86, 0.95)) * 2.2;

    // towers strike one after another, the way real ones do
    towers.forEach((t, i) => {
      const on = Math.max(title * 0.75, ramp(p, 0.725 + i * 0.018, 0.74 + i * 0.018));
      t.lamp.color.setRGB(1, 0.96, 0.86).multiplyScalar(0.06 + on * 1.6);
      t.halo.opacity = on * 0.9;
      t.spot.intensity = on * 1.7;
    });

    const rise = ramp(p, 0.74, 0.83);
    cup.visible = rise > 0.001;
    cup.position.y = -2.6 + rise * 2.62;
    cup.rotation.y = time * 0.35;
    cupGlow.position.y = cup.position.y + 1.4;
    cupHalo.opacity = rise * 0.35;

    renderer.render(scene, camera);
  };

  const dispose = () => {
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      mesh.geometry?.dispose();
      const mats = mesh.material ? (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) : [];
      mats.forEach((m) => m.dispose());
    });
    [fieldTex, boardTex, glow, env].forEach((t) => t.dispose());
    pmrem.dispose();
    renderer.dispose();
  };

  return { resize, update, dispose };
}
