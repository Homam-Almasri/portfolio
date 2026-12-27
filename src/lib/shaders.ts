/* The scene is two worlds that meet at a waterline.
   In the air: a low sun, black water, and glass columns whose tops follow a
   bell curve. Under the water: the same columns carry on far deeper.

   Screen positions are -1..1. The camera never tilts; the horizon is moved up
   or down the picture instead (uHorizon), so columns always stand upright. */

export const QUAD = `#version 300 es
in vec2 corner;
out vec2 q;
void main() { q = corner; gl_Position = vec4(corner, 0., 1.); }`;

export const COMMON = `#version 300 es
precision highp float;
uniform float uLean, uTime, uAspect, uTan, uDist, uCam, uHorizon, uLine, uSun, uScroll, uGlow, uFit;
uniform vec2 uPointer;
uniform vec3 uAir[6];
uniform vec3 uSea[6];
uniform sampler2D uName;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

/* 0 is black, then the six tones from darkest to lightest */
vec3 ramp(vec3 c[6], float t) {
  t = clamp(t, 0., 1.) * 6.;
  vec3 a = mix(c[0] * .12, c[0], min(t, 1.));
  a = mix(a, c[1], clamp(t - 1., 0., 1.));
  a = mix(a, c[2], clamp(t - 2., 0., 1.));
  a = mix(a, c[3], clamp(t - 3., 0., 1.));
  a = mix(a, c[4], clamp(t - 4., 0., 1.));
  return mix(a, c[5], clamp(t - 5., 0., 1.));
}

/* where the water meets the lens */
float waterline(float x) {
  x *= uAspect;
  return uLine + .022 * sin(x * 2.3 + uTime * 1.1) + .012 * sin(x * 5.1 - uTime * 1.7) + .006 * sin(x * 11. + uTime * 2.3);
}

vec3 sky(vec2 q) {
  vec2 d = vec2((q.x - uSun) * uAspect, q.y - uHorizon) / uFit;
  float r = length(d * vec2(.62, 1.));
  float cloud = noise(vec2(d.x * 1.1 + uTime * .012, d.y * 9.)) * .6 + noise(vec2(d.x * 2.7 - uTime * .02, d.y * 21.)) * .4;
  float band = exp(-abs(d.y) * 4.2) * exp(-abs(d.x) * .42);
  float t = .95 * exp(-r * 2.15) + band * .22 + (cloud - .5) * .2 * exp(-r * 1.5) * smoothstep(0., .12, d.y);
  t += .5 * exp(-r * r * 60.);
  return ramp(uAir, t * uGlow);
}

float letters(vec2 q) {
  vec2 uv = vec2(q.x * .5 + .5, .5 - q.y * .5 + uScroll);
  if (uv.y < 0. || uv.y > 1. || uv.x < 0. || uv.x > 1.) return 0.;
  return texture(uName, uv).a;
}

/* everything that stands behind the columns, above the water */
vec3 backdrop(vec2 q) {
  return mix(sky(q), mix(uAir[5], vec3(1), .35), letters(q));
}

/* lamps hang along both sides all the way down; x is brightness, y is which side */
vec2 lamps(vec2 q) {
  float gap = 11., total = 0., side = 0.;
  float near = floor(uCam / gap + .5);
  for (float i = -1.; i < 2.; i++) {
    float left = ((near + i) * gap - uCam) / (uDist * 1.3 * uTan);
    float right = left + gap * .5 / (uDist * 1.3 * uTan);
    float a = exp(-length(vec2((q.x + 1.04) * uAspect, (q.y - left) * .85)) * 2.7 / uFit);
    float b = exp(-length(vec2((q.x - 1.04) * uAspect, (q.y - right) * .85)) * 2.7 / uFit);
    total += a + b;
    side += b - a;
  }
  return vec2(total, side);
}

vec3 depths(vec2 q, vec2 lamp) {
  float shallow = exp(min(uCam, 0.) * .13);
  float t = .035 + .06 * smoothstep(-1.2, 1.2, q.y);
  t += shallow * .2 * smoothstep(-1.1, 1.1, q.y);
  t += lamp.x * .8 * (1. - .7 * shallow);
  t += .1 * exp(-length(vec2((q.x - uPointer.x) * uAspect, q.y - uPointer.y)) * 2.6);
  return ramp(uSea, t * uGlow);
}
`;

/* ── sky, water surface and open water ── */
export const WORLD = `${COMMON}
in vec2 q;
out vec4 color;
uniform sampler2D uMirror;

vec3 surface(vec2 q) {
  float below = max(uHorizon - q.y, .0015);
  float far = max(uCam, .16) / (below * uTan);
  vec2 p = vec2(q.x * uAspect * uTan * far, far);
  vec2 n = vec2(noise(p * vec2(.8, 1.5) + uTime * vec2(.25, .4)), noise(p * vec2(.7, 1.9) - uTime * vec2(.2, .35))) - .5;
  n += .5 * (vec2(noise(p * vec2(2.4, 5.) - uTime * .6), noise(p * vec2(2.1, 5.6) + uTime * .7)) - .5);
  float near = smoothstep(0., .5, below);
  vec2 wobble = n * vec2(.05, .2) * (.12 + near);
  vec2 m = vec2(q.x + wobble.x, max(2. * uHorizon - q.y + wobble.y, uHorizon + .001));
  vec3 c = sky(m);
  vec4 columns = vec4(0);
  float jitter = hash(gl_FragCoord.xy * .71) - .5;
  for (float i = -2.; i < 3.; i++) {
    vec2 smear = (i + jitter) * vec2(.006, .02) * near;
    columns += texture(uMirror, (q + vec2(wobble.x, wobble.y * .7) + smear) * .5 + .5) / 5.;
  }
  c = columns.rgb + c * (1. - columns.a);
  vec3 tint = uAir[2] / max(uAir[2].r, max(uAir[2].g, uAir[2].b));
  c *= mix(vec3(.95), tint * .4, smoothstep(0., .7, below));
  float path = exp(-pow((q.x - uSun) * uAspect / ((.07 + below * .55) * uFit), 2.));
  float spark = smoothstep(.66, .98, noise(p * vec2(2.2, 7.) + uTime * vec2(.5, 1.4)) * .55 + noise(p * vec2(4.7, 13.) - uTime * vec2(.8, 1.1)) * .5);
  c += uAir[4] * spark * path * .9 * uGlow * exp(-far * .012);
  return c + ramp(uAir, .05) * .5;
}

vec3 water(vec2 q) {
  vec3 c = depths(q, lamps(q));
  float shallow = exp(min(uCam, 0.) * .13) * uGlow;
  if (shallow > .02) {
    float a = (q.x * uAspect - .15) / (2.1 - q.y);
    float shaft = noise(vec2(a * 8., uTime * .13)) * noise(vec2(a * 19. + 7., uTime * .19));
    c += uSea[3] * shaft * shaft * 1.5 * shallow * smoothstep(-1.1, 1., q.y);
    if (q.y > uHorizon && uCam < 0.) {
      float far = -uCam / ((q.y - uHorizon) * uTan);
      vec2 p = vec2(q.x * uAspect * uTan * far, far);
      float net = 1. - abs(noise(p * .9 + uTime * .3) + noise(p * 1.9 - uTime * .35) - 1.);
      c += uSea[4] * pow(net, 7.) * .75 * exp(-far * .055 + uCam * .3) * uGlow;
    }
  }
  /* specks that drift past, so the descent can be felt */
  for (float i = 1.; i < 4.; i++) {
    vec2 g = vec2(q.x * uAspect, q.y + uCam * -.05 * i + uTime * .008 * i) * (5. - i) * 1.6;
    vec2 id = floor(g);
    vec2 at = vec2(hash(id + i), hash(id + i * 7.3)) * .8 + .1;
    float dot_ = smoothstep(.022 * i, 0., length(fract(g) - at));
    c += uSea[4] * dot_ * .5 * step(.55, hash(id + i * 3.1)) * uGlow;
  }
  return c;
}

void main() {
  float line = waterline(q.x);
  float d = q.y - line;
  vec3 c;
  if (d > 0.) {
    vec2 bent = vec2(q.x, q.y + .05 * exp(-d * 26.));
    c = bent.y > uHorizon ? backdrop(bent) : surface(bent);
  } else {
    c = water(vec2(q.x, q.y - .06 * exp(d * 22.)));
  }
  color = vec4(c, 1);
}`;

/* ── the glass columns: flat strips shaded as if they were round ── */
export const COLUMN_VERTEX = `${COMMON}
in vec2 corner;
in vec4 column; /* x, z, radius, seed */
uniform float uMean, uSpread, uPeak, uApart, uSplit, uFlip, uPixel;
out vec2 q;
out float u, y;
flat out float top, radius, seed, depth, along;
void main() {
  float away = uDist - column.y;
  float x = column.x + uLean * column.y / uDist * 1.6 - uLean * .12;
  seed = column.w;
  radius = column.z;
  depth = -column.y;
  float mean = uMean * away / uDist;
  float spread = uSpread * (1. + depth * .05);
  float g = exp(-pow((x - mean) / spread, 2.) * .5);
  top = .3 + uPeak * g * (.93 + .14 * seed) * (1. - depth * .012) + .05 * sin(uTime * .7 + seed * 40.);
  float aside = x - uSplit * away / uDist;
  x += sign(aside) * uApart * exp(-abs(aside) * .12);
  float span = away * uTan;
  along = x / (span * uAspect);
  float low = uCam + span * (-1.02 - uHorizon), high = uCam + span * (1.02 - uHorizon);
  float a = uFlip > 0. ? low : -top, b = uFlip > 0. ? min(high, top) : 0.;
  float yy = mix(a, max(a, b), corner.y * .5 + .5);
  float pad = 1. + uPixel * span * uAspect / radius;
  u = corner.x * pad;
  y = yy * uFlip;
  q = vec2((x + u * radius) / (span * uAspect), (yy - uCam) / span + uHorizon);
  gl_Position = vec4(q, 0., 1.);
}`;

export const COLUMN = `${COMMON}
in vec2 q;
in float u, y;
flat in float top, radius, seed, depth, along;
uniform float uFlip, uCalm, uEdge;
out vec4 color;

void main() {
  bool under = uFlip > 0. && q.y < waterline(q.x);
  if (under ? y > 0. : y < 0.) discard;

  if (!under) {
    float ny = max(0., (y - top + radius) / radius);
    float r = length(vec2(u, ny));
    float edge = 1. - smoothstep(1. - fwidth(u) * 1.6, 1., r);
    if (edge <= 0.) discard;
    float nz = sqrt(max(0., 1. - r * r));
    float h = clamp(y / max(top, .01), 0., 1.);
    float toSun = exp(-abs(along - uSun) * uAspect * 1.5);
    vec2 through = q + vec2(-u * abs(u) * .1, ny * .05) * (uFlip > 0. ? 1. : 0.);
    vec3 behind = uFlip > 0. && through.y > uHorizon ? backdrop(through) : sky(vec2(through.x, max(through.y, uHorizon)));
    vec3 c = behind * (.3 + .5 * nz);
    c += ramp(uAir, .06 + .4 * h * h + .16 * toSun) * .4;
    c *= 1. - .62 * smoothstep(.42, .84, abs(u)) * (1. - smoothstep(.86, 1., r));
    c += mix(uAir[3], uAir[5], toSun) * pow(r, 9.) * (.22 + 1.15 * toSun) * (.35 + .65 * h) * uGlow;
    c += uAir[5] * .34 * exp(-pow((u + .56) / .055, 2.)) * smoothstep(.02, .6, h) * uGlow;
    c += uAir[4] * .16 * exp(-pow((u - .4) / .12, 2.)) * smoothstep(.02, .9, h) * uGlow;
    c += vec3(1) * .75 * exp(-pow((u + .28) / .24, 2.) - pow((ny - .66) / .13, 2.)) * uGlow;
    float haze = 1. - exp(-depth * .055);
    c = mix(c, sky(vec2(q.x, max(q.y, uHorizon))), haze * .8);
    c *= .45 + .55 * smoothstep(0., .5, y);
    color = vec4(c, 1) * edge;
    return;
  }

  /* below the surface each column is a chain of capsules */
  float size = mix(1.5, 4.4, fract(seed * 7.13));
  float yy = y + seed * 31.;
  float id = floor(yy / size);
  float f = yy - id * size - .07;
  float len = size - .07;
  if (f < 0.) discard;
  float ny = f < radius ? (f - radius) / radius : len - f < radius ? (radius - len + f) / radius : 0.;
  float r = length(vec2(u, ny));
  float edge = 1. - smoothstep(1. - fwidth(u) * 1.6, 1., r);
  if (edge <= 0.) discard;
  float v = f / len;
  float pick = hash(vec2(id, seed * 91.));
  float tone = pick < .5 ? .1 : pick < .76 ? .22 : pick < .9 ? .38 : pick < .97 ? .56 : .78;
  tone += .06 * sin(uTime * .5 + pick * 60.);
  vec2 lamp = lamps(q);
  float shallow = exp(min(y, 0.) * .1);
  vec3 c = ramp(uSea, tone * (.32 + .85 * v * v + .25 * shallow) + lamp.x * .22) * uGlow;
  float facing = clamp(.5 + .5 * sign(lamp.y) * u, 0., 1.);
  float torch = exp(-length(vec2((q.x - uPointer.x) * uAspect, q.y - uPointer.y)) * 3.2);
  float light = .12 + lamp.x * 1.7 * facing + .55 * torch + .35 * shallow;
  c *= 1. - .35 * smoothstep(.45, .9, abs(u));
  c += mix(uSea[3], uSea[5], clamp(light, 0., 1.)) * pow(r, 10.) * light * mix(1., .35, smoothstep(0., -.7, ny)) * uGlow;
  c += uSea[4] * smoothstep(.55, 1., ny) * pow(r, 4.) * (.18 + .5 * light) * uGlow;
  c += uSea[5] * .16 * exp(-pow((u + .5) / .08, 2.)) * v * (.4 + light) * uGlow;
  float fog = 1. - exp(-depth * .1);
  float margin = smoothstep(uEdge - .07, uEdge + .05, abs(q.x));
  float open = mix(1., .07 + .15 * smoothstep(.3, uEdge, abs(q.x)) + .78 * margin, uCalm);
  c = mix(depths(q, lamp), c, 1. - fog * .9);
  color = vec4(c, 1) * edge * open * smoothstep(0., -2.2, y);
}`;

/* ── finishing: a soft bloom, a little grain ── */
export const BLUR = `#version 300 es
precision highp float;
in vec2 q;
out vec4 color;
uniform sampler2D uImage;
uniform vec2 uStep;
uniform float uCut;
void main() {
  vec2 uv = q * .5 + .5;
  vec3 c = vec3(0);
  float w[5] = float[5](.227, .1946, .1216, .054, .0162);
  for (int i = -4; i < 5; i++) {
    vec4 p = texture(uImage, uv + uStep * float(i) * 1.5);
    vec3 s = p.rgb * (uCut > 0. ? mix(.12, 1., p.a) : 1.);
    c += (uCut > 0. ? s * smoothstep(uCut, 1., max(s.r, max(s.g, s.b))) : s) * w[abs(i)];
  }
  color = vec4(c, 1);
}`;

export const FINISH = `${COMMON}
in vec2 q;
out vec4 color;
uniform sampler2D uImage, uBloom;
uniform float uShade;
float grain(vec2 p) {
  vec3 a = fract(vec3(p.xyx) * .1031);
  a += dot(a, a.yzx + 33.33);
  return fract((a.x + a.y) * a.z);
}
void main() {
  vec2 uv = q * .5 + .5;
  vec4 p = texture(uImage, uv);
  vec3 c = p.rgb + texture(uBloom, uv).rgb * .75 * mix(.16, 1., p.a);
  if (abs(uLine) < 1.2) {
    float d = q.y - waterline(q.x);
    c *= 1. - .5 * exp(-pow((d + .03) * 38., 2.));
    c += uSea[5] * (1.1 * exp(-pow(d * 210., 2.)) + .22 * exp(-abs(d) * 30.));
  }
  c *= uShade;
  c += (grain(gl_FragCoord.xy + floor(fract(uTime) * 24.) * 71.) - .5) * .03;
  color = vec4(c, 1);
}`;
