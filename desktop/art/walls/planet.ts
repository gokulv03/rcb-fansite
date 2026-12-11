import type { Wall } from "./lib";

/** The match ball from low orbit: the seam is a road, and the sun is coming up at the end of it. */
export const planet: Wall = {
  samples: 420,
  exposure: 1.3,
  bloom: 0.34,
  body: /* glsl */ `
  float grain(vec3 p) {  // pebbled hide: the gap between the two nearest cells
    vec3 i = floor(p), f = fract(p);
    float a = 9.0, b = 9.0;
    for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec3 g = vec3(x, y, z), o = vec3(h3(i + g), h3(i + g + 41.7), h3(i + g + 93.1));
      float d = length(g + o - f);
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    return smoothstep(0.0, 0.42, b - a);
  }
  float capsule(vec3 p, vec3 a, vec3 b, float r) { vec3 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)) - r; }
  float gId;
  // the seam runs round x = 0, away from the camera and over the horizon
  float thread(vec3 p) {
    float r = length(p), lat = asin(clamp(p.x / r, -1.0, 1.0)), th = atan(p.y, p.z);
    float best = 1.0, s = sign(lat), l = abs(lat);
    const float N = 150.0;
    for (int k = 0; k < 3; k++) {
      float row = k == 0 ? 0.0225 : k == 1 ? 0.056 : 0.089;
      float slant = k == 0 ? 0.95 : 0.22;
      float u = th * N / (2.0 * PI) + (s > 0.0 ? 0.5 : 0.0);
      float f = (fract(u) - 0.5) * 2.0 * PI / N;
      float j = h1(vec2(floor(u), float(k) * 7.0 + s)) - 0.5;
      vec3 q = vec3(l - row - j * 0.0012, r - 1.0105, f + j * 0.003);
      vec3 d = vec3(sin(slant + j * 0.14), 0.0, cos(slant + j * 0.14)) * 0.0150;
      q.y += dot(q.xz, q.xz) * 15.0; // each stitch dives into its hole at both ends
      best = min(best, capsule(q, -d, d, 0.0047));
    }
    return best;
  }
  float ground(vec3 p, bool fine) {
    float r = length(p), lat = abs(asin(clamp(p.x / r, -1.0, 1.0)));
    float t = min(lat / 0.122, 1.0);
    float lip = 0.0118 * pow(max(0.0, 1.0 - t * t * t * t), 0.6) - 0.010 * exp(-pow(lat / 0.0042, 2.0));
    float d = r - 1.0 - lip;
    d += (n3(p * 7.0) - 0.5) * 0.006 + (n3(p * 23.0) - 0.5) * 0.0016;
    if (fine && d < 0.03) {
      float keep = smoothstep(0.09, 0.135, lat) * 0.75 + 0.25;
      d -= (grain(p * 92.0) * 0.00165 + (n3(p * 420.0) - 0.5) * 0.0003) * keep;
    }
    return d;
  }
  float map(vec3 p, bool fine) {
    float g = ground(p, fine);
    gId = 0.0;
    if (abs(p.x) > 0.13) return g;
    float s = thread(p);
    gId = s < g ? 1.0 : 0.0;
    return min(g, s);
  }
  vec3 normal(vec3 p, float e) { vec2 k = vec2(1, -1); return normalize(k.xyy * map(p + k.xyy * e, true) + k.yyx * map(p + k.yyx * e, true) + k.yxy * map(p + k.yxy * e, true) + k.xxx * map(p + k.xxx * e, true)); }
  vec3 sunDir;
  vec3 stars(vec3 d) {
    vec3 c = vec3(0.0);
    for (int k = 0; k < 2; k++) {
      vec2 q = vec2(atan(d.x, d.z), asin(d.y)) * (k == 0 ? 130.0 : 260.0);
      vec2 i = floor(q), o = h2(i + float(k) * 91.0);
      float b = pow(h1(i * 1.7 + 3.0), 150.0);
      float r = length(fract(q) - 0.2 - 0.6 * o);
      c += b * exp(-r * r * 42.0) * mix(vec3(1.0, 0.72, 0.5), vec3(0.75, 0.85, 1.0), h1(i + 9.0)) * 3.2;
    }
    return c;
  }
  // what a ray sees when it leaves: the sun, the glow round it, and the rim of air
  vec3 sky(vec3 o, vec3 d, bool seen) {
    float b = dot(o, d), near = sqrt(max(0.0, dot(o, o) - b * b));
    float m = max(0.0, dot(d, sunDir));
    vec3 c = vec3(0.0);
    if (b < 0.0 || !seen) {
      float h = max(0.0, near - 1.008);
      float day = pow(m, 14.0) * 0.9 + pow(m, 90.0) * 2.4 + 0.012;
      c += (vec3(1.0, 0.30, 0.07) * exp(-h * 62.0) * 3.4 + vec3(1.0, 0.07, 0.05) * exp(-h * 15.0) * 0.62) * day;
    }
    c += vec3(1.0, 0.75, 0.42) * (pow(m, 2600.0) * 60.0 + pow(m, 240.0) * 1.3);
    if (seen) c += stars(d) * smoothstep(0.35, 0.02, dot(c, vec3(0.4)));
    else c += vec3(0.010, 0.008, 0.016);
    return c;
  }
  vec3 path(vec2 uv) {
    bool tall = uTall > 0.5;
    vec3 up = vec3(0.0, 1.0, 0.0);
    float high = tall ? 1.175 : 1.152;
    vec3 eye = vec3(tall ? 0.045 : 0.085, high, -0.10);
    vec3 look = normalize(vec3(tall ? -0.04 : -0.115, tall ? -0.43 : -0.475, 1.0));
    vec3 r = normalize(cross(up, look)), u = cross(look, r);
    float roll = tall ? 0.05 : 0.085;
    vec3 r2 = r * cos(roll) + u * sin(roll); u = u * cos(roll) - r * sin(roll); r = r2;
    float f = tall ? 2.05 : 1.75;
    vec3 rd = normalize(look * f + r * uv.x + u * uv.y);
    // a real lens: sharp at the middle distance, soft right under the camera
    vec2 ap = disk() * 0.0021;
    vec3 tgt = eye + rd * 0.5 / dot(rd, look);
    eye += r * ap.x + u * ap.y;
    rd = normalize(tgt - eye);
    // the sun sits exactly where the road meets the sky
    float dip = acos(1.0 / high);
    sunDir = normalize(vec3(-0.035, -sin(dip) + 0.021, cos(dip)));

    vec3 thr = vec3(1.0), sum = vec3(0.0), o = eye;
    for (int b = 0; b < 3; b++) {
      float t = b == 0 ? 0.01 : 0.0015, d = 1.0;
      bool hit = false;
      for (int i = 0; i < 260; i++) {
        if (b > 0 && i > 70) break;
        vec3 p = o + rd * t;
        float rr = dot(p, p);
        if (rr > 1.7 || (rr > 1.07 && dot(p, rd) > 0.0)) break;
        d = map(p, b == 0);
        if (d < 0.00012 + t * 0.00012) { hit = true; break; }
        t += d * (b == 0 ? 0.62 : 0.85);
      }
      if (!hit) { sum += thr * min(sky(o, rd, b == 0), vec3(b == 0 ? 40.0 : 3.0)); break; }
      vec3 p = o + rd * t;
      map(p, true);
      bool yarn = gId > 0.5;
      vec3 n = normal(p, b == 0 ? 0.00012 + t * 0.00025 : 0.0008);
      if (yarn) { // two-ply waxed thread: a twist along its length
        float tw = sin((p.x * 1.0 + atan(p.y, p.z) * 0.9 + length(p) * 1.3) * 1500.0);
        n = normalize(n + vec3(0.25, 0.1, 0.35) * tw * 0.8);
      }
      vec3 alb = mix(vec3(0.17, 0.006, 0.012), vec3(0.40, 0.018, 0.028), smoothstep(0.3, 0.7, fbm(p * 5.0)));
      alb *= 0.45 + 0.65 * grain(p * 92.0);
      alb *= 1.0 - 0.55 * smoothstep(0.02, 0.0, abs(abs(p.x) - 0.124));
      float rough = 0.34;
      if (yarn) { alb = vec3(0.60, 0.46, 0.29) * (0.6 + 0.5 * n3(p * vec3(900.0, 900.0, 500.0))); rough = 0.8; }
      // air between here and there
      if (b == 0) { float haze = 1.0 - exp(-max(0.0, t - 0.25) * 0.85); sum += thr * haze * vec3(1.0, 0.16, 0.05) * 0.20 * pow(max(0.0, dot(rd, sunDir)), 5.0); thr *= 1.0 - haze * 0.45; }
      // straight from the sun, through a wide soft disc so shadows feather
      vec3 l = normalize(sunDir + ball() * 0.028 + vec3(0.07, 0.17, 0.0));
      float nl = dot(n, l);
      vec3 v = -rd;
      if (nl > 0.0) {
        float s = 0.0012; bool clear = true;
        for (int i = 0; i < 64; i++) { float e = map(p + n * 0.0006 + l * s, false); if (e < 0.0001) { clear = false; break; } s += max(e * 0.9, 0.0006); if (s > 0.6) break; }
        if (clear) {
          vec3 hv = normalize(l + v);
          float a = rough * rough, nh = max(0.0, dot(n, hv));
          float dg = a * a / (PI * pow(nh * nh * (a * a - 1.0) + 1.0, 2.0));
          float fr = 0.05 + 0.95 * pow(1.0 - max(0.0, dot(v, hv)), 5.0);
          sum += thr * vec3(1.0, 0.52, 0.20) * 7.5 * nl * (alb / PI + min(dg * fr * 0.3 / max(0.12, dot(n, v)), 1.6));
        }
      }
      // a moon high behind the camera lifts the near side out of black
      sum += thr * alb * max(0.0, dot(n, normalize(vec3(0.55, 0.75, -0.45)))) * vec3(0.50, 0.30, 0.42) * (yarn ? 0.30 : 0.34);
      float fr = 0.05 + 0.95 * pow(1.0 - max(0.0, dot(n, v)), 5.0);
      if (!yarn && rnd() < 0.5) { rd = normalize(reflect(rd, n) + ball() * rough * rough * 1.6); thr *= fr * 2.0; }
      else { rd = around(n); thr *= alb * (yarn ? 1.0 : 2.0); }
      if (dot(rd, n) <= 0.0) break;
      o = p + n * 0.0012;
    }
    return sum;
  }`,
};
