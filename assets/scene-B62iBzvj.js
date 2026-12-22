import{t as e}from"./index-DMEsEJyw.js";var t=`#version 300 es
in vec2 corner;
out vec2 q;
void main() { q = corner; gl_Position = vec4(corner, 0., 1.); }`,n=`#version 300 es
precision highp float;
uniform float uTime, uAspect, uTan, uDist, uCam, uHorizon, uLine, uSun, uScroll, uGlow, uFit;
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
`,r=`${n}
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
}`,i=`${n}
in vec2 corner;
in vec4 column; /* x, z, radius, seed */
uniform float uMean, uSpread, uPeak, uApart, uSplit, uFlip, uPixel;
out vec2 q;
out float u, y;
flat out float top, radius, seed, depth, along;
void main() {
  float x = column.x, away = uDist - column.y;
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
}`,a=`${n}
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
}`,o=`#version 300 es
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
    vec3 s = texture(uImage, uv + uStep * float(i) * 1.5).rgb;
    c += (uCut > 0. ? s * smoothstep(uCut, 1., max(s.r, max(s.g, s.b))) : s) * w[abs(i)];
  }
  color = vec4(c, 1);
}`,s=`${n}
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
  vec3 c = texture(uImage, uv).rgb + texture(uBloom, uv).rgb * .75;
  if (abs(uLine) < 1.2) {
    float d = q.y - waterline(q.x);
    c *= 1. - .5 * exp(-pow((d + .03) * 38., 2.));
    c += uSea[5] * (1.1 * exp(-pow(d * 210., 2.)) + .22 * exp(-abs(d) * 30.));
  }
  c *= uShade;
  c += (grain(gl_FragCoord.xy + floor(fract(uTime) * 24.) * 71.) - .5) * .03;
  color = vec4(c, 1);
}`,c=.36,l=.08,ee=.275,u=[{z:-16,gap:1.02,radius:.42},{z:-9,gap:.94,radius:.4},{z:-4,gap:.88,radius:.38},{z:0,gap:.82,radius:.36}],d=(e,t=0,n=1)=>Math.min(n,Math.max(t,e)),f=(e,t,n)=>e+(t-e)*n,p=(e,t,n)=>{let r=d((n-e)/(t-e));return r*r*(3-2*r)},m=t=>e[t].tones.flatMap(e=>[1,3,5].map(t=>parseInt(e.slice(t,t+2),16)/255));function h(e,{name:n,light:h,still:g,onLost:_}){let te=e.getContext(`webgl2`,{alpha:!1,antialias:!1,powerPreference:`high-performance`});if(!te)throw Error(`WebGL 2 is not available`);let v=te,y=(e,t)=>{let n=v.createProgram();for(let[r,i]of[[v.VERTEX_SHADER,e],[v.FRAGMENT_SHADER,t]]){let e=v.createShader(r);v.shaderSource(e,i),v.compileShader(e),v.attachShader(n,e),v.deleteShader(e)}if(v.bindAttribLocation(n,0,`corner`),v.bindAttribLocation(n,1,`column`),v.linkProgram(n),!v.getProgramParameter(n,v.LINK_STATUS)){let e=v.getAttachedShaders(n)?.map(e=>v.getShaderInfoLog(e)).join(`
`);throw Error(e||v.getProgramInfoLog(n)||`shader did not link`)}let r=new Map;return{p:n,where:e=>(r.has(e)||r.set(e,v.getUniformLocation(n,e)),r.get(e))}},ne=y(t,r),re=y(i,a),b=y(t,o),x=y(t,s),S=v.createBuffer();v.bindBuffer(v.ARRAY_BUFFER,S),v.bufferData(v.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),v.STATIC_DRAW);let C=v.createBuffer(),w=v.createVertexArray(),ie=v.createVertexArray();for(let e of[w,ie])v.bindVertexArray(e),v.bindBuffer(v.ARRAY_BUFFER,S),v.enableVertexAttribArray(0),v.vertexAttribPointer(0,2,v.FLOAT,!1,0,0);v.bindBuffer(v.ARRAY_BUFFER,C),v.enableVertexAttribArray(1),v.vertexAttribPointer(1,4,v.FLOAT,!1,0,0),v.vertexAttribDivisor(1,1);let T=()=>{let e=v.createTexture(),t=v.createFramebuffer();v.bindTexture(v.TEXTURE_2D,e),v.texParameteri(v.TEXTURE_2D,v.TEXTURE_MIN_FILTER,v.LINEAR),v.texParameteri(v.TEXTURE_2D,v.TEXTURE_WRAP_S,v.CLAMP_TO_EDGE),v.texParameteri(v.TEXTURE_2D,v.TEXTURE_WRAP_T,v.CLAMP_TO_EDGE),v.bindFramebuffer(v.FRAMEBUFFER,t),v.framebufferTexture2D(v.FRAMEBUFFER,v.COLOR_ATTACHMENT0,v.TEXTURE_2D,e,0);let n={texture:e,frame:t,w:1,h:1,size(t,r){n.w=Math.max(1,Math.round(t)),n.h=Math.max(1,Math.round(r)),v.bindTexture(v.TEXTURE_2D,e),v.texImage2D(v.TEXTURE_2D,0,v.RGBA,n.w,n.h,0,v.RGBA,v.UNSIGNED_BYTE,null)}};return n},E=T(),D=T(),O=T(),k=T(),A=v.createTexture();v.bindTexture(v.TEXTURE_2D,A),v.texParameteri(v.TEXTURE_2D,v.TEXTURE_MIN_FILTER,v.LINEAR),v.texParameteri(v.TEXTURE_2D,v.TEXTURE_WRAP_S,v.CLAMP_TO_EDGE),v.texParameteri(v.TEXTURE_2D,v.TEXTURE_WRAP_T,v.CLAMP_TO_EDGE);let j=0,M=0,N=1,P=20,ae={horizon:0,peak:0},oe={horizon:0,peak:0},F=1,se=0,I=0,L=[],ce=0,le=1,R=1/0,ue=h,de=()=>{let e=Math.min(window.devicePixelRatio,2),t=document.createElement(`canvas`);t.width=Math.round(j*e),t.height=Math.round(M*e);let r=t.getContext(`2d`),i=getComputedStyle(n);r.scale(e,e),r.font=`${i.fontWeight} ${i.fontSize} ${i.fontFamily}`,r.fillStyle=`#fff`;let a=r.measureText(`H`).fontBoundingBoxAscent,o=document.createRange(),s=[];for(let e of n.children){s.push(e.getBoundingClientRect());let t=e.firstChild;for(let e=0;e<t.length;e++){o.setStart(t,e),o.setEnd(t,e+1);let n=o.getBoundingClientRect();r.fillText(t.data[e],n.left,n.top+window.scrollY+a)}}let[c,l]=s;I=Math.abs(c.top-l.top)<c.height/2?(c.right+l.left)/j-1:.1,v.bindTexture(v.TEXTURE_2D,A),v.texImage2D(v.TEXTURE_2D,0,v.RGBA,v.RGBA,v.UNSIGNED_BYTE,t)},fe=()=>{let e=[],t=7,n=()=>(t=t*16807%2147483647)/2147483647;for(let{z:t,gap:r,radius:i}of u){let a=Math.ceil((P-t)*c*N*1.04/r);for(let o=-a;o<=a;o++)e.push((o+.5)*r,t,i,n())}se=e.length/4,v.bindBuffer(v.ARRAY_BUFFER,C),v.bufferData(v.ARRAY_BUFFER,new Float32Array(e),v.STATIC_DRAW)},z=()=>{let t=Math.sqrt(27e5/(j*M)),n=Math.min(window.devicePixelRatio,2,t)*F;e.width=Math.round(j*n),e.height=Math.round(M*n),E.size(e.width,e.height),D.size(e.width/2,e.height/2),O.size(e.width/4,e.height/4),k.size(e.width/4,e.height/4)},B=(e,t)=>{let n=e=>1-2*e/M;return{horizon:n(e)+l/c,peak:Math.max(1,(n(t)-n(e))*P*c-.3)}},V=()=>{let e=e=>e.getBoundingClientRect().top+window.scrollY;L=[],R=1/0;for(let t of document.querySelectorAll(`[data-light]`))t.dataset.scene!==`hero`&&(t.dataset.scene===`surface`?(R=e(t),ue=t.dataset.light):L.push({top:e(t),tones:m(t.dataset.light)}));ce=L[1]?.top??M*3;let t=document.querySelector(`.jobs .chart`)?.getBoundingClientRect();le=t?t.width/j:.9;let r=e=>document.querySelector(e).getBoundingClientRect(),i=n.lastElementChild.getBoundingClientRect();ae=B(r(`.hero__foot`).top+window.scrollY,i.top+i.height*.5+window.scrollY);let a=document.documentElement.scrollHeight-M-window.scrollY,o=r(`.contact__mail`);oe=B(o.top+o.height/2-a,r(`.contact h2`).bottom+M*.045-a)},H=()=>{let t=e.clientWidth,n=e.clientHeight;!t||!n||((t!==j||n!==M)&&(j=t,M=n,N=t/n,P=f(30,20,d((N-.45)/.55)),z(),fe(),de()),V(),$())},pe=g?8:0,U=window.scrollY,me=g||U>window.innerHeight/2?1:0,W=m(h),G=[...W],K=!1,q=null,J={x:0,y:3,seen:!1},Y={x:0,y:3},he=()=>{let t=U,n=M*.95,r=d(t/n),i=r*r*(3-2*r),a=l*P*(1-i),o=ae.horizon*(1-i);if(t>n){let e=(t-n)/M;a=-ee*P*(e-.35*(1-Math.exp(-e/.35)))}let s=f(-1.3,1.3,d((t-M*.45)/M)),u=ae.peak,h=1,g=(t+M*.55-R)/(M*.42);g>-1&&(h=p(0,1,Math.abs(g)));let _=g>0;_&&(a=l*P,o=oe.horizon,s=-1.3,u=oe.peak),_!==K&&(K=_,G.splice(0,G.length,..._?m(ue):W));let te=t+M*.5,y=L[0]?.tones??G;for(let e of L.slice(1)){let t=p(e.top-M*.3,e.top+M*.3,te);t>0&&(y=y.map((n,r)=>f(n,e.tones[r],t)))}let S=p(ce-M*1.1,ce-M*.2,t),C=Math.max(S,.8*p(M*.75,M*1.2,t)),T=P*c*N,j=d(u/(P*c*.6),.4,1),F=d(N/1.4,.42,1)*(_?j:1),de=_?f(.1,1,p(R-M*.34,R-M*.08,t)):1,fe=(1-(1-me)**3)*de,z=e=>{v.useProgram(e.p),v.uniform1f(e.where(`uTime`),pe),v.uniform1f(e.where(`uAspect`),N),v.uniform1f(e.where(`uTan`),c),v.uniform1f(e.where(`uDist`),P),v.uniform1f(e.where(`uFit`),F),v.uniform1f(e.where(`uCam`),a),v.uniform1f(e.where(`uHorizon`),o),v.uniform1f(e.where(`uLine`),s),v.uniform1f(e.where(`uSun`),_?.4:I),v.uniform1f(e.where(`uScroll`),_?9:window.scrollY/M),v.uniform1f(e.where(`uGlow`),f(.25,1,fe)),v.uniform2f(e.where(`uPointer`),Y.x,Y.y),v.uniform3fv(e.where(`uAir`),G),v.uniform3fv(e.where(`uSea`),y),v.uniform1i(e.where(`uName`),0)},B=t=>{v.bindFramebuffer(v.FRAMEBUFFER,t?.frame??null),v.viewport(0,0,t?.w??e.width,t?.h??e.height)},V=(e,t)=>{v.activeTexture(v.TEXTURE0+e),v.bindTexture(v.TEXTURE_2D,t)},H=(e,t)=>{z(re);let n=re.where;v.uniform1f(n(`uMean`),(_?.4:q??I)*T),v.uniform1f(n(`uSpread`),Math.min(3.1,T*.33)),v.uniform1f(n(`uPeak`),u*fe),v.uniform1f(n(`uApart`),_?.7:S*1.6),v.uniform1f(n(`uSplit`),_?.4*T:0),v.uniform1f(n(`uEdge`),le),v.uniform1f(n(`uFlip`),e),v.uniform1f(n(`uPixel`),2/t.w),v.uniform1f(n(`uCalm`),C),v.enable(v.BLEND),v.blendFunc(v.ONE,v.ONE_MINUS_SRC_ALPHA),v.bindVertexArray(ie),v.drawArraysInstanced(v.TRIANGLE_STRIP,0,4,se),v.disable(v.BLEND),v.bindVertexArray(w)};v.bindVertexArray(w),V(0,A),s<1.3&&(B(D),v.clearColor(0,0,0,0),v.clear(v.COLOR_BUFFER_BIT),H(-1,D)),B(E),z(ne),V(1,D.texture),v.uniform1i(ne.where(`uMirror`),1),v.drawArrays(v.TRIANGLE_STRIP,0,4),V(1,O.texture),H(1,E),v.useProgram(b.p),v.uniform1i(b.where(`uImage`),1);let J=(e,t,n,r,i)=>{B(t),V(1,e.texture),v.uniform2f(b.where(`uStep`),n/t.w,r/t.h),v.uniform1f(b.where(`uCut`),i),v.drawArrays(v.TRIANGLE_STRIP,0,4)};J(E,O,1,0,.42),J(O,k,0,1,0),J(k,O,2.4,0,0),J(O,k,0,2.4,0),B(null),z(x),V(1,E.texture),V(2,k.texture),v.uniform1i(x.where(`uImage`),1),v.uniform1i(x.where(`uBloom`),2),v.uniform1f(x.where(`uShade`),h),v.drawArrays(v.TRIANGLE_STRIP,0,4)},X=0,ge=!1,_e=!1,Z=0,Q={frames:0,time:0},ve=()=>{ge=!0,_()},ye=e=>{if(Q.frames++,Q.time+=e,Q.frames<45)return;let t=Q.time/Q.frames;t>.024&&F>.5?(F*=.75,z()):t>.05&&ve(),Q.frames=Q.time=0},be=e=>{X=0;let t=Math.min(.1,Math.max(0,e-Z)/1e3);Z=e;let n=e=>1-Math.exp(-t*e);if(g)U=window.scrollY,W.forEach((e,t)=>!K&&(G[t]=e));else{_e||ye(t),pe+=t,me=Math.min(1,me+t/2.6),U+=(window.scrollY-U)*n(10),K||W.forEach((e,t)=>G[t]+=(e-G[t])*n(3.2));let e=J.seen?f(I,J.x,.85):I+Math.sin(pe*.35)*.05;q=q===null?e:q+(e-q)*n(2.4),Y.x+=(J.x-Y.x)*n(6),Y.y+=(J.y-Y.y)*n(6)}he(),!g&&(!_e||Math.abs(window.scrollY-U)>.5)&&$()};function $(){X||!j||ge||(performance.now()-Z>200&&(Z=performance.now()),X=requestAnimationFrame(be))}let xe=e=>{g||e.pointerType!==`mouse`||(J.x=e.clientX/j*2-1,J.y=1-e.clientY/M*2,J.seen=!0)},Se=()=>{J.seen=!1,J.y=3},Ce=e=>{e.preventDefault(),cancelAnimationFrame(X),ve()},we=()=>{j=0,H()};document.fonts.addEventListener(`loadingdone`,we);let Te=new ResizeObserver(H);return Te.observe(e),Te.observe(document.body),window.addEventListener(`scroll`,$,{passive:!0}),window.addEventListener(`pointermove`,xe,{passive:!0}),document.documentElement.addEventListener(`pointerleave`,Se),e.addEventListener(`webglcontextlost`,Ce),H(),{relight(e){W=m(e),$()},rest(e){_e=e,$()},dispose(){cancelAnimationFrame(X),document.fonts.removeEventListener(`loadingdone`,we),Te.disconnect(),window.removeEventListener(`scroll`,$),window.removeEventListener(`pointermove`,xe),document.documentElement.removeEventListener(`pointerleave`,Se),e.removeEventListener(`webglcontextlost`,Ce);for(let e of[ne,re,b,x])v.deleteProgram(e.p);for(let e of[E,D,O,k])v.deleteTexture(e.texture),v.deleteFramebuffer(e.frame);v.deleteTexture(A),v.deleteBuffer(S),v.deleteBuffer(C),v.deleteVertexArray(w),v.deleteVertexArray(ie)}}}export{h as createScene};