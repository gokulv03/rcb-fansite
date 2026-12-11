import * as THREE from "three";
import { studio } from "../ball/ball";
import { build, REST, type PropName } from "./index";
import { lamps, showroom as metalRoom, type Prop, type Rooms } from "./kit";
import type { Storm } from "./storm";
import type { Tank } from "./tank";
import { clockFace, LAMPS, type Floodlight } from "./props";

/** A row of objects under one light. `pos` slides along the row; one is centre stage at a time. */
interface Piece {
  name: PropName;
  prop: Prop;
  hold: THREE.Group;
  /** Each has a scene to itself. Lights belong to a scene, and every time one came or went
   *  in a shared scene, every shader in it had to be built again. */
  scene: THREE.Scene;
  /** Not drawn yet, so its pictures are not on the graphics card yet either. */
  fresh: boolean;
  began: number;
  /** Which way up the coin is, and which way up it will land. */
  side: number;
  next: number;
  yaw: number;
  pitch: number;
  vy: number;
  /** The liquid: how far it leans, how fast that is changing, and how choppy it is. */
  slosh: number;
  surge: number;
  chop: number;
}

const SECONDS: Partial<Record<PropName, number>> = { mended: 4.4, smash: 3, globe: 6, tank: 0.5, storm: 6.5, ball: 3.4, cup: 3, coin: 1.6, stumps: 3.6, floodlight: 2.6, eighteen: 3 };
/** How large each one is allowed to stand, so they read as a set. */
const SCALE: Partial<Record<PropName, number>> = { mended: 0.94, smash: 1.2, globe: 0.9, tank: 0.97, storm: 0.98, ball: 1, cup: 1.02, coin: 0.98, stumps: 1.06, floodlight: 1.18, eighteen: 1.02 };
/** These were timed by hand; the others just spin and slow down. */
const AS_FILMED: PropName[] = ["stumps", "mended", "smash", "globe", "storm"];
const settle = (t: number) => 1 - Math.pow(1 - t, 2.6);

export function createShowroom(canvas: HTMLCanvasElement, names: PropName[], small: boolean) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // asking for errors makes the browser wait for every shader; `npm run widget:shoot` still asks
  renderer.debug.checkShaderErrors = false;
  renderer.autoClear = false;
  const camera = new THREE.PerspectiveCamera(16, 1, 1, 80);
  const env: Rooms = { metal: metalRoom(renderer), gloss: studio(renderer) };
  const pieces: (Piece | undefined)[] = [];
  const coming = new Set<number>();
  let gap = 3;
  let tall = false;
  let minute = "";
  let full = 0.72;
  let raining = false;

  const now = () => {
    const d = new Date();
    return `${d.getHours()}`.padStart(2, "0") + ":" + `${d.getMinutes()}`.padStart(2, "0");
  };

  /** Make one, with its shaders compiled off the main path before it is shown. */
  async function add(i: number) {
    if (pieces[i] || coming.has(i)) return;
    coming.add(i);
    const name = names[i];
    const prop = build(name, env, small);
    const hold = new THREE.Group();
    hold.add(prop.root);
    const scene = new THREE.Scene();
    lamps(scene);
    scene.add(hold);
    const piece: Piece = { name, prop, hold, scene, fresh: true, began: 0, side: 0, next: 0, yaw: 0, pitch: 0, vy: 0, slosh: 0, surge: 0, chop: 0 };
    if (name === "floodlight") (prop as Floodlight).light(clockFace((minute = now())));
    await renderer.compileAsync(scene, camera);
    pieces[i] = piece;
  }

  function resize(w: number, h: number, dpr: number, quality = 1) {
    renderer.setPixelRatio(Math.min(dpr, small ? 2 : 1.75) * quality);
    renderer.setSize(w, h, false);
    const aspect = w / h;
    tall = aspect < 0.9;
    const half = tall ? Math.max(2.2, 1.24 / aspect) : 1.72;
    camera.aspect = aspect;
    camera.position.set(0, 0, half / Math.tan((8 * Math.PI) / 180));
    // on a phone the words sit below, so the object moves up
    camera.setViewOffset(w, h, 0, h * (tall ? 0.175 : 0.03), w, h);
    camera.updateProjectionMatrix();
    gap = half * aspect * (tall ? 1.6 : 1.14);
  }

  function pose(p: Piece, t: number, time: number) {
    const secs = SECONDS[p.name]!;
    const u = p.began ? (time - p.began) / secs : 1;
    if (u >= 1 && p.began) {
      p.began = 0;
      p.side = p.next;
    }
    let lift = 0;
    if (p.name === "coin") {
      const f = Math.min(1, u / 0.84);
      p.prop.pose(p.began ? p.side + (6 + p.next - p.side) * f : p.side);
      lift = p.began ? (f < 1 ? 4 * f * (1 - f) * 1.05 : 0.22 * ((u - 0.84) / 0.16) * (1 - (u - 0.84) / 0.16)) : 0;
    } else if (p.name === "floodlight") {
      const s = p.began ? time - p.began : 9;
      const face = clockFace(now());
      // the lamps only need touching when the minute changes, or the power does
      if (p.began || minute !== now()) {
        minute = p.began ? "" : now();
        (p.prop as Floodlight).light((c, r) => {
          if (s >= 2.2) return face(c, r);
          const k = s - 0.35 - Math.floor(c / 5) * 0.17 - (r % 3) * 0.02;
          if (s < 0.35 || k < 0 || (k > 0.06 && k < 0.12)) return 0;
          return s < 1.75 + (LAMPS.cols - c) * 0.016 ? 1 : face(c, r);
        });
      }
    } else if (p.name === "tank") {
      // a weight on a spring, pushed by however you turn the glass
      p.surge += -p.slosh * 0.03 - p.surge * 0.022 + p.vy * 0.16;
      p.slosh = Math.max(-0.5, Math.min(0.5, p.slosh + p.surge));
      p.chop = Math.min(1, p.chop * 0.985 + Math.abs(p.surge) * 0.25);
      (p.prop as Tank).fill(full);
      (p.prop as Tank).lean(p.slosh, p.surge * 2.4, p.chop, t);
    } else {
      if (p.name === "storm") (p.prop as Storm).rain(raining ? 1 : 0);
      p.prop.pose(p.began ? (AS_FILMED.includes(p.name) ? u : settle(u)) % 1 : 0);
      p.prop.live?.(time);
    }
    const [rx, ry] = REST[p.name];
    p.prop.root.rotation.set(rx + p.pitch + Math.sin(t * 0.7) * 0.015, ry + p.yaw + Math.sin(t * 0.5) * 0.05, 0);
    return lift;
  }

  function render(pos: number, time: number, enter: number) {
    const order: [number, Piece][] = [];
    pieces.forEach((p, i) => {
      if (!p) return;
      const d = i - pos;
      const far = Math.abs(d);
      p.hold.visible = far < (tall ? 0.98 : 1.45);
      if (p.fresh) {
        // once through in a corner, before it is needed; the clear below wipes it
        p.fresh = false;
        p.hold.visible = true;
        renderer.setScissorTest(true);
        renderer.setScissor(0, 0, 1, 1);
        renderer.render(p.scene, camera);
        renderer.setScissorTest(false);
        p.hold.visible = far < (tall ? 0.98 : 1.45);
      }
      if (!p.hold.visible) return;
      order.push([far, p]);
      p.yaw += p.vy;
      p.vy *= 0.94;
      p.yaw += (Math.round(p.yaw / (Math.PI * 2)) * Math.PI * 2 - p.yaw) * 0.018;
      p.pitch *= 0.95;
      const lift = pose(p, time + i * 2, time);
      const k = Math.min(1, far);
      const e = k * k * (3 - 2 * k);
      p.hold.position.set(d * gap, (tall ? 0 : e * 0.35) + lift + Math.sin(time * 0.9 + i) * 0.018 - (1 - enter) * 0.5, -e * 4);
      p.hold.scale.setScalar((tall ? Math.min(0.96, SCALE[p.name]!) : SCALE[p.name]!) * (1 - 0.3 * e) * (0.82 + 0.18 * enter));
      p.hold.rotation.y = d * -0.5;
    });
    renderer.clear();
    for (const [, p] of order.sort((a, b) => b[0] - a[0])) {
      renderer.clearDepth();
      renderer.render(p.scene, camera);
    }
  }

  return {
    add,
    has: (i: number) => !!pieces[i],
    resize,
    render,
    /** Returns false if it is already busy. */
    play(i: number, time: number) {
      const p = pieces[i];
      if (!p || p.began) return false;
      p.next = p.name === "coin" ? (Math.random() < 0.5 ? 0 : 0.5) : 0;
      p.began = time;
      if (p.name === "tank") p.surge += (Math.random() < 0.5 ? -1 : 1) * 0.075;
      return true;
    },
    turn(i: number, dx: number, dy: number) {
      const p = pieces[i];
      if (!p) return;
      p.vy = dx * 0.008;
      p.pitch = Math.max(-0.5, Math.min(0.5, p.pitch + dy * 0.004));
    },
    /** What the two that know about the world should show. */
    battery: (level: number) => void (full = level),
    weather: (rain: boolean) => void (raining = rain),
    side: (i: number) => (pieces[i]?.next ? "Bowl first." : "Bat first."),
    dispose() {
      for (const p of pieces) p?.scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        for (const mat of [m.material].flat()) (mat as THREE.Material | undefined)?.dispose?.();
      });
      env.metal.dispose();
      env.gloss.dispose();
      renderer.dispose();
    },
  };
}
