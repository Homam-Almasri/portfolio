import { FLEET } from "../data/fleet";
import { CARDS } from "../data/fleet-screen";
import { PANEL_VERTEX, RECT_VERTEX, HALO, SHADE } from "./app-shaders";
import type { AppsView } from "./apps";
import type { Kit, Program } from "./scene";
import type { Act } from "./tubes";
import { goFirst, loadPicture } from "./picture";
import { PAINTERS, PLATE, TAGS, type SheetName } from "./whole-paint";
import { INK, PILLARS, RIM, SCREEN, TAG, WAVE } from "./whole-shaders";

/* The opening act: one system, from a plan drawn in light to a screen that stands on its server.
   The page scrolls under it, and each part of the way takes one of STEPS (sections/Whole.tsx). A plate is 1 wide. */

const TAN = 0.36;
const AWAY = 13;
const H = PLATE.h / PLATE.w / 2;
const ROUNDNESS = 0.034;
const DEEP = 0.022;
/* the pile of plates when it is open: how far each one is behind the one before it, and how far it is moved to be seen */
const GAP = 0.44;
const ASIDE = 0.04;
const UP = 0.15;

type Name = SheetName | keyof typeof FLEET;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** A value that rests at some moments and moves softly between them. */
const track = (t: number, ...keys: [number, number][]) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [[a, x], [b, y]] = [keys[i - 1], keys[i]];
    if (t < b) return mix(x, y, smooth(a, b, t));
  }
  return keys[keys.length - 1][1];
};

/** First spun like a sheet on a table, then turned, then tilted. Columns of the matrix, the way WebGL wants them. */
const posed = (spin: number, yaw: number, pitch: number) => {
  const [e, f] = [Math.cos(spin), Math.sin(spin)];
  const [a, b] = [Math.cos(yaw), Math.sin(yaw)];
  const [c, d] = [Math.cos(pitch), Math.sin(pitch)];
  // yaw * spin
  const m = [
    [a * e, -a * f, b],
    [f, e, 0],
    [-b * e, b * f, a],
  ];
  // tilt * that
  const n = [m[0], m[1].map((v, i) => c * v - d * m[2][i]), m[1].map((v, i) => d * v + c * m[2][i])];
  return new Float32Array([n[0][0], n[1][0], n[2][0], n[0][1], n[1][1], n[2][1], n[0][2], n[1][2], n[2][2]]);
};

export function createWhole({ gl, program, common, wake }: Kit): Act | null {
  const section = document.querySelector<HTMLElement>("[data-scene='whole']");
  const stage = section?.querySelector<HTMLElement>(".whole__stage");
  if (!section || !stage) return null;
  const steps = Number(section.dataset.steps);

  const screen = program(PANEL_VERTEX, SCREEN);
  const ink = program(PANEL_VERTEX, INK);
  const rim = program(PANEL_VERTEX, RIM);
  const wave = program(PANEL_VERTEX, WAVE);
  const tag = program(PANEL_VERTEX, TAG);
  const shade = program(PANEL_VERTEX, SHADE);
  const pillars = program(RECT_VERTEX, PILLARS);
  const halo = program(RECT_VERTEX, HALO);

  /* ── the sheets, painted one at a time while the browser has nothing better to do ── */
  const sheets = new Map<Name, WebGLTexture>();
  const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
  let gone = false;
  const keep = (name: Name, image: TexImageSource) => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    sheets.set(name, texture);
    wake();
  };
  const paint = async () => {
    const free = () => new Promise<void>((done) => ("requestIdleCallback" in window ? requestIdleCallback(() => done(), { timeout: 400 }) : setTimeout(done, 30)));
    await Promise.race([Promise.all([400, 650].map((w) => document.fonts.load(`${w} 30px "Instrument Sans"`))).catch(() => {}), new Promise((done) => setTimeout(done, 2500))]);
    const scale = window.innerWidth < 860 ? 0.64 : 1;
    for (const name of Object.keys(PAINTERS) as SheetName[]) {
      await free();
      if (gone || gl.isContextLost()) return;
      keep(name, PAINTERS[name](scale));
    }
  };
  paint().catch(() => {});

  /* ── the real screens: the one in front first ── */
  const bring = async (name: keyof typeof FLEET, first = false) => {
    const image = await loadPicture(FLEET[name], false, first);
    if (!image || gone || gl.isContextLost()) return;
    keep(name, image);
    if ("close" in image) image.close();
  };
  const front = bring("payroll", true).catch(() => {});
  goFirst(front);
  front.then(() => Promise.allSettled([bring("contracts", true), bring("dashboard", true)]));

  let top = 0; // where the stage stops, and how far the page then scrolls under it
  let long = 1;
  let place = { x: 0, y: 0, face: 1, floor: 1 }; // the middle of the plate on the screen, its width when it looks straight at us, and where its room ends, in px

  const measure: Act["measure"] = (_, height) => {
    const box = section.getBoundingClientRect();
    const pad = parseFloat(getComputedStyle(section).paddingTop);
    top = box.top + window.scrollY + pad;
    long = Math.max(1, box.height - pad - height);
    const room = section.querySelector(".whole__room")!.getBoundingClientRect();
    const at = stage.getBoundingClientRect();
    place = { x: room.left + room.width / 2, y: room.top - at.top + room.height / 2, face: Math.min(room.width, room.height * 1.5), floor: room.bottom - at.top + 10 };
  };

  const draw = ({ width, height, aspect, time, still, scroll, pointer }: AppsView) => {
    const from = top - height;
    if (scroll < from || scroll > top + long + height || !sheets.has("plan")) return;
    const t = ((scroll - top) / long) * steps;
    /* the stage itself still comes up, or already leaves */
    const slip = scroll < top ? (top - scroll) / height : scroll > top + long ? (top + long - scroll) / height : 0;

    const spread = track(t, [1.6, 0], [1.95, 1], [2.95, 1], [3.3, 0]);
    const spin = track(t, [-0.5, 0.62], [0.75, 0.36], [1.25, 0]);
    const yaw = track(t, [0.7, 0], [1.3, -0.5], [1.62, -0.36], [1.97, -0.66], [2.45, -0.72], [2.95, -0.62], [3.35, -0.16], [3.9, -0.12], [4.4, -0.34], [5, -0.24]) + (still ? 0 : pointer.x * 0.09);
    const pitch = track(t, [-0.5, -1.05], [0.75, -0.84], [1.3, 0.1], [1.62, 0.08], [1.97, 0.25], [2.45, 0.27], [2.95, 0.22], [3.35, 0.02], [4.4, 0.1]) - (still ? 0 : pointer.y > 2 ? 0 : pointer.y * 0.05);
    const tall = width < 860;
    const scale = track(t, [0.75, tall ? 0.88 : 1.04], [1.3, tall ? 0.96 : 1.04], [1.62, tall ? 0.98 : 1.05], [1.97, 0.78], [2.45, 0.74], [2.95, 0.76], [3.3, 0.86], [3.55, tall ? 1 : 1.08], [3.95, tall ? 0.98 : 1.04], [4.4, tall ? 0.84 : 0.9]);
    const jump = track(t, [1.6, 0], [1.97, 0.05], [2.95, 0.05], [3.3, 0], [3.42, -0.035], [3.62, 0.02], [3.95, 0], [4.4, 0.13]);
    const float_ = still ? 0 : Math.sin(time * 0.7) * 0.006;

    const size = ((place.face / height) * 2 * TAN * AWAY) * scale;
    const cx = (place.x / width) * 2 - 1 + (tall ? 0 : track(t, [1.2, 0], [1.62, -0.045], [1.97, 0]));
    const cy = 1 - (place.y / height) * 2 - slip * 2 + jump + float_;
    const turn = posed(spin, yaw, pitch);
    /* an open pile turns about its middle plate, not its first */
    const pile = [ASIDE, UP, -GAP].map((v) => v * spread * size);
    const at = [cx * TAN * aspect * AWAY, cy * TAN * AWAY, -AWAY].map((v, i) => v - turn[i] * pile[0] - turn[i + 3] * pile[1] - turn[i + 6] * pile[2]) as [number, number, number];
    const seen = smooth(-0.95, -0.3, t);

    const stand = (p: Program) => {
      common(p);
      gl.uniformMatrix3fv(p.where("uTurn"), false, turn);
      gl.uniform3f(p.where("uAt"), ...at);
      gl.uniform1f(p.where("uSize"), size);
      gl.uniform4f(p.where("uView"), 0, 0, 1, 1);
      gl.uniform1i(p.where("uPicture"), 1);
    };
    const show = (unit: number, name: Name) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, sheets.get(name) ?? null);
    };
    const quad = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    /* a bright screen would drown in its own bloom: the picture's alpha keeps it out (see FINISH in shaders.ts) */
    const lit = () => {
      gl.uniform1f(screen.where("uMark"), 0);
      quad();
      gl.uniform1f(screen.where("uMark"), 1);
      gl.blendFuncSeparate(gl.ZERO, gl.ONE, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
      quad();
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    };
    const thick = (x: number, y: number, lift: number, alpha: number) => {
      stand(rim);
      gl.uniform4f(rim.where("uQuad"), x, y, 0.5, H);
      gl.uniform1f(rim.where("uCorner"), ROUNDNESS);
      for (let k = 6; k > 0; k--) {
        gl.uniform1f(rim.where("uLift"), lift - (k / 6) * DEEP);
        gl.uniform1f(rim.where("uAlpha"), alpha * (0.34 + 0.4 * (k === 6 ? 1 : 0)));
        quad();
      }
    };
    const dark = (x: number, y: number, w: number, h: number, soft: number, lift: number, alpha: number) => {
      stand(shade);
      gl.uniform3f(shade.where("uTone"), 0, 0, 0);
      gl.uniform4f(shade.where("uQuad"), x, y, w + soft, h + soft);
      gl.uniform2f(shade.where("uCorner"), ROUNDNESS, soft);
      gl.uniform1f(shade.where("uLift"), lift);
      gl.uniform1f(shade.where("uAlpha"), alpha);
      quad();
    };

    gl.enable(gl.BLEND);

    /* its light on the water round it */
    gl.blendFunc(gl.ONE, gl.ONE);
    common(halo);
    const wide = (place.face / width) * 1.35;
    gl.uniform4f(halo.where("uRect"), cx, cy, wide, wide * aspect * 0.85);
    gl.uniform1f(halo.where("uAlpha"), seen * (0.2 + 0.3 * smooth(1, 1.8, t) + 0.5 * smooth(3.4, 3.6, t) * (1 - 0.6 * smooth(3.6, 4.2, t))));
    quad();
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    /* the server under it */
    const rise = smooth(3.85, 4.5, t);
    if (rise > 0) {
      common(pillars);
      const half = (place.face / width) * 0.98;
      const high = cy - (H * size * 0.55) / (TAN * AWAY);
      const low = tall ? 1 - (place.floor / height) * 2 - slip * 2 : -1.06 - slip * 2; // on a phone they end above the words
      gl.uniform4f(pillars.where("uRect"), cx, (high + low) / 2, half, Math.max(0.01, (high - low) / 2));
      gl.uniform1f(pillars.where("uRise"), rise);
      gl.uniform1f(pillars.where("uCount"), 13);
      quad();
    }

    /* live: rings of light run out from it */
    if (t > 3.38 && t < 4.3) {
      stand(wave);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.uniform4f(wave.where("uQuad"), 0, 0, 2.6, 2.6);
      for (let k = 0; k < 3; k++) {
        const go = clamp((t - 3.42 - k * 0.1) / 0.55);
        if (go <= 0 || go >= 1) continue;
        gl.uniform1f(wave.where("uLift"), -0.06 - k * 0.12);
        gl.uniform1f(wave.where("uReach"), 0.35 + 2 * (1 - (1 - go) ** 2));
        gl.uniform1f(wave.where("uAlpha"), (1 - go) ** 2.6 * (0.95 - k * 0.2));
        quad();
      }
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }

    /* behind the screen: two more of them, and under those the code and the table */
    if (spread > 0.001) {
      const gap = GAP * spread;
      const plates: [SheetName, keyof typeof FLEET, number, number, number, number, number][] = [
        ["table", "dashboard", -gap * 2, smooth(2.12, 2.6, t), smooth(2.16, 2.8, t), 0.062, 0.192],
        ["code", "contracts", -gap, smooth(2.02, 2.46, t), smooth(2.06, 2.75, t), 0.044, 0.122],
      ];
      for (const [name, over, lift, bare, written, row, first] of plates) {
        const alpha = smooth(0.02, 0.4, spread);
        const [x, y] = [(-lift / GAP) * ASIDE, (-lift / GAP) * UP];
        thick(x, y, lift, alpha);
        stand(ink);
        gl.uniform1f(ink.where("uCorner"), ROUNDNESS);
        show(1, name);
        gl.uniform4f(ink.where("uQuad"), x, y, 0.5, H);
        gl.uniform1f(ink.where("uLift"), lift);
        gl.uniform1f(ink.where("uAlpha"), alpha);
        gl.uniform1f(ink.where("uGlass"), 0.86);
        gl.uniform1f(ink.where("uRows"), 1 / row);
        gl.uniform1f(ink.where("uTop"), first);
        gl.uniform1f(ink.where("uWritten"), written);
        quad();
        if (bare < 1 && sheets.has(over)) {
          stand(screen);
          gl.uniform1f(screen.where("uCorner"), ROUNDNESS);
          show(1, over);
          gl.uniform1i(screen.where("uPlan"), 2);
          gl.uniform1i(screen.where("uLines"), 3);
          gl.uniform4f(screen.where("uQuad"), x, y, 0.5, H);
          gl.uniform4f(screen.where("uFrom"), 0, 0, 1, 1);
          gl.uniform1f(screen.where("uLift"), lift + 0.0005);
          gl.uniform1f(screen.where("uAlpha"), alpha);
          gl.uniform1f(screen.where("uGlass"), 0);
          gl.uniform1f(screen.where("uFill"), 1 - bare);
          gl.uniform4f(screen.where("uDrawn"), -1, -1, -1, -1);
          lit();
        }
        dark(x - 0.08 * spread, y - 0.12 * spread, 0.42, H * 0.8, 0.09, lift + 0.001, 0.42 * spread);
      }
    }

    /* the screen itself */
    const fill = smooth(1.12, 1.72, t);
    const drawn = (from: number, to: number) => clamp((t - from) / (to - from)) * 1.04 - 0.02;
    thick(0, 0, 0, seen * (0.45 + 0.55 * fill));
    stand(screen);
    gl.uniform1f(screen.where("uCorner"), ROUNDNESS);
    show(1, "payroll");
    show(2, "plan");
    show(3, "lines");
    gl.uniform1i(screen.where("uPlan"), 2);
    gl.uniform1i(screen.where("uLines"), 3);
    gl.uniform4f(screen.where("uQuad"), 0, 0, 0.5, H);
    gl.uniform4f(screen.where("uFrom"), 0, 0, 1, 1);
    gl.uniform1f(screen.where("uLift"), 0);
    gl.uniform1f(screen.where("uAlpha"), seen);
    gl.uniform1f(screen.where("uGlass"), 0.34);
    gl.uniform1f(screen.where("uFill"), sheets.has("payroll") ? fill : 0);
    gl.uniform4f(screen.where("uDrawn"), drawn(-0.5, 0.52), drawn(0.72, 1.02), drawn(0.8, 1.3), -1);
    lit();

    /* its cards come off it while it is being designed */
    const out = smooth(1.5, 1.8, t) * (1 - smooth(1.98, 2.3, t));
    if (out > 0 && sheets.has("payroll")) {
      for (const [i, [x, y, w, h, r]] of CARDS.entries()) {
        const lift = (0.045 + 0.004 * i) * out;
        const grow = 1 + lift * 0.35;
        const mx = (x + w / 2) / PLATE.w - 0.5;
        const my = H - (y + h / 2) / PLATE.w;
        dark(mx - lift * 0.1, my - lift * 0.35, w / PLATE.w / 2, h / PLATE.w / 2, 0.012 + lift * 0.25, 0.001, 0.5 * out);
        stand(screen);
        gl.uniform1i(screen.where("uPlan"), 2);
        gl.uniform1i(screen.where("uLines"), 3);
        show(1, "payroll");
        gl.uniform4f(screen.where("uQuad"), mx, my, (w / PLATE.w / 2) * grow, (h / PLATE.w / 2) * grow);
        gl.uniform4f(screen.where("uFrom"), x / PLATE.w, y / PLATE.h, w / PLATE.w, h / PLATE.h);
        gl.uniform1f(screen.where("uCorner"), (r / PLATE.w) * grow);
        gl.uniform1f(screen.where("uLift"), lift);
        gl.uniform1f(screen.where("uAlpha"), smooth(0, 0.2, out));
        gl.uniform1f(screen.where("uFill"), 1);
        lit();
      }
    }

    /* what can be said of it by then */
    const said = [smooth(3.12, 3.32, t) * (1 - smooth(4.0, 4.2, t)), smooth(4.2, 4.42, t)];
    if (sheets.has("tags")) {
      for (const [i, on] of said.entries()) {
        if (on <= 0) continue;
        const [w, h] = [0.215, 0.215 * (TAGS.h / 2 / TAGS.w)];
        const [x, y] = [0.23, -H - 0.004];
        dark(x, y - 0.02, w, h, 0.05, 0.002, 0.6 * on);
        stand(tag);
        show(1, "tags");
        gl.uniform4f(tag.where("uQuad"), x, y, w * (0.8 + 0.2 * on), h * (0.8 + 0.2 * on));
        gl.uniform4f(tag.where("uFrom"), 0, i / 2, 1, 0.5);
        gl.uniform1f(tag.where("uCorner"), h);
        gl.uniform1f(tag.where("uLift"), 0.09 * on);
        gl.uniform1f(tag.where("uAlpha"), on);
        quad();
      }
    }
    gl.disable(gl.BLEND);
  };

  return {
    measure,
    draw,
    dispose() {
      gone = true;
      for (const t of sheets.values()) gl.deleteTexture(t);
      for (const p of [screen, ink, rim, wave, tag, shade, pillars, halo]) gl.deleteProgram(p.p);
    },
  };
}
