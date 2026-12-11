import * as THREE from "three";
import { clamp01, lerp, smooth } from "./ground";
import { dice, lights } from "./stadium";
import { CLIMB } from "./counts";

/**
 * From the broken wicket up through every season, over the top, and down into
 * the ground. `c` runs 0..1 over the whole of it.
 */

/** A number with a body, and the two colours that light it. */
export interface Standing {
  mesh: THREE.Mesh;
  face: THREE.MeshBasicMaterial;
  side: THREE.MeshBasicMaterial;
  height: number;
}

const TILT = (66 * Math.PI) / 180;
/** The way up: steep, and leaning back over the stands. */
const D = new THREE.Vector3(0, Math.sin(TILT), -Math.cos(TILT));
const U = new THREE.Vector3(0, Math.cos(TILT), Math.sin(TILT));
const FROM = new THREE.Vector3(-2.3, 10.4, 1.5);
const FIRST = 40;
const STEP = 24;
const BACK = 5.4;

/** 0..1 with a run-up, a steady middle and a slowing, so the years pass evenly. */
const steady = (t: number, a: number, b: number) => {
  const v = 1 / (1 - a / 2 - b / 2);
  if (t < a) return (v * t * t) / (2 * a);
  if (t < 1 - b) return v * (t - a / 2);
  return 1 - (v * (1 - t) * (1 - t)) / (2 * b);
};

export function createClimb(scene: THREE.Scene, years: Standing[], gate: [Standing, Standing], small: boolean) {
  const GATE = FIRST + years.length * STEP + 34;
  const END = GATE + 14;
  const roll = dice(2008);
  const way = (s: number, out: THREE.Vector3) => {
    out.copy(FROM).addScaledVector(D, s);
    // straight up off the stump, then it leans back
    out.z += Math.cos(TILT) * s * Math.exp(-s / 16);
    out.x *= Math.exp(-s / 22);
    return out;
  };

  // numbers stand square to the way up, so they read as you come at them
  const square = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), U, D.clone().negate()));
  const all = [...years, ...gate];
  all.forEach((y) => {
    y.mesh.quaternion.copy(square);
    scene.add(y.mesh);
  });
  let tall: boolean | null = null;
  const arrange = (portrait: boolean) => {
    if (portrait === tall) return;
    tall = portrait;
    years.forEach(({ mesh }, i) => {
      const side = i % 2 ? 1 : -1;
      way(FIRST + i * STEP, mesh.position);
      if (portrait) mesh.position.addScaledVector(U, 4.2).x += side * 1.5;
      else mesh.position.addScaledVector(U, [1.6, -1.2, -2.2, 2.4][i % 4]).x += side * 9.6;
      mesh.scale.setScalar(portrait ? 0.46 : 1);
    });
    gate.forEach(({ mesh }, i) => {
      const side = i ? 1 : -1;
      way(GATE, mesh.position);
      if (portrait) mesh.position.addScaledVector(U, side * -4.4);
      else mesh.position.x += side * 13.2;
      mesh.scale.setScalar(portrait ? 0.46 : 1);
    });
  };

  // embers hanging in the dark: nothing else says how fast you are going
  const N = small ? 700 : 1900;
  const pos = new Float32Array(N * 3);
  const seed = new Float32Array(N);
  const v = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    const a = roll() * Math.PI * 2;
    const r = 2.5 + Math.pow(roll(), 0.8) * 34;
    way(6 + roll() * (END + 60), v).addScaledVector(U, Math.sin(a) * r).x += Math.cos(a) * r;
    v.toArray(pos, i * 3);
    seed[i] = roll();
  }
  const embers = lights(
    { position: [pos, 3], aSeed: [seed, 1] },
    {},
    "attribute float aSeed;",
    /* glsl */ `
      q.x += sin(uTime * 0.2 + aSeed * 60.0) * 0.8;
      c = mix(vec3(1.0, 0.2, 0.12), vec3(1.0, 0.72, 0.36), step(0.4, aSeed));
      a = 0.25 + 0.6 * pow(0.5 + 0.5 * sin(uTime * (0.4 + aSeed) + aSeed * 70.0), 3.0);
      a *= smoothstep(2.5, 9.0, -(modelViewMatrix * vec4(q, 1.0)).z);
      size = 0.07 + pow(fract(aSeed * 31.0), 3.0) * 0.26;`,
  );
  scene.add(embers.pts);

  // the light it drags behind it on the way down
  const TAIL = 64;
  const tailAt = new Float32Array(TAIL * 3);
  const tail = lights(
    { position: [tailAt, 3], aK: [Float32Array.from({ length: TAIL }, (_, i) => i / TAIL), 1] },
    {},
    "attribute float aK;",
    "float k = 1.0 - aK; c = mix(vec3(0.9, 0.1, 0.05), vec3(1.6, 0.95, 0.42), k * k); a = k * k * 0.34; size = 0.62 * (0.25 + 0.75 * k);",
  );
  scene.add(tail.pts);

  const eye = new THREE.Vector3();
  const look = new THREE.Vector3();
  const up = new THREE.Vector3();
  const from = new THREE.Quaternion();
  const to = new THREE.Quaternion();
  const m = new THREE.Matrix4();
  const tip = new THREE.Quaternion();
  const X = new THREE.Vector3(1, 0, 0);

  return {
    start: FROM,
    /**
     * Moves the ball and the camera on from wherever the delivery left them.
     * `land` is where the pitch is on the screen, -1..1. Returns how far the
     * sky has cleared, and how long ago the ball came down.
     */
    play(c: number, time: number, ball: THREE.Object3D, camera: THREE.PerspectiveCamera, land: [number, number], mx: number, my: number) {
      const portrait = camera.aspect < 0.85;
      arrange(portrait);
      const on = c > 0;
      embers.pts.visible = on;
      tail.pts.visible = false;
      all.forEach((y) => (y.mesh.visible = false));
      if (!on) return { clear: 0, down: -1 };

      const s = END * steady(clamp01(c / CLIMB.top), 0.3, 0.14);
      way(s, ball.position);

      // in behind the ball, then up with it
      const join = smooth(c, 0, 0.1);
      eye.copy(ball.position).addScaledVector(D, -BACK).addScaledVector(U, 1.05 - my * 0.25).x += mx * 0.5;
      look.copy(eye).add(D);
      up.copy(U);
      up.x = Math.sin(s / 34) * 0.07;
      to.setFromRotationMatrix(m.lookAt(eye, look, up.normalize()));
      from.copy(camera.quaternion);
      camera.position.lerp(eye, join);
      camera.quaternion.copy(from).slerp(to, smooth(c, 0.01, 0.12));
      camera.fov = lerp(camera.fov, portrait ? 58 : 46, join);

      // over the top
      const over = smooth(c, CLIMB.top - 0.03, CLIMB.home);
      camera.quaternion.multiply(tip.setFromAxisAngle(X, (-104 * Math.PI * over) / 180));
      // a phone has words across its foot: carry the picture above them
      const wide = camera.aspect * 1000;
      if (portrait) camera.setViewOffset(wide, 1000, 0, 150 * join * (1 - smooth(c, CLIMB.top - 0.2, CLIMB.top - 0.04)), wide, 1000);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();

      // from here the ball is placed by where it is on the screen: it hangs, then drops to the pitch
      const away = smooth(c, CLIMB.top - 0.03, CLIMB.top + 0.06);
      if (away > 0) {
        const half = Math.tan((camera.fov * Math.PI) / 360);
        const far = portrait ? 74 : 52;
        const drop = (t: number) => {
          const d = 1 / lerp(1 / 6.4, 1 / far, 1 - Math.pow(1 - t, 1.7));
          return v.set(lerp(0.0, land[0], t * t) * half * camera.aspect * d, lerp(0.62, land[1], t * t * t) * half * d, -d).applyMatrix4(camera.matrixWorld);
        };
        const t = clamp01((c - CLIMB.top - 0.02) / (CLIMB.land - CLIMB.top - 0.02));
        ball.position.lerp(drop(t), away);
        if (t > 0.35) {
          tail.pts.visible = true;
          const after = Math.max(0, c - CLIMB.land) * 9;
          for (let i = 0; i < TAIL; i++) drop(Math.max(0, t - (i / TAIL) * 0.34 * (1 - after * 0.6))).toArray(tailAt, i * 3);
          tail.pts.geometry.attributes.position.needsUpdate = true;
          tail.u.uA.value = smooth(t, 0.4, 0.95) * clamp01(1 - after * 3);
        }
      }
      const down = c - CLIMB.land;
      ball.scale.setScalar(0.36 * (1 - smooth(down, 0, 0.012)));

      // each year is dark until the ball reaches it
      years.forEach((y, i) => {
        const gap = FIRST + i * STEP - s;
        y.mesh.visible = gap > -BACK - 1 && gap < 84;
        if (!y.mesh.visible) return;
        const lit = 1 - smooth(gap, 6, 30);
        const seen = 1 - smooth(gap, 34, 82);
        y.face.color.setRGB(lerp(0.2, 1.02, lit), lerp(0.1, 0.62, lit), lerp(0.06, 0.23, lit)).multiplyScalar(seen);
        y.side.color.setRGB(lerp(0.05, 0.36, lit), lerp(0.02, 0.14, lit), lerp(0.015, 0.035, lit)).multiplyScalar(seen);
      });
      gate.forEach((y) => {
        const gap = GATE - s;
        y.mesh.visible = gap > -BACK - 1 && gap < 64;
        const seen = 1 - smooth(gap, 34, 62);
        y.face.color.setRGB(1.22, 0.75, 0.28).multiplyScalar(seen);
        y.side.color.setRGB(0.5, 0.2, 0.05).multiplyScalar(seen);
      });
      embers.u.uTime.value = time;
      embers.u.uA.value = smooth(c, 0.03, 0.12) * (1 - smooth(c, CLIMB.home - 0.02, CLIMB.land));
      return { clear: smooth(c, CLIMB.top, CLIMB.top + 0.07), down };
    },
    dots: [embers.u, tail.u],
  };
}
