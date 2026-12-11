/**
 * A small path tracer for the wallpapers. Each picture is one fragment shader
 * giving a single light path per pixel; hundreds of those are added up in
 * floating point, a tile at a time so the graphics driver never times out.
 */
export const COMMON = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
out vec4 outColor;
uniform vec2 uRes;
uniform float uFrame;
uniform sampler2D uTex;
uniform float uTall;
const float PI = 3.14159265;
uint seed;
float rnd() {
  seed = seed * 747796405u + 2891336453u;
  uint w = ((seed >> ((seed >> 28u) + 4u)) ^ seed) * 277803737u;
  return float((w >> 22u) ^ w) / 4294967296.0;
}
vec2 disk() { float a = rnd() * 2.0 * PI; return sqrt(rnd()) * vec2(cos(a), sin(a)); }
vec3 ball() { float z = rnd() * 2.0 - 1.0, a = rnd() * 2.0 * PI; return vec3(sqrt(max(0.0, 1.0 - z * z)) * vec2(cos(a), sin(a)), z); }
vec3 around(vec3 n) { return normalize(n + ball() * 0.999); }
float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float h3(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec2 h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * n3(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
vec3 path(vec2 uv);
void main() {
  seed = uint(gl_FragCoord.x) * 1973u + uint(gl_FragCoord.y) * 9277u + uint(uFrame) * 26699u + 1u;
  rnd(); rnd();
  vec2 j = vec2(rnd() + rnd(), rnd() + rnd()) * 0.5 - 0.5;
  // the short side runs -1 to 1
  vec2 uv = (gl_FragCoord.xy + j * 1.4 - 0.5 * uRes) / (0.5 * min(uRes.x, uRes.y));
  vec3 c = path(uv);
  if (any(isnan(c)) || any(isinf(c))) c = vec3(0.0);
  outColor = vec4(min(c, vec3(24.0)), 1.0);
}
`;

const VERT = `#version 300 es
void main() { vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0); gl_Position = vec4(p, 0.0, 1.0); }`;

/** Film response, a little bloom, a vignette and grain, so dark gradients never band. */
const FINISH = `#version 300 es
precision highp float;
precision highp sampler2D;
out vec4 o;
uniform sampler2D uSum, uBloom;
uniform vec2 uRes;
uniform float uExposure, uGlow;
vec3 aces(vec3 v) {
  v = mat3(0.59719, 0.076, 0.0284, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777) * v;
  v = (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081);
  return clamp(mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602) * v, 0.0, 1.0);
}
float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  vec4 s = texelFetch(uSum, ivec2(gl_FragCoord.xy), 0);
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 c = s.rgb / s.a;
  vec3 b = vec3(0.0);
  for (int i = 1; i < 6; i++) b += textureLod(uBloom, uv, float(i)).rgb / 5.0;
  c = (c + b * uGlow) * uExposure;
  vec2 q = uv - 0.5;
  c *= 1.0 - dot(q, q) * 0.7;
  c = pow(aces(c), vec3(1.0 / 2.2));
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.55); // deeper blacks, cleaner lights
  c += (h(gl_FragCoord.xy) + h(gl_FragCoord.yx + 71.0) - 1.0) * 0.013;
  o = vec4(c, 1.0);
}`;

/** Spreads the bright parts. Run on a quarter-size copy, widened by its mip levels. */
const SPREAD = `#version 300 es
precision highp float;
precision highp sampler2D;
out vec4 o;
uniform sampler2D uSum;
void main() {
  vec3 c = vec3(0.0);
  ivec2 p = ivec2(gl_FragCoord.xy) * 4;
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) { vec4 s = texelFetch(uSum, p + ivec2(x, y), 0); c += min(s.rgb / max(s.a, 1.0), vec3(8.0)) / 16.0; }
  o = vec4(c, 1.0);
}`;

export type Wall = {
  body: string;
  samples: number;
  exposure: number;
  bloom: number;
  texture?: () => HTMLCanvasElement;
  points?: (gl: WebGL2RenderingContext, w: number, h: number, samples: number) => void;
};

export function makeLab() {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, powerPreference: "high-performance", antialias: false })!;
  for (const e of ["EXT_color_buffer_float", "EXT_float_blend", "OES_texture_float_linear"]) gl.getExtension(e);
  gl.bindVertexArray(gl.createVertexArray());

  const program = (frag: string) => {
    const p = gl.createProgram()!;
    for (const [k, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]] as const) {
      const s = gl.createShader(k)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "link");
    return p;
  };
  const target = (w: number, h: number, format: number, mips: boolean) => {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, format, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mips ? gl.LINEAR : gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const f = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f };
  };
  const uni = (p: WebGLProgram, n: string) => gl.getUniformLocation(p, n);

  return async function paint(wall: Wall, w: number, h: number, samples = wall.samples, quality = 0.93) {
    canvas.width = w;
    canvas.height = h;
    gl.activeTexture(gl.TEXTURE1);
    const sum = target(w, h, gl.RGBA32F, false);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const p = program(COMMON + wall.body);
    gl.activeTexture(gl.TEXTURE0);
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    if (wall.texture) {
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, wall.texture());
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    } else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    for (const a of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, a, gl.NEAREST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.enable(gl.SCISSOR_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, sum.f);
    gl.useProgram(p);
    gl.uniform2f(uni(p, "uRes"), w, h);
    gl.uniform1f(uni(p, "uTall"), h > w ? 1 : 0);
    gl.uniform1i(uni(p, "uTex"), 0);
    const tile = 320;
    for (let s = 0; s < samples; s++) {
      gl.uniform1f(uni(p, "uFrame"), s);
      for (let y = 0; y < h; y += tile)
        for (let x = 0; x < w; x += tile) {
          gl.scissor(x, y, tile, tile);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          gl.flush();
        }
      // waiting for the card each time keeps the queue short and the computer usable
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, new Float32Array(4));
      if (s % 8 === 7) await new Promise((r) => setTimeout(r, 0));
    }
    gl.disable(gl.SCISSOR_TEST);
    if (wall.points) {
      // points add to the light that is already there, without adding to the sample count
      gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE);
      wall.points(gl, w, h, samples);
    }
    gl.disable(gl.BLEND);
    const bw = w >> 2;
    const bh = h >> 2;
    gl.activeTexture(gl.TEXTURE2);
    const bloom = target(bw, bh, gl.RGBA16F, true);
    gl.viewport(0, 0, bw, bh);
    const sp = program(SPREAD);
    gl.useProgram(sp);
    gl.uniform1i(uni(sp, "uSum"), 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    const f = program(FINISH);
    gl.useProgram(f);
    gl.uniform1i(uni(f, "uSum"), 1);
    gl.uniform1i(uni(f, "uBloom"), 2);
    gl.uniform2f(uni(f, "uRes"), w, h);
    gl.uniform1f(uni(f, "uExposure"), wall.exposure);
    gl.uniform1f(uni(f, "uGlow"), wall.bloom);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const url = canvas.toDataURL("image/jpeg", quality);
    for (const x of [sum, bloom]) {
      gl.deleteTexture(x.t);
      gl.deleteFramebuffer(x.f);
    }
    gl.deleteTexture(tex);
    return url;
  };
}
