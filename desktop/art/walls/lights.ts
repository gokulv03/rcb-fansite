import type { Wall } from "./lib";

/** a times b, both column by column. */
const mul = (a: number[], b: number[]) => {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
};

function crowd() {
  let seed = 18;
  const R = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const gauss = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(6.2831853 * R());
  const data: number[] = [];
  const put = (x: number, y: number, z: number, size: number, r: number, g: number, b: number) => data.push(x, y, z, size, r, g, b);
  const grid = Array.from({ length: 4096 }, R);
  const lump = (x: number, y: number) => {
    const i = Math.floor(x);
    const j = Math.floor(y);
    const s = (t: number) => t * t * (3 - 2 * t);
    const u = s(x - i);
    const v = s(y - j);
    const n = (a: number, b: number) => grid[(a & 63) + (b & 63) * 64];
    return (n(i, j) * (1 - u) + n(i + 1, j) * u) * (1 - v) + (n(i, j + 1) * (1 - u) + n(i + 1, j + 1) * u) * v;
  };
  const noise = (x: number, y: number) => lump(x, y) * 0.5 + lump(x * 2.1 + 9, y * 2.1) * 0.3 + lump(x * 4.3, y * 4.3 + 5) * 0.2;
  // 1 on the crest of an arm, 0 in the gap between
  const arm = (rad: number, th: number) => Math.pow(0.5 + 0.5 * Math.cos((th - Math.log(rad) / 0.36) * 2), 2.6);

  // the stands first, then the crowd spilling out of them into the sky
  for (let made = 0; made < 620000; ) {
    const rad = 0.62 + Math.pow(R(), 1.55) * 4.6;
    const th = R() * Math.PI * 2;
    const n = noise(Math.cos(th) * rad * 2.4 + 40, Math.sin(th) * rad * 2.4 + 40);
    if (R() > (0.07 + arm(rad, th)) * Math.pow(n * 1.65, 2.6) * Math.exp(-Math.max(0, rad - 1.2) * 0.42)) continue;
    made++;
    const seated = rad < 1.45; // near the ground they still sit in rows
    const rr = seated ? Math.round(rad * 46) / 46 + gauss() * 0.0018 : rad;
    const lift = seated ? (rad - 0.62) * 0.34 : 0.28 * Math.exp(-(rad - 1.45) * 0.9) + gauss() * 0.055;
    const hot = Math.exp(-(rad - 0.62) * 0.85);
    const pick = R();
    const c = pick < 0.6 ? [1, 0.07 + 0.22 * hot, 0.05 + 0.04 * hot] : pick < 0.9 ? [1, 0.5 + 0.16 * hot, 0.17 + 0.14 * hot] : [1, 0.88, 0.76];
    const k = (Math.pow(R(), 7) * 2.6 + 0.1) * (0.55 + 1.1 * hot);
    put(Math.cos(th) * rr, lift, Math.sin(th) * rr, 0.0022 + Math.pow(R(), 9) * 0.006, c[0] * k, c[1] * k, c[2] * k);
  }
  // big soft motes: the haze the arms glow through
  for (let made = 0; made < 26000; ) {
    const rad = 0.7 + Math.pow(R(), 1.3) * 4;
    const th = R() * Math.PI * 2;
    if (R() > arm(rad, th) * noise(Math.cos(th) * rad * 2 + 9, Math.sin(th) * rad * 2 + 70) * 1.5) continue;
    made++;
    const hot = Math.exp(-(rad - 0.7) * 0.8);
    const k = 0.0042 * (0.5 + hot * 1.6);
    put(Math.cos(th) * rad, 0.2 + gauss() * 0.05, Math.sin(th) * rad, 0.1 + R() * 0.16, k * 1.6, k * (0.1 + 0.42 * hot), k * (0.14 + 0.1 * hot));
  }
  // the ground: boundary rope, thirty-yard ring, mown grass, the pitch
  const ring = (a: number, n: number, size: number, [r, g, b]: number[]) => {
    for (let i = 0; i < n; i++) put(Math.cos((i / n) * 6.2831853) * a, 0, Math.sin((i / n) * 6.2831853) * a, size, r, g, b);
  };
  ring(0.555, 5200, 0.0022, [0.5, 0.34, 0.17]);
  ring(0.27, 110, 0.0026, [0.34, 0.24, 0.16]);
  for (let i = 0; i < 46000; i++) {
    const rad = Math.sqrt(R()) * 0.55;
    const t = R() * 6.2831853;
    const x = Math.cos(t) * rad;
    const k = 0.012 * (Math.sin(x * 62) > 0 ? 1 : 0.45) * (1.3 - rad);
    put(x, 0, Math.sin(t) * rad, 0.006, k * 0.55, k * 0.9, k * 0.34);
  }
  for (let i = 0; i < 26000; i++) put((R() - 0.5) * 0.03, 0.002, (R() - 0.5) * 0.205, 0.0022, 0.16, 0.115, 0.06);
  for (const s of [-1, 1]) for (let i = 0; i < 700; i++) put((R() - 0.5) * 0.044, 0.004, s * 0.086, 0.0015, 1.1, 0.95, 0.8);
  return new Float32Array(data);
}

/** Forty thousand phones in the dark, wound round twenty-two yards like a galaxy. */
export const lights: Wall = {
  samples: 24,
  exposure: 1,
  bloom: 0.55,
  // nothing but a breath of night behind them
  body: /* glsl */ `
  vec3 path(vec2 uv) {
    vec2 q = uv * 70.0, i = floor(q), f = fract(q) - 0.5 + (h2(i) - 0.5) * 0.6;
    return vec3(0.0045, 0.0018, 0.0035) + pow(h1(i + 5.0), 40.0) * exp(-dot(f, f) * 160.0) * vec3(1.2, 0.96, 0.84);
  }`,
  points: (gl, w, h, samples) => {
    const tall = h > w;
    const f = crowd();
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, f, gl.STATIC_DRAW);
    const p = gl.createProgram()!;
    const src = [
      [
        gl.VERTEX_SHADER,
        `#version 300 es
        layout(location=0) in vec4 a; layout(location=1) in vec3 c; uniform mat4 m; uniform float px, focus; out vec3 vC;
        void main() {
          gl_Position = m * vec4(a.xyz, 1.0);
          float z = gl_Position.w;
          float s0 = a.w / z * px * 2.4, s = s0 + abs(1.0 / focus - 1.0 / z) * 0.055 * px * 2.4;
          float d = max(s, 2.2);
          gl_PointSize = min(d, 900.0);
          vC = c * (s0 * s0) / (d * d);   // the same light, however far it is spread
        }`,
      ],
      [
        gl.FRAGMENT_SHADER,
        `#version 300 es
        precision highp float; in vec3 vC; out vec4 o; uniform float soft;
        void main() { float r = length(gl_PointCoord - 0.5) * 2.0; o = vec4(vC * exp(-r * r * 4.0) * smoothstep(1.0, 0.8, r) * soft, 0.0); }`,
      ],
    ] as const;
    for (const [k, s] of src) {
      const sh = gl.createShader(k)!;
      gl.shaderSource(sh, s);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? "");
      gl.attachShader(p, sh);
    }
    gl.linkProgram(p);
    gl.useProgram(p);
    const zoom = tall ? 2.35 : 2;
    const [fx, fy] = tall ? [zoom, (zoom * w) / h] : [(zoom * h) / w, zoom];
    // looking down from a tilt, rolled so the arms sweep across the screen
    const [tilt, dist, roll, yaw] = tall ? [0.98, 3.5, 0.42, 0.5] : [0.66, 2.75, 0.2, 0.9];
    const [n, far] = [0.05, 60];
    const { cos, sin } = Math;
    const P = [fx, 0, 0, 0, 0, fy, 0, 0, 0, 0, (far + n) / (n - far), -1, 0, 0, (2 * far * n) / (n - far), 0];
    const T = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, tall ? -0.22 : -0.02, -dist, 1];
    const Rz = [cos(roll), sin(roll), 0, 0, -sin(roll), cos(roll), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    const Rx = [1, 0, 0, 0, 0, cos(tilt), sin(tilt), 0, 0, -sin(tilt), cos(tilt), 0, 0, 0, 0, 1];
    const Ry = [cos(yaw), 0, -sin(yaw), 0, 0, 1, 0, 0, sin(yaw), 0, cos(yaw), 0, 0, 0, 0, 1];
    const u = (name: string) => gl.getUniformLocation(p, name);
    gl.uniformMatrix4fv(u("m"), false, new Float32Array(mul(P, mul(T, mul(Rz, mul(Rx, Ry))))));
    gl.uniform1f(u("px"), Math.min(w, h) * 0.5 * zoom);
    gl.uniform1f(u("focus"), dist);
    gl.uniform1f(u("soft"), samples * 0.42);
    gl.enableVertexAttribArray(0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 28, 0);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 16);
    // a few at a time: the soft ones cover half the screen each, and the card gives up on a long queue
    for (let i = 0, n2 = f.length / 7; i < n2; i += 1500) {
      gl.drawArrays(gl.POINTS, i, Math.min(1500, n2 - i));
      if (i % 6000 === 0) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, new Float32Array(4));
    }
    gl.disableVertexAttribArray(0);
    gl.disableVertexAttribArray(1);
    gl.deleteBuffer(buf);
  },
};
