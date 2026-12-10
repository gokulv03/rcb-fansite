import * as THREE from "three";

/**
 * A match ball, lit the way a product photographer would light it: a dark
 * room, a few softboxes, and reflections doing the work. Everything is
 * generated here, so there are no model or texture files to download.
 *
 * The seam runs round the equator (y = 0).
 */

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** Tileable leather grain as a normal map (height kept in alpha). */
function leatherNormals(size = 512) {
  let s = 7;
  const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const cells = 46;
  const pts = Array.from({ length: cells * cells }, () => [rand(), rand()]);
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = (x / size) * cells;
      const v = (y / size) * cells;
      const cx = Math.floor(u);
      const cy = Math.floor(v);
      let a = 9;
      let b = 9;
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const p = pts[((cy + j + cells) % cells) * cells + ((cx + i + cells) % cells)];
          const d = Math.hypot(cx + i + p[0] - u, cy + j + p[1] - v);
          if (d < a) {
            b = a;
            a = d;
          } else if (d < b) b = d;
        }
      h[y * size + x] = Math.min(1, (b - a) * 2.6);
    }
  const data = new Uint8Array(size * size * 4);
  const at = (x: number, y: number) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const dx = at(x - 1, y) - at(x + 1, y);
      const dy = at(x, y - 1) - at(x, y + 1);
      const l = Math.hypot(dx, dy, 1);
      data.set([(dx / l) * 127 + 128, (dy / l) * 127 + 128, (1 / l) * 127 + 128, at(x, y) * 255], (y * size + x) * 4);
    }
  const t = new THREE.DataTexture(data, size, size);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

/** The maker's stamp, pressed into the leather in foil. White on black. */
function stampTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const g = c.getContext("2d")!;
  const anek = getComputedStyle(document.documentElement).getPropertyValue("--font-anek") || "sans-serif";
  g.fillStyle = "#000";
  g.fillRect(0, 0, 1024, 1024);
  g.fillStyle = g.strokeStyle = "#fff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = `600 128px ${anek}`;
  g.fillText("ಈ ಸಲ ಕಪ್", 512, 372);
  g.fillText("ನಮ್ದೇ", 512, 520);
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(352, 636);
  g.lineTo(672, 636);
  g.stroke();
  g.letterSpacing = "10px";
  g.font = `500 62px ${anek}`;
  g.fillText("BENGALURU", 517, 698);
  g.letterSpacing = "6px";
  g.font = `500 52px ${anek}`;
  g.fillText("2025", 515, 768);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  return t;
}

/** The studio: black walls and a handful of softboxes, baked for reflections. */
function studio(renderer: THREE.WebGLRenderer) {
  const s = new THREE.Scene();
  s.background = new THREE.Color("#020202");
  const box = (w: number, h: number, pos: [number, number, number], color: string, power: number) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide })
    );
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  box(7, 3.4, [1.5, 8, 2.5], "#fff3e4", 9); // overhead key
  box(1.1, 9, [-8, 1, -1.5], "#ffe2c4", 13); // tall strip on the left edge
  box(1.4, 8, [7, 0, -5], "#dfe6ff", 7); // cool kicker behind
  box(9, 7, [-1, 1.5, 11], "#ffe9d2", 0.32); // broad dim front fill, so foil never reflects pure black
  box(5, 1.2, [3, -6, 4], "#ff9d6b", 0.7); // low warm bounce
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(s, 0.012);
  pm.dispose();
  s.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    }
  });
  return rt.texture;
}

const LEATHER_PARS = /* glsl */ `#include <common>
  varying vec3 vObj;
  uniform mat3 normalMatrix;
  uniform sampler2D uGrain, uStamp;
  const vec3 SD = vec3(0.0, 0.574, 0.819);   // where the stamp faces
  const vec3 SU = vec3(1.0, 0.0, 0.0);
  const vec3 SV = vec3(0.0, 0.819, -0.574);
  float foil(vec3 p) {
    if (dot(p, SD) < 0.2) return 0.0;
    vec2 uv = vec2(dot(p, SU), dot(p, SV)) / 1.02 + 0.5;
    if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) return 0.0;
    return texture2D(uStamp, uv).r;
  }
  float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 45.164))) * 43758.5453); }
  float vnoise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z);
  }`;

const LEATHER_COLOR = /* glsl */ `#include <color_fragment>
  vec3 op = normalize(vObj);
  vec3 tw = pow(abs(op), vec3(5.0));
  tw /= tw.x + tw.y + tw.z;
  vec4 ga = texture2D(uGrain, op.yz * 2.0);
  vec4 gb = texture2D(uGrain, op.zx * 2.0);
  vec4 gc = texture2D(uGrain, op.xy * 2.0);
  float grain = ga.a * tw.x + gb.a * tw.y + gc.a * tw.z;
  float blotch = vnoise(op * 2.3) * 0.6 + vnoise(op * 6.1) * 0.4;
  float gold = foil(op) * smoothstep(0.16, 0.42, grain + vnoise(op * 34.0) * 0.55);
  // dye pools in the creases and wears thin on the high spots
  diffuseColor.rgb *= mix(0.62, 1.18, blotch) * mix(0.72, 1.06, grain);
  // quarter seam, where the two pieces of each half meet
  float qs = abs(op.z);
  float away = smoothstep(0.2, 0.24, abs(op.y));
  diffuseColor.rgb *= 1.0 - 0.75 * smoothstep(0.0075, 0.0015, qs) * away;
  // shadow gathered against the raised seam
  diffuseColor.rgb *= 1.0 - 0.45 * smoothstep(0.235, 0.185, abs(op.y));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.62, 0.24), gold);`;

const LEATHER_NORMAL = /* glsl */ `#include <normal_fragment_maps>
  {
    vec2 a = ga.xy * 2.0 - 1.0, b = gb.xy * 2.0 - 1.0, c = gc.xy * 2.0 - 1.0;
    vec3 bump = vec3(0.0, a) * tw.x + vec3(b.y, 0.0, b.x) * tw.y + vec3(c, 0.0) * tw.z;
    bump *= 0.34 * (1.0 - 0.6 * gold);
    bump.z += sign(op.z) * smoothstep(0.013, 0.002, qs) * away * 0.9;
    // long shallow dents, so a highlight is never a perfect circle
    bump += (vec3(vnoise(op * 5.0), vnoise(op * 5.0 + 9.0), vnoise(op * 5.0 + 17.0)) - 0.5) * 0.07;
    normal = normalize(normal + normalMatrix * bump);
  }`;

export interface BallPose {
  /** ball centre, in screen halves from the middle (-1..1) */
  x: number;
  y: number;
  /** ball radius as a share of the viewport's short side */
  size: number;
  rx: number;
  ry: number;
  rz: number;
  /** turns the softboxes round the ball, which sweeps the highlights */
  light: number;
  /** overall exposure */
  glow: number;
}

export function createBall(canvas: HTMLCanvasElement, small: boolean) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const env = studio(renderer);
  scene.environment = env;
  const camera = new THREE.PerspectiveCamera(22, 1, 0.1, 50);
  camera.position.z = 9;

  const key = new THREE.DirectionalLight("#fff0dc", 1.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 10;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.004;
  scene.add(key, key.target);

  const ball = new THREE.Group();
  scene.add(ball);

  const grain = leatherNormals();
  const stamp = stampTexture();
  const leather = new THREE.MeshPhysicalMaterial({ color: "#7c0a16", roughness: 0.46, clearcoat: 0.75, clearcoatRoughness: 0.17 });
  leather.onBeforeCompile = (sh) => {
    sh.uniforms.uGrain = { value: grain };
    sh.uniforms.uStamp = { value: stamp };
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vObj;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvObj = position;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", LEATHER_PARS)
      .replace("#include <color_fragment>", LEATHER_COLOR)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor + (blotch - 0.5) * 0.22, 0.3, gold);")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 1.0, gold);")
      .replace("#include <normal_fragment_maps>", LEATHER_NORMAL)
      // foil keeps a little of its own light, so it reads even in shadow
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += gold * vec3(0.5, 0.31, 0.11) * 0.22;")
      .replace("#include <clearcoat_normal_fragment_maps>", "clearcoatNormal = normalize(mix(nonPerturbedNormal, normal, 0.4));");
  };
  const seg = small ? 128 : 220;
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1, seg, seg / 2), leather);
  shell.receiveShadow = shell.castShadow = true;
  ball.add(shell);

  // raised seam: two rolled lips of leather with the join between them
  const prof: THREE.Vector2[] = [];
  for (let i = 0; i <= 60; i++) {
    const a = -0.2 + (0.4 * i) / 60;
    const t = Math.abs(a) / 0.2;
    const lift = 0.02 * Math.pow(Math.max(0, 1 - Math.pow(t, 4)), 0.6) - 0.012 * Math.exp(-Math.pow(a / 0.009, 2));
    prof.push(new THREE.Vector2(Math.cos(a) * (0.999 + lift), Math.sin(a) * (0.999 + lift)));
  }
  const lip = new THREE.Mesh(
    new THREE.LatheGeometry(prof, 360),
    new THREE.MeshPhysicalMaterial({ color: "#5a0912", roughness: 0.62, clearcoat: 0.25, clearcoatRoughness: 0.45 })
  );
  lip.receiveShadow = true;
  ball.add(lip);

  // stitching: six rows of waxed thread
  const rows = [
    { a: 0.037, n: 92, slant: 0.82 },
    { a: 0.092, n: 92, slant: 0.2 },
    { a: 0.146, n: 92, slant: 0.2 },
  ];
  const stitches = new THREE.InstancedMesh(
    new THREE.CapsuleGeometry(0.0082, 0.038, 5, 10),
    new THREE.MeshStandardMaterial({ color: "#cdbd9c", roughness: 0.85 }),
    rows.reduce((n, r) => n + r.n * 2, 0)
  );
  const m = new THREE.Matrix4();
  let k = 0;
  for (const r of rows)
    for (const side of [-1, 1])
      for (let i = 0; i < r.n; i++) {
        const jitter = Math.sin(i * 12.9 + r.a * 90 + side) * 0.05;
        const th = ((i + (side > 0 ? 0.5 : 0) + jitter) / r.n) * Math.PI * 2;
        const lat = r.a * side;
        const n = new THREE.Vector3(Math.cos(lat) * Math.sin(th), Math.sin(lat), Math.cos(lat) * Math.cos(th));
        const east = new THREE.Vector3(Math.cos(th), 0, -Math.sin(th));
        const north = new THREE.Vector3().crossVectors(n, east);
        const ang = r.slant * side + jitter * 1.4;
        const dir = east.clone().multiplyScalar(Math.cos(ang)).addScaledVector(north, Math.sin(ang)).normalize();
        m.makeBasis(new THREE.Vector3().crossVectors(dir, n), dir, n);
        m.setPosition(n.multiplyScalar(1.0165));
        stitches.setMatrixAt(k++, m);
      }
  stitches.castShadow = stitches.receiveShadow = true;
  ball.add(stitches);

  let w = 1;
  let h = 1;
  const resize = (cw: number, ch: number) => {
    w = cw;
    h = ch;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.75 : 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
  };

  const render = (p: BallPose) => {
    const halfH = Math.tan((camera.fov * Math.PI) / 360) * 9;
    const radius = (p.size * 2 * halfH * Math.min(w, h)) / h;
    ball.scale.setScalar(radius);
    ball.rotation.set(p.rx, p.ry, p.rz);
    // shift the picture, not the ball, so it never shows skewed perspective
    camera.setViewOffset(w, h, (-p.x * w) / 2, (p.y * h) / 2, w, h);
    camera.updateProjectionMatrix();
    scene.environmentRotation.set(0, p.light, 0);
    scene.environmentIntensity = p.glow;
    key.intensity = 1.5 * clamp01(p.glow);
    key.position.set(Math.sin(p.light + 0.35) * 2.6, 4, Math.cos(p.light + 0.35) * 2.6);
    const c = key.shadow.camera;
    c.left = c.bottom = -radius * 1.1;
    c.right = c.top = radius * 1.1;
    c.updateProjectionMatrix();
    renderer.render(scene, camera);
  };

  const dispose = () => {
    ball.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.geometry.dispose();
        (mesh.material as THREE.Material).dispose();
      }
    });
    [grain, stamp, env].forEach((t) => t.dispose());
    renderer.dispose();
  };

  return { resize, render, dispose };
}
