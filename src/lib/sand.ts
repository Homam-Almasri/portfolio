import { COMMON } from "./shaders";
import type { Kit } from "./scene";
import type { Act } from "./tubes";

/* 16,839 grains: one for each function in the code of the Zahi ERP. They drift about in no order, then fall
   and settle, column by column, into a bell curve. The last grain lands as the section ends. */

export const GRAINS = 16839;

const VERTEX = `${COMMON}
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
}`;

const FRAGMENT = `${COMMON}
in float lit, soft;
out vec4 color;
uniform float uAlpha;
void main() {
  float r = length(gl_PointCoord - .5) * 2.;
  float a = smoothstep(1., mix(.62, .0, soft), r) * mix(1., .30, soft) * uAlpha;
  if (a < .01) discard;
  vec3 c = ramp(uSea, .30 + .62 * lit);
  color = vec4(c, 1) * a;
}`;

export function createSand({ gl, program, common }: Kit): Act | null {
  const section = document.querySelector<HTMLElement>("[data-scene='sand']");
  const says = section?.querySelector<HTMLElement>("[data-count]");
  const ground = section?.querySelector<HTMLElement>(".sand__ground");
  if (!section || !ground) return null;
  const sand = program(VERTEX, FRAGMENT);
  const grains = gl.createBuffer();
  const array = gl.createVertexArray();
  let top = 0;
  let long = 1;
  let base = -0.6;
  let peak = 0.9;
  let wide = 1;
  let step = 0.008;
  let planned = "";
  let landings = new Float32Array(0);
  let last = -1;

  /** Gives every grain its place under the curve. */
  const plan = (reach: number, tall: number) => {
    const key = `${reach.toFixed(3)} ${tall.toFixed(3)}`;
    if (key === planned) return;
    planned = key;
    const spread = 0.34; // of the half width
    /* the grains stand on a square grid under the curve: find the grid that holds exactly this many */
    const count = (s: number) => {
      const half = Math.floor(reach / s);
      let n = 0;
      for (let i = -half; i <= half; i++) n += Math.floor((tall * Math.exp(-(((i * s) / reach / spread) ** 2) / 2)) / s);
      return n;
    };
    let [a, b] = [0.001, 0.05];
    for (let k = 0; k < 40; k++) {
      const m = (a + b) / 2;
      if (count(m) > GRAINS) a = m;
      else b = m;
    }
    step = a;
    const half = Math.floor(reach / step);
    const spots: [number, number][] = [];
    for (let i = -half; i <= half; i++) {
      const high = Math.floor((tall * Math.exp(-(((i * step) / reach / spread) ** 2) / 2)) / step);
      for (let j = 0; j < high; j++) spots.push([(i * step) / reach, (j + 0.5) * step / tall]);
    }
    let seed = 11;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    // a few places more than grains: the highest stay empty
    spots.sort((p, q) => p[1] - q[1] || p[0] - q[0]);
    spots.length = Math.min(spots.length, GRAINS);
    const data = new Float32Array(GRAINS * 8);
    landings = new Float32Array(GRAINS);
    spots.forEach(([x, y], i) => {
      const lands = Math.min(1, Math.max(0, y * 0.86 + Math.abs(x) * 0.1 + random() * 0.14));
      landings[i] = lands * 0.72 + 0.28;
      data.set([random(), random(), x, y, x, y, lands, random()], i * 8);
    });
    landings.sort();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, grains);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
    gl.bindVertexArray(null);
  };

  return {
    measure(_width, height) {
      const r = section.getBoundingClientRect();
      const stage = section.firstElementChild!.getBoundingClientRect();
      const g = ground.getBoundingClientRect();
      top = r.top + window.scrollY;
      long = Math.max(1, r.height - height);
      base = 1 - ((g.bottom - stage.top) / height) * 2;
      peak = (g.height / height) * 2;
      wide = g.width / height;
      plan(wide, peak);
    },
    draw({ height, h, still, scroll }) {
      if (scroll < top - height || scroll > top + long + height) return;
      const p = still ? 1 : Math.min(1, Math.max(0, (scroll - top + height * 0.25) / (long * 0.86 + height * 0.25)));
      const slip = scroll < top ? (top - scroll) / height : scroll > top + long ? (top + long - scroll) / height : 0;
      common(sand);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform1f(sand.where("uP"), p);
      gl.uniform1f(sand.where("uWide"), wide);
      gl.uniform1f(sand.where("uTall"), peak);
      gl.uniform1f(sand.where("uPeak"), 1);
      gl.uniform1f(sand.where("uBase"), base - slip * 2);
      gl.uniform1f(sand.where("uDot"), (step * h) / 2 * 0.86);
      gl.uniform1f(sand.where("uAlpha"), Math.min(1, Math.max(0, 1.15 - Math.max(0, slip) * 1.3)));
      gl.bindVertexArray(array);
      gl.drawArrays(gl.POINTS, 0, GRAINS);
      gl.bindVertexArray(null);
      gl.disable(gl.BLEND);

      if (says) {
        let [a, b] = [0, GRAINS];
        while (a < b) {
          const m = (a + b) >> 1;
          if (landings[m] <= p) a = m + 1;
          else b = m;
        }
        if (a !== last) says.textContent = (last = a).toLocaleString("en");
      }
    },
    quit() {
      if (says) says.textContent = GRAINS.toLocaleString("en");
    },
    dispose() {
      this.quit?.();
      gl.deleteProgram(sand.p);
      gl.deleteBuffer(grains);
      gl.deleteVertexArray(array);
    },
  };
}
