import{n as e,t}from"./index-BjsiMiis.js";var n=`#version 300 es
in vec2 corner;
out vec2 q;
void main() { q = corner; gl_Position = vec4(corner, 0., 1.); }`,r=`#version 300 es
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
`,i=`${r}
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
}`,a=`${r}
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
}`,o=`${r}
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
}`,s=`#version 300 es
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
}`,c=`${r}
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
}`,l=`
uniform mat3 uTurn;
uniform vec3 uAt;
uniform vec4 uView; /* the part of the screen its own sheet shows: middle, half size */
uniform float uSize;
vec4 stand(vec3 p) {
  float away = -p.z, n = 6., f = 24.;
  vec2 s = vec2(p.x / (uTan * uAspect), p.y / uTan);
  return vec4((s - uView.xy * away) / uView.zw, (away * (f + n) - 2. * f * n) / (f - n), away);
}`,u=`
float roundBox(vec2 p, vec2 half_, float r) {
  vec2 d = abs(p) - half_ + r;
  return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r;
}`,d=`${r}${l}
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
}`,f=`${r}${u}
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
}`,p=`${r}${l}
in vec2 corner;
uniform vec4 uQuad; /* middle and half size on the face */
uniform float uLift;
out vec2 uv, at;
void main() {
  at = corner * uQuad.zw;
  uv = vec2(corner.x, -corner.y) * .5 + .5;
  gl_Position = stand(uTurn * (vec3(uQuad.xy + at, uLift) * uSize) + uAt);
}`,m=`${r}${u}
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
}`,h=`${r}${u}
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
}`,g=`${r}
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
}`,_=`${r}
in vec2 uv, at;
out vec4 color;
uniform sampler2D uPicture;
uniform vec4 uFrom;
uniform float uAlpha;
void main() {
  vec4 c = texture(uPicture, uFrom.xy + clamp(uv, .004, .996) * uFrom.zw);
  if (c.a < .004) discard;
  color = c * uAlpha;
}`,v=`${r}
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
}`,y=`${r}
in vec2 corner;
uniform vec4 uRect;
out vec2 uv, k;
void main() { k = corner; uv = corner * .5 + .5; gl_Position = vec4(uRect.xy + corner * uRect.zw, 0., 1.); }`,b=`${r}
in vec2 uv, k;
out vec4 color;
uniform sampler2D uText;
uniform float uAlpha;
void main() { color = vec4(mix(uSea[5], vec3(1), .35), 1) * texture(uText, vec2(uv.x, 1. - uv.y)).a * uAlpha; }`,x=`${r}
in vec2 uv, k;
out vec4 color;
uniform float uAlpha;
void main() {
  float r = dot(k, k), fall = max(0., 1. - r);
  color = vec4(mix(uSea[1], uSea[3], exp(-r * 5.)) * exp(-r * 2.6) * fall * fall * uAlpha, 0.);
}`,S=`${r}
in vec2 uv, k;
out vec4 color;
uniform sampler2D uText;
void main() { color = texture(uText, uv); }`,C=[{key:`school`,under:[.8,.87,.78],parts:[{x:48,y:1710,w:984,h:142,round:71,lift:.14}]},{key:`tasks`,under:[.045,.02,.026],parts:[{x:36,y:1303,w:1006,h:214,round:58,lift:.1},{x:36,y:1549,w:1006,h:215,round:58,lift:.06},{x:29,y:2024,w:1021,h:200,round:100,lift:.12},{x:36,y:463,w:1006,h:227,round:100,lift:.17},{x:36,y:861,w:1006,h:265,round:58,lift:.27}]},{key:`coach`,under:[1,.502,.267],parts:[{x:55,y:1781,w:309,h:216,round:62,lift:.08},{x:384,y:1781,w:310,h:216,round:62,lift:.11},{x:716,y:1781,w:310,h:216,round:62,lift:.14},{x:55,y:2027,w:186,h:186,round:93,lift:.1},{x:265,y:2027,w:551,h:186,round:93,lift:.13},{x:840,y:2027,w:186,h:186,round:93,lift:.16}]}],w=.032,T={w:1-2*w,h:(1-2*w)*2255/1080},E={w:1,h:T.h+2*w,deep:.1,round:.165},D=E.deep/2,O=13,k={w:512,h:883,foot:547,globe:158,unit:441.5},A={cols:10,rows:3,poses:30,w:372,h:635},j=(e,t=0,n=1)=>Math.min(n,Math.max(t,e)),M=(e,t,n)=>e+(t-e)*n,N=(e,t,n)=>{let r=j((n-e)/(t-e));return r*r*(3-2*r)},ee=(e,t,n)=>{let[r,i]=[Math.cos(e),Math.sin(e)],[a,o]=[Math.cos(t),Math.sin(t)],[s,c]=[Math.cos(n),Math.sin(n)],l=[[s*r-c*o*i,-c*a,s*i+c*o*r],[c*r+s*o*i,s*a,c*i-s*o*r],[-a*i,o,a*r]];return new Float32Array([l[0][0],l[1][0],l[2][0],l[0][1],l[1][1],l[2][1],l[0][2],l[1][2],l[2][2]])},P=()=>{let{w:e,h:t,deep:n,round:r}=E,i=n=>{let i=[],a=Math.max(.001,r-n);for(let[n,o,s]of[[e/2-r,t/2-r,0],[-e/2+r,t/2-r,90],[-e/2+r,-t/2+r,180],[e/2-r,-t/2+r,270]])for(let e=0;e<=12;e++){let t=(s+90*e/12)*Math.PI/180;i.push([n+Math.cos(t)*a,o+Math.sin(t)*a,Math.cos(t),Math.sin(t)])}return i},a=.026,o=[];for(let e=0;e<=5;e++){let t=e/5*(Math.PI/2);o.push([a*(1-Math.sin(t)),n/2-a*(1-Math.cos(t)),Math.sin(t),Math.cos(t)])}for(let[e,t,n,r]of[...o].reverse())o.push([e,-t,n,-r]);let s=[],c=(e,[,t,n,r])=>s.push(e[0],e[1],t,e[2]*n,e[3]*n,r,0),l=o.map(([e])=>i(e)),u=l[0].length;for(let e=0;e+1<o.length;e++)for(let t=0;t<u;t++){let n=(t+1)%u;c(l[e][t],o[e]),c(l[e+1][t],o[e+1]),c(l[e][n],o[e]),c(l[e][n],o[e]),c(l[e+1][t],o[e+1]),c(l[e+1][n],o[e+1])}for(let e of[1,-1]){let t=l[0];for(let r=0;r<u;r++){let i=(r+1)%u;for(let a of[[0,0],t[r],t[i]])s.push(a[0],a[1],e*n/2,0,0,e,+(e>0))}}return new Float32Array(s)};function F({gl:t,program:n,common:r,wake:i},a){let o=document.querySelector(`[data-scene='apps']`),s=o?.firstElementChild;if(!o||!s)return null;let c=[...s.querySelectorAll(`[data-app]`)],l=n(d,f),u=n(p,m),F=n(p,h),I=n(p,g),L=n(p,_),R=n(p,v),te=n(y,b),z=n(y,x),ne=n(y,S),re=P(),ie=t.createBuffer(),B=t.createVertexArray();t.bindVertexArray(B),t.bindBuffer(t.ARRAY_BUFFER,ie),t.bufferData(t.ARRAY_BUFFER,re,t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,3,t.FLOAT,!1,28,0),t.enableVertexAttribArray(1),t.vertexAttribPointer(1,4,t.FLOAT,!1,28,12);let ae=t.createBuffer(),oe=t.createVertexArray();t.bindVertexArray(oe),t.bindBuffer(t.ARRAY_BUFFER,ae),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0),t.bindVertexArray(null);let se=Math.min(4,t.getParameter(t.MAX_SAMPLES)),V={frame:t.createFramebuffer(),colour:t.createRenderbuffer(),depth:t.createRenderbuffer()},H={frame:t.createFramebuffer(),texture:t.createTexture(),w:0,h:0},ce=(e,n)=>{H.w===e&&H.h===n||(H.w=e,H.h=n,t.bindRenderbuffer(t.RENDERBUFFER,V.colour),t.renderbufferStorageMultisample(t.RENDERBUFFER,se,t.RGBA8,e,n),t.bindRenderbuffer(t.RENDERBUFFER,V.depth),t.renderbufferStorageMultisample(t.RENDERBUFFER,se,t.DEPTH_COMPONENT16,e,n),t.bindFramebuffer(t.FRAMEBUFFER,V.frame),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.RENDERBUFFER,V.colour),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.RENDERBUFFER,V.depth),t.bindTexture(t.TEXTURE_2D,H.texture),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,e,n,0,t.RGBA,t.UNSIGNED_BYTE,null),t.bindFramebuffer(t.FRAMEBUFFER,H.frame),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,H.texture,0))},U=new Map,le=!1,W=!1,G=!0,K=async({key:e,urls:n})=>{let r=e===`press`||e===`pose`;for(let a of n){let n=a.endsWith(`.avif`);if(n&&!G)continue;let o;try{let e=await(await fetch(a)).blob();o=await createImageBitmap(e,{premultiplyAlpha:r?`premultiply`:`none`,colorSpaceConversion:`none`})}catch{if(n){G=!1;continue}o=new Image,o.src=a,await o.decode()}if(W||t.isContextLost())return;let s=t.createTexture();t.bindTexture(t.TEXTURE_2D,s),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,r),t.texImage2D(t.TEXTURE_2D,0,r?t.RGBA:t.RGB,r?t.RGBA:t.RGB,t.UNSIGNED_BYTE,o),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE);let c=r||e===`tree`;t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,c?t.LINEAR:t.LINEAR_MIPMAP_LINEAR),c||t.generateMipmap(t.TEXTURE_2D),U.set(e,s),`close`in o&&o.close(),i();return}},ue=async()=>{if(!le){le=!0;for(let e of[!1,!0])await Promise.allSettled(a.filter(t=>!!t.later===e).map(K));W||document.dispatchEvent(new Event(e))}},de=setTimeout(ue,250),fe=[],q=0,J=1;return{measure:(e,n)=>{let r=o.getBoundingClientRect();q=r.top+window.scrollY,J=Math.max(1,r.height-n);for(let e of fe.flat())t.deleteTexture(e.texture);let i=s.getBoundingClientRect(),a=Math.min(window.devicePixelRatio,2);fe=c.map(r=>[...r.querySelectorAll(`.app__word`)].map(r=>{let o=getComputedStyle(r),s=r.getBoundingClientRect(),c=parseFloat(o.fontSize)*.35,l=document.createElement(`canvas`);l.width=Math.max(1,Math.round((s.width+c*2)*a)),l.height=Math.max(1,Math.round((s.height+c*2)*a));let u=l.getContext(`2d`);u.scale(a,a),u.font=`${o.fontWeight} ${o.fontSize} ${o.fontFamily}`,u.fillStyle=`#fff`;let d=u.measureText(`H`),f=c+s.height/2+(d.fontBoundingBoxAscent-d.fontBoundingBoxDescent)/2,p=r.firstChild;if(r.dir===`rtl`)u.textAlign=`right`,u.direction=`rtl`,u.fillText(p.data,c+s.width,f);else{let e=document.createRange();for(let t=0;t<p.length;t++)e.setStart(p,t),e.setEnd(p,t+1),u.fillText(p.data[t],c+e.getBoundingClientRect().left-s.left,f)}let m=t.createTexture();t.bindTexture(t.TEXTURE_2D,m),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,l),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE);let h=s.left+s.width/2;return{texture:m,x:h/e*2-1,y:1-(s.top-i.top+s.height/2)/n*2,w:(s.width+c*2)/e,h:(s.height+c*2)/n,side:e<860?0:h<e/2?-1:1}}))},draw:(e,n)=>{let{width:i,height:a,aspect:o,time:s,still:c,scroll:d,pointer:f}=e;if(d>a*.15&&ue(),d<q-a*1.1||d>q+J+a*1.2)return;let p=i>=860,m=(d-q)/J*C.length,h=.36;t.bindVertexArray(oe),C.forEach((e,i)=>{let g=m-i;if(g<-.42||g>1.42)return;let _=N(-.4,.14,g),v=N(.86,1.4,g),y=N(.1,.36,g)*(1-N(.78,.95,g)),b=j((g-.1)/.8),x=N(-.02,.24,g)*(1-N(.8,.98,g)),S=p?.79:j(o*1.12/(E.w/E.h)/1,.38,.54),C=S*2*h*O/E.h,P=c?0:Math.sin(s*.8+i*2)*.012,ie=((1-_)*.42-v*.42)*(p?1:.4),ae=(p?-.02:.1)+P-(1-_)*2.3+v*2.3,se=ee(M(1.7,-.46,_)+b*.84+v*1.2+(c?0:f.x*.16*_),(c?0:-f.y*.08)*_+M(.3,.03,_)-v*.25,M(-.22,0,_)+v*.16),le=[ie*h*o*O,ae*h*O,-O];t.bindFramebuffer(t.FRAMEBUFFER,n.frame),t.viewport(0,0,n.w,n.h),t.enable(t.BLEND),t.blendFunc(t.ONE,t.ONE),r(z);let W=S*1.5;t.uniform4f(z.where(`uRect`),ie,ae,W*1.1/o,W),t.uniform1f(z.where(`uAlpha`),.5*_*(1-v)+.12*y),t.drawArrays(t.TRIANGLE_STRIP,0,4),t.blendFunc(t.ONE,t.ONE_MINUS_SRC_ALPHA),r(te),t.activeTexture(t.TEXTURE1),t.uniform1i(te.where(`uText`),1);let G=(d<q?(q-d)/a:d>q+J?(q+J-d)/a:0)*-2;for(let e of fe[i]??[])t.bindTexture(t.TEXTURE_2D,e.texture),t.uniform4f(te.where(`uRect`),e.x+e.side*(1-x)*.16,e.y+G+(1-x)*(e.side?0:-.12),e.w,e.h),t.uniform1f(te.where(`uAlpha`),x),t.drawArrays(t.TRIANGLE_STRIP,0,4);let K={x:S*.98/o,y:S*1.24},ue=[ie,ae,K.x,K.y],de=Math.min(1500,Math.round(n.h*K.y/2)*2);ce(Math.max(2,Math.round(de*K.x*n.w/(K.y*n.h))),de),t.bindFramebuffer(t.FRAMEBUFFER,V.frame),t.viewport(0,0,H.w,H.h),t.clearColor(0,0,0,0),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT);let Y=e=>{r(e),t.uniformMatrix3fv(e.where(`uTurn`),!1,se),t.uniform3f(e.where(`uAt`),le[0],le[1],le[2]),t.uniform1f(e.where(`uSize`),C),t.uniform4f(e.where(`uView`),...ue),t.uniform1i(e.where(`uPicture`),1),t.uniform2f(e.where(`uHalf`),T.w/2,T.h/2),t.uniform1f(e.where(`uRoundness`),E.round-w),t.uniform1f(e.where(`uPx`),2/(H.h*S*2/(K.y*2)/E.h))},X=U.get(e.key),Z=c?-.5:j(f.y>2?Math.sin(s*.42)*.85:f.x*1.35,-1,1);if(t.enable(t.DEPTH_TEST),t.depthFunc(t.LEQUAL),t.disable(t.BLEND),Y(l),t.bindVertexArray(B),X&&t.bindTexture(t.TEXTURE_2D,X),t.uniform1f(l.where(`uOn`),X?N(-.3,.02,g):0),t.uniform2f(l.where(`uSunAt`),e.key===`school`?Z*.36:9,.4-.2*Z*Z),t.drawArrays(t.TRIANGLES,0,re.length/7),t.bindVertexArray(oe),t.enable(t.BLEND),t.depthMask(!1),X){let n=e=>[((e.x+e.w/2)/1080-.5)*T.w,(.5-(e.y+e.h/2)/2255)*T.h,e.w/2160*T.w,e.h/4510*T.h],r=e=>1+e.lift*.5*y;Y(F),t.uniform3f(F.where(`uTone`),...e.under);for(let r of e.parts){let[e,i,a,o]=n(r);t.uniform4f(F.where(`uQuad`),e,i,a+.012,o+.012),t.uniform1f(F.where(`uLift`),D+.0014),t.uniform2f(F.where(`uCorner`),r.round/1080*T.w,.006),t.uniform1f(F.where(`uAlpha`),N(.02,.3,y)),t.drawArrays(t.TRIANGLE_STRIP,0,4)}t.uniform3f(F.where(`uTone`),0,0,0);for(let i of e.parts){let[e,a,o,s]=n(i),c=.03+i.lift*.22;t.uniform4f(F.where(`uQuad`),e,a-i.lift*.16*y,o*r(i)+c,s*r(i)+c),t.uniform1f(F.where(`uLift`),D+.002),t.uniform2f(F.where(`uCorner`),i.round/1080*T.w,c),t.uniform1f(F.where(`uAlpha`),.62*y),t.drawArrays(t.TRIANGLE_STRIP,0,4)}Y(u),t.bindTexture(t.TEXTURE_2D,X);for(let i of e.parts){let[e,a,o,s]=n(i),c=r(i);t.uniform4f(u.where(`uQuad`),e,a,o*c,s*c),t.uniform4f(u.where(`uFrom`),i.x/1080,i.y/2255,i.w/1080,i.h/2255),t.uniform1f(u.where(`uLift`),D+.003+i.lift*y),t.uniform1f(u.where(`uCorner`),i.round/1080*T.w*c),t.uniform1f(u.where(`uAlpha`),N(0,.08,y)),t.drawArrays(t.TRIANGLE_STRIP,0,4)}}let pe=U.get(`tree`);if(e.key===`school`&&X&&pe){let e=M(1,1.42,y),n=204/k.globe*T.w*e/1080,r=[-.25*y,(.5-1343/2255)*T.h-.12*y],i=k.foot+k.globe;Y(F),t.uniform4f(F.where(`uQuad`),r[0]-Z*.05*y,r[1]-.05*y,.27*e,.27*e),t.uniform1f(F.where(`uLift`),D+.002),t.uniform2f(F.where(`uCorner`),.2*e,.09*e),t.uniform1f(F.where(`uAlpha`),.42*y),t.drawArrays(t.TRIANGLE_STRIP,0,4),Y(I),t.bindTexture(t.TEXTURE_2D,pe),t.uniform4f(I.where(`uQuad`),r[0],r[1]+(i-k.h/2)*n,k.w/2*n,k.h/2*n),t.uniform1f(I.where(`uLift`),D+.004+.34*y);let a=j((Z*72+105)/26.25,0,7.999),o=Math.floor(a);t.uniform3i(I.where(`uAtCells`),o,Math.min(7,o+1),9),t.uniform3f(I.where(`uHow`),1-(a-o),a-o,.18),t.uniform1f(I.where(`uSway`),c?0:.008),t.uniform1f(I.where(`uAlpha`),N(-.3,.02,g)),t.drawArrays(t.TRIANGLE_STRIP,0,4)}let me=U.get(`press`),Q=me??U.get(`pose`);if(e.key===`coach`&&X&&Q){let e=M(1,1.98,y),n=.592*T.w*e/2,r=n*A.h/A.w,i=(.5-1712/2255)*T.h-.2*y;Y(F),t.uniform4f(F.where(`uQuad`),-.13*y,i+.02,.26*e,.075*e),t.uniform1f(F.where(`uLift`),D+.002),t.uniform2f(F.where(`uCorner`),.05,.07*e),t.uniform1f(F.where(`uAlpha`),.42),t.drawArrays(t.TRIANGLE_STRIP,0,4);let a=c?.9:s%3.3,o=a<1.1?a/1.1:a<1.35?1:a<2.95?1-(a-1.35)/1.6:0,l=Math.round(o*(A.poses-1));Y(L),t.bindTexture(t.TEXTURE_2D,Q),t.uniform4f(L.where(`uQuad`),-.13*y,i+r*.955,n,r),t.uniform1f(L.where(`uLift`),D+.004+.3*y),me?t.uniform4f(L.where(`uFrom`),l%A.cols/A.cols,Math.floor(l/A.cols)/A.rows,1/A.cols,1/A.rows):t.uniform4f(L.where(`uFrom`),0,0,1,1),t.uniform1f(L.where(`uAlpha`),N(-.3,.02,g)),t.drawArrays(t.TRIANGLE_STRIP,0,4)}e.key===`tasks`&&X&&(Y(R),t.uniform4f(R.where(`uQuad`),0,-.62,.84,.36),t.uniform1f(R.where(`uLift`),D+.36*y+.01),t.uniform1f(R.where(`uAlpha`),y),t.drawArrays(t.TRIANGLE_STRIP,0,4)),t.depthMask(!0),t.disable(t.DEPTH_TEST),t.bindFramebuffer(t.READ_FRAMEBUFFER,V.frame),t.bindFramebuffer(t.DRAW_FRAMEBUFFER,H.frame),t.blitFramebuffer(0,0,H.w,H.h,0,0,H.w,H.h,t.COLOR_BUFFER_BIT,t.NEAREST),t.bindFramebuffer(t.FRAMEBUFFER,n.frame),t.viewport(0,0,n.w,n.h),r(ne),t.bindTexture(t.TEXTURE_2D,H.texture),t.uniform1i(ne.where(`uText`),1),t.uniform4f(ne.where(`uRect`),...ue),t.blendFuncSeparate(t.ONE,t.ONE_MINUS_SRC_ALPHA,t.ZERO,t.ONE_MINUS_SRC_ALPHA),t.drawArrays(t.TRIANGLE_STRIP,0,4),t.disable(t.BLEND)}),t.bindVertexArray(null)},dispose(){W=!0,clearTimeout(de);for(let e of fe.flat())t.deleteTexture(e.texture);for(let e of U.values())t.deleteTexture(e);for(let e of[l,u,F,I,L,R,te,z,ne])t.deleteProgram(e.p);t.deleteFramebuffer(V.frame),t.deleteFramebuffer(H.frame),t.deleteRenderbuffer(V.colour),t.deleteRenderbuffer(V.depth),t.deleteTexture(H.texture),t.deleteBuffer(ie),t.deleteBuffer(ae),t.deleteVertexArray(B),t.deleteVertexArray(oe)}}}var I=16839,L=`${r}
in vec4 corner; /* two chances, the column (-1..1), the height in the pile (0..1) */
in vec4 column; /* where its pile stands and how high it lies, when it lands, one more chance */
uniform float uP, uWide, uTall, uBase, uDot, uNear, uPeak;
out float lit, soft;
void main() {
  float a = corner.x, b = corner.y;
  /* no order: a slow swirl that fills the screen, some of it close to the eye */
  float turn = uTime * (.10 + .16 * b) + a * 6.283;
  float far = .25 + 1.25 * sqrt(b);
  vec2 lost = vec2(cos(turn) * far * uAspect * .82, sin(turn * 1.0 + b * 9.) * far * .62 + .12);
  lost += .06 * vec2(sin(uTime * .7 + b * 40.), cos(uTime * .6 + a * 40.));
  float close_ = pow(fract(a * 17.3 + b * 5.1), 6.);
  /* order: its own place in the curve */
  vec2 home = vec2(column.x * uWide, uBase + column.y * uTall);
  float t = clamp((uP - column.z * .72) / .28, 0., 1.);
  float over = smoothstep(0., .34, t);
  float drop = clamp((t - .30) / .70, 0., 1.);
  drop = drop * drop * (2.2 - 1.2 * drop);
  float start = max(home.y + .5, .82 + .42 * column.w);
  vec2 above = vec2(home.x + (column.w - .5) * .03 * (1. - drop), mix(start, home.y, drop));
  vec2 p = mix(lost, above, over);
  float there = step(1., t);
  /* a hand through the sand */
  vec2 hand = vec2(uPointer.x * uAspect, uPointer.y), away = p - hand;
  float near = exp(-dot(away, away) * 26.);
  p += normalize(away + 1e-4) * near * .085;
  lit = mix(.34 + .42 * b, .42 + .58 * column.y / max(uPeak, .01), smoothstep(.2, 1., t)) + near * .5;
  lit += .55 * exp(-pow((t - .97) / .05, 2.)) * (1. - there) + .25 * exp(-pow(abs(column.x) * 2.2 - fract(uTime * .11) * 3.4, 2.) * 22.) * there;
  float big = mix(1. + close_ * 5., 1., over);
  soft = mix(close_, 0., over);
  gl_Position = vec4(p.x / uAspect, p.y, 0., 1.);
  gl_PointSize = max(1.5, uDot * big);
}`,R=`${r}
in float lit, soft;
out vec4 color;
uniform float uAlpha;
void main() {
  float r = length(gl_PointCoord - .5) * 2.;
  float a = smoothstep(1., mix(.62, .0, soft), r) * mix(1., .30, soft) * uAlpha;
  if (a < .01) discard;
  vec3 c = ramp(uSea, .30 + .62 * lit);
  color = vec4(c, 1) * a;
}`;function te({gl:e,program:t,common:n}){let r=document.querySelector(`[data-scene='sand']`),i=r?.querySelector(`[data-count]`),a=r?.querySelector(`.sand__ground`);if(!r||!a)return null;let o=t(L,R),s=e.createBuffer(),c=e.createVertexArray(),l=0,u=1,d=-.6,f=.9,p=1,m=.008,h=``,g=new Float32Array,_=-1,v=(t,n)=>{let r=`${t.toFixed(3)} ${n.toFixed(3)}`;if(r===h)return;h=r;let i=.34,a=e=>{let r=Math.floor(t/e),a=0;for(let o=-r;o<=r;o++)a+=Math.floor(n*Math.exp(-((o*e/t/i)**2)/2)/e);return a},[o,l]=[.001,.05];for(let e=0;e<40;e++){let e=(o+l)/2;a(e)>16839?o=e:l=e}m=o;let u=Math.floor(t/m),d=[];for(let e=-u;e<=u;e++){let r=Math.floor(n*Math.exp(-((e*m/t/i)**2)/2)/m);for(let i=0;i<r;i++)d.push([e*m/t,(i+.5)*m/n])}let f=11,p=()=>(f=f*16807%2147483647)/2147483647;d.sort((e,t)=>e[1]-t[1]||e[0]-t[0]),d.length=Math.min(d.length,I);let _=new Float32Array(I*8);g=new Float32Array(I),d.forEach(([e,t],n)=>{let r=Math.min(1,Math.max(0,t*.86+Math.abs(e)*.1+p()*.14));g[n]=r*.72+.28,_.set([p(),p(),e,t,e,t,r,p()],n*8)}),g.sort(),e.bindVertexArray(c),e.bindBuffer(e.ARRAY_BUFFER,s),e.bufferData(e.ARRAY_BUFFER,_,e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,4,e.FLOAT,!1,32,0),e.enableVertexAttribArray(1),e.vertexAttribPointer(1,4,e.FLOAT,!1,32,16),e.bindVertexArray(null)};return{measure(e,t){let n=r.getBoundingClientRect(),i=r.firstElementChild.getBoundingClientRect(),o=a.getBoundingClientRect();l=n.top+window.scrollY,u=Math.max(1,n.height-t),d=1-(o.bottom-i.top)/t*2,f=o.height/t*2,p=o.width/t,v(p,f)},draw({height:t,h:r,still:a,scroll:s}){if(s<l-t||s>l+u+t)return;let h=a?1:Math.min(1,Math.max(0,(s-l+t*.25)/(u*.86+t*.25))),v=s<l?(l-s)/t:s>l+u?(l+u-s)/t:0;if(n(o),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),e.uniform1f(o.where(`uP`),h),e.uniform1f(o.where(`uWide`),p),e.uniform1f(o.where(`uTall`),f),e.uniform1f(o.where(`uPeak`),1),e.uniform1f(o.where(`uBase`),d-v*2),e.uniform1f(o.where(`uDot`),m*r/2*.86),e.uniform1f(o.where(`uAlpha`),Math.min(1,Math.max(0,1.15-Math.max(0,v)*1.3))),e.bindVertexArray(c),e.drawArrays(e.POINTS,0,I),e.bindVertexArray(null),e.disable(e.BLEND),i){let[e,t]=[0,I];for(;e<t;){let n=e+t>>1;g[n]<=h?e=n+1:t=n}e!==_&&(i.textContent=(_=e).toLocaleString(`en`))}},quit(){i&&(i.textContent=I.toLocaleString(`en`))},dispose(){this.quit?.(),e.deleteProgram(o.p),e.deleteBuffer(s),e.deleteVertexArray(c)}}}var z=20,ne=`${r}
in vec2 corner;
uniform vec4 uRect;
out vec2 at; /* in half screen heights, from the middle of the row */
void main() { at = corner * uRect.zw * vec2(uAspect, 1.); gl_Position = vec4(uRect.xy + corner * uRect.zw, 0., 1.); }`,re=`${r}
in vec2 at;
out vec4 color;
uniform vec4 uRect;
uniform float uNow[${z}], uFrozen[${z}], uCount, uPx, uAlarm;
void main() {
  vec2 half_ = uRect.zw * vec2(uAspect, 1.);
  float room = .035;
  float gap = 2. * half_.x / uCount;
  float i = clamp(floor((at.x + half_.x) / gap), 0., uCount - 1.);
  float x = at.x + half_.x - (i + .5) * gap;
  float r = min(gap * .36, .085), low = -half_.y + room, high = half_.y - room;
  float mid = (low + high) * .5, span = (high - low) * .5;
  float d = length(vec2(x, max(abs(at.y - mid) - (span - r), 0.))) - r;
  float u = x / r;
  float now = uNow[int(i)], frozen = uFrozen[int(i)];
  float inner = r - .010, base = low + .010, tall = high - low - .02;
  float level = base + tall * now + .0035 * sin(uTime * 2.4 + i * 1.7 + u * 2.2) * step(.01, now);
  float ring = base + tall * frozen;
  float bow = -.18 * r * (1. - u * u); /* a level surface seen a little from above */
  vec3 red = vec3(1., .24, .17);
  float over = smoothstep(.004, .02, now - frozen);

  vec4 o = vec4(0);
  /* what stands in the tube */
  float din = length(vec2(x, max(abs(at.y - mid) - (span - .010 - inner), 0.))) - inner;
  float full = smoothstep(uPx, -uPx, din) * smoothstep(uPx * 1.5, -uPx * 1.5, at.y - level - bow);
  if (full > 0.) {
    float v = clamp((at.y - base) / max(level - base, .001), 0., 1.);
    vec3 c = ramp(uSea, .16 + .52 * v * v);
    float hot = over * smoothstep(-.004, .004, at.y - ring);
    c = mix(c, red * mix(.62, 1., smoothstep(ring, level, at.y)), hot);
    c *= 1. - .42 * over * (1. - hot) * uAlarm;
    c *= .58 + .55 * sqrt(max(0., 1. - u * u));
    c += (hot > .5 ? vec3(1., .8, .74) : uSea[5]) * .9 * exp(-pow((at.y - level - bow) / .0075, 2.));
    o = vec4(c, 1) * full * .96;
  }
  /* the glass */
  float glass = smoothstep(uPx, -uPx, d);
  if (glass > 0.) {
    float edge = pow(clamp(abs(u), 0., 1.), 7.);
    vec3 c = mix(uSea[2], uSea[5], .55) * edge * .62 + uSea[5] * .42 * exp(-pow((u + .52) / .10, 2.)) + uSea[4] * .16 * exp(-pow((u - .45) / .16, 2.));
    c += uSea[5] * .7 * smoothstep(-uPx * 4., -uPx, d) * smoothstep(low, high, at.y);
    float a = .10 + .30 * edge;
    o = vec4(c + o.rgb * (1. - a * .4), max(o.a, a)) * glass + o * (1. - glass);
  }
  /* the frozen month */
  float line = at.y - ring - bow * 1.1;
  float mark = smoothstep(uPx * 2.1, uPx * .7, abs(line)) * smoothstep(r * 1.28, r * 1.24, abs(x));
  vec3 m = mix(vec3(1), red * 1.05, over * uAlarm);
  o = vec4(m, 1) * mark + o * (1. - mark);
  float halo = exp(-abs(line) * 55.) * smoothstep(r * 1.5, r * .4, abs(x)) * .22;
  o.rgb += m * halo * uGlow;
  /* red light spills out of the ones that moved */
  o.rgb += red * over * uAlarm * .30 * exp(-max(d, 0.) * 16.) * exp(-abs(at.y - level) * 5.);
  color = o;
}`;function ie({gl:e,program:t,common:n}){let r=document.querySelector(`.tubes`);if(!r)return null;let i=t(ne,re),a={top:0,left:0,width:1,height:1},o=new Float32Array(z),s=new Float32Array(z),c=new Float32Array(z),l=[],u=``,d=0,f=0,p=0;return{measure(){let e=r.getBoundingClientRect();a={top:e.top+window.scrollY,left:e.left,width:e.width,height:e.height}},draw({width:t,height:m,h,time:g,still:_,scroll:v}){let y=a.top-v;if(y>m||y+a.height<0){y>m*1.4&&(f=0);return}let b=r.dataset.levels??``;if(b!==u){u=b;let{now:e,frozen:t}=JSON.parse(b);l=e,c.set(t)}let x=Math.min(.05,Math.max(0,g-d));d=g;let S=Math.min(1,Math.max(0,(m*.92-y)/(m*.55)));f=_?1:Math.max(f,S);let C=0;l.forEach((e,t)=>{let n=e*Math.min(1,Math.max(0,f*1.9-t/l.length*.9));C=Math.max(C,e-c[t]),_?o[t]=n:(s[t]+=((n-o[t])*95-s[t]*13)*x,o[t]+=s[t]*x)}),p+=(+(C>.004)-p)*(_?1:1-Math.exp(-x*7)),n(i),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),e.uniform4f(i.where(`uRect`),(a.left+a.width/2)/t*2-1,1-(y+a.height/2)/m*2,a.width/t,(a.height+16)/m),e.uniform1fv(i.where(`uNow`),o),e.uniform1fv(i.where(`uFrozen`),c),e.uniform1f(i.where(`uCount`),l.length),e.uniform1f(i.where(`uPx`),2/h),e.uniform1f(i.where(`uAlarm`),p),e.drawArrays(e.TRIANGLE_STRIP,0,4),e.disable(e.BLEND)},dispose(){e.deleteProgram(i.p)}}}var B=.36,ae=.08,oe=.275,se=[{z:-16,gap:1.02,radius:.42},{z:-9,gap:.94,radius:.4},{z:-4,gap:.88,radius:.38},{z:0,gap:.82,radius:.36}],V=(e,t=0,n=1)=>Math.min(n,Math.max(t,e)),H=(e,t,n)=>e+(t-e)*n,ce=(e,t,n)=>{let r=V((n-e)/(t-e));return r*r*(3-2*r)},U=e=>t[e].tones.flatMap(e=>[1,3,5].map(t=>parseInt(e.slice(t,t+2),16)/255));function le(e,{name:t,light:r,files:l,still:u,onLost:d}){let f=e.getContext(`webgl2`,{alpha:!1,antialias:!1,powerPreference:`high-performance`});if(!f)throw Error(`WebGL 2 is not available`);let p=f,m=(e,t)=>{let n=p.createProgram();for(let[r,i]of[[p.VERTEX_SHADER,e],[p.FRAGMENT_SHADER,t]]){let e=p.createShader(r);p.shaderSource(e,i),p.compileShader(e),p.attachShader(n,e),p.deleteShader(e)}if(p.bindAttribLocation(n,0,`corner`),p.bindAttribLocation(n,1,`column`),p.linkProgram(n),!p.getProgramParameter(n,p.LINK_STATUS)){let e=p.getAttachedShaders(n)?.map(e=>p.getShaderInfoLog(e)).join(`
`);throw Error(e||p.getProgramInfoLog(n)||`shader did not link`)}let r=new Map;return{p:n,where:e=>(r.has(e)||r.set(e,p.getUniformLocation(n,e)),r.get(e))}},h=m(n,i),g=m(a,o),_=m(n,s),v=m(n,c),y=p.createBuffer();p.bindBuffer(p.ARRAY_BUFFER,y),p.bufferData(p.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),p.STATIC_DRAW);let b=p.createBuffer(),x=p.createVertexArray(),S=p.createVertexArray();for(let e of[x,S])p.bindVertexArray(e),p.bindBuffer(p.ARRAY_BUFFER,y),p.enableVertexAttribArray(0),p.vertexAttribPointer(0,2,p.FLOAT,!1,0,0);p.bindBuffer(p.ARRAY_BUFFER,b),p.enableVertexAttribArray(1),p.vertexAttribPointer(1,4,p.FLOAT,!1,0,0),p.vertexAttribDivisor(1,1);let C=()=>{let e=p.createTexture(),t=p.createFramebuffer();p.bindTexture(p.TEXTURE_2D,e),p.texParameteri(p.TEXTURE_2D,p.TEXTURE_MIN_FILTER,p.LINEAR),p.texParameteri(p.TEXTURE_2D,p.TEXTURE_WRAP_S,p.CLAMP_TO_EDGE),p.texParameteri(p.TEXTURE_2D,p.TEXTURE_WRAP_T,p.CLAMP_TO_EDGE),p.bindFramebuffer(p.FRAMEBUFFER,t),p.framebufferTexture2D(p.FRAMEBUFFER,p.COLOR_ATTACHMENT0,p.TEXTURE_2D,e,0);let n={texture:e,frame:t,w:1,h:1,size(t,r){n.w=Math.max(1,Math.round(t)),n.h=Math.max(1,Math.round(r)),p.bindTexture(p.TEXTURE_2D,e),p.texImage2D(p.TEXTURE_2D,0,p.RGBA,n.w,n.h,0,p.RGBA,p.UNSIGNED_BYTE,null)}};return n},w=C(),T=C(),E=C(),D=C(),O=p.createTexture();p.bindTexture(p.TEXTURE_2D,O),p.texParameteri(p.TEXTURE_2D,p.TEXTURE_MIN_FILTER,p.LINEAR),p.texParameteri(p.TEXTURE_2D,p.TEXTURE_WRAP_S,p.CLAMP_TO_EDGE),p.texParameteri(p.TEXTURE_2D,p.TEXTURE_WRAP_T,p.CLAMP_TO_EDGE);let k=0,A=0,j=1,M=20,N={horizon:0,peak:0},ee={horizon:0,peak:0},P=1,I=0,L=0,R=[],z=0,ne=1,re=1/0,le=r,W=()=>{let e=Math.min(window.devicePixelRatio,2),n=document.createElement(`canvas`);n.width=Math.round(k*e),n.height=Math.round(A*e);let r=n.getContext(`2d`),i=getComputedStyle(t);r.scale(e,e),r.font=`${i.fontWeight} ${i.fontSize} ${i.fontFamily}`,r.fillStyle=`#fff`;let a=r.measureText(`H`).fontBoundingBoxAscent,o=document.createRange(),s=[];for(let e of t.children){s.push(e.getBoundingClientRect());let t=e.firstChild;for(let e=0;e<t.length;e++){o.setStart(t,e),o.setEnd(t,e+1);let n=o.getBoundingClientRect();r.fillText(t.data[e],n.left,n.top+window.scrollY+a)}}let[c,l]=s;L=Math.abs(c.top-l.top)<c.height/2?(c.right+l.left)/k-1:.1,p.bindTexture(p.TEXTURE_2D,O),p.texImage2D(p.TEXTURE_2D,0,p.RGBA,p.RGBA,p.UNSIGNED_BYTE,n)},G=()=>{let e=[],t=7,n=()=>(t=t*16807%2147483647)/2147483647;for(let{z:t,gap:r,radius:i}of se){let a=Math.ceil((M-t)*B*j*1.04/r);for(let o=-a;o<=a;o++)e.push((o+.5)*r,t,i,n())}I=e.length/4,p.bindBuffer(p.ARRAY_BUFFER,b),p.bufferData(p.ARRAY_BUFFER,new Float32Array(e),p.STATIC_DRAW)},K=()=>{let t=Math.sqrt(27e5/(k*A)),n=Math.min(window.devicePixelRatio,2,t)*P;e.width=Math.round(k*n),e.height=Math.round(A*n),w.size(e.width,e.height),T.size(e.width/2,e.height/2),E.size(e.width/4,e.height/4),D.size(e.width/4,e.height/4)},ue=(e,t)=>{let n=e=>1-2*e/A;return{horizon:n(e)+ae/B,peak:Math.max(1,(n(t)-n(e))*M*B-.3)}},de=()=>{let e=e=>e.getBoundingClientRect().top+window.scrollY;R=[],re=1/0;for(let t of document.querySelectorAll(`[data-light]`))t.dataset.scene!==`hero`&&(t.dataset.scene===`surface`?(re=e(t),le=t.dataset.light):R.push({top:e(t),tones:U(t.dataset.light)}));z=R[1]?.top??A*3;let n=document.querySelector(`.jobs .chart`)?.getBoundingClientRect();ne=n?n.width/k:.9;let r=e=>document.querySelector(e).getBoundingClientRect(),i=t.lastElementChild.getBoundingClientRect();N=ue(r(`.hero__foot`).top+window.scrollY,i.top+i.height*.5+window.scrollY);let a=document.documentElement.scrollHeight-A-window.scrollY,o=r(`.contact__mail`);ee=ue(o.top+o.height/2-a,r(`.contact h2`).bottom+A*.045-a)},fe=()=>{let t=e.clientWidth,n=e.clientHeight;if(!(!t||!n)){(t!==k||n!==A)&&(k=t,A=n,j=t/n,M=H(30,20,V((j-.45)/.55)),K(),G(),W()),de(),ve?.measure(k,A);for(let e of ye)e.measure(k,A);ke()}},q=u?8:0,J=window.scrollY,Y=u||J>window.innerHeight/2?1:0,X=U(r),Z=[...X],pe=!1,me=null,Q={x:0,y:3,seen:!1},he={x:0,y:3},$={lean:0,fit:1,cam:0,horizon:0,line:0,sun:0,scroll:0,glow:1,sea:Z},ge=e=>{p.useProgram(e.p),p.uniform1f(e.where(`uTime`),q),p.uniform1f(e.where(`uAspect`),j),p.uniform1f(e.where(`uTan`),B),p.uniform1f(e.where(`uDist`),M),p.uniform1f(e.where(`uFit`),$.fit),p.uniform1f(e.where(`uLean`),$.lean),p.uniform1f(e.where(`uCam`),$.cam),p.uniform1f(e.where(`uHorizon`),$.horizon),p.uniform1f(e.where(`uLine`),$.line),p.uniform1f(e.where(`uSun`),$.sun),p.uniform1f(e.where(`uScroll`),$.scroll),p.uniform1f(e.where(`uGlow`),$.glow),p.uniform2f(e.where(`uPointer`),he.x,he.y),p.uniform3fv(e.where(`uAir`),Z),p.uniform3fv(e.where(`uSea`),$.sea),p.uniform1i(e.where(`uName`),0)},_e={gl:p,program:m,common:ge,wake:()=>ke()},ve=F(_e,l),ye=[ie(_e),te(_e)].filter(e=>e!==null),be=()=>{let t=J,n=A*.95,r=V(t/n),i=r*r*(3-2*r),a=ae*M*(1-i),o=N.horizon*(1-i);if(t>n){let e=(t-n)/A;a=-oe*M*(e-.35*(1-Math.exp(-e/.35)))}let s=H(-1.3,1.3,V((t-A*.45)/A)),c=N.peak,l=1,d=(t+A*.55-re)/(A*.42);d>-1&&(l=ce(0,1,Math.abs(d)));let f=d>0;f&&(a=ae*M,o=ee.horizon,s=-1.3,c=ee.peak),f!==pe&&(pe=f,Z.splice(0,Z.length,...f?U(le):X));let m=t+A*.5,y=R[0]?.tones??Z;for(let e of R.slice(1)){let t=ce(e.top-A*.3,e.top+A*.3,m);t>0&&(y=y.map((n,r)=>H(n,e.tones[r],t)))}let b=ce(z-A*1.1,z-A*.2,t),C=Math.max(b,.8*ce(A*.75,A*1.2,t)),P=M*B*j,F=V(c/(M*B*.6),.4,1),te=V(j/1.4,.42,1)*(f?F:1),ie=f?H(.1,1,ce(re-A*.34,re-A*.08,t)):1,se=(1-(1-Y)**3)*ie;Object.assign($,{lean:u?0:he.x*.55,fit:te,cam:a,horizon:o,line:s,sun:f?.4:L,scroll:f?9:window.scrollY/A,glow:H(.25,1,se),sea:y});let W=t=>{p.bindFramebuffer(p.FRAMEBUFFER,t?.frame??null),p.viewport(0,0,t?.w??e.width,t?.h??e.height)},G=(e,t)=>{p.activeTexture(p.TEXTURE0+e),p.bindTexture(p.TEXTURE_2D,t)},K=(e,t)=>{ge(g);let n=g.where;p.uniform1f(n(`uMean`),(f?.4:me??L)*P),p.uniform1f(n(`uSpread`),Math.min(3.1,P*.33)),p.uniform1f(n(`uPeak`),c*se),p.uniform1f(n(`uApart`),f?.7:b*1.6),p.uniform1f(n(`uSplit`),f?.4*P:0),p.uniform1f(n(`uEdge`),ne),p.uniform1f(n(`uFlip`),e),p.uniform1f(n(`uPixel`),2/t.w),p.uniform1f(n(`uCalm`),C),p.enable(p.BLEND),p.blendFunc(p.ONE,p.ONE_MINUS_SRC_ALPHA),p.bindVertexArray(S),p.drawArraysInstanced(p.TRIANGLE_STRIP,0,4,I),p.disable(p.BLEND),p.bindVertexArray(x)};p.bindVertexArray(x),G(0,O),s<1.3&&(W(T),p.clearColor(0,0,0,0),p.clear(p.COLOR_BUFFER_BIT),K(-1,T)),W(w),ge(h),G(1,T.texture),p.uniform1i(h.where(`uMirror`),1),p.drawArrays(p.TRIANGLE_STRIP,0,4),G(1,E.texture),K(1,w);let ue={width:k,height:A,aspect:j,w:e.width,h:e.height,time:q,still:u,scroll:t,pointer:he};ve?.draw(ue,w),W(w);for(let e of ye)p.bindVertexArray(x),e.draw(ue);p.bindVertexArray(x),p.activeTexture(p.TEXTURE0),G(0,O),p.useProgram(_.p),p.uniform1i(_.where(`uImage`),1);let de=(e,t,n,r,i)=>{W(t),G(1,e.texture),p.uniform2f(_.where(`uStep`),n/t.w,r/t.h),p.uniform1f(_.where(`uCut`),i),p.drawArrays(p.TRIANGLE_STRIP,0,4)};de(w,E,1,0,.42),de(E,D,0,1,0),de(D,E,2.4,0,0),de(E,D,0,2.4,0),W(null),ge(v),G(1,w.texture),G(2,D.texture),p.uniform1i(v.where(`uImage`),1),p.uniform1i(v.where(`uBloom`),2),p.uniform1f(v.where(`uShade`),l),p.drawArrays(p.TRIANGLE_STRIP,0,4)},xe=0,Se=!1,Ce=!1,we=0,Te={frames:0,time:0},Ee=()=>{Se=!0;for(let e of ye)e.quit?.();d()},De=e=>{if(Te.frames++,Te.time+=e,Te.frames<45)return;let t=Te.time/Te.frames;t>.024&&P>.5?(P*=.75,K()):t>.05&&Ee(),Te.frames=Te.time=0},Oe=e=>{xe=0;let t=Math.min(.1,Math.max(0,e-we)/1e3);we=e;let n=e=>1-Math.exp(-t*e);if(u)J=window.scrollY,X.forEach((e,t)=>!pe&&(Z[t]=e));else{Ce||De(t),q+=t,Y=Math.min(1,Y+t/2.6),J+=(window.scrollY-J)*n(10),pe||X.forEach((e,t)=>Z[t]+=(e-Z[t])*n(3.2));let e=Q.seen?H(L,Q.x,.85):L+Math.sin(q*.35)*.05;me=me===null?e:me+(e-me)*n(2.4),he.x+=(Q.x-he.x)*n(6),he.y+=(Q.y-he.y)*n(6)}be(),!u&&(!Ce||Math.abs(window.scrollY-J)>.5)&&ke()};function ke(){xe||!k||Se||(performance.now()-we>200&&(we=performance.now()),xe=requestAnimationFrame(Oe))}let Ae=e=>{u||e.pointerType!==`mouse`||(Q.x=e.clientX/k*2-1,Q.y=1-e.clientY/A*2,Q.seen=!0)},je=()=>{Q.seen=!1,Q.y=3},Me=e=>{e.preventDefault(),cancelAnimationFrame(xe),Ee()},Ne=()=>{k=0,fe()};document.fonts.addEventListener(`loadingdone`,Ne);let Pe=new ResizeObserver(fe);return Pe.observe(e),Pe.observe(document.body),window.addEventListener(`scroll`,ke,{passive:!0}),window.addEventListener(`pointermove`,Ae,{passive:!0}),document.documentElement.addEventListener(`pointerleave`,je),e.addEventListener(`webglcontextlost`,Me),fe(),{relight(e){X=U(e),ke()},rest(e){Ce=e,ke()},dispose(){cancelAnimationFrame(xe),document.fonts.removeEventListener(`loadingdone`,Ne),Pe.disconnect(),window.removeEventListener(`scroll`,ke),window.removeEventListener(`pointermove`,Ae),document.documentElement.removeEventListener(`pointerleave`,je),e.removeEventListener(`webglcontextlost`,Me),ve?.dispose();for(let e of ye)e.dispose();for(let e of[h,g,_,v])p.deleteProgram(e.p);for(let e of[w,T,E,D])p.deleteTexture(e.texture),p.deleteFramebuffer(e.frame);p.deleteTexture(O),p.deleteBuffer(y),p.deleteBuffer(b),p.deleteVertexArray(x),p.deleteVertexArray(S)}}}export{le as createScene};