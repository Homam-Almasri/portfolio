import { COMMON } from "./shaders";

/* Shaders of the phones (apps.ts). A phone is 1 wide; `face` is a place on its front, with 0,0 in the middle. */

export const STAND = `
uniform mat3 uTurn;
uniform vec3 uAt;
uniform vec4 uView; /* the part of the screen its own sheet shows: middle, half size */
uniform float uSize;
vec4 stand(vec3 p) {
  float away = -p.z, n = 6., f = 24.;
  vec2 s = vec2(p.x / (uTan * uAspect), p.y / uTan);
  return vec4((s - uView.xy * away) / uView.zw, (away * (f + n) - 2. * f * n) / (f - n), away);
}`;

export const ROUND = `
float roundBox(vec2 p, vec2 half_, float r) {
  vec2 d = abs(p) - half_ + r;
  return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r;
}`;

export const BODY_VERTEX = `${COMMON}${STAND}
in vec3 corner;
in vec4 column; /* which way it looks, and 1 for the glass in front */
out vec3 p, n;
out vec2 face;
flat out float front;
void main() {
  p = uTurn * (corner * uSize) + uAt;
  n = uTurn * column.xyz;
  front = column.w;
  face = corner.xy;
  gl_Position = stand(p);
}`;

export const BODY = `${COMMON}${ROUND}
in vec3 p, n;
in vec2 face;
flat in float front;
out vec4 color;
uniform sampler2D uPicture;
uniform vec2 uHalf, uSunAt;
uniform float uRoundness, uPx, uOn;

/* what polished things see down here: two tall lamps at the sides, a window of light above, the dark below */
vec3 room(vec3 r) {
  float side = smoothstep(.5, .86, abs(r.x)) * smoothstep(-.95, .1, r.y + .25);
  float line = smoothstep(.10, .0, abs(abs(r.x) - .42)) * smoothstep(-.4, .5, r.y);
  float roof = smoothstep(.35, .95, r.y);
  vec3 c = ramp(uSea, .07 + .14 * smoothstep(-1., 1., r.y));
  c += mix(uSea[3], uSea[5], .62) * side * 1.05;
  c += uSea[5] * line * .55 + uSea[4] * roof * .7;
  return c;
}

void main() {
  vec3 N = normalize(n), V = normalize(-p), R = reflect(-V, N);
  float nv = max(dot(N, V), 0.), rim = pow(1. - nv, 5.);
  vec3 c;
  if (front > .5) {
    float d = roundBox(face, uHalf, uRoundness);
    float lit = smoothstep(uPx, -uPx, d);
    vec2 uv = vec2(face.x, -face.y) / (2. * uHalf) + .5;
    vec3 s = texture(uPicture, uv).rgb;
    if (uSunAt.x < 5.) {
      float r = length(face - uSunAt);
      vec3 warm = vec3(1., .74, .40);
      s = 1. - (1. - s) * (1. - warm * (.78 * exp(-r * 6.) + .34 * exp(-r * 2.2)));
      s *= mix(vec3(1.), vec3(1.03, .985, .90), exp(-r * 1.4));
      s = mix(s, vec3(1., .985, .86), smoothstep(.058, .050, r));
    }
    float hole = smoothstep(.017 + uPx, .017 - uPx, length(face - vec2(0., uHalf.y - .062)));
    c = mix(vec3(.007, .006, .008), s * uOn, lit * (1. - hole));
    /* a wide soft reflection that slides over the glass as it turns */
    float sheen = smoothstep(.0, .5, .5 - abs(R.x * 1.5 + face.y * .28 - .42)) * smoothstep(-.6, .4, face.y);
    c += mix(uSea[4], vec3(1), .5) * sheen * .10 + room(R) * (.03 + .9 * rim);
  } else {
    c = room(R) * (.62 + .5 * rim) * vec3(.98, .95, .96) + ramp(uSea, .10) * .5;
    c += uSea[5] * pow(max(dot(N, normalize(vec3(-.5, .75, .6))), 0.), 18.) * .5;
  }
  color = vec4(c * mix(.4, 1., uGlow), 1.);
}`;

export const PANEL_VERTEX = `${COMMON}${STAND}
in vec2 corner;
uniform vec4 uQuad; /* middle and half size on the face */
uniform float uLift;
out vec2 uv, at;
void main() {
  at = corner * uQuad.zw;
  uv = vec2(corner.x, -corner.y) * .5 + .5;
  gl_Position = stand(uTurn * (vec3(uQuad.xy + at, uLift) * uSize) + uAt);
}`;

export const PANEL = `${COMMON}${ROUND}
in vec2 uv, at;
out vec4 color;
uniform sampler2D uPicture;
uniform vec4 uFrom, uQuad;
uniform float uCorner, uAlpha, uPx;
void main() {
  float d = roundBox(at, uQuad.zw, uCorner);
  float a = smoothstep(uPx * .7, -uPx * .7, d) * uAlpha;
  if (a <= 0.) discard;
  vec3 c = texture(uPicture, uFrom.xy + uv * uFrom.zw).rgb;
  float lip = smoothstep(uPx * 3.2, 0., abs(d + uPx * 1.2)) * (.25 + .75 * smoothstep(-1., 1., at.y / uQuad.w));
  c = 1. - (1. - c) * (1. - mix(uSea[4], vec3(1), .4) * lip * .55);
  color = vec4(c, 1) * a;
}`;

export const SHADE = `${COMMON}${ROUND}
in vec2 uv, at;
out vec4 color;
uniform vec4 uQuad;
uniform vec2 uCorner; /* roundness, softness */
uniform vec3 uTone;
uniform float uAlpha;
void main() {
  float d = roundBox(at, uQuad.zw - uCorner.y, uCorner.x);
  float a = 1. - smoothstep(-uCorner.y, uCorner.y, d);
  a *= a * uAlpha;
  color = vec4(uTone * a, a);
}`;

/* The tree of the school app was drawn once for each of ten places of its light; the ones the moment needs are mixed here. */
export const TREE = `${COMMON}
precision highp int;
in vec2 uv, at;
out vec4 color;
uniform sampler2D uPicture;
uniform ivec3 uAtCells;
uniform vec3 uHow;
uniform float uSway, uAlpha;
vec3 cell(int i, vec2 t) { return texture(uPicture, (vec2(float(i % 4), float(i / 4)) + clamp(t, .003, .997)) / vec2(4., 3.)).rgb; }
vec3 lightOf(int i, vec2 t) { return pow(cell(i, t), vec3(2.2)) * 1.3; }
void main() {
  vec2 t = uv;
  float up = smoothstep(.62, .0, t.y);
  t.x += uSway * up * up * (sin(uTime * 1.1) + .4 * sin(uTime * 2.7 + t.y * 9. + t.x * 14.));
  float a = cell(11, t).g;
  if (a < .006) discard;
  vec3 c = (uHow.x * lightOf(uAtCells.x, t) + uHow.y * lightOf(uAtCells.y, t)) * vec3(2.35, 1.98, 1.42);
  c += uHow.z * lightOf(uAtCells.z, t) * (uSea[4] * 3.) + lightOf(10, t) * vec3(.52, .74, .82);
  c /= a;
  c = mix(vec3(dot(c, vec3(.3, .6, .1))), c, .92);
  c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
  color = vec4(pow(clamp(c, 0., 1.), vec3(.4545)), 1) * a * uAlpha;
}`;

export const ATHLETE = `${COMMON}
in vec2 uv, at;
out vec4 color;
uniform sampler2D uPicture;
uniform vec4 uFrom;
uniform float uAlpha;
void main() {
  vec4 c = texture(uPicture, uFrom.xy + clamp(uv, .004, .996) * uFrom.zw);
  if (c.a < .004) discard;
  color = c * uAlpha;
}`;

/* a voice drawn as glass columns under a bell curve */
export const VOICE = `${COMMON}
in vec2 uv, at;
out vec4 color;
uniform vec4 uQuad;
uniform float uAlpha, uPx;
void main() {
  const float N = 23.;
  float x = uv.x * N, id = floor(x), k = (id + .5) / N * 2. - 1.;
  float gap = 2. * uQuad.z / N, r = gap * .36;
  float say = .30 + .70 * smoothstep(.25, .75, noise(vec2(uTime * 1.5, 4.)));
  float beat = .3 + .85 * noise(vec2(id * 3.7, uTime * 5.));
  float tall = r + (uQuad.w * .92 - r) * exp(-k * k * 3.4) * beat * say * smoothstep(0., 1., uAlpha);
  vec2 p = vec2((fract(x) - .5) * gap, at.y);
  float d = length(vec2(p.x, max(abs(p.y) - (tall - r), 0.))) - r;
  float a = smoothstep(uPx * .7, -uPx * .7, d) * smoothstep(0., .35, uAlpha) * smoothstep(1., .82, abs(k));
  if (a <= 0.) discard;
  float u = p.x / r, v = p.y / max(tall, .001) * .5 + .5;
  vec3 c = mix(uSea[3], uSea[5], .35 + .5 * v) * (.72 + .28 * sqrt(max(0., 1. - u * u)));
  c += vec3(1) * .55 * exp(-pow((u + .38) / .2, 2.)) + uSea[5] * .5 * pow(abs(u), 7.);
  color = vec4(c, 1) * a;
}`;

/* ── things that lie flat on the screen ── */
export const RECT_VERTEX = `${COMMON}
in vec2 corner;
uniform vec4 uRect;
out vec2 uv, k;
void main() { k = corner; uv = corner * .5 + .5; gl_Position = vec4(uRect.xy + corner * uRect.zw, 0., 1.); }`;

export const WORD = `${COMMON}
in vec2 uv, k;
out vec4 color;
uniform sampler2D uText;
uniform float uAlpha;
void main() { color = vec4(mix(uSea[5], vec3(1), .35), 1) * texture(uText, vec2(uv.x, 1. - uv.y)).a * uAlpha; }`;

export const HALO = `${COMMON}
in vec2 uv, k;
out vec4 color;
uniform float uAlpha;
void main() {
  float r = dot(k, k), fall = max(0., 1. - r);
  color = vec4(mix(uSea[1], uSea[3], exp(-r * 5.)) * exp(-r * 2.6) * fall * fall * uAlpha, 0.);
}`;

export const LAY = `${COMMON}
in vec2 uv, k;
out vec4 color;
uniform sampler2D uText;
void main() { color = texture(uText, uv); }`;
