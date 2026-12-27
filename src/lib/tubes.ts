import { COMMON } from "./shaders";
import type { Kit } from "./scene";
import type { AppsView } from "./apps";

/* A payroll as a row of glass tubes. The light in a tube is what a driver earns now; the ring round it is what the same
   month paid when it was frozen. Light above the ring turns red. The page says how high they are (sections/Fleet.tsx). */

const MOST = 20;

const VERTEX = `${COMMON}
in vec2 corner;
uniform vec4 uRect;
out vec2 at; /* in half screen heights, from the middle of the row */
void main() { at = corner * uRect.zw * vec2(uAspect, 1.); gl_Position = vec4(uRect.xy + corner * uRect.zw, 0., 1.); }`;

const FRAGMENT = `${COMMON}
in vec2 at;
out vec4 color;
uniform vec4 uRect;
uniform float uNow[${MOST}], uFrozen[${MOST}], uCount, uPx, uAlarm;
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
}`;

export interface Act {
  measure: (width: number, height: number) => void;
  draw: (view: AppsView) => void;
  /** the scene stops for good: put back what the page says without it */
  quit?: () => void;
  dispose: () => void;
}

export function createTubes({ gl, program, common }: Kit): Act | null {
  const row = document.querySelector<HTMLElement>(".tubes");
  if (!row) return null;
  const tubes = program(VERTEX, FRAGMENT);
  let box = { top: 0, left: 0, width: 1, height: 1 };
  const now = new Float32Array(MOST);
  const speed = new Float32Array(MOST);
  const frozen = new Float32Array(MOST);
  let goal: number[] = [];
  let read = "";
  let before = 0;
  let filled = 0;
  let alarm = 0;

  return {
    measure() {
      const r = row.getBoundingClientRect();
      box = { top: r.top + window.scrollY, left: r.left, width: r.width, height: r.height };
    },
    draw({ width, height, h, time, still, scroll }) {
      const top = box.top - scroll;
      if (top > height || top + box.height < 0) {
        if (top > height * 1.4) filled = 0;
        return;
      }
      const said = row.dataset.levels ?? "";
      if (said !== read) {
        read = said;
        const { now: n, frozen: f } = JSON.parse(said) as { now: number[]; frozen: number[] };
        goal = n;
        frozen.set(f);
      }
      const dt = Math.min(0.05, Math.max(0, time - before));
      before = time;
      /* they fill as the row comes up the screen */
      const seen = Math.min(1, Math.max(0, (height * 0.92 - top) / (height * 0.55)));
      filled = still ? 1 : Math.max(filled, seen);
      let moved = 0;
      goal.forEach((g, i) => {
        const want = g * Math.min(1, Math.max(0, filled * 1.9 - (i / goal.length) * 0.9));
        moved = Math.max(moved, g - frozen[i]);
        if (still) now[i] = want;
        else {
          speed[i] += ((want - now[i]) * 95 - speed[i] * 13) * dt;
          now[i] += speed[i] * dt;
        }
      });
      alarm += ((moved > 0.004 ? 1 : 0) - alarm) * (still ? 1 : 1 - Math.exp(-dt * 7));

      common(tubes);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const room = 16;
      gl.uniform4f(
        tubes.where("uRect"),
        ((box.left + box.width / 2) / width) * 2 - 1,
        1 - ((top + box.height / 2) / height) * 2,
        box.width / width,
        (box.height + room) / height,
      );
      gl.uniform1fv(tubes.where("uNow"), now);
      gl.uniform1fv(tubes.where("uFrozen"), frozen);
      gl.uniform1f(tubes.where("uCount"), goal.length);
      gl.uniform1f(tubes.where("uPx"), 2 / h);
      gl.uniform1f(tubes.where("uAlarm"), alarm);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.disable(gl.BLEND);
    },
    dispose() {
      gl.deleteProgram(tubes.p);
    },
  };
}
