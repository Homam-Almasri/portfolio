import{n as e,r as t,t as n}from"./index-Bzm_ObTQ.js";var r=!0,i=Promise.resolve(),a=e=>void(i=e),o=()=>i;async function s(e,t=!1,n=!1){for(let i of e){let e=i.endsWith(`.avif`);if(!(e&&!r))try{let e=await(await fetch(i,{priority:n?`high`:`auto`})).blob();return await createImageBitmap(e,{premultiplyAlpha:t?`premultiply`:`none`,colorSpaceConversion:`none`})}catch{if(e){r=!1;continue}let t=new Image;return t.src=i,await t.decode(),t}}return null}var c=`#version 300 es
in vec2 corner;
out vec2 q;
void main() { q = corner; gl_Position = vec4(corner, 0., 1.); }`,l=`#version 300 es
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
`,u=`${l}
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
}`,d=`${l}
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
}`,f=`${l}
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
}`,p=`#version 300 es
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
}`,m=`${l}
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
}`,h=`
uniform mat3 uTurn;
uniform vec3 uAt;
uniform vec4 uView; /* the part of the screen its own sheet shows: middle, half size */
uniform float uSize;
vec4 stand(vec3 p) {
  float away = -p.z, n = 6., f = 24.;
  vec2 s = vec2(p.x / (uTan * uAspect), p.y / uTan);
  return vec4((s - uView.xy * away) / uView.zw, (away * (f + n) - 2. * f * n) / (f - n), away);
}`,g=`
float roundBox(vec2 p, vec2 half_, float r) {
  vec2 d = abs(p) - half_ + r;
  return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r;
}`,_=`${l}${h}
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
}`,v=`${l}${g}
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
}`,y=`${l}${h}
in vec2 corner;
uniform vec4 uQuad; /* middle and half size on the face */
uniform float uLift;
out vec2 uv, at;
void main() {
  at = corner * uQuad.zw;
  uv = vec2(corner.x, -corner.y) * .5 + .5;
  gl_Position = stand(uTurn * (vec3(uQuad.xy + at, uLift) * uSize) + uAt);
}`,b=`${l}${g}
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
}`,x=`${l}${g}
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
}`,S=`${l}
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
}`,C=`${l}
in vec2 uv, at;
out vec4 color;
uniform sampler2D uPicture;
uniform vec4 uFrom;
uniform float uAlpha;
void main() {
  vec4 c = texture(uPicture, uFrom.xy + clamp(uv, .004, .996) * uFrom.zw);
  if (c.a < .004) discard;
  color = c * uAlpha;
}`,w=`${l}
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
}`,T=`${l}
in vec2 corner;
uniform vec4 uRect;
out vec2 uv, k;
void main() { k = corner; uv = corner * .5 + .5; gl_Position = vec4(uRect.xy + corner * uRect.zw, 0., 1.); }`,E=`${l}
in vec2 uv, k;
out vec4 color;
uniform sampler2D uText;
uniform float uAlpha;
void main() { color = vec4(mix(uSea[5], vec3(1), .35), 1) * texture(uText, vec2(uv.x, 1. - uv.y)).a * uAlpha; }`,ee=`${l}
in vec2 uv, k;
out vec4 color;
uniform float uAlpha;
void main() {
  float r = dot(k, k), fall = max(0., 1. - r);
  color = vec4(mix(uSea[1], uSea[3], exp(-r * 5.)) * exp(-r * 2.6) * fall * fall * uAlpha, 0.);
}`,D=`${l}
in vec2 uv, k;
out vec4 color;
uniform sampler2D uText;
void main() { color = texture(uText, uv); }`,O=[{key:`school`,under:[.8,.87,.78],parts:[{x:48,y:1710,w:984,h:142,round:71,lift:.14}]},{key:`tasks`,under:[.045,.02,.026],parts:[{x:36,y:1303,w:1006,h:214,round:58,lift:.1},{x:36,y:1549,w:1006,h:215,round:58,lift:.06},{x:29,y:2024,w:1021,h:200,round:100,lift:.12},{x:36,y:463,w:1006,h:227,round:100,lift:.17},{x:36,y:861,w:1006,h:265,round:58,lift:.27}]},{key:`coach`,under:[1,.502,.267],parts:[{x:55,y:1781,w:309,h:216,round:62,lift:.08},{x:384,y:1781,w:310,h:216,round:62,lift:.11},{x:716,y:1781,w:310,h:216,round:62,lift:.14},{x:55,y:2027,w:186,h:186,round:93,lift:.1},{x:265,y:2027,w:551,h:186,round:93,lift:.13},{x:840,y:2027,w:186,h:186,round:93,lift:.16}]}],k=.032,A={w:1-2*k,h:(1-2*k)*2255/1080},j={w:1,h:A.h+2*k,deep:.1,round:.165},M=j.deep/2,te=13,N={w:512,h:883,foot:547,globe:158,unit:441.5},P={cols:10,rows:3,poses:30,w:372,h:635},F=(e,t=0,n=1)=>Math.min(n,Math.max(t,e)),I=(e,t,n)=>e+(t-e)*n,L=(e,t,n)=>{let r=F((n-e)/(t-e));return r*r*(3-2*r)},ne=(e,t,n)=>{let[r,i]=[Math.cos(e),Math.sin(e)],[a,o]=[Math.cos(t),Math.sin(t)],[s,c]=[Math.cos(n),Math.sin(n)],l=[[s*r-c*o*i,-c*a,s*i+c*o*r],[c*r+s*o*i,s*a,c*i-s*o*r],[-a*i,o,a*r]];return new Float32Array([l[0][0],l[1][0],l[2][0],l[0][1],l[1][1],l[2][1],l[0][2],l[1][2],l[2][2]])},R=()=>{let{w:e,h:t,deep:n,round:r}=j,i=n=>{let i=[],a=Math.max(.001,r-n);for(let[n,o,s]of[[e/2-r,t/2-r,0],[-e/2+r,t/2-r,90],[-e/2+r,-t/2+r,180],[e/2-r,-t/2+r,270]])for(let e=0;e<=12;e++){let t=(s+90*e/12)*Math.PI/180;i.push([n+Math.cos(t)*a,o+Math.sin(t)*a,Math.cos(t),Math.sin(t)])}return i},a=.026,o=[];for(let e=0;e<=5;e++){let t=e/5*(Math.PI/2);o.push([a*(1-Math.sin(t)),n/2-a*(1-Math.cos(t)),Math.sin(t),Math.cos(t)])}for(let[e,t,n,r]of[...o].reverse())o.push([e,-t,n,-r]);let s=[],c=(e,[,t,n,r])=>s.push(e[0],e[1],t,e[2]*n,e[3]*n,r,0),l=o.map(([e])=>i(e)),u=l[0].length;for(let e=0;e+1<o.length;e++)for(let t=0;t<u;t++){let n=(t+1)%u;c(l[e][t],o[e]),c(l[e+1][t],o[e+1]),c(l[e][n],o[e]),c(l[e][n],o[e]),c(l[e+1][t],o[e+1]),c(l[e+1][n],o[e+1])}for(let e of[1,-1]){let t=l[0];for(let r=0;r<u;r++){let i=(r+1)%u;for(let a of[[0,0],t[r],t[i]])s.push(a[0],a[1],e*n/2,0,0,e,+(e>0))}}return new Float32Array(s)};function re({gl:e,program:n,common:r,wake:i},a){let c=document.querySelector(`[data-scene='apps']`),l=c?.firstElementChild;if(!c||!l)return null;let u=[...l.querySelectorAll(`[data-app]`)],d=n(_,v),f=n(y,b),p=n(y,x),m=n(y,S),h=n(y,C),g=n(y,w),re=n(T,E),z=n(T,ee),ie=n(T,D),ae=R(),oe=e.createBuffer(),B=e.createVertexArray();e.bindVertexArray(B),e.bindBuffer(e.ARRAY_BUFFER,oe),e.bufferData(e.ARRAY_BUFFER,ae,e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,3,e.FLOAT,!1,28,0),e.enableVertexAttribArray(1),e.vertexAttribPointer(1,4,e.FLOAT,!1,28,12);let V=e.createBuffer(),H=e.createVertexArray();e.bindVertexArray(H),e.bindBuffer(e.ARRAY_BUFFER,V),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),e.bindVertexArray(null);let se=Math.min(4,e.getParameter(e.MAX_SAMPLES)),U={frame:e.createFramebuffer(),colour:e.createRenderbuffer(),depth:e.createRenderbuffer()},W={frame:e.createFramebuffer(),texture:e.createTexture(),w:0,h:0},ce=(t,n)=>{W.w===t&&W.h===n||(W.w=t,W.h=n,e.bindRenderbuffer(e.RENDERBUFFER,U.colour),e.renderbufferStorageMultisample(e.RENDERBUFFER,se,e.RGBA8,t,n),e.bindRenderbuffer(e.RENDERBUFFER,U.depth),e.renderbufferStorageMultisample(e.RENDERBUFFER,se,e.DEPTH_COMPONENT16,t,n),e.bindFramebuffer(e.FRAMEBUFFER,U.frame),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,U.colour),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.RENDERBUFFER,U.depth),e.bindTexture(e.TEXTURE_2D,W.texture),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,t,n,0,e.RGBA,e.UNSIGNED_BYTE,null),e.bindFramebuffer(e.FRAMEBUFFER,W.frame),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,W.texture,0))},G=new Map,K=!1,q=!1,le=async({key:t,urls:n})=>{let r=t===`press`||t===`pose`,a=await s(n,r);if(!a||q||e.isContextLost())return;let o=e.createTexture();e.bindTexture(e.TEXTURE_2D,o),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,r),e.texImage2D(e.TEXTURE_2D,0,r?e.RGBA:e.RGB,r?e.RGBA:e.RGB,e.UNSIGNED_BYTE,a),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE);let c=r||t===`tree`;e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,c?e.LINEAR:e.LINEAR_MIPMAP_LINEAR),c||e.generateMipmap(e.TEXTURE_2D),G.set(t,o),`close`in a&&a.close(),i()},J=async()=>{if(!K){K=!0,await o();for(let e of[!1,!0])await Promise.allSettled(a.filter(t=>!!t.later===e).map(le));q||document.dispatchEvent(new Event(t))}},Y=setTimeout(J,250),X=[],Z=0,ue=1;return{measure:(t,n)=>{let r=c.getBoundingClientRect();Z=r.top+window.scrollY,ue=Math.max(1,r.height-n);for(let t of X.flat())e.deleteTexture(t.texture);let i=l.getBoundingClientRect(),a=Math.min(window.devicePixelRatio,2);X=u.map(r=>[...r.querySelectorAll(`.app__word`)].map(r=>{let o=getComputedStyle(r),s=r.getBoundingClientRect(),c=parseFloat(o.fontSize)*.35,l=document.createElement(`canvas`);l.width=Math.max(1,Math.round((s.width+c*2)*a)),l.height=Math.max(1,Math.round((s.height+c*2)*a));let u=l.getContext(`2d`);u.scale(a,a),u.font=`${o.fontWeight} ${o.fontSize} ${o.fontFamily}`,u.fillStyle=`#fff`;let d=u.measureText(`H`),f=c+s.height/2+(d.fontBoundingBoxAscent-d.fontBoundingBoxDescent)/2,p=r.firstChild;if(r.dir===`rtl`)u.textAlign=`right`,u.direction=`rtl`,u.fillText(p.data,c+s.width,f);else{let e=document.createRange();for(let t=0;t<p.length;t++)e.setStart(p,t),e.setEnd(p,t+1),u.fillText(p.data[t],c+e.getBoundingClientRect().left-s.left,f)}let m=e.createTexture();e.bindTexture(e.TEXTURE_2D,m),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,l),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE);let h=s.left+s.width/2;return{texture:m,x:h/t*2-1,y:1-(s.top-i.top+s.height/2)/n*2,w:(s.width+c*2)/t,h:(s.height+c*2)/n,side:t<860?0:h<t/2?-1:1}}))},draw:(t,n)=>{let{width:i,height:a,aspect:o,time:s,still:c,scroll:l,pointer:u}=t;if(l>a*.15&&J(),l<Z-a*1.1||l>Z+ue+a*1.2)return;let _=i>=860,v=(l-Z)/ue*O.length,y=.36;e.bindVertexArray(H),O.forEach((t,i)=>{let b=v-i;if(b<-.42||b>1.42)return;let x=L(-.4,.14,b),S=L(.86,1.4,b),C=L(.1,.36,b)*(1-L(.78,.95,b)),w=F((b-.1)/.8),T=L(-.02,.24,b)*(1-L(.8,.98,b)),E=_?.79:F(o*1.12/(j.w/j.h)/1,.38,.54),ee=E*2*y*te/j.h,D=c?0:Math.sin(s*.8+i*2)*.012,O=((1-x)*.42-S*.42)*(_?1:.4),R=(_?-.02:.1)+D-(1-x)*2.3+S*2.3,oe=ne(I(1.7,-.46,x)+w*.84+S*1.2+(c?0:u.x*.16*x),(c?0:-u.y*.08)*x+I(.3,.03,x)-S*.25,I(-.22,0,x)+S*.16),V=[O*y*o*te,R*y*te,-te];e.bindFramebuffer(e.FRAMEBUFFER,n.frame),e.viewport(0,0,n.w,n.h),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE),r(z);let se=E*1.5;e.uniform4f(z.where(`uRect`),O,R,se*1.1/o,se),e.uniform1f(z.where(`uAlpha`),.5*x*(1-S)+.12*C),e.drawArrays(e.TRIANGLE_STRIP,0,4),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),r(re),e.activeTexture(e.TEXTURE1),e.uniform1i(re.where(`uText`),1);let K=(l<Z?(Z-l)/a:l>Z+ue?(Z+ue-l)/a:0)*-2;for(let t of X[i]??[])e.bindTexture(e.TEXTURE_2D,t.texture),e.uniform4f(re.where(`uRect`),t.x+t.side*(1-T)*.16,t.y+K+(1-T)*(t.side?0:-.12),t.w,t.h),e.uniform1f(re.where(`uAlpha`),T),e.drawArrays(e.TRIANGLE_STRIP,0,4);let q={x:E*.98/o,y:E*1.24},le=[O,R,q.x,q.y],J=Math.min(1500,Math.round(n.h*q.y/2)*2);ce(Math.max(2,Math.round(J*q.x*n.w/(q.y*n.h))),J),e.bindFramebuffer(e.FRAMEBUFFER,U.frame),e.viewport(0,0,W.w,W.h),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT|e.DEPTH_BUFFER_BIT);let Y=t=>{r(t),e.uniformMatrix3fv(t.where(`uTurn`),!1,oe),e.uniform3f(t.where(`uAt`),V[0],V[1],V[2]),e.uniform1f(t.where(`uSize`),ee),e.uniform4f(t.where(`uView`),...le),e.uniform1i(t.where(`uPicture`),1),e.uniform2f(t.where(`uHalf`),A.w/2,A.h/2),e.uniform1f(t.where(`uRoundness`),j.round-k),e.uniform1f(t.where(`uPx`),2/(W.h*E*2/(q.y*2)/j.h))},Q=G.get(t.key),de=c?-.5:F(u.y>2?Math.sin(s*.42)*.85:u.x*1.35,-1,1);if(e.enable(e.DEPTH_TEST),e.depthFunc(e.LEQUAL),e.disable(e.BLEND),Y(d),e.bindVertexArray(B),Q&&e.bindTexture(e.TEXTURE_2D,Q),e.uniform1f(d.where(`uOn`),Q?L(-.3,.02,b):0),e.uniform2f(d.where(`uSunAt`),t.key===`school`?de*.36:9,.4-.2*de*de),e.drawArrays(e.TRIANGLES,0,ae.length/7),e.bindVertexArray(H),e.enable(e.BLEND),e.depthMask(!1),Q){let n=e=>[((e.x+e.w/2)/1080-.5)*A.w,(.5-(e.y+e.h/2)/2255)*A.h,e.w/2160*A.w,e.h/4510*A.h],r=e=>1+e.lift*.5*C;Y(p),e.uniform3f(p.where(`uTone`),...t.under);for(let r of t.parts){let[t,i,a,o]=n(r);e.uniform4f(p.where(`uQuad`),t,i,a+.012,o+.012),e.uniform1f(p.where(`uLift`),M+.0014),e.uniform2f(p.where(`uCorner`),r.round/1080*A.w,.006),e.uniform1f(p.where(`uAlpha`),L(.02,.3,C)),e.drawArrays(e.TRIANGLE_STRIP,0,4)}e.uniform3f(p.where(`uTone`),0,0,0);for(let i of t.parts){let[t,a,o,s]=n(i),c=.03+i.lift*.22;e.uniform4f(p.where(`uQuad`),t,a-i.lift*.16*C,o*r(i)+c,s*r(i)+c),e.uniform1f(p.where(`uLift`),M+.002),e.uniform2f(p.where(`uCorner`),i.round/1080*A.w,c),e.uniform1f(p.where(`uAlpha`),.62*C),e.drawArrays(e.TRIANGLE_STRIP,0,4)}Y(f),e.bindTexture(e.TEXTURE_2D,Q);for(let i of t.parts){let[t,a,o,s]=n(i),c=r(i);e.uniform4f(f.where(`uQuad`),t,a,o*c,s*c),e.uniform4f(f.where(`uFrom`),i.x/1080,i.y/2255,i.w/1080,i.h/2255),e.uniform1f(f.where(`uLift`),M+.003+i.lift*C),e.uniform1f(f.where(`uCorner`),i.round/1080*A.w*c),e.uniform1f(f.where(`uAlpha`),L(0,.08,C)),e.drawArrays(e.TRIANGLE_STRIP,0,4)}}let fe=G.get(`tree`);if(t.key===`school`&&Q&&fe){let t=I(1,1.42,C),n=204/N.globe*A.w*t/1080,r=[-.25*C,(.5-1343/2255)*A.h-.12*C],i=N.foot+N.globe;Y(p),e.uniform4f(p.where(`uQuad`),r[0]-de*.05*C,r[1]-.05*C,.27*t,.27*t),e.uniform1f(p.where(`uLift`),M+.002),e.uniform2f(p.where(`uCorner`),.2*t,.09*t),e.uniform1f(p.where(`uAlpha`),.42*C),e.drawArrays(e.TRIANGLE_STRIP,0,4),Y(m),e.bindTexture(e.TEXTURE_2D,fe),e.uniform4f(m.where(`uQuad`),r[0],r[1]+(i-N.h/2)*n,N.w/2*n,N.h/2*n),e.uniform1f(m.where(`uLift`),M+.004+.34*C);let a=F((de*72+105)/26.25,0,7.999),o=Math.floor(a);e.uniform3i(m.where(`uAtCells`),o,Math.min(7,o+1),9),e.uniform3f(m.where(`uHow`),1-(a-o),a-o,.18),e.uniform1f(m.where(`uSway`),c?0:.008),e.uniform1f(m.where(`uAlpha`),L(-.3,.02,b)),e.drawArrays(e.TRIANGLE_STRIP,0,4)}let pe=G.get(`press`),me=pe??G.get(`pose`);if(t.key===`coach`&&Q&&me){let t=I(1,1.98,C),n=.592*A.w*t/2,r=n*P.h/P.w,i=(.5-1712/2255)*A.h-.2*C;Y(p),e.uniform4f(p.where(`uQuad`),-.13*C,i+.02,.26*t,.075*t),e.uniform1f(p.where(`uLift`),M+.002),e.uniform2f(p.where(`uCorner`),.05,.07*t),e.uniform1f(p.where(`uAlpha`),.42),e.drawArrays(e.TRIANGLE_STRIP,0,4);let a=c?.9:s%3.3,o=a<1.1?a/1.1:a<1.35?1:a<2.95?1-(a-1.35)/1.6:0,l=Math.round(o*(P.poses-1));Y(h),e.bindTexture(e.TEXTURE_2D,me),e.uniform4f(h.where(`uQuad`),-.13*C,i+r*.955,n,r),e.uniform1f(h.where(`uLift`),M+.004+.3*C),pe?e.uniform4f(h.where(`uFrom`),l%P.cols/P.cols,Math.floor(l/P.cols)/P.rows,1/P.cols,1/P.rows):e.uniform4f(h.where(`uFrom`),0,0,1,1),e.uniform1f(h.where(`uAlpha`),L(-.3,.02,b)),e.drawArrays(e.TRIANGLE_STRIP,0,4)}t.key===`tasks`&&Q&&(Y(g),e.uniform4f(g.where(`uQuad`),0,-.62,.84,.36),e.uniform1f(g.where(`uLift`),M+.36*C+.01),e.uniform1f(g.where(`uAlpha`),C),e.drawArrays(e.TRIANGLE_STRIP,0,4)),e.depthMask(!0),e.disable(e.DEPTH_TEST),e.bindFramebuffer(e.READ_FRAMEBUFFER,U.frame),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,W.frame),e.blitFramebuffer(0,0,W.w,W.h,0,0,W.w,W.h,e.COLOR_BUFFER_BIT,e.NEAREST),e.bindFramebuffer(e.FRAMEBUFFER,n.frame),e.viewport(0,0,n.w,n.h),r(ie),e.bindTexture(e.TEXTURE_2D,W.texture),e.uniform1i(ie.where(`uText`),1),e.uniform4f(ie.where(`uRect`),...le),e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE_MINUS_SRC_ALPHA),e.drawArrays(e.TRIANGLE_STRIP,0,4),e.disable(e.BLEND)}),e.bindVertexArray(null)},dispose(){q=!0,clearTimeout(Y);for(let t of X.flat())e.deleteTexture(t.texture);for(let t of G.values())e.deleteTexture(t);for(let t of[d,f,p,m,h,g,re,z,ie])e.deleteProgram(t.p);e.deleteFramebuffer(U.frame),e.deleteFramebuffer(W.frame),e.deleteRenderbuffer(U.colour),e.deleteRenderbuffer(U.depth),e.deleteTexture(W.texture),e.deleteBuffer(oe),e.deleteBuffer(V),e.deleteVertexArray(B),e.deleteVertexArray(H)}}}var z=16839,ie=`${l}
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
}`,ae=`${l}
in float lit, soft;
out vec4 color;
uniform float uAlpha;
void main() {
  float r = length(gl_PointCoord - .5) * 2.;
  float a = smoothstep(1., mix(.62, .0, soft), r) * mix(1., .30, soft) * uAlpha;
  if (a < .01) discard;
  vec3 c = ramp(uSea, .30 + .62 * lit);
  color = vec4(c, 1) * a;
}`;function oe({gl:e,program:t,common:n}){let r=document.querySelector(`[data-scene='sand']`),i=r?.querySelector(`[data-count]`),a=r?.querySelector(`.sand__ground`);if(!r||!a)return null;let o=t(ie,ae),s=e.createBuffer(),c=e.createVertexArray(),l=0,u=1,d=-.6,f=.9,p=1,m=.008,h=``,g=new Float32Array,_=-1,v=(t,n)=>{let r=`${t.toFixed(3)} ${n.toFixed(3)}`;if(r===h)return;h=r;let i=.34,a=e=>{let r=Math.floor(t/e),a=0;for(let o=-r;o<=r;o++)a+=Math.floor(n*Math.exp(-((o*e/t/i)**2)/2)/e);return a},[o,l]=[.001,.05];for(let e=0;e<40;e++){let e=(o+l)/2;a(e)>16839?o=e:l=e}m=o;let u=Math.floor(t/m),d=[];for(let e=-u;e<=u;e++){let r=Math.floor(n*Math.exp(-((e*m/t/i)**2)/2)/m);for(let i=0;i<r;i++)d.push([e*m/t,(i+.5)*m/n])}let f=11,p=()=>(f=f*16807%2147483647)/2147483647;d.sort((e,t)=>e[1]-t[1]||e[0]-t[0]),d.length=Math.min(d.length,z);let _=new Float32Array(z*8);g=new Float32Array(z),d.forEach(([e,t],n)=>{let r=Math.min(1,Math.max(0,t*.86+Math.abs(e)*.1+p()*.14));g[n]=r*.72+.28,_.set([p(),p(),e,t,e,t,r,p()],n*8)}),g.sort(),e.bindVertexArray(c),e.bindBuffer(e.ARRAY_BUFFER,s),e.bufferData(e.ARRAY_BUFFER,_,e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,4,e.FLOAT,!1,32,0),e.enableVertexAttribArray(1),e.vertexAttribPointer(1,4,e.FLOAT,!1,32,16),e.bindVertexArray(null)};return{measure(e,t){let n=r.getBoundingClientRect(),i=r.firstElementChild.getBoundingClientRect(),o=a.getBoundingClientRect();l=n.top+window.scrollY,u=Math.max(1,n.height-t),d=1-(o.bottom-i.top)/t*2,f=o.height/t*2,p=o.width/t,v(p,f)},draw({height:t,h:r,still:a,scroll:s}){if(s<l-t||s>l+u+t)return;let h=a?1:Math.min(1,Math.max(0,(s-l+t*.25)/(u*.86+t*.25))),v=s<l?(l-s)/t:s>l+u?(l+u-s)/t:0;if(n(o),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),e.uniform1f(o.where(`uP`),h),e.uniform1f(o.where(`uWide`),p),e.uniform1f(o.where(`uTall`),f),e.uniform1f(o.where(`uPeak`),1),e.uniform1f(o.where(`uBase`),d-v*2),e.uniform1f(o.where(`uDot`),m*r/2*.86),e.uniform1f(o.where(`uAlpha`),Math.min(1,Math.max(0,1.15-Math.max(0,v)*1.3))),e.bindVertexArray(c),e.drawArrays(e.POINTS,0,z),e.bindVertexArray(null),e.disable(e.BLEND),i){let[e,t]=[0,z];for(;e<t;){let n=e+t>>1;g[n]<=h?e=n+1:t=n}e!==_&&(i.textContent=(_=e).toLocaleString(`en`))}},quit(){i&&(i.textContent=z.toLocaleString(`en`))},dispose(){this.quit?.(),e.deleteProgram(o.p),e.deleteBuffer(s),e.deleteVertexArray(c)}}}var B=20,V=`${l}
in vec2 corner;
uniform vec4 uRect;
out vec2 at; /* in half screen heights, from the middle of the row */
void main() { at = corner * uRect.zw * vec2(uAspect, 1.); gl_Position = vec4(uRect.xy + corner * uRect.zw, 0., 1.); }`,H=`${l}
in vec2 at;
out vec4 color;
uniform vec4 uRect;
uniform float uNow[${B}], uFrozen[${B}], uCount, uPx, uAlarm;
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
}`;function se({gl:e,program:t,common:n}){let r=document.querySelector(`.tubes`);if(!r)return null;let i=t(V,H),a={top:0,left:0,width:1,height:1},o=new Float32Array(B),s=new Float32Array(B),c=new Float32Array(B),l=[],u=``,d=0,f=0,p=0;return{measure(){let e=r.getBoundingClientRect();a={top:e.top+window.scrollY,left:e.left,width:e.width,height:e.height}},draw({width:t,height:m,h,time:g,still:_,scroll:v}){let y=a.top-v;if(y>m||y+a.height<0){y>m*1.4&&(f=0);return}let b=r.dataset.levels??``;if(b!==u){u=b;let{now:e,frozen:t}=JSON.parse(b);l=e,c.set(t)}let x=Math.min(.05,Math.max(0,g-d));d=g;let S=Math.min(1,Math.max(0,(m*.92-y)/(m*.55)));f=_?1:Math.max(f,S);let C=0;l.forEach((e,t)=>{let n=e*Math.min(1,Math.max(0,f*1.9-t/l.length*.9));C=Math.max(C,e-c[t]),_?o[t]=n:(s[t]+=((n-o[t])*95-s[t]*13)*x,o[t]+=s[t]*x)}),p+=(+(C>.004)-p)*(_?1:1-Math.exp(-x*7)),n(i),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),e.uniform4f(i.where(`uRect`),(a.left+a.width/2)/t*2-1,1-(y+a.height/2)/m*2,a.width/t,(a.height+16)/m),e.uniform1fv(i.where(`uNow`),o),e.uniform1fv(i.where(`uFrozen`),c),e.uniform1f(i.where(`uCount`),l.length),e.uniform1f(i.where(`uPx`),2/h),e.uniform1f(i.where(`uAlarm`),p),e.drawArrays(e.TRIANGLE_STRIP,0,4),e.disable(e.BLEND)},dispose(){e.deleteProgram(i.p)}}}var U=[[39,498,212,45,6],[0,948,259,52,0],[292,5,280,52,10],[501,21,59,22,4],[1254,15,117,33,10],[1405,14,36,36,18],[284,88,1292,185,16],[309,109,61,67,10],[739,117,108,28,6],[309,192,976,60,10],[324,204,214,37,6],[549,204,160,37,6],[721,204,160,37,6],[893,203,93,39,6],[999,206,165,34,6],[1172,207,99,31,6],[284,297,207,74,10],[299,312,40,44,6],[501,297,207,74,10],[516,312,40,44,6],[718,297,207,74,10],[733,312,40,44,6],[935,297,207,74,10],[950,312,40,44,6],[1152,297,207,74,10],[1167,312,40,44,6],[1369,297,207,74,10],[1384,312,40,44,6],[284,395,1292,787,16],[486,537,53,29,12],[755,537,48,29,6],[1110,538,109,29,6],[1399,536,71,31,6],[1477,527,82,49,6],[486,634,53,29,12],[755,633,48,29,6],[1110,634,109,29,6],[1399,633,71,31,6],[1477,624,82,49,6],[486,731,53,29,12],[755,730,48,29,6],[1110,731,109,29,6],[1399,730,71,31,6],[1477,721,82,49,6],[486,827,53,29,12],[755,827,48,29,6],[1110,828,109,29,6],[1399,826,71,31,6],[1477,817,82,49,6],[486,924,53,29,12],[755,923,48,29,6],[1110,924,109,29,6],[1399,923,71,31,6],[1477,914,82,49,6]],W=[[0,56,49,134,17],[0,227,38,10,17],[0,48,122,26,27],[0,91,127,41,17],[0,48,169,26,27],[0,91,175,92,17],[0,24,227,19,20],[0,52,227,143,18],[0,48,267,26,27],[0,91,273,47,17],[0,48,314,26,27],[0,91,320,82,17],[0,48,361,26,27],[0,91,367,59,17],[0,48,408,26,27],[0,91,414,111,17],[0,24,466,19,20],[0,52,467,110,18],[1,48,506,26,27],[1,91,512,83,17],[1,48,553,26,27],[1,91,559,104,17],[1,48,600,26,27],[1,91,606,91,17],[1,48,648,26,27],[1,91,653,113,17],[1,48,695,26,27],[1,91,700,84,17],[1,48,742,26,27],[1,91,747,40,17],[1,24,800,19,20],[1,52,800,155,18],[1,48,840,26,27],[1,91,846,35,17],[1,48,887,26,27],[1,91,893,59,17],[2,16,965,90,19],[3,304,22,19,19],[4,507,24,46,13],[5,1267,22,91,19],[6,1418,22,9,19],[6,1449,13,89,18],[6,1449,31,44,17],[6,1548,23,10,17],[8,320,123,40,40],[8,386,112,341,36],[9,750,121,87,18],[9,386,155,558,18],[11,338,213,164,20],[11,512,215,10,15],[12,564,213,110,20],[12,684,215,10,15],[13,736,213,52,20],[13,856,215,10,15],[14,906,213,68,20],[15,1012,212,139,19],[16,1183,213,76,18],[18,304,320,29,29],[18,348,311,33,15],[18,348,331,7,26],[18,360,338,30,17],[20,521,320,29,29],[20,565,311,77,15],[20,565,331,34,26],[20,603,338,28,17],[22,738,320,29,29],[22,782,311,45,15],[22,782,334,126,20],[24,955,320,29,29],[24,999,311,74,15],[24,999,334,97,20],[26,1172,320,29,29],[26,1216,311,85,15],[26,1216,334,87,20],[28,1390,320,29,29],[28,1433,311,61,15],[28,1433,334,126,20],[29,305,412,329,25],[29,1506,416,49,18],[29,305,470,6,18],[29,369,470,58,18],[29,493,470,39,18],[29,613,470,68,18],[29,761,470,37,18],[29,891,470,51,18],[29,985,470,85,18],[29,1109,470,110,18],[29,1320,470,47,18],[29,1434,470,89,18],[29,346,529,90,22],[29,346,558,26,14],[30,497,542,30,18],[30,600,523,95,17],[30,616,547,62,13],[30,583,568,129,13],[31,766,542,26,19],[31,850,543,92,18],[31,1063,543,7,16],[32,1121,545,86,15],[32,1270,542,97,19],[33,1409,543,52,18],[34,1488,534,43,18],[34,1501,552,16,18],[34,1536,543,12,18],[34,304,639,6,18],[34,346,626,77,22],[34,346,655,26,14],[35,497,639,30,18],[35,600,620,95,17],[35,616,644,62,13],[35,583,664,129,13],[36,766,638,26,19],[36,850,639,92,18],[36,1063,640,7,16],[37,1121,642,86,15],[37,1270,639,97,19],[38,1409,640,52,18],[39,1488,631,43,18],[39,1501,649,16,18],[39,1536,640,12,18],[39,304,736,6,18],[39,346,723,67,22],[39,346,751,26,14],[40,497,736,30,18],[40,600,716,95,17],[40,616,741,62,13],[40,583,761,129,13],[41,766,735,26,19],[41,850,736,92,18],[41,1063,736,7,16],[42,1121,739,86,15],[42,1270,735,97,19],[43,1409,736,52,18],[44,1488,727,43,18],[44,1501,745,16,18],[44,1536,736,12,18],[44,304,833,7,18],[44,346,820,79,22],[44,346,848,26,14],[45,497,832,30,18],[45,600,813,95,17],[45,616,837,62,13],[45,583,858,129,13],[46,766,832,26,19],[46,850,833,92,18],[46,988,833,83,16],[47,1121,835,86,15],[47,1270,832,97,19],[48,1409,833,52,18],[49,1488,824,43,18],[49,1501,842,16,18],[49,1536,833,12,18],[49,304,929,7,18],[49,346,916,75,22],[49,346,945,26,14],[50,497,929,30,18],[50,600,910,95,17],[50,616,934,62,13],[50,583,954,129,13],[51,766,928,26,19],[51,850,929,92,18],[51,1063,930,7,16],[52,1121,932,86,15],[52,1270,929,97,19],[53,1409,930,52,18],[54,1488,921,43,18],[54,1501,939,16,18],[54,1536,930,12,18]],ce=[[284,297,207,74,10],[501,297,207,74,10],[718,297,207,74,10],[935,297,207,74,10],[1152,297,207,74,10],[1369,297,207,74,10]],G={w:1600,h:1e3},K={w:760,h:240,words:[`530+ tests passed`,`Live since 2026`]},q=`"Instrument Sans", system-ui, sans-serif`,le=`ui-monospace, "Cascadia Code", Consolas, Menlo, monospace`,J=(e,t,n,r)=>{let i=document.createElement(`canvas`);i.width=Math.round(e*n),i.height=Math.round(t*n);let a=i.getContext(`2d`);return a.scale(n,n),a.lineCap=`round`,a.lineJoin=`round`,r(a),i},Y=e=>{let t=Math.round(Math.min(1,Math.max(0,e))*255);return`rgb(${t} ${t} ${t})`},X=e=>({frame(t,n,r,i,a,o,s,c=3){let l=e.createConicGradient(-Math.PI*.75,t+r/2,n+i/2);l.addColorStop(0,Y(o)),l.addColorStop(1,Y(s)),e.strokeStyle=l,e.lineWidth=c,e.beginPath(),e.roundRect(t,n,r,i,Math.min(a,r/2,i/2)),e.stroke()},wire(t,n,r,i,a,o,s=3){let c=e.createLinearGradient(t,n,r,i);c.addColorStop(0,Y(a)),c.addColorStop(1,Y(o)),e.strokeStyle=c,e.lineWidth=s,e.beginPath(),e.moveTo(t,n);let l=(t+r)/2;e.bezierCurveTo(l,n,l,i,r,i),e.stroke()},word(t,n,r,i,a,o){e.font=i;let s=e.createLinearGradient(n,0,n+e.measureText(t).width,0);s.addColorStop(0,Y(a)),s.addColorStop(1,Y(o)),e.fillStyle=s,e.fillText(t,n,r)}}),Z=e=>{let t=X(e),n=(e,n,r,i)=>{t.frame(n,r,340,122,26,i,i+.13,5),t.word(e,n+34,r+76,`500 42px ${q}`,i+.05,i+.15)},r=[230,500,770];[`Contracts`,`Daily log`,`Fines`].forEach((e,t)=>n(e,60,r[t]-61,.02+t*.09)),r.forEach((e,n)=>t.wire(400,e,588,400+n*100,.3+n*.04,.42+n*.04,5)),t.frame(590,290,420,420,44,.42,.62,6),t.word(`Payroll`,640,390,`600 66px ${q}`,.5,.62),[`Tiers`,`Zones`,`Fixed`].forEach((e,n)=>{t.frame(642,444+n*78,30,30,8,.56+n*.03,.62+n*.03,3.5),t.word(e,698,472+n*78,`400 38px ${q}`,.58+n*.03,.66+n*.03)}),r.forEach((e,n)=>t.wire(1012,400+n*100,1198,e,.64+n*.04,.76+n*.04,5)),[`Bank sheet`,`Receipts`,`Reports`].forEach((e,t)=>n(e,1200,r[t]-61,.72+t*.05)),t.word(`FleetOps`,60,96,`600 50px ${q}`,0,.06),t.wire(60,932,1540,932,.82,.96,2.5);for(let e=0;e<9;e++)t.wire(60+e*185,916,60+e*185,948,.84+e*.015,.85+e*.015,2.5)},ue=e=>{let t=X(e),n=U.length+W.length+2,r=0,i=()=>[r/n,Math.min(1,(++r+7)/n)],a=n=>{for(let[r,a,o,s,c]of W)r===n&&(e.globalAlpha=.5,t.wire(a+c*.2,o+c*.52,a+Math.max(s-c*.2,c*.3),o+c*.52,...i(),Math.max(4,c*.26)),e.globalAlpha=1)};t.wire(259,0,259,1e3,...i(),2.5),t.wire(259,64,1600,64,...i(),2.5),a(0),U.forEach(([e,n,r,o,s],c)=>{t.frame(e,n,r,o,s,...i(),r>150?3:2.4),a(c+1)})},Q=`rgb(255 0 0)`,de=`rgb(255 255 0)`,fe=`rgb(150 90 0)`,pe=`public static function evaluateDriverAttendance(Collection $empLogs): array
{
    $paidDays = 0;
    $unpaidLeaveDays = 0;
    $totalOrders = 0;
    $rejectedOrders = 0;
    $cashCollected = 0.0;

    foreach ($empLogs as $log) {
        $cOrders = (int) $log->orders_count;
        $cCash = (float) $log->cash_collected;
        $cRejected = (int) $log->rejected_orders_count;
        $status = $log->driver_status;

        $totalOrders += $cOrders;
        $cashCollected += $cCash;
        $rejectedOrders += $cRejected;

        if ($status === 'paid_leave') {`,me=(e,t,n)=>{e.font=`650 46px ${q}`,e.fillStyle=Q,e.fillText(t,56,84);let r=e.measureText(t).width;e.font=`400 34px ${q}`,e.fillStyle=fe,e.fillText(n,56+r+26,84)},he=e=>{me(e,`Laravel`,`ContractPayrollService.php`),e.font=`400 34px ${le}`;let t=e.measureText(`0`).width;pe.split(`
`).forEach((n,r)=>{let i=158+r*44;for(let r of n.matchAll(/\$?[A-Za-z]+|[^\sA-Za-z$]+|\$/g))e.fillStyle=/^(public|static|function|foreach|as|if|int|float|array)$/.test(r[0])||/^[A-Z]/.test(r[0])?de:Q,e.fillText(r[0],56+r.index*t,i)})},ge=[[681,9,`2026-12-26`,21,`26.250`],[757,10,`2026-12-27`,14,`17.500`],[832,11,`2026-12-26`,21,`26.250`],[833,11,`2026-12-27`,19,`23.750`],[907,12,`2026-12-26`,17,`21.250`],[908,12,`2026-12-27`,19,`23.750`],[981,13,`2026-12-26`,17,`21.250`],[982,13,`2026-12-27`,16,`20.000`],[1055,14,`2026-12-26`,14,`17.500`],[1056,14,`2026-12-27`,15,`18.750`],[1132,15,`2026-12-26`,18,`22.500`],[1133,15,`2026-12-27`,19,`23.750`]],_e=e=>{me(e,`MySQL`,`daily_logs`),e.font=`400 33px ${le}`,e.textAlign=`right`,[[`id`,170],[`employee_id`,460],[`log_date`,790],[`orders_count`,1130],[`cash_collected`,1530]].forEach(([t,n],r)=>{e.fillStyle=de,e.fillText(t,n,170),ge.forEach((t,i)=>{e.fillStyle=r===3?de:r===0?fe:Q,e.fillText(String(t[r]),n,236+i*62)})}),e.fillStyle=`rgb(120 120 0)`;for(let t=0;t<=ge.length;t++)e.fillRect(56,192+t*62,1488,1.5)},ve=e=>{e.font=`650 58px ${q}`,e.fillStyle=`#fff`,e.textAlign=`center`,K.words.forEach((t,n)=>{let r=e.measureText(t).width,i=60+n*120;e.fillText(t,414,i+20);let a=380-r/2-22;e.strokeStyle=`#fff`,e.lineWidth=8,e.beginPath(),n?e.arc(a,i,9,0,7):(e.moveTo(a-20,i+1),e.lineTo(a-6,i+16),e.lineTo(a+20,i-16)),e.stroke()})},ye={plan:e=>J(G.w,G.h,e,Z),lines:e=>J(G.w,G.h,e,ue),code:e=>J(G.w,G.h,e,he),table:e=>J(G.w,G.h,e,_e),tags:e=>J(K.w,K.h,e,ve)},be=`${l}${g}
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
}`,xe=`${l}${g}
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
}`,Se=`${l}${g}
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
}`,Ce=`${l}
in vec2 uv, at;
out vec4 color;
uniform float uAlpha, uReach;
void main() {
  float r = length(at);
  float ring = exp(-pow((r - uReach) / (.012 + .03 * uReach), 2.)) + .35 * exp(-max(uReach - r, 0.) * 7.) * step(r, uReach);
  color = vec4(mix(uSea[4], vec3(1), .35) * ring * uAlpha, 0);
}`,we=`${l}${g}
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
}`,Te=`${l}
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
}`,Ee=.36,De=13,Oe=G.h/G.w/2,ke=.034,Ae=.022,je=.44,Me=.04,Ne=.15,Pe=(e,t=0,n=1)=>Math.min(n,Math.max(t,e)),Fe=(e,t,n)=>e+(t-e)*n,$=(e,t,n)=>{let r=Pe((n-e)/(t-e));return r*r*(3-2*r)},Ie=(e,...t)=>{if(e<=t[0][0])return t[0][1];for(let n=1;n<t.length;n++){let[[r,i],[a,o]]=[t[n-1],t[n]];if(e<a)return Fe(i,o,$(r,a,e))}return t[t.length-1][1]},Le=(e,t,n)=>{let[r,i]=[Math.cos(e),Math.sin(e)],[a,o]=[Math.cos(t),Math.sin(t)],[s,c]=[Math.cos(n),Math.sin(n)],l=[[a*r,-a*i,o],[i,r,0],[-o*r,o*i,a]],u=[l[0],l[1].map((e,t)=>s*e-c*l[2][t]),l[1].map((e,t)=>c*e+s*l[2][t])];return new Float32Array([u[0][0],u[1][0],u[2][0],u[0][1],u[1][1],u[2][1],u[0][2],u[1][2],u[2][2]])};function Re({gl:e,program:t,common:r,wake:i}){let o=document.querySelector(`[data-scene='whole']`),c=o?.querySelector(`.whole__stage`);if(!o||!c)return null;let l=Number(o.dataset.steps),u=t(y,be),d=t(y,xe),f=t(y,Se),p=t(y,Ce),m=t(y,we),h=t(y,x),g=t(T,Te),_=t(T,ee),v=new Map,b=e.getExtension(`EXT_texture_filter_anisotropic`),S=!1,C=(t,n)=>{let r=e.createTexture();e.bindTexture(e.TEXTURE_2D,r),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,n),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.generateMipmap(e.TEXTURE_2D),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),b&&e.texParameterf(e.TEXTURE_2D,b.TEXTURE_MAX_ANISOTROPY_EXT,8),v.set(t,r),i()};(async()=>{let t=()=>new Promise(e=>`requestIdleCallback`in window?requestIdleCallback(()=>e(),{timeout:400}):setTimeout(e,30));await Promise.race([Promise.all([400,650].map(e=>document.fonts.load(`${e} 30px "Instrument Sans"`))).catch(()=>{}),new Promise(e=>setTimeout(e,2500))]);let n=window.innerWidth<860?.64:1;for(let r of Object.keys(ye)){if(await t(),S||e.isContextLost())return;C(r,ye[r](n))}})().catch(()=>{});let w=async(t,r=!1)=>{let i=await s(n[t],!1,r);!i||S||e.isContextLost()||(C(t,i),`close`in i&&i.close())},E=w(`payroll`,!0).catch(()=>{});a(E),E.then(()=>Promise.allSettled([w(`contracts`,!0),w(`dashboard`,!0)]));let D=0,O=1,k={x:0,y:0,face:1,floor:1};return{measure:(e,t)=>{let n=o.getBoundingClientRect(),r=parseFloat(getComputedStyle(o).paddingTop);D=n.top+window.scrollY+r,O=Math.max(1,n.height-r-t);let i=o.querySelector(`.whole__room`).getBoundingClientRect(),a=c.getBoundingClientRect();k={x:i.left+i.width/2,y:i.top-a.top+i.height/2,face:Math.min(i.width,i.height*1.5),floor:i.bottom-a.top+10}},draw:({width:t,height:n,aspect:i,time:a,still:o,scroll:s,pointer:c})=>{if(s<D-n||s>D+O+n||!v.has(`plan`))return;let y=(s-D)/O*l,b=s<D?(D-s)/n:s>D+O?(D+O-s)/n:0,x=Ie(y,[1.6,0],[1.95,1],[2.95,1],[3.3,0]),S=Ie(y,[-.5,.62],[.75,.36],[1.25,0]),C=Ie(y,[.7,0],[1.3,-.5],[1.62,-.36],[1.97,-.66],[2.45,-.72],[2.95,-.62],[3.35,-.16],[3.9,-.12],[4.4,-.34],[5,-.24])+(o?0:c.x*.09),w=Ie(y,[-.5,-1.05],[.75,-.84],[1.3,.1],[1.62,.08],[1.97,.25],[2.45,.27],[2.95,.22],[3.35,.02],[4.4,.1])-(o||c.y>2?0:c.y*.05),T=t<860,E=Ie(y,[.75,T?.88:1.04],[1.3,T?.96:1.04],[1.62,T?.98:1.05],[1.97,.78],[2.45,.74],[2.95,.76],[3.3,.86],[3.55,T?1:1.08],[3.95,T?.98:1.04],[4.4,T?.84:.9]),ee=Ie(y,[1.6,0],[1.97,.05],[2.95,.05],[3.3,0],[3.42,-.035],[3.62,.02],[3.95,0],[4.4,.13]),A=o?0:Math.sin(a*.7)*.006,j=k.face/n*2*Ee*De*E,M=k.x/t*2-1+(T?0:Ie(y,[1.2,0],[1.62,-.045],[1.97,0])),te=1-k.y/n*2-b*2+ee+A,N=Le(S,C,w),P=[Me,Ne,-je].map(e=>e*x*j),F=[M*Ee*i*De,te*Ee*De,-De].map((e,t)=>e-N[t]*P[0]-N[t+3]*P[1]-N[t+6]*P[2]),I=$(-.95,-.3,y),L=t=>{r(t),e.uniformMatrix3fv(t.where(`uTurn`),!1,N),e.uniform3f(t.where(`uAt`),...F),e.uniform1f(t.where(`uSize`),j),e.uniform4f(t.where(`uView`),0,0,1,1),e.uniform1i(t.where(`uPicture`),1)},ne=(t,n)=>{e.activeTexture(e.TEXTURE0+t),e.bindTexture(e.TEXTURE_2D,v.get(n)??null)},R=()=>e.drawArrays(e.TRIANGLE_STRIP,0,4),re=()=>{e.uniform1f(u.where(`uMark`),0),R(),e.uniform1f(u.where(`uMark`),1),e.blendFuncSeparate(e.ZERO,e.ONE,e.ZERO,e.ONE_MINUS_SRC_ALPHA),R(),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA)},z=(t,n,r,i)=>{L(f),e.uniform4f(f.where(`uQuad`),t,n,.5,Oe),e.uniform1f(f.where(`uCorner`),ke);for(let t=6;t>0;t--)e.uniform1f(f.where(`uLift`),r-t/6*Ae),e.uniform1f(f.where(`uAlpha`),i*(.34+.4*(t===6))),R()},ie=(t,n,r,i,a,o,s)=>{L(h),e.uniform3f(h.where(`uTone`),0,0,0),e.uniform4f(h.where(`uQuad`),t,n,r+a,i+a),e.uniform2f(h.where(`uCorner`),ke,a),e.uniform1f(h.where(`uLift`),o),e.uniform1f(h.where(`uAlpha`),s),R()};e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE),r(_);let ae=k.face/t*1.35;e.uniform4f(_.where(`uRect`),M,te,ae,ae*i*.85),e.uniform1f(_.where(`uAlpha`),I*(.2+.3*$(1,1.8,y)+.5*$(3.4,3.6,y)*(1-.6*$(3.6,4.2,y)))),R(),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA);let oe=$(3.85,4.5,y);if(oe>0){r(g);let i=k.face/t*.98,a=te-Oe*j*.55/(Ee*De),o=T?1-k.floor/n*2-b*2:-1.06-b*2;e.uniform4f(g.where(`uRect`),M,(a+o)/2,i,Math.max(.01,(a-o)/2)),e.uniform1f(g.where(`uRise`),oe),e.uniform1f(g.where(`uCount`),13),R()}if(y>3.38&&y<4.3){L(p),e.blendFunc(e.ONE,e.ONE),e.uniform4f(p.where(`uQuad`),0,0,2.6,2.6);for(let t=0;t<3;t++){let n=Pe((y-3.42-t*.1)/.55);n<=0||n>=1||(e.uniform1f(p.where(`uLift`),-.06-t*.12),e.uniform1f(p.where(`uReach`),.35+2*(1-(1-n)**2)),e.uniform1f(p.where(`uAlpha`),(1-n)**2.6*(.95-t*.2)),R())}e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA)}if(x>.001){let t=je*x,n=[[`table`,`dashboard`,-t*2,$(2.12,2.6,y),$(2.16,2.8,y),.062,.192],[`code`,`contracts`,-t,$(2.02,2.46,y),$(2.06,2.75,y),.044,.122]];for(let[t,r,i,a,o,s,c]of n){let n=$(.02,.4,x),[l,f]=[-i/je*Me,-i/je*Ne];z(l,f,i,n),L(d),e.uniform1f(d.where(`uCorner`),ke),ne(1,t),e.uniform4f(d.where(`uQuad`),l,f,.5,Oe),e.uniform1f(d.where(`uLift`),i),e.uniform1f(d.where(`uAlpha`),n),e.uniform1f(d.where(`uGlass`),.86),e.uniform1f(d.where(`uRows`),1/s),e.uniform1f(d.where(`uTop`),c),e.uniform1f(d.where(`uWritten`),o),R(),a<1&&v.has(r)&&(L(u),e.uniform1f(u.where(`uCorner`),ke),ne(1,r),e.uniform1i(u.where(`uPlan`),2),e.uniform1i(u.where(`uLines`),3),e.uniform4f(u.where(`uQuad`),l,f,.5,Oe),e.uniform4f(u.where(`uFrom`),0,0,1,1),e.uniform1f(u.where(`uLift`),i+5e-4),e.uniform1f(u.where(`uAlpha`),n),e.uniform1f(u.where(`uGlass`),0),e.uniform1f(u.where(`uFill`),1-a),e.uniform4f(u.where(`uDrawn`),-1,-1,-1,-1),re()),ie(l-.08*x,f-.12*x,.42,Oe*.8,.09,i+.001,.42*x)}}let B=$(1.12,1.72,y),V=(e,t)=>Pe((y-e)/(t-e))*1.04-.02;z(0,0,0,I*(.45+.55*B)),L(u),e.uniform1f(u.where(`uCorner`),ke),ne(1,`payroll`),ne(2,`plan`),ne(3,`lines`),e.uniform1i(u.where(`uPlan`),2),e.uniform1i(u.where(`uLines`),3),e.uniform4f(u.where(`uQuad`),0,0,.5,Oe),e.uniform4f(u.where(`uFrom`),0,0,1,1),e.uniform1f(u.where(`uLift`),0),e.uniform1f(u.where(`uAlpha`),I),e.uniform1f(u.where(`uGlass`),.34),e.uniform1f(u.where(`uFill`),v.has(`payroll`)?B:0),e.uniform4f(u.where(`uDrawn`),V(-.5,.52),V(.72,1.02),V(.8,1.3),-1),re();let H=$(1.5,1.8,y)*(1-$(1.98,2.3,y));if(H>0&&v.has(`payroll`))for(let[t,[n,r,i,a,o]]of ce.entries()){let s=(.045+.004*t)*H,c=1+s*.35,l=(n+i/2)/G.w-.5,d=Oe-(r+a/2)/G.w;ie(l-s*.1,d-s*.35,i/G.w/2,a/G.w/2,.012+s*.25,.001,.5*H),L(u),e.uniform1i(u.where(`uPlan`),2),e.uniform1i(u.where(`uLines`),3),ne(1,`payroll`),e.uniform4f(u.where(`uQuad`),l,d,i/G.w/2*c,a/G.w/2*c),e.uniform4f(u.where(`uFrom`),n/G.w,r/G.h,i/G.w,a/G.h),e.uniform1f(u.where(`uCorner`),o/G.w*c),e.uniform1f(u.where(`uLift`),s),e.uniform1f(u.where(`uAlpha`),$(0,.2,H)),e.uniform1f(u.where(`uFill`),1),re()}let se=[$(3.12,3.32,y)*(1-$(4,4.2,y)),$(4.2,4.42,y)];if(v.has(`tags`))for(let[t,n]of se.entries()){if(n<=0)continue;let[r,i]=[.215,.215*(K.h/2/K.w)],[a,o]=[.23,-Oe-.004];ie(a,o-.02,r,i,.05,.002,.6*n),L(m),ne(1,`tags`),e.uniform4f(m.where(`uQuad`),a,o,r*(.8+.2*n),i*(.8+.2*n)),e.uniform4f(m.where(`uFrom`),0,t/2,1,.5),e.uniform1f(m.where(`uCorner`),i),e.uniform1f(m.where(`uLift`),.09*n),e.uniform1f(m.where(`uAlpha`),n),R()}e.disable(e.BLEND)},dispose(){S=!0;for(let t of v.values())e.deleteTexture(t);for(let t of[u,d,f,p,m,h,g,_])e.deleteProgram(t.p)}}}var ze=.36,Be=.08,Ve=.275,He=[{z:-16,gap:1.02,radius:.42},{z:-9,gap:.94,radius:.4},{z:-4,gap:.88,radius:.38},{z:0,gap:.82,radius:.36}],Ue=(e,t=0,n=1)=>Math.min(n,Math.max(t,e)),We=(e,t,n)=>e+(t-e)*n,Ge=(e,t,n)=>{let r=Ue((n-e)/(t-e));return r*r*(3-2*r)},Ke=t=>e[t].tones.flatMap(e=>[1,3,5].map(t=>parseInt(e.slice(t,t+2),16)/255));function qe(e,{name:t,light:n,files:r,still:i,onLost:a}){let o=e.getContext(`webgl2`,{alpha:!1,antialias:!1,powerPreference:`high-performance`});if(!o)throw Error(`WebGL 2 is not available`);let s=o,l=(e,t)=>{let n=s.createProgram();for(let[r,i]of[[s.VERTEX_SHADER,e],[s.FRAGMENT_SHADER,t]]){let e=s.createShader(r);s.shaderSource(e,i),s.compileShader(e),s.attachShader(n,e),s.deleteShader(e)}if(s.bindAttribLocation(n,0,`corner`),s.bindAttribLocation(n,1,`column`),s.linkProgram(n),!s.getProgramParameter(n,s.LINK_STATUS)){let e=s.getAttachedShaders(n)?.map(e=>s.getShaderInfoLog(e)).join(`
`);throw Error(e||s.getProgramInfoLog(n)||`shader did not link`)}let r=new Map;return{p:n,where:e=>(r.has(e)||r.set(e,s.getUniformLocation(n,e)),r.get(e))}},h=l(c,u),g=l(d,f),_=l(c,p),v=l(c,m),y=s.createBuffer();s.bindBuffer(s.ARRAY_BUFFER,y),s.bufferData(s.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),s.STATIC_DRAW);let b=s.createBuffer(),x=s.createVertexArray(),S=s.createVertexArray();for(let e of[x,S])s.bindVertexArray(e),s.bindBuffer(s.ARRAY_BUFFER,y),s.enableVertexAttribArray(0),s.vertexAttribPointer(0,2,s.FLOAT,!1,0,0);s.bindBuffer(s.ARRAY_BUFFER,b),s.enableVertexAttribArray(1),s.vertexAttribPointer(1,4,s.FLOAT,!1,0,0),s.vertexAttribDivisor(1,1);let C=()=>{let e=s.createTexture(),t=s.createFramebuffer();s.bindTexture(s.TEXTURE_2D,e),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MIN_FILTER,s.LINEAR),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_S,s.CLAMP_TO_EDGE),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_T,s.CLAMP_TO_EDGE),s.bindFramebuffer(s.FRAMEBUFFER,t),s.framebufferTexture2D(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0,s.TEXTURE_2D,e,0);let n={texture:e,frame:t,w:1,h:1,size(t,r){n.w=Math.max(1,Math.round(t)),n.h=Math.max(1,Math.round(r)),s.bindTexture(s.TEXTURE_2D,e),s.texImage2D(s.TEXTURE_2D,0,s.RGBA,n.w,n.h,0,s.RGBA,s.UNSIGNED_BYTE,null)}};return n},w=C(),T=C(),E=C(),ee=C(),D=s.createTexture();s.bindTexture(s.TEXTURE_2D,D),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MIN_FILTER,s.LINEAR),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_S,s.CLAMP_TO_EDGE),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_T,s.CLAMP_TO_EDGE);let O=0,k=0,A=1,j=20,M={horizon:0,peak:0},te={horizon:0,peak:0},N=1,P=0,F=0,I=[],L=0,ne=1,R=1/0,z=n,ie=()=>{let e=Math.min(window.devicePixelRatio,2),n=document.createElement(`canvas`);n.width=Math.round(O*e),n.height=Math.round(k*e);let r=n.getContext(`2d`),i=getComputedStyle(t);r.scale(e,e),r.font=`${i.fontWeight} ${i.fontSize} ${i.fontFamily}`,r.fillStyle=`#fff`;let a=r.measureText(`H`).fontBoundingBoxAscent,o=document.createRange(),c=[];for(let e of t.children){c.push(e.getBoundingClientRect());let t=e.firstChild;for(let e=0;e<t.length;e++){o.setStart(t,e),o.setEnd(t,e+1);let n=o.getBoundingClientRect();r.fillText(t.data[e],n.left,n.top+window.scrollY+a)}}let[l,u]=c;F=Math.abs(l.top-u.top)<l.height/2?(l.right+u.left)/O-1:.1,s.bindTexture(s.TEXTURE_2D,D),s.texImage2D(s.TEXTURE_2D,0,s.RGBA,s.RGBA,s.UNSIGNED_BYTE,n)},ae=()=>{let e=[],t=7,n=()=>(t=t*16807%2147483647)/2147483647;for(let{z:t,gap:r,radius:i}of He){let a=Math.ceil((j-t)*ze*A*1.04/r);for(let o=-a;o<=a;o++)e.push((o+.5)*r,t,i,n())}P=e.length/4,s.bindBuffer(s.ARRAY_BUFFER,b),s.bufferData(s.ARRAY_BUFFER,new Float32Array(e),s.STATIC_DRAW)},B=()=>{let t=Math.sqrt(27e5/(O*k)),n=Math.min(window.devicePixelRatio,2,t)*N;e.width=Math.round(O*n),e.height=Math.round(k*n),w.size(e.width,e.height),T.size(e.width/2,e.height/2),E.size(e.width/4,e.height/4),ee.size(e.width/4,e.height/4)},V=(e,t)=>{let n=e=>1-2*e/k;return{horizon:n(e)+Be/ze,peak:Math.max(1,(n(t)-n(e))*j*ze-.3)}},H=()=>{let e=e=>e.getBoundingClientRect().top+window.scrollY;I=[],R=1/0;for(let t of document.querySelectorAll(`[data-light]`))t.dataset.scene!==`hero`&&(t.dataset.scene===`surface`?(R=e(t),z=t.dataset.light):I.push({top:e(t),tones:Ke(t.dataset.light)}));L=e(document.querySelector(`.whole__stage`).parentElement)+k*.7;let n=document.querySelector(`.jobs .chart`)?.getBoundingClientRect();ne=n?n.width/O:.9;let r=e=>document.querySelector(e).getBoundingClientRect(),i=t.lastElementChild.getBoundingClientRect();M=V(r(`.hero__foot`).top+window.scrollY,i.top+i.height*.5+window.scrollY);let a=document.documentElement.scrollHeight-k-window.scrollY,o=r(`.contact__mail`);te=V(o.top+o.height/2-a,r(`.contact h2`).bottom+k*.045-a)},U=()=>{let t=e.clientWidth,n=e.clientHeight;if(!(!t||!n)){(t!==O||n!==k)&&(O=t,k=n,A=t/n,j=We(30,20,Ue((A-.45)/.55)),B(),ae(),ie()),H(),de?.measure(O,k);for(let e of fe)e.measure(O,k);Se()}},W=i?8:0,ce=window.scrollY,G=i||ce>window.innerHeight/2?1:0,K=Ke(n),q=[...K],le=!1,J=null,Y={x:0,y:3,seen:!1},X={x:0,y:3},Z={lean:0,fit:1,cam:0,horizon:0,line:0,sun:0,scroll:0,glow:1,sea:q},ue=e=>{s.useProgram(e.p),s.uniform1f(e.where(`uTime`),W),s.uniform1f(e.where(`uAspect`),A),s.uniform1f(e.where(`uTan`),ze),s.uniform1f(e.where(`uDist`),j),s.uniform1f(e.where(`uFit`),Z.fit),s.uniform1f(e.where(`uLean`),Z.lean),s.uniform1f(e.where(`uCam`),Z.cam),s.uniform1f(e.where(`uHorizon`),Z.horizon),s.uniform1f(e.where(`uLine`),Z.line),s.uniform1f(e.where(`uSun`),Z.sun),s.uniform1f(e.where(`uScroll`),Z.scroll),s.uniform1f(e.where(`uGlow`),Z.glow),s.uniform2f(e.where(`uPointer`),X.x,X.y),s.uniform3fv(e.where(`uAir`),q),s.uniform3fv(e.where(`uSea`),Z.sea),s.uniform1i(e.where(`uName`),0)},Q={gl:s,program:l,common:ue,wake:()=>Se()},de=re(Q,r),fe=[Re(Q),se(Q),oe(Q)].filter(e=>e!==null),pe=()=>{let t=ce,n=k*.95,r=Ue(t/n),a=r*r*(3-2*r),o=Be*j*(1-a),c=M.horizon*(1-a);if(t>n){let e=(t-n)/k;o=-Ve*j*(e-.35*(1-Math.exp(-e/.35)))}let l=We(-1.3,1.3,Ue((t-k*.45)/k)),u=M.peak,d=1,f=(t+k*.55-R)/(k*.42);f>-1&&(d=Ge(0,1,Math.abs(f)));let p=f>0;p&&(o=Be*j,c=te.horizon,l=-1.3,u=te.peak),p!==le&&(le=p,q.splice(0,q.length,...p?Ke(z):K));let m=t+k*.5,y=I[0]?.tones??q;for(let e of I.slice(1)){let t=Ge(e.top-k*.3,e.top+k*.3,m);t>0&&(y=y.map((n,r)=>We(n,e.tones[r],t)))}let b=Ge(L-k*1.1,L-k*.2,t),C=Math.max(b,.8*Ge(k*.75,k*1.2,t)),N=j*ze*A,re=Ue(u/(j*ze*.6),.4,1),ie=Ue(A/1.4,.42,1)*(p?re:1),ae=p?We(.1,1,Ge(R-k*.34,R-k*.08,t)):1,oe=(1-(1-G)**3)*ae;Object.assign(Z,{lean:i?0:X.x*.55,fit:ie,cam:o,horizon:c,line:l,sun:p?.4:F,scroll:p?9:window.scrollY/k,glow:We(.25,1,oe),sea:y});let B=t=>{s.bindFramebuffer(s.FRAMEBUFFER,t?.frame??null),s.viewport(0,0,t?.w??e.width,t?.h??e.height)},V=(e,t)=>{s.activeTexture(s.TEXTURE0+e),s.bindTexture(s.TEXTURE_2D,t)},H=(e,t)=>{ue(g);let n=g.where;s.uniform1f(n(`uMean`),(p?.4:J??F)*N),s.uniform1f(n(`uSpread`),Math.min(3.1,N*.33)),s.uniform1f(n(`uPeak`),u*oe),s.uniform1f(n(`uApart`),p?.7:b*1.6),s.uniform1f(n(`uSplit`),p?.4*N:0),s.uniform1f(n(`uEdge`),ne),s.uniform1f(n(`uFlip`),e),s.uniform1f(n(`uPixel`),2/t.w),s.uniform1f(n(`uCalm`),C),s.enable(s.BLEND),s.blendFunc(s.ONE,s.ONE_MINUS_SRC_ALPHA),s.bindVertexArray(S),s.drawArraysInstanced(s.TRIANGLE_STRIP,0,4,P),s.disable(s.BLEND),s.bindVertexArray(x)};s.bindVertexArray(x),V(0,D),l<1.3&&(B(T),s.clearColor(0,0,0,0),s.clear(s.COLOR_BUFFER_BIT),H(-1,T)),B(w),ue(h),V(1,T.texture),s.uniform1i(h.where(`uMirror`),1),s.drawArrays(s.TRIANGLE_STRIP,0,4),V(1,E.texture),H(1,w);let se={width:O,height:k,aspect:A,w:e.width,h:e.height,time:W,still:i,scroll:t,pointer:X};de?.draw(se,w),B(w);for(let e of fe)s.bindVertexArray(x),e.draw(se);s.bindVertexArray(x),s.activeTexture(s.TEXTURE0),V(0,D),s.useProgram(_.p),s.uniform1i(_.where(`uImage`),1);let U=(e,t,n,r,i)=>{B(t),V(1,e.texture),s.uniform2f(_.where(`uStep`),n/t.w,r/t.h),s.uniform1f(_.where(`uCut`),i),s.drawArrays(s.TRIANGLE_STRIP,0,4)};U(w,E,1,0,.42),U(E,ee,0,1,0),U(ee,E,2.4,0,0),U(E,ee,0,2.4,0),B(null),ue(v),V(1,w.texture),V(2,ee.texture),s.uniform1i(v.where(`uImage`),1),s.uniform1i(v.where(`uBloom`),2),s.uniform1f(v.where(`uShade`),d),s.drawArrays(s.TRIANGLE_STRIP,0,4)},me=0,he=!1,ge=!1,_e=0,ve={frames:0,time:0},ye=()=>{he=!0;for(let e of fe)e.quit?.();a()},be=e=>{if(ve.frames++,ve.time+=e,ve.frames<45)return;let t=ve.time/ve.frames;t>.024&&N>.5?(N*=.75,B()):t>.05&&ye(),ve.frames=ve.time=0},xe=e=>{me=0;let t=Math.min(.1,Math.max(0,e-_e)/1e3);_e=e;let n=e=>1-Math.exp(-t*e);if(i)ce=window.scrollY,K.forEach((e,t)=>!le&&(q[t]=e));else{ge||be(t),W+=t,G=Math.min(1,G+t/2.6),ce+=(window.scrollY-ce)*n(10),le||K.forEach((e,t)=>q[t]+=(e-q[t])*n(3.2));let e=Y.seen?We(F,Y.x,.85):F+Math.sin(W*.35)*.05;J=J===null?e:J+(e-J)*n(2.4),X.x+=(Y.x-X.x)*n(6),X.y+=(Y.y-X.y)*n(6)}pe(),!i&&(!ge||Math.abs(window.scrollY-ce)>.5)&&Se()};function Se(){me||!O||he||(performance.now()-_e>200&&(_e=performance.now()),me=requestAnimationFrame(xe))}let Ce=e=>{i||e.pointerType!==`mouse`||(Y.x=e.clientX/O*2-1,Y.y=1-e.clientY/k*2,Y.seen=!0)},we=()=>{Y.seen=!1,Y.y=3},Te=e=>{e.preventDefault(),cancelAnimationFrame(me),ye()},Ee=()=>{O=0,U()};document.fonts.addEventListener(`loadingdone`,Ee);let De=new ResizeObserver(U);return De.observe(e),De.observe(document.body),window.addEventListener(`scroll`,Se,{passive:!0}),window.addEventListener(`pointermove`,Ce,{passive:!0}),document.documentElement.addEventListener(`pointerleave`,we),e.addEventListener(`webglcontextlost`,Te),U(),{relight(e){K=Ke(e),Se()},rest(e){ge=e,Se()},dispose(){cancelAnimationFrame(me),document.fonts.removeEventListener(`loadingdone`,Ee),De.disconnect(),window.removeEventListener(`scroll`,Se),window.removeEventListener(`pointermove`,Ce),document.documentElement.removeEventListener(`pointerleave`,we),e.removeEventListener(`webglcontextlost`,Te),de?.dispose();for(let e of fe)e.dispose();for(let e of[h,g,_,v])s.deleteProgram(e.p);for(let e of[w,T,E,ee])s.deleteTexture(e.texture),s.deleteFramebuffer(e.frame);s.deleteTexture(D),s.deleteBuffer(y),s.deleteBuffer(b),s.deleteVertexArray(x),s.deleteVertexArray(S)}}}export{qe as createScene};