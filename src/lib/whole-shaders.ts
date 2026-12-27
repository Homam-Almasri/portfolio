import { ROUND } from "./app-shaders";
import { COMMON } from "./shaders";

/* Shaders of the opening act (whole.ts). They stand on PANEL_VERTEX: `at` is a place on the plate, `uv` runs from its top left corner. */

/** The first plate: a plan drawn in light, then the lines of a screen, then the screen itself. */
export const SCREEN = `${COMMON}${ROUND}
in vec2 uv, at;
out vec4 color;
uniform vec4 uQuad, uFrom;
uniform float uCorner, uAlpha, uFill, uGlass, uMark; /* mark: do not draw it, only say where the finished screen is */
uniform vec4 uDrawn; /* the plan: drawn up to, gone up to; the lines of the screen: the same */
uniform sampler2D uPicture, uPlan, uLines;

vec2 stroke(sampler2D t, vec2 p, vec2 how) {
  vec4 s = texture(t, p);
  if (s.a < .01) return vec2(0);
  float when = s.r / s.a;
  float on = smoothstep(when - .004, when + .01, how.x) * (1. - smoothstep(when - .004, when + .01, how.y));
  float tip = exp(-pow((how.x - when) * 42., 2.)) * step(when, how.x + .01) * step(how.x, .999) + exp(-pow((how.y - when) * 42., 2.)) * step(.001, how.y) * step(how.y, .999);
  return vec2(s.a * on, s.a * on * tip);
}

void main() {
  float d = roundBox(at, uQuad.zw, uCorner), px = fwidth(d);
  float a = smoothstep(px * .7, -px * .7, d);
  if (a <= 0.) discard;
  vec2 p = uFrom.xy + uv * uFrom.zw;

  /* thin glass */
  float high = smoothstep(-1., 1., at.y / uQuad.w);
  float lip = smoothstep(px * 3.4, 0., abs(d + px * 1.2));
  vec3 light = mix(uSea[4], vec3(1), .35);
  vec4 o = vec4(ramp(uSea, .10 + .10 * high), 1) * uGlass;
  o += vec4(light, 1) * lip * (.22 + .5 * high) * (1. - o.a) * min(1., uGlass * 3.);

  /* the drawing */
  vec2 l = stroke(uPlan, p, uDrawn.xy) + stroke(uLines, p, uDrawn.zw);
  o = vec4(light, 1) * min(l.x, 1.) * .92 + o * (1. - min(l.x, 1.));
  o.rgb += vec3(1) * l.y * 1.6 + uSea[4] * l.x * .35;

  /* colour runs over the lines and leaves the finished screen behind it */
  float done = 0.;
  if (uFill > 0.) {
    float k = uv.x * .74 + (1. - uv.y) * .26 + .05 * (noise(uv * vec2(7., 5.) + 3.) - .5);
    float front = uFill * 1.16 - .06;
    float f = smoothstep(front + .012, front - .012, k);
    vec3 c = min(texture(uPicture, p).rgb * 1.12, 1.);
    c = 1. - (1. - c) * (1. - light * lip * (.15 + .5 * high));
    o = mix(o, vec4(c, 1), f);
    done = f;
    float edge = exp(-pow((k - front) * 95., 2.)) * step(uFill, .999);
    o = mix(o, vec4(mix(uSea[3], uSea[4], .45), 1), edge);
    o.rgb += uSea[3] * .28 * exp(-abs(k - front) * 22.) * step(uFill, .999) * (1. - f);
    done *= 1. - edge;
  }
  color = (uMark > 0. ? vec4(0, 0, 0, done) : o) * a * uAlpha;
}`;

/** The plates behind it: words of light on dark glass, written line by line. */
export const INK = `${COMMON}${ROUND}
in vec2 uv, at;
out vec4 color;
uniform vec4 uQuad;
uniform float uCorner, uAlpha, uWritten, uRows, uTop, uGlass;
uniform sampler2D uPicture;
void main() {
  float d = roundBox(at, uQuad.zw, uCorner), px = fwidth(d);
  float a = smoothstep(px * .7, -px * .7, d);
  if (a <= 0.) discard;
  float high = smoothstep(-1., 1., at.y / uQuad.w);
  float lip = smoothstep(px * 3.4, 0., abs(d + px * 1.2));
  vec3 light = mix(uSea[4], vec3(1), .35);
  vec4 o = vec4(ramp(uSea, .05 + .09 * high + .05 * uv.x), 1) * uGlass;
  o += vec4(light, 1) * lip * (.3 + .6 * high) * (1. - o.a * .5);
  vec4 s = texture(uPicture, uv);
  float row = (uv.y - uTop) * uRows;
  float when = uv.y < uTop ? 0. : (floor(row) + uv.x) / ((1. - uTop) * uRows);
  float on = smoothstep(when - .0006, when + .0006, uWritten);
  float hot = exp(-max(uWritten - when, 0.) * 26.) * step(uWritten, .999) * step(uTop, uv.y);
  vec3 tone = mix(vec3(1), mix(uSea[3], uSea[4], .75), s.a > .01 ? s.g / s.a : 0.);
  float ink = s.r * on;
  o = vec4(tone, 1) * ink * (1. + hot * .9) + o * (1. - ink);
  color = o * a * uAlpha;
}`;

/** The thickness of a plate: only its rim, drawn a few times one behind the other. */
export const RIM = `${COMMON}${ROUND}
in vec2 uv, at;
out vec4 color;
uniform vec4 uQuad;
uniform float uCorner, uAlpha;
void main() {
  float d = roundBox(at, uQuad.zw, uCorner), px = fwidth(d);
  float a = smoothstep(px, 0., abs(d + px) - px * .8) * uAlpha;
  if (a <= 0.) discard;
  float side = .35 + .65 * smoothstep(-.2, 1., at.y / uQuad.w) + .4 * smoothstep(.6, 1., at.x / uQuad.z);
  color = vec4(mix(uSea[2], uSea[5], side * .6) * side, 1) * a;
}`;

/** A ring of light that runs outwards when the system goes live. */
export const WAVE = `${COMMON}
in vec2 uv, at;
out vec4 color;
uniform float uAlpha, uReach;
void main() {
  float r = length(at);
  float ring = exp(-pow((r - uReach) / (.012 + .03 * uReach), 2.)) + .35 * exp(-max(uReach - r, 0.) * 7.) * step(r, uReach);
  color = vec4(mix(uSea[4], vec3(1), .35) * ring * uAlpha, 0);
}`;

/** A label: dark words on a bright capsule. */
export const TAG = `${COMMON}${ROUND}
in vec2 uv, at;
out vec4 color;
uniform vec4 uQuad, uFrom;
uniform float uCorner, uAlpha;
uniform sampler2D uPicture;
void main() {
  float d = roundBox(at, uQuad.zw, uCorner), px = fwidth(d);
  float a = smoothstep(px * .7, -px * .7, d) * uAlpha;
  if (a <= 0.) discard;
  vec3 c = mix(uSea[3], uSea[5], .35 + .6 * smoothstep(-1., 1., at.y / uQuad.w));
  c += .5 * smoothstep(px * 3., 0., abs(d + px * 1.4)) * smoothstep(0., 1., at.y / uQuad.w);
  c = mix(c, uSea[0] * .55, texture(uPicture, uFrom.xy + uv * uFrom.zw).a);
  color = vec4(c, 1) * a;
}`;

/** The server: glass columns that come up under the screen and carry it, with light running up through them. */
export const PILLARS = `${COMMON}
in vec2 uv, k;
out vec4 color;
uniform vec4 uRect;
uniform float uRise, uFoot, uCount;
void main() {
  vec2 half_ = uRect.zw * vec2(uAspect, 1.);
  vec2 at = k * half_;
  float gap = 2. * half_.x / uCount, id = clamp(floor((at.x + half_.x) / gap), 0., uCount - 1.);
  float x = at.x + half_.x - (id + .5) * gap, r = gap * .39;
  float c0 = (id + .5) / uCount * 2. - 1.;
  float bell = exp(-c0 * c0 * 1.5);
  float top = mix(-half_.y - r, half_.y - (1. - bell) * half_.y * 1.15, clamp(uRise * 1.5 - abs(c0) * .5, 0., 1.));
  float ny = max(0., (at.y - top + r) / r), u = x / r;
  float d = length(vec2(u, ny)), px = fwidth(at.x) / r;
  float a = smoothstep(1. + px * .5, 1. - px * .5, d);
  if (a <= 0. || at.y > top) discard;
  float seed = hash(vec2(id, 7.3));
  float up = (at.y + half_.y) / (2. * half_.y);
  float run = fract(up * 1.1 - uTime * (.22 + .16 * seed) + seed * 5.);
  float pulse = exp(-pow((run - .5) / (run < .5 ? .17 : .06), 2.)); /* a head, and a tail under it */
  float h = clamp((at.y + half_.y) / max(top + half_.y, .01), 0., 1.);
  float round_ = sqrt(max(0., 1. - u * u));
  vec3 c = ramp(uSea, .10 + .46 * h * h + .1 * seed) * (.42 + .6 * round_);
  c += mix(uSea[4], vec3(1), .45) * pulse * (.35 + .65 * round_) * 1.15;
  c += uSea[5] * .42 * pow(min(d, 1.), 9.) + uSea[5] * .34 * exp(-pow((u + .52) / .1, 2.)) * (.3 + .7 * h);
  float fade = smoothstep(0., .3, up) * .94 * mix(.5, 1., bell);
  color = vec4(c, 1) * a * fade;
}`;
