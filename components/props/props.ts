import * as THREE from "three";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { makeBall } from "../ball/ball";
import { clayTexture, smooth, wicketParts } from "../ball/ground";
import { glow, gold, lacquer, steel, struck, type, type Prop, type Rooms } from "./kit";
import EIGHTEEN from "./eighteen.json";

const TAU = Math.PI * 2;
const v2 = (pts: number[][]) => pts.map(([x, y]) => new THREE.Vector2(x, y));

/** Pass a rough profile through a curve, so turned metal has no facets. */
function turned(pts: number[][], steps = 140, around = 160) {
  const c = new THREE.SplineCurve(v2(pts));
  return new THREE.LatheGeometry(c.getPoints(steps).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)), around);
}

/** The cup: our own design, with a match ball sitting where the lid would be. */
export function makeCup(env: Rooms, small: boolean): Prop {
  const root = new THREE.Group();
  const cup = new THREE.Group();
  root.add(cup);
  const bright = gold(env, 0.14);
  const satin = gold(env, 0.34);

  // bowl, with flutes that swell and fade into the lip
  const bowl = turned([[0.1, -0.2], [0.15, -0.17], [0.27, -0.08], [0.4, 0.07], [0.465, 0.27], [0.47, 0.47], [0.5, 0.6], [0.545, 0.66], [0.55, 0.685], [0.53, 0.69], [0.48, 0.6], [0.44, 0.42]], 150, small ? 200 : 288);
  const p = bowl.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const r = Math.hypot(x, z);
    if (r < 1e-4) continue;
    const a = Math.atan2(z, x);
    const reach = smooth(y, -0.17, 0.0) * (1 - smooth(y, 0.22, 0.4));
    const k = 1 + reach * 0.05 * (Math.pow(Math.abs(Math.cos(a * 12)), 0.7) - 0.6);
    p.setXYZ(i, x * k, y, z * k);
  }
  bowl.computeVertexNormals();
  const bowlMesh = new THREE.Mesh(bowl, bright);
  bright.side = THREE.DoubleSide;
  cup.add(bowlMesh);
  const ring = (r: number, y: number, t: number, m: THREE.Material = bright) => {
    const o = new THREE.Mesh(new THREE.TorusGeometry(r, t, 20, 140), m);
    o.rotation.x = Math.PI / 2;
    o.position.y = y;
    cup.add(o);
  };
  ring(0.474, 0.4, 0.012);
  ring(0.478, 0.45, 0.007, satin);
  ring(0.545, 0.675, 0.018);

  // stem and foot
  cup.add(new THREE.Mesh(turned([[0.3, -0.745], [0.31, -0.73], [0.3, -0.7], [0.22, -0.68], [0.11, -0.63], [0.06, -0.56], [0.05, -0.49], [0.07, -0.435], [0.125, -0.4], [0.125, -0.37], [0.075, -0.335], [0.055, -0.3], [0.07, -0.24], [0.11, -0.19]]), bright));
  ring(0.128, -0.385, 0.014, satin);

  // handles: a leaf-thin sweep from lip to shoulder
  for (const side of [-1, 1]) {
    const c = new THREE.CatmullRomCurve3(
      [[0.5, 0.58], [0.64, 0.66], [0.8, 0.6], [0.84, 0.42], [0.74, 0.22], [0.56, 0.1], [0.43, 0.03], [0.4, 0.07]].map(([x, y]) => new THREE.Vector3(x * side, y, 0))
    );
    const tube = new THREE.TubeGeometry(c, 160, 0.03, 18);
    const q = tube.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < q.count; i++) {
      const t = Math.floor(i / 19) / 160;
      const mid = c.getPointAt(Math.min(1, t));
      const k = 0.55 + 0.75 * Math.sin(Math.PI * Math.min(1, t * 1.05)) ** 1.5;
      q.setXYZ(i, mid.x + (q.getX(i) - mid.x) * k, mid.y + (q.getY(i) - mid.y) * k, (q.getZ(i) - mid.z) * k * 1.5);
    }
    tube.computeVertexNormals();
    cup.add(new THREE.Mesh(tube, bright));
    const curl = new THREE.Mesh(new THREE.SphereGeometry(0.043, 32, 24), bright);
    curl.position.set(0.5 * side, 0.575, 0);
    cup.add(curl);
  }

  // plinth, with a plate for each year
  const wood = lacquer(env, "#2b0308");
  const plinth = new THREE.Mesh(
    new THREE.LatheGeometry(v2([[0, -1.12], [0.43, -1.12], [0.44, -1.105], [0.44, -1.07], [0.43, -1.055], [0.385, -1.045], [0.375, -1.03], [0.365, -0.775], [0.36, -0.757], [0.34, -0.745], [0, -0.745]]), 160),
    wood
  );
  cup.add(plinth);
  ring(0.368, -0.782, 0.008);
  ring(0.384, -1.04, 0.009);
  const plate = struck(env, 1024, 384, (g) => {
    g.lineWidth = 10;
    g.strokeRect(22, 22, 980, 340);
    type(g, "2025", 292, 256, 190, 600);
    type(g, "2026", 732, 256, 190, 600);
    g.fillRect(508, 110, 8, 164);
  }, null);
  for (const back of [0, Math.PI]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.374, 0.378, 0.185, 64, 1, true, back - 0.66, 1.32), plate);
    band.position.y = -0.912;
    cup.add(band);
  }

  // the ball that won it
  const { ball } = makeBall(env.gloss, small, false);
  ball.scale.setScalar(0.425);
  ball.position.y = 0.79;
  ball.rotation.set(0.5, 0.3, 0.42);
  cup.add(ball);
  return { root, frame: [1.02, 1.32], pose: (t) => void (cup.rotation.y = t * TAU) };
}

/** The toss: bat on one side, bowl on the other. */
export function makeCoin(env: Rooms): Prop {
  const root = new THREE.Group();
  const coin = new THREE.Group();
  root.add(coin);
  const N = 1400;
  const face = (word: string, emblem: (g: CanvasRenderingContext2D) => void) =>
    struck(env, N, N, (g) => {
      const c = N / 2;
      g.lineWidth = 16;
      g.beginPath();
      g.arc(c, c, 560, 0, TAU);
      g.stroke();
      for (let i = 0; i < 72; i++) {
        g.beginPath();
        g.arc(c + Math.cos((i / 72) * TAU) * 612, c + Math.sin((i / 72) * TAU) * 612, 13, 0, TAU);
        g.fill();
      }
      type(g, word, c, 1000, word.length > 3 ? 318 : 372, 700, -4);
      type(g, "FIRST", c, 1128, 84, 600, 30);
      g.save();
      g.translate(c, 440);
      emblem(g);
      g.restore();
    }, "#5e0514", 6);
  const bat = face("BAT", (g) => {
    for (const s of [-1, 1]) {
      g.save();
      g.rotate(s * 0.86);
      if (s > 0) {
        // the nearer bat cuts a clear line through the one behind
        g.fillStyle = "#000";
        g.fillRect(-62, -240, 124, 480);
        g.fillStyle = "#fff";
      }
      g.beginPath();
      g.roundRect(-17, -238, 34, 170, 15);
      g.fill();
      g.beginPath();
      g.moveTo(-17, -84);
      g.quadraticCurveTo(-48, -66, -48, -40);
      g.lineTo(-48, 205);
      g.quadraticCurveTo(-44, 236, 0, 238);
      g.quadraticCurveTo(44, 236, 48, 205);
      g.lineTo(48, -40);
      g.quadraticCurveTo(48, -66, 17, -84);
      g.fill();
      g.fillStyle = "#000";
      for (let i = 0; i < 5; i++) g.fillRect(-18, -214 + i * 25, 36, 6);
      g.fillRect(-2.5, -30, 5, 236);
      g.restore();
    }
  });
  const bowl = face("BOWL", (g) => {
    g.beginPath();
    g.arc(0, 0, 208, 0, TAU);
    g.fill();
    g.rotate(-0.5);
    g.strokeStyle = "#000";
    g.lineWidth = 9;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.ellipse(s * 250, 0, 222, 330, 0, 0, TAU);
      g.save();
      g.clip();
      g.restore();
    }
    g.beginPath();
    g.arc(0, 0, 208, 0, TAU);
    g.clip();
    for (const x of [-16, 16]) {
      g.beginPath();
      g.moveTo(x, -215);
      g.quadraticCurveTo(x + 46, 0, x, 215);
      g.stroke();
    }
    g.lineWidth = 8;
    for (let i = -8; i <= 8; i++) {
      const y = i * 24;
      const bend = 23 * (1 - (y / 215) ** 2);
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(bend + s * 32, y);
        g.lineTo(bend + s * 62, y - 14);
        g.stroke();
      }
    }
  });

  // reeded edge and a rolled rim, then the two struck faces set just inside it
  const rim = gold(env, 0.2);
  const T = 0.075;
  const body = new THREE.LatheGeometry(v2([[0.86, -T + 0.04], [0.9, -T + 0.022], [0.925, -T + 0.004], [0.945, -T - 0.002], [0.97, -T + 0.006], [0.985, -T + 0.022], [0.987, -T + 0.03], [0.987, T - 0.03], [0.985, T - 0.022], [0.97, T - 0.006], [0.945, T + 0.002], [0.925, T - 0.004], [0.9, T - 0.022], [0.86, T - 0.04]]), 1440);
  const p = body.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const r = Math.hypot(p.getX(i), p.getZ(i));
    if (r < 0.9865 || Math.abs(p.getY(i)) > T - 0.025) continue;
    const k = 1 - 0.011 * (0.5 + 0.5 * Math.sign(Math.sin((Math.floor(i / 14) / 1440) * TAU * 180)));
    p.setX(i, p.getX(i) * k);
    p.setZ(i, p.getZ(i) * k);
  }
  const edge = new THREE.Mesh(toCreasedNormals(body, 0.6), rim);
  edge.rotation.x = Math.PI / 2;
  coin.add(edge);
  const disc = new THREE.CircleGeometry(0.91, 160);
  const a = new THREE.Mesh(disc, bat);
  a.position.z = T - 0.026;
  const b = new THREE.Mesh(disc, bowl);
  b.rotation.x = Math.PI;
  b.position.z = -T + 0.026;
  coin.add(a, b);
  return { root, frame: [1.08, 1.08], pose: (t) => void (coin.rotation.x = t * TAU) };
}

/** Three stumps on a cut of the pitch. Bowled, they light up and the bails go. */
export function makeStumps(env: Rooms, small: boolean): Prop {
  const root = new THREE.Group();
  const set = new THREE.Group();
  set.scale.setScalar(0.215);
  set.position.y = -0.84;
  root.add(set);
  const { wood, glowMap, stumpGeo, bailGeo } = wicketParts();
  const stumps: { pivot: THREE.Group; mat: THREE.MeshPhysicalMaterial; light: THREE.Sprite }[] = [];
  [-1.14, 0, 1.14].forEach((x) => {
    const mat = new THREE.MeshPhysicalMaterial({ map: wood, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.2, emissive: "#ff0803", emissiveMap: glowMap, emissiveIntensity: 0, envMap: env.gloss });
    const pivot = new THREE.Group();
    pivot.position.x = x;
    const m = new THREE.Mesh(stumpGeo, mat);
    m.scale.set(1.35, 1, 1.35);
    m.castShadow = m.receiveShadow = true;
    const light = glow("#ff2410", 4.2);
    light.position.set(0, 6.2, 0.3);
    pivot.add(m, light);
    set.add(pivot);
    stumps.push({ pivot, mat, light });
  });
  const bails = [-0.57, 0.57].map((x) => {
    const mat = new THREE.MeshPhysicalMaterial({ color: "#c59a5f", roughness: 0.4, clearcoat: 0.6, emissive: "#ff0803", emissiveIntensity: 0, envMap: env.gloss });
    const g = new THREE.Group();
    const m = new THREE.Mesh(bailGeo, mat);
    m.scale.set(1.16, 1.5, 1.5);
    m.castShadow = true;
    const light = glow("#ff2410", 3);
    g.add(m, light);
    set.add(g);
    return { g, mat, light, x };
  });

  // a slab lifted straight out of the square
  const slab = new THREE.Group();
  const clay = clayTexture();
  clay.repeat.set(0.9, 0.22);
  clay.wrapS = clay.wrapT = THREE.RepeatWrapping;
  const top = new THREE.MeshStandardMaterial({ map: clay, roughness: 0.95, envMap: env.gloss, envMapIntensity: 0.5 });
  const soil = new THREE.MeshStandardMaterial({ color: "#2a170d", roughness: 1, envMap: env.gloss, envMapIntensity: 0.35 });
  const block = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.9, 4.4), [soil, soil, top, soil, soil, soil]);
  block.position.y = -0.45;
  block.receiveShadow = true;
  const tray = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.3, 4.6), gold(env, 0.28));
  tray.position.y = -1.02;
  const line = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 0.22), new THREE.MeshStandardMaterial({ color: "#e9e4da", roughness: 0.9, transparent: true, opacity: 0.88 }));
  line.rotation.x = -Math.PI / 2;
  line.position.set(0, 0.012, 0);
  line.receiveShadow = true;
  slab.add(block, tray, line);
  set.add(slab);

  const { ball } = makeBall(env.gloss, true, false);
  ball.scale.setScalar(small ? 0.46 : 0.46);
  set.add(ball);

  const sun = new THREE.SpotLight("#ffe9cf", 34, 0, 0.5, 0.6, 1.6);
  sun.position.set(5, 15, 9);
  sun.target.position.set(0, 2, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.radius = 5;
  set.add(sun, sun.target);
  const flash = new THREE.PointLight("#ff2a12", 0, 14, 1.6);
  flash.position.set(0, 6, 2);
  set.add(flash);

  const HIT = 0.2;
  const pose = (t: number) => {
    const after = Math.max(0, t - HIT);
    const back = smooth(t, 0.74, 0.97); // and everything is put back as it was
    const lit = t <= HIT || t >= 1 ? 0 : (1 - back) * (0.82 + 0.18 * Math.sin(t * 90)) * smooth(t, HIT, HIT + 0.012);
    const kick = (1 - Math.exp(-after * 26)) * (1 - back);
    stumps.forEach((s, i) => {
      s.pivot.rotation.set(-kick * [0.1, 0.34, 0.16][i], 0, kick * [0.1, -0.03, -0.14][i]);
      s.mat.emissiveIntensity = lit * 3;
      s.mat.color.setScalar(1 - 0.86 * lit); // the room dims as they come on
      s.light.material.opacity = lit * 0.75;
      s.light.visible = lit > 0.001;
    });
    flash.intensity = lit * 14;
    bails.forEach((b, i) => {
      const s = after * 3.3;
      const way = i ? 1 : -1;
      const fly = 1 - back;
      const y = Math.max(0.15, 7.2 + (s * 5.2 - s * s * 4.8 + i * s * 0.5));
      b.g.position.set(b.x + way * s * 1.35 * fly, 7.2 + (y - 7.2) * fly, 0.02 - s * 0.7 * fly);
      b.g.rotation.set(s * 7 * fly, s * 3 * way * fly, s * 11 * way * fly);
      b.mat.emissiveIntensity = lit * 2.6;
      b.mat.color.set("#c59a5f").multiplyScalar(1 - 0.8 * lit);
      b.light.material.opacity = lit * 0.8;
      b.light.visible = lit > 0.001;
    });
    // in from over the bowler's shoulder, off the seam, into the top of middle
    const u = Math.min(1, t / HIT);
    const done = after * 9;
    ball.visible = t > 0.012 && after < 0.1;
    if (u < 1) ball.position.set(2.6 - 2.45 * u, 7.4 - 5.4 * Math.sin(u * 1.1) + 3.6 * u * u, 13 * (1 - u) + 0.5);
    else ball.position.set(0.15 + done * 1.4, 6.2 + done * 1.1 - done * done * 1.2, 0.5 + done * 1.6);
    ball.rotation.set(t * 60, 0.5, 0.2);
    const fade = 1 - smooth(after, 0.05, 0.1);
    ball.scale.setScalar(0.46 * Math.max(0.001, fade) * smooth(t, 0.01, 0.05));
  };
  pose(0);
  return { root, frame: [1.0, 1.26], pose };
}

/** A pole of floodlights. Every lamp can be lit on its own, so it can tell the time. */
export const LAMPS = { cols: 25, rows: 9 };
export interface Floodlight extends Prop {
  light: (on: (col: number, row: number) => number) => void;
  lamp: (col: number, row: number) => THREE.Vector3;
}

export function makeFloodlight(env: Rooms): Floodlight {
  const root = new THREE.Group();
  const rig = new THREE.Group();
  root.add(rig);
  const { cols, rows } = LAMPS;
  const step = 0.086;
  const W = cols * step;
  const H = rows * step;
  const dark = steel(env, "#3a3637", 0.42);
  const black = steel(env, "#141314", 0.6);
  const bar = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material = dark, rz = 0) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z);
    o.rotation.z = rz;
    rig.add(o);
  };
  bar(W + 0.07, H + 0.07, 0.03, 0, 0, -0.07, black);
  for (const s of [-1, 1]) {
    bar(W + 0.13, 0.03, 0.15, 0, s * (H / 2 + 0.045), -0.02);
    bar(0.03, H + 0.12, 0.15, s * (W / 2 + 0.05), 0, -0.02);
    bar(0.06, 1.05, 0.06, s * 0.13, -H / 2 - 0.56, -0.12);
    bar(0.05, H + 0.1, 0.05, s * 0.6, 0, -0.14);
  }
  for (let i = 0; i < 4; i++) {
    bar(0.022, 0.36, 0.022, 0, -H / 2 - 0.2 - i * 0.24, -0.12, dark, i % 2 ? 0.82 : -0.82);
    bar(0.3, 0.02, 0.03, 0, -H / 2 - 0.08 - i * 0.24, -0.12);
  }
  bar(1.5, 0.035, 0.22, 0, -H / 2 - 0.085, 0.02); // the catwalk
  bar(0.46, 0.05, 0.3, 0, -H / 2 - 1.1, -0.12, gold(env, 0.28));

  // each lamp: a spun reflector in a hood, with a bulb at the back
  const r = step * 0.46;
  const n = cols * rows;
  const at = (c: number, w: number) => new THREE.Vector3((c - (cols - 1) / 2) * step, ((rows - 1) / 2 - w) * step, 0);
  const hood = new THREE.InstancedMesh(new THREE.LatheGeometry(v2([[r * 0.5, -0.045], [r * 0.86, -0.012], [r * 0.96, 0.012], [r * 1.02, 0.014], [r * 1.02, -0.05]]), 28), steel(env, "#b9b4ac", 0.22), n);
  (hood.material as THREE.Material).side = THREE.DoubleSide;
  const glass = new THREE.InstancedMesh(new THREE.CircleGeometry(r * 0.93, 28), new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0.94 }), n);
  const halo = new THREE.InstancedMesh(new THREE.PlaneGeometry(step * 4.4, step * 4.4), glow("#ffffff", 1).material.map ? new THREE.MeshBasicMaterial({ map: glow("#ffffff", 1).material.map, color: "#ffc98a", transparent: true, depthWrite: false, toneMapped: false, opacity: 0.2 }) : undefined, n);
  const m = new THREE.Matrix4();
  const turn = new THREE.Matrix4().makeRotationX(Math.PI / 2);
  for (let w = 0, i = 0; w < rows; w++)
    for (let c = 0; c < cols; c++, i++) {
      const p = at(c, w);
      hood.setMatrixAt(i, m.copy(turn).setPosition(p.x, p.y, -0.002));
      glass.setMatrixAt(i, m.identity().setPosition(p.x, p.y, 0.004));
      halo.setMatrixAt(i, m.identity().setPosition(p.x, p.y, 0.05));
    }
  halo.renderOrder = 2;
  halo.name = "halo";
  rig.add(hood, glass, halo);
  const off = new THREE.Color("#15110e");
  const hot = new THREE.Color("#fff3dd");
  const col = new THREE.Color();
  const light = (on: (c: number, w: number) => number) => {
    for (let w = 0, i = 0; w < rows; w++)
      for (let c = 0; c < cols; c++, i++) {
        const k = on(c, w);
        glass.setColorAt(i, col.copy(off).lerp(hot, k));
        const p = at(c, w);
        halo.setMatrixAt(i, m.makeScale(k || 0.0001, k || 0.0001, 1).setPosition(p.x, p.y, 0.05));
      }
    glass.instanceColor!.needsUpdate = true;
    halo.instanceMatrix.needsUpdate = true;
  };
  rig.position.y = 0.42;
  rig.rotation.set(-0.06, -0.34, 0);
  light(() => 0);
  const lamp = (c: number, w: number) => {
    root.updateWorldMatrix(true, true);
    return at(c, w).setZ(0.004).applyMatrix4(rig.matrixWorld);
  };
  return { root, frame: [1.26, 1.1], pose: (t) => void (rig.rotation.y = -0.34 + Math.sin(t * TAU) * 0.4), light, lamp };
}

// 4 by 7 figures for the lamp board
const FIGURES: Record<string, string> = {
  "0": "0110100110011001100110010110", "1": "0010011000100010001000100111", "2": "0110100100010010010010001111", "3": "1110000100010110000100011110",
  "4": "0001001101011001111100010001", "5": "1111100011100001000110010110", "6": "0110100010001110100110010110", "7": "1111000100010010001001000100",
  "8": "0110100110010110100110010110", "9": "0110100110010111000100010110",
};

const COLUMNS = [1, 6, 15, 20];

/** Which lamps spell the time: "19:30" on a board 25 wide and 9 high. */
export function clockFace(time: string) {
  const [h, mm] = time.split(":");
  const text = h.padStart(2, " ") + mm;
  return (c: number, w: number) => {
    const y = w - 1;
    if (y < 0 || y > 6) return 0;
    if (c === 12) return y === 2 || y === 4 ? 1 : 0;
    const i = COLUMNS.findIndex((x) => c >= x && c < x + 4);
    const f = i < 0 ? undefined : FIGURES[text[i]];
    return f ? Number(f[y * 4 + c - COLUMNS[i]]) : 0;
  };
}

/** The number that stays. */
export function makeEighteen(env: Rooms): Prop {
  const root = new THREE.Group();
  const path = new THREE.ShapePath();
  for (const o of EIGHTEEN as number[][]) {
    path.moveTo(o[0], o[1]);
    for (let i = 2; i < o.length; i += 2) path.lineTo(o[i], o[i + 1]);
    path.lineTo(o[0], o[1]);
  }
  const shapes = path.toShapes();
  const slab = (depth: number, bevel: number, offset: number) => {
    const g = new THREE.ExtrudeGeometry(shapes, { depth, bevelThickness: bevel, bevelSize: bevel, bevelOffset: offset, bevelSegments: 8, curveSegments: 1 });
    g.translate(0, 0, -depth / 2);
    // flat faces stay dead flat; only the bevel and the sides are rounded
    const lids = g.groups.filter((x) => x.materialIndex === 0);
    const out = toCreasedNormals(g, 0.7);
    const pos = out.attributes.position as THREE.BufferAttribute;
    const nor = out.attributes.normal as THREE.BufferAttribute;
    for (const l of lids) for (let i = l.start; i < l.start + l.count; i++) nor.setXYZ(i, 0, 0, Math.sign(pos.getZ(i)));
    return out;
  };
  const body = slab(0.17, 0.018, -0.006);
  const inlay = slab(0.214, 0.006, -0.036);
  body.computeBoundingBox();
  const box = body.boundingBox!;
  const mid = box.getCenter(new THREE.Vector3());
  const spin = new THREE.Group();
  const set = new THREE.Group();
  for (const [g, m] of [[body, gold(env, 0.17)], [inlay, lacquer(env, "#9c0a1c")]] as const) {
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(-mid.x, -mid.y, 0);
    set.add(mesh);
  }
  set.scale.setScalar(1.9 / (box.max.y - box.min.y));
  spin.add(set);
  root.add(spin);
  return { root, frame: [1.1, 1.08], pose: (t) => void (spin.rotation.y = t * TAU) };
}

/**
 * The ground as an object: the rope at Bengaluru, drawn up into a wall of
 * lacquer, with the square in the middle and the light towers round it.
 */
export function makeGround(env: Rooms): Prop {
  const root = new THREE.Group();
  const N = 220;
  // a slightly lopsided oval, shorter straight than square, as the real one is
  const edge = (k: number) =>
    Array.from({ length: N }, (_, i) => {
      const a = (i / N) * TAU;
      const r = 1 + 0.045 * Math.cos(2 * a) + 0.028 * Math.cos(3 * a + 0.6) - 0.012 * Math.cos(4 * a);
      return new THREE.Vector2(Math.cos(a) * r * 1.02 * k, Math.sin(a) * r * 0.9 * k);
    });
  const wall = (out: number, inn: number, depth: number, m: THREE.Material, y = 0) => {
    const s = new THREE.Shape(edge(out));
    s.holes.push(new THREE.Path(edge(inn)));
    const g = toCreasedNormals(new THREE.ExtrudeGeometry(s, { depth, bevelThickness: 0.014, bevelSize: 0.014, bevelSegments: 6 }), 0.7);
    const o = new THREE.Mesh(g, m);
    o.rotation.x = -Math.PI / 2;
    o.position.y = y;
    root.add(o);
  };
  wall(1.1, 0.965, 0.34, lacquer(env, "#8f0b1c"));
  const soft = new THREE.MeshStandardMaterial({ color: "#a5641a", metalness: 1, roughness: 0.5, envMap: env.gloss, envMapIntensity: 0.9 });
  wall(1.045, 1.018, 0.35, soft);
  wall(0.5, 0.486, 0.02, soft, 0.02);
  const turf = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(edge(0.98))), lacquer(env, "#22040a"));
  turf.rotation.x = -Math.PI / 2;
  turf.position.y = 0.02;
  root.add(turf);
  const pitch = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.42), soft);
  pitch.position.y = 0.05;
  root.add(pitch);
  return { root, frame: [1.34, 1.04], pose: (t) => void (root.rotation.y = t * TAU) };
}
