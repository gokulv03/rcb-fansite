import * as THREE from "three";
import { makeBall } from "../ball/ball";
import { glow, type Prop, type Rooms } from "./kit";

/**
 * The match ball, broken into eighteen pieces and joined with gold: one piece
 * for every season it took. Played with, it comes apart around a molten core
 * and closes again.
 */
const PIECES = 18;

const ease = (t: number) => t * t * (3 - 2 * t);
const clamp = (t: number) => Math.min(1, Math.max(0, t));

function sites() {
  let s = 11;
  const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const all = Array.from({ length: PIECES }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / PIECES;
    const a = i * 2.39996 + (r() - 0.5) * 0.9;
    const k = Math.sqrt(1 - y * y);
    return new THREE.Vector3(Math.cos(a) * k, y + (r() - 0.5) * 0.16, Math.sin(a) * k).normalize();
  });
  // turned so that one whole piece carries the stamp
  const stamp = new THREE.Vector3(0, 0.574, 0.819);
  const home = all.reduce((a, b) => (b.dot(stamp) > a.dot(stamp) ? b : a)).clone();
  const q = new THREE.Quaternion().setFromUnitVectors(home, stamp);
  return all.map((v) => v.applyQuaternion(q));
}

/** How strongly each piece claims a direction. The wobble stops the cracks running straight. */
function claims(at: THREE.Vector3[], x: number, y: number, z: number) {
  const l = Math.hypot(x, y, z) || 1;
  x /= l;
  y /= l;
  z /= l;
  const wx = x + 0.075 * Math.sin(y * 9 + z * 4) + 0.03 * Math.sin(z * 25 + x * 11) + 0.013 * Math.sin(y * 61 + x * 17);
  const wy = y + 0.075 * Math.sin(z * 8 + x * 5 + 2) + 0.03 * Math.sin(x * 23 + y * 13) + 0.013 * Math.sin(z * 57 + y * 19);
  const wz = z + 0.075 * Math.sin(x * 9 + y * 5 + 4) + 0.03 * Math.sin(y * 27 + z * 9) + 0.013 * Math.sin(x * 59 + z * 23);
  return at.map((s) => s.x * wx + s.y * wy + s.z * wz);
}

type Point = { p: number[]; n: number[]; g: number[] };
const between = (a: Point, b: Point, t: number): Point => {
  const m = (u: number[], v: number[]) => u.map((x, i) => x + (v[i] - x) * t);
  return { p: m(a.p, b.p), n: m(a.n, b.n), g: m(a.g, b.g) };
};

/** Cut a mesh along the cracks. Gives each piece its share, and the edges it was cut on. */
function shatter(geo: THREE.BufferGeometry, at: THREE.Vector3[]) {
  const pos = geo.attributes.position;
  const nor = geo.attributes.normal;
  const idx = geo.index!;
  const pts: Point[] = [];
  for (let i = 0; i < pos.count; i++) {
    const p = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    pts.push({ p, n: [nor.getX(i), nor.getY(i), nor.getZ(i)], g: claims(at, p[0], p[1], p[2]) });
  }
  const best = pts.map(({ g }) => g.indexOf(Math.max(...g)));
  const out = at.map(() => ({ p: [] as number[], n: [] as number[], c: [] as number[], edges: [] as number[] }));
  const push = (o: (typeof out)[number], v: Point, me: number) => {
    o.p.push(...v.p);
    o.n.push(...v.n);
    let near = 9;
    v.g.forEach((x, j) => j !== me && (near = Math.min(near, v.g[me] - x)));
    o.c.push(Math.max(0, near));
  };
  for (let t = 0; t < idx.count; t += 3) {
    const tri = [idx.getX(t), idx.getX(t + 1), idx.getX(t + 2)];
    const mine = tri.map((i) => best[i]).filter((b, i, l) => l.indexOf(b) === i);
    for (const me of mine) {
      let poly = tri.map((i) => pts[i]);
      for (const j of mine) {
        if (j === me) continue;
        const next: Point[] = [];
        poly.forEach((a, i) => {
          const b = poly[(i + 1) % poly.length];
          const fa = a.g[me] - a.g[j];
          const fb = b.g[me] - b.g[j];
          if (fa >= 0) next.push(a);
          if (fa * fb < 0) next.push(between(a, b, fa / (fa - fb)));
        });
        poly = next;
      }
      if (poly.length < 3) continue;
      const o = out[me];
      for (let i = 1; i < poly.length - 1; i++) [poly[0], poly[i], poly[i + 1]].forEach((v) => push(o, v, me));
      poly.forEach((a, i) => {
        const b = poly[(i + 1) % poly.length];
        const cut = (v: Point) => v.g.some((x, j) => j !== me && Math.abs(v.g[me] - x) < 1e-6);
        if (cut(a) && cut(b)) o.edges.push(...a.p, ...b.p);
      });
    }
  }
  return out;
}

const buffer = (a: number[], n: number) => new THREE.BufferAttribute(new Float32Array(a), n);

/** Teaches a leather material to carry gold along the cracks. */
function veined(mat: THREE.MeshPhysicalMaterial, uniforms: Record<string, THREE.IUniform>) {
  const before = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    before.call(mat, sh, r);
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace("void main() {", "attribute float aCrack; varying float vCrack;\nvoid main() {\nvCrack = aCrack;");
    sh.fragmentShader = sh.fragmentShader
      .replace("void main() {", "varying float vCrack; uniform float uHeat, uMend;\nvoid main() {")
      .replace("#include <roughnessmap_fragment>", `
        float vein = smoothstep(0.031, 0.024, vCrack) * uMend;
        diffuseColor.rgb = mix(diffuseColor.rgb * mix(0.55, 1.0, smoothstep(0.02, 0.075, vCrack)), vec3(0.95, 0.62, 0.22), vein);
        #include <roughnessmap_fragment>`)
      .replace("#include <lights_physical_fragment>", `
        roughnessFactor = mix(roughnessFactor, 0.24, vein);
        metalnessFactor = mix(metalnessFactor, 1.0, vein);
        { // the gold stands proud: round it off towards either side of the crack
          vec3 gx = dFdx(-vViewPosition), gy = dFdy(-vViewPosition);
          vec3 side = normalize(cross(gy, normal)) * dFdx(vCrack) + normalize(cross(normal, gx)) * dFdy(vCrack);
          side = length(side) > 1e-6 ? normalize(side) : vec3(0.0);
          normal = normalize(mix(normal, normalize(nonPerturbedNormal + side * 1.25 * clamp(vCrack / 0.031, 0.0, 1.0)), vein));
        }
        #include <lights_physical_fragment>
        material.clearcoat *= 1.0 - vein;`)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vein * (vec3(0.5, 0.26, 0.06) * 0.25 + vec3(2.6, 0.85, 0.16) * uHeat) + vec3(1.6, 0.34, 0.05) * uHeat * smoothstep(0.1, 0.0, vCrack);");
  };
  mat.customProgramCacheKey = () => "veined" + before.toString().length;
}

export function makeMended(env: Rooms, small: boolean): Prop {
  const at = sites();
  const { ball } = makeBall(env.gloss, small, ["18", "seasons"]);
  const [shell, lip, stitches] = ball.children as [THREE.Mesh, THREE.Mesh, THREE.InstancedMesh];
  const heat = { value: 0 };
  const mend = { value: 1 };
  const skin = [shell, lip].map((m) => {
    const mat = m.material as THREE.MeshPhysicalMaterial;
    mat.envMapIntensity = 1.15;
    veined(mat, { uHeat: heat, uMend: mend });
    const cut = shatter(m.geometry, at);
    m.geometry.dispose();
    return { mat, cut };
  });

  // the broken faces: cork and twine at the heart, gold still hot at the skin
  const core = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { uHeat: heat },
    vertexShader: "attribute float aDeep; varying float vD; varying vec3 vP; void main() { vD = aDeep; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float uHeat; varying float vD; varying vec3 vP;
      float h(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 45.164))) * 43758.5453); }
      float n(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
      void main() {
        float g = n(vP * 34.0) * 0.6 + n(vP * 90.0) * 0.4;
        vec3 cork = mix(vec3(0.05, 0.010, 0.006), vec3(0.20, 0.055, 0.018), g);
        // light comes up from the core, so the inner edge is the hot one
        vec3 c = cork + vec3(0.42, 0.035, 0.004) * pow(vD, 2.2) * (0.15 + 0.55 * uHeat) * (0.5 + g);
        c = mix(c, vec3(1.0, 0.50, 0.12) * (0.35 + 0.9 * g) * (0.5 + uHeat), smoothstep(0.10, 0.05, vD));
        c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14);
        gl_FragColor = vec4(pow(c, vec3(1.0 / 2.2)), 1.0);
      }`,
  });

  const root = new THREE.Group();
  const tilt = new THREE.Group();
  tilt.rotation.set(0.55, 0, 0.3, "ZXY");
  const spin = new THREE.Group();
  spin.add(tilt);
  root.add(spin);
  const shards = at.map((dir, i) => {
    const g = new THREE.Group();
    for (const { mat, cut } of skin) {
      const c = cut[i];
      if (!c.p.length) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", buffer(c.p, 3));
      geo.setAttribute("normal", buffer(c.n, 3));
      geo.setAttribute("aCrack", buffer(c.c, 1));
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = m.receiveShadow = true;
      g.add(m);
    }
    // walls run from the skin down towards the middle
    const e = skin[0].cut[i].edges;
    const p: number[] = [];
    const d: number[] = [];
    const DEPTH = 0.34;
    const STEPS = 4;
    for (let k = 0; k < e.length; k += 6)
      for (let s = 0; s < STEPS; s++) {
        const a = 1 - (DEPTH * s) / STEPS;
        const b = 1 - (DEPTH * (s + 1)) / STEPS;
        const A = [e[k], e[k + 1], e[k + 2]];
        const B = [e[k + 3], e[k + 4], e[k + 5]];
        for (const [v, r] of [[A, a], [B, a], [B, b], [A, a], [B, b], [A, b]] as [number[], number][]) {
          p.push(...v.map((x) => x * r));
          d.push((1 - r) / DEPTH);
        }
      }
    const wall = new THREE.BufferGeometry();
    wall.setAttribute("position", buffer(p, 3));
    wall.setAttribute("aDeep", buffer(d, 1));
    const inside = new THREE.Mesh(wall, core);
    // and close across the bottom, so you never see through a piece
    const floor = new THREE.BufferGeometry();
    const fp: number[] = [];
    const heart = dir.clone().multiplyScalar(0.6);
    for (let k = 0; k < e.length; k += 6) fp.push(e[k] * (1 - DEPTH), e[k + 1] * (1 - DEPTH), e[k + 2] * (1 - DEPTH), e[k + 3] * (1 - DEPTH), e[k + 4] * (1 - DEPTH), e[k + 5] * (1 - DEPTH), heart.x, heart.y, heart.z);
    floor.setAttribute("position", buffer(fp, 3));
    floor.setAttribute("aDeep", buffer(new Array(fp.length / 3).fill(1), 1));
    inside.visible = false;
    const bottom = new THREE.Mesh(floor, core);
    bottom.visible = false;
    g.add(inside, bottom);
    tilt.add(g);
    return { g, dir, hidden: [inside, bottom], axis: new THREE.Vector3(Math.sin(i * 7.1), Math.cos(i * 3.7), Math.sin(i * 5.3 + 1)).normalize(), k: 0.75 + 0.5 * ((i * 0.618) % 1) };
  });

  // every stitch goes with the piece it was sewn into
  const lists: THREE.Matrix4[][] = at.map(() => []);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < stitches.count; i++) {
    stitches.getMatrixAt(i, m4);
    const c = claims(at, m4.elements[12], m4.elements[13], m4.elements[14]);
    const order = [...c].sort((a, b) => b - a);
    if (order[0] - order[1] < 0.03) continue; // these ones the gold covers
    lists[c.indexOf(order[0])].push(m4.clone());
  }
  lists.forEach((l, i) => {
    if (!l.length) return;
    const im = new THREE.InstancedMesh(stitches.geometry, stitches.material, l.length);
    l.forEach((m, k) => im.setMatrixAt(k, m));
    im.castShadow = im.receiveShadow = true;
    shards[i].g.add(im);
  });

  const molten = { value: 0 };
  const ember = new THREE.Mesh(new THREE.IcosahedronGeometry(0.46, 12), new THREE.ShaderMaterial({
    uniforms: { uHeat: heat, uT: molten },
    vertexShader: "varying vec3 vN, vV, vP; void main() { vP = position; vN = normalMatrix * normal; vec4 p = modelViewMatrix * vec4(position, 1.0); vV = -p.xyz; gl_Position = projectionMatrix * p; }",
    fragmentShader: `varying vec3 vN, vV, vP; uniform float uT;
      float h(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 45.164))) * 43758.5453); }
      float n(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
      void main() {
        vec3 q = vP * 7.0; q += 1.6 * (n(q + uT * 3.0) - 0.5);
        float crust = smoothstep(0.35, 0.7, n(q * 1.3 + 4.0) * 0.65 + n(q * 3.1 - uT * 2.0) * 0.35);
        float f = max(0.0, dot(normalize(vN), normalize(vV)));
        vec3 c = mix(vec3(1.0, 0.80, 0.40), vec3(0.95, 0.22, 0.02), crust);
        c = mix(vec3(1.0, 0.30, 0.04), c, smoothstep(0.0, 0.6, f));
        gl_FragColor = vec4(c, 1.0);
      }`,
  }));
  const halo = glow("#ff8a30", 3.4);
  halo.material.depthTest = false;
  halo.renderOrder = -1;
  const fire = new THREE.PointLight("#ff9340", 0, 6, 1.4);
  spin.add(ember, halo, fire);

  const q = new THREE.Quaternion();
  return {
    root,
    frame: [1.5, 1.5],
    pose(t) {
      // open quickly, hang there, then close like a fist
      const open = t < 0.5 ? 1 - Math.pow(1 - clamp((t - 0.03) / 0.3), 4) : 1 - Math.pow(clamp((t - 0.6) / 0.2), 3);
      const shut = clamp((t - 0.8) / 0.2);
      const apart = open * (1 + 0.06 * Math.sin(t * 16));
      heat.value = t <= 0 || t >= 1 ? 0 : Math.max(open * 0.9, t >= 0.8 ? Math.pow(1 - shut, 1.6) * 1.5 : 0);
      mend.value = 1;
      molten.value = t;
      spin.rotation.y = ease(t) * Math.PI * 2;
      const on = apart > 0.002;
      for (const s of shards) {
        s.g.position.copy(s.dir).multiplyScalar(apart * 0.46 * s.k);
        s.g.quaternion.copy(q.setFromAxisAngle(s.axis, apart * 0.36 * Math.sin(t * 7 + s.k * 9)));
        for (const h of s.hidden) h.visible = on;
      }
      ember.visible = halo.visible = on;
      ember.scale.setScalar(0.35 + 0.65 * open);
      halo.material.opacity = open * 0.85;
      fire.intensity = open * 5;
    },
  };
}
