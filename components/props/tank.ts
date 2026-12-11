import * as THREE from "three";
import { clear, gold, steel, type Prop, type Rooms } from "./kit";

/** A ball of glass, filled with crimson to the level of your battery. Anything that tips it makes it slosh. */
export interface Tank extends Prop {
  /** How full, 0 to 1. */
  fill: (level: number) => void;
  /** How far the surface leans, in radians, and how choppy it is. */
  lean: (z: number, x: number, chop: number, time: number) => void;
}

export function makeTank(env: Rooms): Tank {
  const root = new THREE.Group();
  const u = { uLevel: { value: 0.18 }, uLean: { value: new THREE.Vector2() }, uChop: { value: 0 }, uTime: { value: 0 }, uEnv: { value: env.gloss } };

  /* The liquid is worked out per pixel: where the line of sight enters it, where
     it leaves, and how much crimson it passes through on the way. */
  const red = new THREE.Mesh(
    new THREE.SphereGeometry(0.925, 128, 96),
    new THREE.ShaderMaterial({
      transparent: true,
      uniforms: u,
      vertexShader: "varying vec3 vP, vO; void main() { vP = position; vO = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `varying vec3 vP, vO; uniform float uLevel, uChop, uTime; uniform vec2 uLean;
        const float R = 0.925;
        float h3(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
        float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
        float top(vec2 p) {
          float w = sin(p.x * 7.0 + uTime * 5.0) * 0.5 + sin(p.y * 6.0 - uTime * 4.1 + p.x * 3.0) * 0.5;
          return uLevel + tan(uLean.x) * p.x + tan(uLean.y) * p.y + uChop * 0.05 * w + 0.003 * sin(p.x * 9.0 + uTime) + 0.003 * sin(p.y * 11.0 - uTime * 1.3);
        }
        // what the room does to a wet surface
        vec3 lit(vec3 d) {
          vec3 c = vec3(0.02, 0.004, 0.006);
          c += vec3(1.0, 0.92, 0.84) * 3.2 * smoothstep(0.80, 0.90, dot(d, normalize(vec3(-0.35, 0.82, 0.42))));
          c += vec3(1.0, 0.55, 0.30) * 1.6 * smoothstep(0.75, 0.97, dot(d, normalize(vec3(0.95, 0.1, 0.1))));
          return c;
        }
        void main() {
          vec3 d = normalize(vP - vO), a = vP;
          float far = -2.0 * dot(a, d);                 // through to the other side of the glass
          float t = 0.0; bool under = a.y < top(a.xz);
          float enter = under ? 0.0 : -1.0, leave = far;
          // walk the chord looking for the surface
          float prev = a.y - top(a.xz);
          for (int i = 1; i <= 28; i++) {
            float s = far * float(i) / 28.0; vec3 p = a + d * s; float v = p.y - top(p.xz);
            if (prev > 0.0 && v <= 0.0 && enter < 0.0) { float k = s - far / 28.0 * (v / (v - prev)); enter = k; }
            else if (prev <= 0.0 && v > 0.0 && enter >= 0.0) { leave = s - far / 28.0 * (v / (v - prev)); break; }
            prev = v;
          }
          if (enter < 0.0) discard;
          vec3 p = a + d * enter;
          float depth = max(0.0, leave - enter);
          // light falls from above and is eaten on the way down
          vec3 m = a + d * (enter + depth * 0.45);
          float down = max(0.0, top(m.xz) - m.y);
          vec3 c = vec3(0.27, 0.002, 0.008) * exp(-down * 1.7) + vec3(0.022, 0.0, 0.002);
          c = mix(vec3(0.34, 0.010, 0.010), c, 1.0 - exp(-depth * 2.2));
          // a low lamp behind it glows through the thin side
          c += vec3(0.55, 0.016, 0.006) * pow(max(0.0, dot(normalize(m + vec3(0.0, 0.1, 0.0)), normalize(vec3(0.75, -0.45, -0.1)))), 3.0) * 0.55;
          // gold leaf hanging in it, turning over
          float swirl = uTime * 0.12 + uLean.x * 1.5;
          for (int i = 0; i < 5; i++) {
            float s = enter + depth * (float(i) + 0.5) / 5.5; vec3 q = a + d * s;
            q.xz = mat2(cos(swirl), -sin(swirl), sin(swirl), cos(swirl)) * q.xz; q.y -= uTime * 0.012;
            vec3 g = q * 15.0, id = floor(g), o = vec3(h3(id), h3(id + 7.0), h3(id + 13.0));
            if (h3(id + 21.0) < 0.74) continue;
            float r = length(fract(g) - 0.25 - o * 0.5);
            float wink = pow(0.5 + 0.5 * sin(uTime * (0.8 + o.x * 1.6) + o.y * 40.0), 4.0);
            c += vec3(1.0, 0.66, 0.26) * smoothstep(0.13, 0.03, r) * (0.18 + 1.6 * wink) * exp(-(s - enter) * 1.3);
          }
          float alpha = 1.0 - exp(-depth * 9.0) * 0.45;
          if (!under) {
            // looking down on to it: ripples, and the window above
            float e = 0.015;
            vec3 n = normalize(vec3(top(p.xz - vec2(e, 0)) - top(p.xz + vec2(e, 0)), 2.0 * e, top(p.xz - vec2(0, e)) - top(p.xz + vec2(0, e))));
            float f = 0.04 + 0.96 * pow(1.0 - max(0.0, dot(n, -d)), 5.0);
            c = mix(c * 1.15, lit(reflect(d, n)) + vec3(0.24, 0.004, 0.008), clamp(f + 0.10, 0.0, 0.85));
            // it climbs the glass a little all the way round
            c += vec3(0.9, 0.12, 0.08) * smoothstep(0.055, 0.0, R - length(p)) * 0.75;
          } else {
            c += vec3(0.9, 0.16, 0.10) * exp(-abs(a.y - top(a.xz)) * 60.0) * 0.7;   // the line at the glass
            float rim = 1.0 - abs(dot(normalize(a), d));
            c *= 1.0 - 0.7 * pow(rim, 2.5);
          }
          c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14);
          gl_FragColor = vec4(pow(c, vec3(1.0 / 2.2)), alpha);
        }`,
    })
  );
  red.renderOrder = 1;

  const back = new THREE.Mesh(new THREE.SphereGeometry(0.995, 96, 64), new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    vertexShader: "varying vec3 vN, vV; void main() { vN = normalMatrix * normal; vec4 p = modelViewMatrix * vec4(position, 1.0); vV = -p.xyz; gl_Position = projectionMatrix * p; }",
    fragmentShader: "varying vec3 vN, vV; void main() { float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(vec3(0.16, 0.03, 0.04) + vec3(0.5, 0.2, 0.16) * pow(f, 3.0), 0.16 + 0.5 * pow(f, 3.0)); }",
  }));
  const glass = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 96), clear(env, 0.02, 1.5));
  glass.renderOrder = 4;

  // a raised seam in gold round the glass: it is still a cricket ball
  const trim = gold(env, 0.18);
  const seam = new THREE.Group();
  for (const y of [-0.052, 0.052]) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(Math.sqrt(1 - y * y) * 1.004, 0.011, 16, 220), trim);
    t.rotation.x = Math.PI / 2;
    t.position.y = y;
    seam.add(t);
  }
  const N = 96;
  const stitch = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.0075, 0.058, 6, 10), trim, N);
  const o = new THREE.Object3D();
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    o.position.set(Math.sin(a) * 1.006, 0, Math.cos(a) * 1.006);
    o.rotation.set(0, a, 0);
    o.rotateZ(0.5);
    o.updateMatrix();
    stitch.setMatrixAt(i, o.matrix);
  }
  seam.add(stitch);
  seam.rotation.set(0.2, 0, 0.42);
  seam.renderOrder = 6;

  // it sits in a shallow gold cup on a black foot
  const cup = new THREE.Mesh(new THREE.LatheGeometry([[0.0, -1.16], [0.5, -1.16], [0.52, -1.14], [0.47, -1.09], [0.3, -1.055], [0.42, -0.955], [0.545, -0.865], [0.565, -0.85], [0.56, -0.83]].map(([x, y]) => new THREE.Vector2(x, y)), 140), trim);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.56, 0.07, 120), steel(env, "#17090a", 0.3));
  foot.position.y = -1.195;
  root.add(back, red, seam, glass, cup, foot);
  root.children.forEach((c) => (c.position.y += 0.11));

  const lean = (z: number, x: number, chop: number, time: number) => {
    u.uLean.value.set(z, x);
    u.uChop.value = chop;
    u.uTime.value = time;
  };
  return {
    root,
    frame: [1.08, 1.25],
    fill: (level) => void (u.uLevel.value = -0.86 + 1.66 * level),
    lean,
    // picked up, tipped one way, and left to settle
    pose(t) {
      const k = t <= 0 || t >= 1 ? 0 : Math.sin(Math.min(1, t * 8) * 1.57) * Math.exp(-t * 3.6);
      lean(Math.sin(t * 25) * 0.42 * k, Math.cos(t * 21) * 0.2 * k, k * 0.8, t * 6.2832);
    },
  };
}
