import type { Wall } from "./lib";

const W = 2048;
const H = 1024;

/** The word as a distance field: for every point, how far to the nearest edge of a letter. */
function letters(text: string, width: number) {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#fff";
  g.textAlign = "center";
  g.font = "800 700px Anek";
  const m = g.measureText(text);
  g.font = `800 ${Math.min(860, (700 * width) / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight))}px Anek`;
  const k = g.measureText(text);
  g.fillText(text, W / 2 + (k.actualBoundingBoxLeft - k.actualBoundingBoxRight) / 2, H / 2 + (k.actualBoundingBoxAscent - k.actualBoundingBoxDescent) / 2);
  const px = g.getImageData(0, 0, W, H);
  const INF = 1e12;
  const spread = (inside: boolean) => {
    const f = new Float64Array(W * H);
    for (let i = 0; i < W * H; i++) f[i] = px.data[i * 4] > 127 === inside ? INF : 0;
    const pass = (n: number, start: number, step: number) => {
      const v = new Int32Array(n);
      const z = new Float64Array(n + 1);
      const d = new Float64Array(n);
      const at = (i: number) => f[start + i * step];
      let j = 0;
      z[0] = -INF;
      z[1] = INF;
      for (let q = 1; q < n; q++) {
        let s = 0;
        for (;;) {
          const r = v[j];
          s = (at(q) + q * q - (at(r) + r * r)) / (2 * q - 2 * r);
          if (s > z[j] || j === 0) break;
          j--;
        }
        v[++j] = q;
        z[j] = s;
        z[j + 1] = INF;
      }
      j = 0;
      for (let q = 0; q < n; q++) {
        while (z[j + 1] < q) j++;
        d[q] = (q - v[j]) ** 2 + at(v[j]);
      }
      for (let q = 0; q < n; q++) f[start + q * step] = d[q];
    };
    for (let x = 0; x < W; x++) pass(H, x, W);
    for (let y = 0; y < H; y++) pass(W, y * W, 1);
    return f;
  };
  const into = spread(true);
  const out = spread(false);
  for (let i = 0; i < W * H; i++) {
    const d = (Math.sqrt(out[i]) - Math.sqrt(into[i])) / 96; // below zero inside a letter
    const v = Math.round(Math.min(1, Math.max(0, d * 0.5 + 0.5)) * 65535);
    px.data.set([v >> 8, v & 255, 0, 255], i * 4);
  }
  g.putImageData(px, 0, 0);
  return c;
}

/** ನಮ್ದೇ, standing taller than a stadium in the rain haze, and one batter walking out to it. */
export const namde: Wall = {
  samples: 520,
  exposure: 0.98,
  bloom: 0.4,
  texture: () => letters("ನಮ್ದೇ", 1560),
  body: /* glsl */ `
  // everything is in metres. The word is 130 across and stands on the ground.
  const float WW = 150.0, Z = 150.0;
  float at(ivec2 p) { vec4 t = texelFetch(uTex, clamp(p, ivec2(0), ivec2(2047, 1023)), 0); return (t.r * 65280.0 + t.g * 255.0) / 65535.0 * 2.0 - 1.0; }
  float field(vec2 p) {
    vec2 q = p * 2048.0 / WW - 0.5, i = floor(q), f = q - i; ivec2 k = ivec2(i);
    return mix(mix(at(k), at(k + ivec2(1, 0)), f.x), mix(at(k + ivec2(0, 1)), at(k + ivec2(1, 1)), f.x), f.y) * 96.0 * WW / 2048.0;
  }
  float word(vec3 p) {
    vec3 q = p - vec3(0.0, uTall > 0.5 ? 34.0 : 32.0, Z);
    vec2 b = abs(q.xy) - vec2(75.0, 37.5);
    float box = max(max(b.x, b.y), abs(q.z) - 7.0);
    if (box > 4.0) return box;
    vec2 w = vec2(field(q.xy + vec2(75.0, 37.5)), abs(q.z) - 7.0);
    return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - 0.25;
  }
  float cap(vec3 p, vec3 a, vec3 b, float r, float s) { vec3 q = p - a, d = b - a; float h = clamp(dot(q, d) / dot(d, d), 0.0, 1.0); return length(q - d * h) - mix(r, s, h); }
  // a batter in pads and helmet, bat hanging from the right hand, mid stride, seen from behind
  float batter(vec3 p) {
    vec3 q = p - vec3(uTall > 0.5 ? -0.6 : -3.0, 0.0, uTall > 0.5 ? 36.5 : 46.0);
    float lim = length(q - vec3(0, 0.95, 0)) - 1.6;
    if (lim > 1.0) return lim;
    float d = cap(q, vec3(0.0, 0.98, 0.0), vec3(0.0, 1.42, 0.02), 0.165, 0.205);
    d = smin(d, cap(q, vec3(-0.17, 1.46, 0.02), vec3(0.17, 1.46, 0.02), 0.10, 0.10), 0.10);
    d = smin(d, length(q - vec3(0.0, 1.73, 0.03)) - 0.135, 0.025);
    d = min(d, max(length((q - vec3(0.0, 1.715, 0.10)) * vec3(1.0, 1.0, 0.75)) - 0.168, abs(q.y - 1.71) - 0.012));
    d = smin(d, cap(q, vec3(-0.10, 0.92, 0.0), vec3(-0.17, 0.50, 0.16), 0.115, 0.098), 0.06);
    d = min(d, cap(q, vec3(-0.17, 0.56, 0.17), vec3(-0.20, 0.10, 0.18), 0.108, 0.082));
    d = smin(d, cap(q, vec3(0.10, 0.92, 0.0), vec3(0.16, 0.50, -0.06), 0.115, 0.098), 0.06);
    d = min(d, cap(q, vec3(0.16, 0.54, -0.06), vec3(0.20, 0.12, -0.24), 0.108, 0.082));
    d = min(d, cap(q, vec3(-0.20, 0.05, 0.18), vec3(-0.22, 0.05, 0.32), 0.055, 0.05));
    d = min(d, cap(q, vec3(0.20, 0.08, -0.26), vec3(0.22, 0.04, -0.14), 0.055, 0.05));
    d = smin(d, cap(q, vec3(-0.24, 1.42, 0.02), vec3(-0.34, 1.12, 0.0), 0.075, 0.06), 0.05);
    d = min(d, cap(q, vec3(-0.34, 1.12, 0.0), vec3(-0.33, 0.86, 0.12), 0.06, 0.065));
    d = smin(d, cap(q, vec3(0.24, 1.42, 0.02), vec3(0.37, 1.14, -0.03), 0.075, 0.06), 0.05);
    d = min(d, cap(q, vec3(0.37, 1.14, -0.03), vec3(0.40, 0.88, 0.04), 0.06, 0.065));
    d = min(d, cap(q, vec3(0.40, 0.95, 0.04), vec3(0.43, 0.62, 0.02), 0.018, 0.018));
    vec3 k = q - vec3(0.465, 0.345, 0.0); float s = -0.10; k.xy = mat2(cos(s), -sin(s), sin(s), cos(s)) * k.xy;
    vec3 e = abs(k) - vec3(0.054, 0.28, 0.018);
    return min(d, length(max(e, 0.0)) + min(max(e.x, max(e.y, e.z)), 0.0) - 0.008);
  }
  float wet(vec2 p) { return smoothstep(0.42, 0.58, n2(p * 0.16 + 4.0) * 0.65 + n2(p * 0.55) * 0.35); }
  int who;
  float map(vec3 p) {
    float g = p.y, w = word(p), b = batter(p), d = min(g, min(w, b));
    who = d == g ? 0 : d == w ? 1 : 2;
    return d;
  }
  vec3 normal(vec3 p, float e) { vec2 k = vec2(1, -1); return normalize(k.xyy * map(p + k.xyy * e) + k.yyx * map(p + k.yyx * e) + k.yxy * map(p + k.yxy * e) + k.xxx * map(p + k.xxx * e)); }
  float sunR() { return uTall > 0.5 ? 58.0 : 78.0; }
  vec3 sunC() { return vec3(0.0, uTall > 0.5 ? 60.0 : 40.0, 420.0); }
  // how thick the air is: a bank lying on the ground, torn up by wind
  float air(vec3 p) {
    float h = exp(-max(0.0, p.y) / 16.0);
    return (0.0004 + 0.0105 * h * smoothstep(0.28, 0.72, fbm(vec3(p.x * 0.028, p.y * 0.05, p.z * 0.02)))) * smoothstep(10.0, 60.0, p.z);
  }
  vec3 sky(vec3 o, vec3 d) {
    vec3 c = mix(vec3(0.16, 0.010, 0.012), vec3(0.004, 0.002, 0.005), smoothstep(-0.02, 0.36, d.y));
    if (d.z > 0.0) {
      vec3 p = o + d * (420.0 - o.z) / d.z; float r = length(p.xy - sunC().xy) / sunR();
      // a low red sun, deepest at its foot
      c += mix(vec3(1.7, 0.06, 0.03), vec3(3.2, 0.62, 0.12), smoothstep(-1.0, 1.0, (p.y - sunC().y) / sunR())) * smoothstep(1.006, 0.994, r);
      c += vec3(1.0, 0.07, 0.03) * (0.45 * exp(-max(0.0, r - 1.0) * 2.6) + 0.10 * exp(-max(0.0, r - 1.0) * 0.7));
    }
    return c;
  }
  float trace(vec3 o, vec3 d, float t, int n, float far) {
    for (int i = 0; i < 180; i++) {
      if (i >= n) break;
      float m = map(o + d * t);
      if (m < 0.0012 + t * 0.00005) return t;
      t += m * 0.92;
      if (t > far) break;
    }
    return -1.0;
  }
  // a point on the sun's face, and what it sends here
  vec3 lamp(vec3 p, out vec3 l) { l = normalize(sunC() + vec3(disk() * sunR() * 0.96, 0.0) - p); return vec3(1.15, 0.15, 0.04); }
  vec3 path(vec2 uv) {
    bool tall = uTall > 0.5;
    vec3 eye = vec3(0.0, 1.15, tall ? 26.5 : 33.0);
    vec3 look = normalize(vec3(0.0, tall ? 0.16 : 0.125, 1.0));
    vec3 r = vec3(1, 0, 0), u = cross(look, r);
    vec3 rd = normalize(look * (tall ? 1.6 : 1.95) + r * uv.x + u * uv.y);
    vec3 thr = vec3(1.0), sum = vec3(0.0), o = eye;
    for (int b = 0; b < 4; b++) {
      float t = trace(o, rd, b == 0 ? 0.5 : 0.02, b == 0 ? 180 : 90, 420.0);
      float far = t > 0.0 ? t : 400.0;
      // caught by the fog somewhere along the way?
      float s = 0.0; bool caught = false;
      for (int i = 0; i < 24; i++) {
        s -= log(1.0 - rnd()) / 0.0138;
        if (s > far) break;
        if (rnd() < air(o + rd * s) / 0.0138) { caught = true; break; }
      }
      if (caught) {
        vec3 p = o + rd * s, l, e = lamp(p, l);
        float m = dot(rd, l), g = 0.62;
        if (trace(p, l, 0.05, 60, 270.0) < 0.0) sum += thr * e * 0.31 * (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * m, 1.5);
        sum += thr * vec3(0.022, 0.003, 0.004);
        thr *= vec3(0.82, 0.60, 0.55);
        rd = normalize(rd * 1.2 + ball()); o = p; continue;
      }
      if (t < 0.0) { sum += thr * min(sky(o, rd), vec3(6.0)); break; }
      vec3 p = o + rd * t; map(p); int k = who;
      vec3 n = k == 0 ? vec3(0, 1, 0) : normal(p, 0.004 + t * 0.0002), v = -rd, l, e = lamp(p, l);
      if (k == 0) {
        // the outfield after rain: standing water between dark grass
        float w = wet(p.xz), a = 0.06;
        vec2 q = p.xz * 5.0;
        vec2 rip = vec2(n2(q + vec2(a, 0)) - n2(q - vec2(a, 0)), n2(q + vec2(0, a)) - n2(q - vec2(0, a))) * mix(0.9, 0.018, w);
        n = normalize(vec3(-rip.x, 1.0, -rip.y));
        float fr = 0.02 + 0.98 * pow(1.0 - max(0.0, dot(n, v)), 5.0);
        if (rnd() < 0.8) {
          rd = reflect(rd, n);
          if (w < 0.6) rd = normalize(rd + ball() * 0.10);
          rd.y = max(rd.y, 0.002); rd = normalize(rd);
          thr *= min(1.0, fr * 1.25 + 0.03) * mix(0.25, 1.0, w) / 0.8;
        } else {
          thr *= vec3(0.08, 0.07, 0.05);
          if (trace(p + n * 0.02, l, 0.05, 60, 270.0) < 0.0) sum += thr * e * max(0.0, dot(n, l));
          rd = around(n);
        }
        o = p + vec3(0, 0.01, 0);
      } else {
        vec3 alb = k == 1 ? vec3(0.055, 0.030, 0.026) : vec3(0.05, 0.014, 0.014);
        bool side = k == 1 && abs(n.z) < 0.75; // polished gold down the cut edges, dark stone on the face
        if (dot(n, l) > 0.0 && trace(p + n * 0.03, l, 0.05, 60, 270.0) < 0.0) sum += thr * e * dot(n, l) * (side ? vec3(0.95, 0.52, 0.18) : alb);
        if (side || rnd() < 0.25) {
          rd = normalize(reflect(rd, n) + ball() * (side ? 0.16 : 0.22));
          thr *= side ? vec3(0.95, 0.60, 0.24) : vec3(0.05 + 0.95 * pow(1.0 - max(0.0, dot(n, v)), 5.0)) * 4.0;
        } else { rd = around(n); thr *= alb * 1.33; }
        o = p + n * 0.02;
      }
      if (b > 0) { float q = min(1.0, max(thr.r, max(thr.g, thr.b)) * 1.4); if (rnd() > q) break; thr /= q; }
    }
    return sum;
  }`,
};
