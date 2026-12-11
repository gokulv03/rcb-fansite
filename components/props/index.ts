import * as THREE from "three";
import type { Prop, Rooms } from "./kit";
import { daysHome, daysLabel } from "../../lib/days";
import { makeBall } from "../ball/ball";
import { makeGlobe } from "./globe";
import { makeMended } from "./mended";
import { makeSmash } from "./smash";
import { makeStorm } from "./storm";
import { makeTank } from "./tank";
import { makeCoin, makeCup, makeEighteen, makeFloodlight, makeGround, makeStumps } from "./props";

export type PropName = "mended" | "smash" | "globe" | "tank" | "storm" | "ball" | "cup" | "coin" | "stumps" | "floodlight" | "eighteen" | "ground";

/** The match ball, stamped with today's count, or with the chant when it has to last. */
function matchBall(env: Rooms, small: boolean, chant: boolean): Prop {
  const { ball } = makeBall(env.gloss, small, chant || [String(daysHome()), daysLabel()]);
  const lean = new THREE.Group();
  lean.rotation.x = 0.05;
  lean.add(ball);
  const root = new THREE.Group();
  const roll = new THREE.Group();
  roll.rotation.z = 0.3;
  const tilt = new THREE.Group();
  tilt.rotation.x = 0.5;
  tilt.add(lean);
  roll.add(tilt);
  root.add(roll);
  return { root, frame: [1.06, 1.06], pose: (t) => void (ball.rotation.y = t * Math.PI * 2) };
}

export function build(name: PropName, env: Rooms, small: boolean, chant = false): Prop {
  if (name === "ball") return matchBall(env, small, chant);
  if (name === "mended") return makeMended(env, small);
  if (name === "smash") return makeSmash(env, small);
  if (name === "globe") return makeGlobe(env, small);
  if (name === "storm") return makeStorm(env, small);
  if (name === "tank") {
    const t = makeTank(env);
    t.fill(0.72);
    return t;
  }
  if (name === "ground") return makeGround(env);
  if (name === "cup") return makeCup(env, small);
  if (name === "coin") return makeCoin(env);
  if (name === "stumps") return makeStumps(env, small);
  if (name === "floodlight") return makeFloodlight(env);
  return makeEighteen(env);
}

/** How each one sits when nobody is touching it: tilt towards you, then turn. */
export const REST: Record<PropName, [number, number]> = {
  mended: [0, 0],
  smash: [0, 0],
  globe: [0.16, 0],
  tank: [0.12, 0],
  storm: [0.2, -0.5],
  ball: [0, 0],
  ground: [0.72, 0.42],
  cup: [0.1, -0.22],
  coin: [0.08, -0.36],
  stumps: [0.16, -0.42],
  floodlight: [0.02, 0],
  eighteen: [0.1, -0.46],
};

/** A long lens far back, the way you would photograph an object. */
export function frameUp(camera: THREE.PerspectiveCamera, prop: Prop, aspect: number, room = 1) {
  const [w, h] = prop.frame;
  const half = Math.max(h, w / aspect) * room;
  camera.fov = 16;
  camera.aspect = aspect;
  camera.position.set(0, 0, half / Math.tan((8 * Math.PI) / 180));
  camera.near = 1;
  camera.far = 60;
  camera.updateProjectionMatrix();
}
