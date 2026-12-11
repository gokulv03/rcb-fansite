import type { Wall } from "./lib";

/** Mysore silk: crimson cloth with a gold zari border, close enough to see the weave. */
export const silk: Wall = {
  samples: 380,
  exposure: 1.0,
  bloom: 0.2,
  body: /* glsl */ `
  mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
  // folds that gather and open: ridged waves whose spacing drifts along the cloth
  vec2 flow(vec2 p) {
    vec2 q = p + 0.55 * vec2(n2(p * 0.55 + 3.1), n2(p * 0.55 + 17.0));
    q.y += 0.22 * sin(p.x * 1.1 + 0.6) + 0.10 * sin(p.x * 2.3 + 2.0);
    return q;
  }
  float cloth(vec2 p) {
    vec2 q = flow(p);
    float w = q.y * 5.2 + 1.5 * n2(vec2(q.x * 0.55, q.y * 1.3) + 5.0);
    float a = sin(w), b = sin(w * 1.83 + 1.7 + q.x * 0.5), c = sin(w * 0.47 + 0.4 - q.x * 0.35);
    float h = 0.24 * (1.0 - pow(1.0 - 0.5 * (a + 1.0), 1.6)) + 0.065 * b + 0.20 * c;
    h += 0.10 * n2(q * vec2(0.9, 2.1));
    h += 0.012 * sin(w * 5.0 + 3.0 * n2(q * 2.0)) * n2(q * 1.6 + 8.0);
    return h;
  }
  float map(vec3 p) { return (p.z - cloth(p.xy)) * 0.42; }
  vec3 normal(vec2 p, float e) { vec2 k = vec2(e, 0.0); return normalize(vec3(cloth(p - k.xy) - cloth(p + k.xy), cloth(p - k.yx) - cloth(p + k.yx), 2.0 * e)); }
  bool march(vec3 o, vec3 d, float t, int n, float far, out float th) {
    for (int i = 0; i < 160; i++) {
      if (i >= n) break;
      vec3 p = o + d * t;
      if (p.z > 1.0 && d.z > 0.0) break;
      float m = map(p);
      if (m < 0.0004) { th = t; return true; }
      t += m;
      if (t > far) break;
    }
    th = t;
    return false;
  }
  // one broad window to the left, one gold lamp to the right, a dark room between
  vec3 room(vec3 d) {
    vec3 c = vec3(0.016, 0.005, 0.009);
    c += vec3(1.0, 0.80, 0.68) * 3.0 * smoothstep(0.66, 0.92, dot(d, normalize(vec3(-0.62, 0.62, 0.50))));
    c += vec3(1.0, 0.42, 0.14) * 3.4 * smoothstep(0.80, 0.96, dot(d, normalize(vec3(0.88, -0.10, 0.42))));
    c += vec3(0.30, 0.02, 0.04) * smoothstep(0.2, 1.0, -d.y) * 0.6;
    return c;
  }
  // temple spires standing on woven bands, as on a Mysore border
  float zari(vec2 p, out vec2 q) {
    q = flow(p);
    float y = (uTall > 0.5 ? 0.28 : 0.10) - q.y;   // 0 at the top of the border, growing into it
    float x = q.x, g = 0.0;
    float spire = 0.17 * pow(max(0.0, 1.0 - abs(fract(x * 7.0) - 0.5) * 2.0), 0.8);
    if (y < 0.0 && -y < spire) g = 1.0;
    if (y < 0.0 && -y < spire - 0.045 && fract(-y * 45.0) < 0.5) g = 0.25;
    if (y > 0.0 && y < 0.035) g = 1.0;
    if (y > 0.055 && y < 0.067) g = 1.0;
    if (y > 0.085 && y < 0.235) {
      vec2 c = vec2(fract(x * 14.0) - 0.5, (y - 0.16) / 0.0714), c2 = vec2(fract(x * 14.0 + 0.5) - 0.5, c.y);
      float d = min(abs(c.x) + abs(c.y) * 0.5, abs(c2.x) + abs(abs(c2.y) - 1.0) * 0.5);
      g = d < 0.40 && !(d > 0.2 && d < 0.27) ? 1.0 : 0.0;
    }
    if (y > 0.255 && y < 0.267) g = 1.0;
    if (y > 0.29 && y < 0.52) g = 1.0;
    if (y > 0.36 && y < 0.45 && fract(x * 28.0) < 0.5) g = 0.2;
    if (y > 0.545 && y < 0.557) g = 1.0;
    return g;
  }
  vec3 path(vec2 uv) {
    bool tall = uTall > 0.5;
    vec3 look = normalize(vec3(0.10, 0.46, -1.0));
    vec3 r = normalize(cross(look, vec3(0, 1, 0))), u = cross(r, look);
    vec2 st = rot(tall ? -0.62 : -0.30) * uv;
    vec3 eye = vec3(tall ? 0.2 : 0.0, -1.62, 3.6);
    vec3 rd = normalize(look * 3.5 + r * st.x + u * st.y);
    vec3 tgt = eye + rd * 3.72;
    vec2 ap = disk() * 0.030;
    eye += r * ap.x + u * ap.y;
    rd = normalize(tgt - eye);
    vec3 thr = vec3(1.0), sum = vec3(0.0), o = eye;
    for (int b = 0; b < 3; b++) {
      float t, t0 = b == 0 ? max(0.0, (o.z - 0.75) / -rd.z) : 0.012;
      if (!march(o, rd, t0, b == 0 ? 150 : 46, 12.0, t)) { sum += thr * min(room(rd), vec3(4.0)); break; }
      vec3 p = o + rd * t, n = normal(p.xy, 0.0035);
      vec2 w;
      float g = zari(p.xy, w);
      // the weave: threads over and under, finer than a pixel at arm's length
      vec2 k = w * 620.0;
      vec3 tx = normalize(vec3(1.0, 0.0, 0.0) - n * n.x), ty = cross(n, tx);
      vec2 c = fract(k) - 0.5;
      vec3 nn = normalize(n + (tx * c.x + ty * c.y) * (g > 0.5 ? 0.37 : 0.16) + (tx * (h1(floor(k) + 3.0) - 0.5) + ty * (h1(floor(k) + 8.0) - 0.5)) * (g > 0.5 ? 0.22 : 0.05));
      float nv = clamp(dot(nn, -rd), 0.02, 1.0);
      float s = rnd() + rnd() - 1.0; // threads are round: the highlight smears across them
      if (rnd() < g) {
        thr *= mix(vec3(0.98, 0.60, 0.22), vec3(1.0), pow(1.0 - nv, 5.0)) * 0.95;
        rd = normalize(reflect(rd, nn) + ty * s * 0.42 + ball() * 0.14);
      } else if (rnd() < 0.55) {
        // shot silk: crimson face on, deep wine where it turns away
        float sheen = 0.07 + 0.55 * pow(1.0 - nv, 3.5);
        rd = normalize(reflect(rd, nn) + tx * s * 0.55 + ball() * 0.17);
        thr *= vec3(0.82, 0.045, 0.085) * 0.75 + sheen * vec3(0.75, 0.22, 0.18);
      } else {
        rd = around(nn);
        thr *= vec3(0.30, 0.004, 0.018) * (n2(w * 3.0) * 0.14 + 0.93) / 0.45;
      }
      if (dot(rd, n) <= 0.0) break;
      o = p + n * 0.004;
    }
    return sum;
  }`,
};
