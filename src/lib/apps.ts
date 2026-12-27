import { PICTURES_IN, type PictureFile } from "../data/apps";
import type { Kit, Program } from "./scene";
import {
  ATHLETE,
  BODY,
  BODY_VERTEX,
  HALO,
  LAY,
  PANEL,
  PANEL_VERTEX,
  RECT_VERTEX,
  SHADE,
  TREE,
  VOICE,
  WORD,
} from "./app-shaders";

/* Three apps on phones that float in the water. Each phone comes up from below, turns while the page scrolls,
   lets a part of its app out of the glass, takes it back, and leaves. */

/** A part of an app's screen that lifts off the glass, in px of a 1080 x 2255 screen. */
interface Part {
  x: number;
  y: number;
  w: number;
  h: number;
  round: number;
  /** how far it comes out, for a phone that is 1 wide */
  lift: number;
}
interface AppShow {
  key: "school" | "tasks" | "coach";
  /** the colour of the page under its parts, to fill the places they leave */
  under: [number, number, number];
  parts: Part[];
}

const SHOWS: AppShow[] = [
  { key: "school", under: [0.8, 0.87, 0.78], parts: [{ x: 48, y: 1710, w: 984, h: 142, round: 71, lift: 0.14 }] },
  {
    key: "tasks",
    under: [0.045, 0.02, 0.026],
    parts: [
      { x: 36, y: 1303, w: 1006, h: 214, round: 58, lift: 0.1 },
      { x: 36, y: 1549, w: 1006, h: 215, round: 58, lift: 0.06 },
      { x: 29, y: 2024, w: 1021, h: 200, round: 100, lift: 0.12 },
      { x: 36, y: 463, w: 1006, h: 227, round: 100, lift: 0.17 },
      { x: 36, y: 861, w: 1006, h: 265, round: 58, lift: 0.27 },
    ],
  },
  {
    key: "coach",
    under: [1, 0.502, 0.267],
    parts: [
      { x: 55, y: 1781, w: 309, h: 216, round: 62, lift: 0.08 },
      { x: 384, y: 1781, w: 310, h: 216, round: 62, lift: 0.11 },
      { x: 716, y: 1781, w: 310, h: 216, round: 62, lift: 0.14 },
      { x: 55, y: 2027, w: 186, h: 186, round: 93, lift: 0.1 },
      { x: 265, y: 2027, w: 551, h: 186, round: 93, lift: 0.13 },
      { x: 840, y: 2027, w: 186, h: 186, round: 93, lift: 0.16 },
    ],
  },
];

/* a phone is 1 wide */
const EDGE = 0.032;
const SCREEN = { w: 1 - 2 * EDGE, h: ((1 - 2 * EDGE) * 2255) / 1080 };
const BODY_SIZE = { w: 1, h: SCREEN.h + 2 * EDGE, deep: 0.1, round: 0.165 };
const FRONT = BODY_SIZE.deep / 2;
const AWAY = 13; // from the camera

/* the pages of pictures: src/assets/apps, made from the apps themselves */
const TREE_CELL = { w: 512, h: 883, foot: 547, globe: 158, unit: 441.5 };
const PRESS = { cols: 10, rows: 3, poses: 30, w: 372, h: 635 };

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Turn about the upright axis, then nod, then roll: columns of the matrix, the way WebGL wants them. */
const turning = (yaw: number, pitch: number, roll: number) => {
  const [a, b] = [Math.cos(yaw), Math.sin(yaw)];
  const [c, d] = [Math.cos(pitch), Math.sin(pitch)];
  const [e, f] = [Math.cos(roll), Math.sin(roll)];
  // roll * pitch * yaw
  const m = [
    [e * a - f * d * b, -f * c, e * b + f * d * a],
    [f * a + e * d * b, e * c, f * b - e * d * a],
    [-c * b, d, c * a],
  ];
  return new Float32Array([m[0][0], m[1][0], m[2][0], m[0][1], m[1][1], m[2][1], m[0][2], m[1][2], m[2][2]]);
};

/** A rounded slab, its edge shaped like a polished frame. Each corner: place (3), direction (3), and 1 for the glass in front. */
const slab = () => {
  const { w, h, deep, round } = BODY_SIZE;
  const steps = 12;
  const ring = (inset: number) => {
    const points: [number, number, number, number][] = [];
    const r = Math.max(0.001, round - inset);
    for (const [cx, cy, from] of [
      [w / 2 - round, h / 2 - round, 0],
      [-w / 2 + round, h / 2 - round, 90],
      [-w / 2 + round, -h / 2 + round, 180],
      [w / 2 - round, -h / 2 + round, 270],
    ]) {
      for (let i = 0; i <= steps; i++) {
        const t = ((from + (90 * i) / steps) * Math.PI) / 180;
        points.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r, Math.cos(t), Math.sin(t)]);
      }
    }
    return points;
  };
  const curve = 0.026;
  // [inset, depth, how much the edge looks sideways, how much forward]
  const profile: [number, number, number, number][] = [];
  for (let i = 0; i <= 5; i++) {
    const t = (i / 5) * (Math.PI / 2);
    profile.push([curve * (1 - Math.sin(t)), deep / 2 - curve * (1 - Math.cos(t)), Math.sin(t), Math.cos(t)]);
  }
  for (const [inset, z, side, front] of [...profile].reverse()) profile.push([inset, -z, side, -front]);
  const out: number[] = [];
  const put = (p: [number, number, number, number], [, z, side, front]: (typeof profile)[number]) =>
    out.push(p[0], p[1], z, p[2] * side, p[3] * side, front, 0);
  const rings = profile.map(([inset]) => ring(inset));
  const n = rings[0].length;
  for (let k = 0; k + 1 < profile.length; k++) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      put(rings[k][i], profile[k]);
      put(rings[k + 1][i], profile[k + 1]);
      put(rings[k][j], profile[k]);
      put(rings[k][j], profile[k]);
      put(rings[k + 1][i], profile[k + 1]);
      put(rings[k + 1][j], profile[k + 1]);
    }
  }
  for (const front of [1, -1]) {
    const face = rings[0];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      for (const p of [[0, 0], face[i], face[j]] as number[][]) out.push(p[0], p[1], (front * deep) / 2, 0, 0, front, front > 0 ? 1 : 0);
    }
  }
  return new Float32Array(out);
};

export interface AppsView {
  width: number;
  height: number;
  aspect: number;
  /** the canvas, in its own pixels */
  w: number;
  h: number;
  time: number;
  still: boolean;
  scroll: number;
  pointer: { x: number; y: number };
}

export interface Apps {
  /** Reads the words and where the section is on the page. */
  measure: (width: number, height: number) => void;
  draw: (view: AppsView, onto: { frame: WebGLFramebuffer; w: number; h: number }) => void;
  dispose: () => void;
}

export function createApps({ gl, program, common, wake }: Kit, files: PictureFile[]): Apps | null {
  const section = document.querySelector<HTMLElement>("[data-scene='apps']");
  const stage = section?.firstElementChild as HTMLElement | null;
  if (!section || !stage) return null;
  const articles = [...stage.querySelectorAll<HTMLElement>("[data-app]")];

  const body = program(BODY_VERTEX, BODY);
  const panel = program(PANEL_VERTEX, PANEL);
  const shade = program(PANEL_VERTEX, SHADE);
  const tree = program(PANEL_VERTEX, TREE);
  const athlete = program(PANEL_VERTEX, ATHLETE);
  const voice = program(PANEL_VERTEX, VOICE);
  const word = program(RECT_VERTEX, WORD);
  const halo = program(RECT_VERTEX, HALO);
  const lay = program(RECT_VERTEX, LAY);

  /* ── shapes ── */
  const shape = slab();
  const corners = gl.createBuffer();
  const solid = gl.createVertexArray();
  gl.bindVertexArray(solid);
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, shape, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
  const square = gl.createBuffer();
  const flat = gl.createVertexArray();
  gl.bindVertexArray(flat);
  gl.bindBuffer(gl.ARRAY_BUFFER, square);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  /* ── a sheet of its own with smooth edges, laid over the water afterwards ── */
  const many = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) as number);
  const rough = { frame: gl.createFramebuffer(), colour: gl.createRenderbuffer(), depth: gl.createRenderbuffer() };
  const sheet = { frame: gl.createFramebuffer(), texture: gl.createTexture(), w: 0, h: 0 };
  const sizeSheet = (w: number, h: number) => {
    if (sheet.w === w && sheet.h === h) return;
    sheet.w = w;
    sheet.h = h;
    gl.bindRenderbuffer(gl.RENDERBUFFER, rough.colour);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, many, gl.RGBA8, w, h);
    gl.bindRenderbuffer(gl.RENDERBUFFER, rough.depth);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, many, gl.DEPTH_COMPONENT16, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, rough.frame);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rough.colour);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rough.depth);
    gl.bindTexture(gl.TEXTURE_2D, sheet.texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, sheet.frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sheet.texture, 0);
  };

  /* ── pictures, fetched when the reader is on the way down ── */
  const pictures = new Map<string, WebGLTexture>();
  let asked = false;
  let gone = false;
  let avif = true;
  const bring = async ({ key, urls }: PictureFile) => {
    /* the athlete is cut out; everything else fills its picture */
    const cut = key === "press" || key === "pose";
    for (const url of urls) {
      const light = url.endsWith(".avif");
      if (light && !avif) continue;
      let image: ImageBitmap | HTMLImageElement;
      try {
        const blob = await (await fetch(url)).blob();
        // decoded away from the page's own thread, so nothing stutters while the reader is on the way down
        image = await createImageBitmap(blob, { premultiplyAlpha: cut ? "premultiply" : "none", colorSpaceConversion: "none" });
      } catch {
        if (light) {
          avif = false;
          continue;
        }
        image = new Image();
        image.src = url;
        await image.decode();
      }
      if (gone || gl.isContextLost()) return;
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, cut);
      gl.texImage2D(gl.TEXTURE_2D, 0, cut ? gl.RGBA : gl.RGB, cut ? gl.RGBA : gl.RGB, gl.UNSIGNED_BYTE, image);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      // a page of many small pictures would bleed into itself if it were shrunk
      const page = cut || key === "tree";
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, page ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR);
      if (!page) gl.generateMipmap(gl.TEXTURE_2D);
      pictures.set(key, texture);
      if ("close" in image) image.close();
      wake();
      return;
    }
  };
  const fetchAll = async () => {
    if (asked) return;
    asked = true;
    for (const later of [false, true]) await Promise.allSettled(files.filter((f) => !!f.later === later).map(bring));
    if (!gone) document.dispatchEvent(new Event(PICTURES_IN));
  };
  // as soon as the first screen is drawn: on a slow line every second counts
  const early = setTimeout(fetchAll, 250);

  /* ── the big words behind each phone ── */
  interface Word {
    texture: WebGLTexture;
    x: number;
    y: number;
    w: number;
    h: number;
    side: number;
  }
  let words: Word[][] = [];
  let top = 0;
  let long = 1;
  const measure = (width: number, height: number) => {
    const box = section.getBoundingClientRect();
    top = box.top + window.scrollY;
    long = Math.max(1, box.height - height);
    for (const w of words.flat()) gl.deleteTexture(w.texture);
    const pinned = stage.getBoundingClientRect();
    const scale = Math.min(window.devicePixelRatio, 2);
    words = articles.map((article) =>
      [...article.querySelectorAll<HTMLElement>(".app__word")].map((e) => {
        const style = getComputedStyle(e);
        const at = e.getBoundingClientRect();
        const pad = parseFloat(style.fontSize) * 0.35;
        const sheet = document.createElement("canvas");
        sheet.width = Math.max(1, Math.round((at.width + pad * 2) * scale));
        sheet.height = Math.max(1, Math.round((at.height + pad * 2) * scale));
        const ink = sheet.getContext("2d")!;
        ink.scale(scale, scale);
        ink.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        ink.fillStyle = "#fff";
        const m = ink.measureText("H");
        const middle = pad + at.height / 2 + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
        const text = e.firstChild as Text;
        if (e.dir === "rtl") {
          ink.textAlign = "right";
          ink.direction = "rtl";
          ink.fillText(text.data, pad + at.width, middle);
        } else {
          const range = document.createRange();
          for (let i = 0; i < text.length; i++) {
            range.setStart(text, i);
            range.setEnd(text, i + 1);
            ink.fillText(text.data[i], pad + range.getBoundingClientRect().left - at.left, middle);
          }
        }
        const texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        const cx = at.left + at.width / 2;
        return {
          texture,
          x: (cx / width) * 2 - 1,
          y: 1 - ((at.top - pinned.top + at.height / 2) / height) * 2,
          w: (at.width + pad * 2) / width,
          h: (at.height + pad * 2) / height,
          side: width < 860 ? 0 : cx < width / 2 ? -1 : 1,
        };
      }),
    );
  };

  const draw: Apps["draw"] = (view, onto) => {
    const { width, height, aspect, time, still, scroll, pointer } = view;
    if (scroll > height * 0.15) fetchAll();
    if (scroll < top - height * 1.1 || scroll > top + long + height * 1.2) return;
    const wide = width >= 860;
    const along = ((scroll - top) / long) * SHOWS.length;
    const tan = 0.36;

    gl.bindVertexArray(flat);
    SHOWS.forEach((show, i) => {
      const t = along - i;
      if (t < -0.42 || t > 1.42) return;
      const come = smooth(-0.4, 0.14, t);
      const leave = smooth(0.86, 1.4, t);
      const out = smooth(0.1, 0.36, t) * (1 - smooth(0.78, 0.95, t));
      const here = clamp((t - 0.1) / 0.8);
      const said = smooth(-0.02, 0.24, t) * (1 - smooth(0.8, 0.98, t));

      /* the phone fills three quarters of a wide screen; on a tall one it leaves room for the words under it */
      const tall = wide ? 0.79 : clamp((aspect * 1.12) / (BODY_SIZE.w / BODY_SIZE.h) / 1.0, 0.38, 0.54);
      const size = (tall * 2 * tan * AWAY) / BODY_SIZE.h;
      const float_ = still ? 0 : Math.sin(time * 0.8 + i * 2) * 0.012;
      const cx = ((1 - come) * 0.42 - leave * 0.42) * (wide ? 1 : 0.4);
      const cy = (wide ? -0.02 : 0.1) + float_ - (1 - come) * 2.3 + leave * 2.3;
      const yaw = mix(1.7, -0.46, come) + here * 0.84 + leave * 1.2 + (still ? 0 : pointer.x * 0.16 * come);
      const pitch = (still ? 0 : -pointer.y * 0.08) * come + mix(0.3, 0.03, come) - leave * 0.25;
      const roll = mix(-0.22, 0, come) + leave * 0.16;
      const turn = turning(yaw, pitch, roll);
      const at = [cx * tan * aspect * AWAY, cy * tan * AWAY, -AWAY];

      /* light from the screen, on the water round it */
      gl.bindFramebuffer(gl.FRAMEBUFFER, onto.frame);
      gl.viewport(0, 0, onto.w, onto.h);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      common(halo);
      const h2 = tall * 1.5;
      gl.uniform4f(halo.where("uRect"), cx, cy, (h2 * 1.1) / aspect, h2);
      gl.uniform1f(halo.where("uAlpha"), 0.5 * come * (1 - leave) + 0.12 * out);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      /* the name of the app, behind it */
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      common(word);
      gl.activeTexture(gl.TEXTURE1);
      gl.uniform1i(word.where("uText"), 1);
      const slip = (scroll < top ? (top - scroll) / height : scroll > top + long ? (top + long - scroll) / height : 0) * -2;
      for (const w of words[i] ?? []) {
        gl.bindTexture(gl.TEXTURE_2D, w.texture);
        gl.uniform4f(word.where("uRect"), w.x + w.side * (1 - said) * 0.16, w.y + slip + (1 - said) * (w.side ? 0 : -0.12), w.w, w.h);
        gl.uniform1f(word.where("uAlpha"), said);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      /* the phone, on its own sheet */
      const reach = { x: (tall * 0.98) / aspect, y: tall * 1.24 };
      const eye = [cx, cy, reach.x, reach.y] as const;
      const px = Math.min(1500, Math.round((onto.h * reach.y) / 2) * 2);
      sizeSheet(Math.max(2, Math.round((px * reach.x * onto.w) / (reach.y * onto.h))), px);
      gl.bindFramebuffer(gl.FRAMEBUFFER, rough.frame);
      gl.viewport(0, 0, sheet.w, sheet.h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const place = (p: Program) => {
        common(p);
        gl.uniformMatrix3fv(p.where("uTurn"), false, turn);
        gl.uniform3f(p.where("uAt"), at[0], at[1], at[2]);
        gl.uniform1f(p.where("uSize"), size);
        gl.uniform4f(p.where("uView"), ...eye);
        gl.uniform1i(p.where("uPicture"), 1);
        gl.uniform2f(p.where("uHalf"), SCREEN.w / 2, SCREEN.h / 2);
        gl.uniform1f(p.where("uRoundness"), BODY_SIZE.round - EDGE);
        gl.uniform1f(p.where("uPx"), 2 / ((sheet.h * tall * 2) / (reach.y * 2) / BODY_SIZE.h));
      };
      const glass = pictures.get(show.key);
      const lamp = still ? -0.5 : clamp(pointer.y > 2 ? Math.sin(time * 0.42) * 0.85 : pointer.x * 1.35, -1, 1);

      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.disable(gl.BLEND);
      place(body);
      gl.bindVertexArray(solid);
      if (glass) gl.bindTexture(gl.TEXTURE_2D, glass);
      gl.uniform1f(body.where("uOn"), glass ? smooth(-0.3, 0.02, t) : 0);
      gl.uniform2f(body.where("uSunAt"), show.key === "school" ? lamp * 0.36 : 9, 0.4 - 0.2 * lamp * lamp);
      gl.drawArrays(gl.TRIANGLES, 0, shape.length / 7);

      /* what comes out of it */
      gl.bindVertexArray(flat);
      gl.enable(gl.BLEND);
      gl.depthMask(false);
      if (glass) {
        const toFace = (p: Part) => [
          ((p.x + p.w / 2) / 1080 - 0.5) * SCREEN.w,
          (0.5 - (p.y + p.h / 2) / 2255) * SCREEN.h,
          (p.w / 2160) * SCREEN.w,
          (p.h / 4510) * SCREEN.h,
        ];
        const grow = (p: Part) => 1 + p.lift * 0.5 * out;
        place(shade);
        gl.uniform3f(shade.where("uTone"), ...show.under);
        for (const p of show.parts) {
          const [x, y, w, h] = toFace(p);
          gl.uniform4f(shade.where("uQuad"), x, y, w + 0.012, h + 0.012);
          gl.uniform1f(shade.where("uLift"), FRONT + 0.0014);
          gl.uniform2f(shade.where("uCorner"), (p.round / 1080) * SCREEN.w, 0.006);
          gl.uniform1f(shade.where("uAlpha"), smooth(0.02, 0.3, out));
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
        gl.uniform3f(shade.where("uTone"), 0, 0, 0);
        for (const p of show.parts) {
          const [x, y, w, h] = toFace(p);
          const soft = 0.03 + p.lift * 0.22;
          gl.uniform4f(shade.where("uQuad"), x, y - p.lift * 0.16 * out, w * grow(p) + soft, h * grow(p) + soft);
          gl.uniform1f(shade.where("uLift"), FRONT + 0.002);
          gl.uniform2f(shade.where("uCorner"), (p.round / 1080) * SCREEN.w, soft);
          gl.uniform1f(shade.where("uAlpha"), 0.62 * out);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
        place(panel);
        gl.bindTexture(gl.TEXTURE_2D, glass);
        for (const p of show.parts) {
          const [x, y, w, h] = toFace(p);
          const g = grow(p);
          gl.uniform4f(panel.where("uQuad"), x, y, w * g, h * g);
          gl.uniform4f(panel.where("uFrom"), p.x / 1080, p.y / 2255, p.w / 1080, p.h / 2255);
          gl.uniform1f(panel.where("uLift"), FRONT + 0.003 + p.lift * out);
          gl.uniform1f(panel.where("uCorner"), (p.round / 1080) * SCREEN.w * g);
          gl.uniform1f(panel.where("uAlpha"), smooth(0, 0.08, out));
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
      }

      const leaf = pictures.get("tree");
      if (show.key === "school" && glass && leaf) {
        /* the tree of the app: at first where the app has it, then larger and in front of the glass */
        const g = mix(1, 1.42, out);
        const k = ((204 / TREE_CELL.globe) * SCREEN.w * g) / 1080;
        const globe = [-0.25 * out, (0.5 - 1343 / 2255) * SCREEN.h - 0.12 * out];
        const up = TREE_CELL.foot + TREE_CELL.globe;
        place(shade);
        gl.uniform4f(shade.where("uQuad"), globe[0] - lamp * 0.05 * out, globe[1] - 0.05 * out, 0.27 * g, 0.27 * g);
        gl.uniform1f(shade.where("uLift"), FRONT + 0.002);
        gl.uniform2f(shade.where("uCorner"), 0.2 * g, 0.09 * g);
        gl.uniform1f(shade.where("uAlpha"), 0.42 * out);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        place(tree);
        gl.bindTexture(gl.TEXTURE_2D, leaf);
        gl.uniform4f(tree.where("uQuad"), globe[0], globe[1] + (up - TREE_CELL.h / 2) * k, (TREE_CELL.w / 2) * k, (TREE_CELL.h / 2) * k);
        gl.uniform1f(tree.where("uLift"), FRONT + 0.004 + 0.34 * out);
        // the ten places of its light run from -105 to 105 degrees round the tree
        const degrees = lamp * 72;
        const spot = clamp((degrees + 105) / 26.25, 0, 7.999);
        const from = Math.floor(spot);
        gl.uniform3i(tree.where("uAtCells"), from, Math.min(7, from + 1), 9);
        gl.uniform3f(tree.where("uHow"), 1 - (spot - from), spot - from, 0.18);
        gl.uniform1f(tree.where("uSway"), still ? 0 : 0.008);
        gl.uniform1f(tree.where("uAlpha"), smooth(-0.3, 0.02, t));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      const all = pictures.get("press");
      const press = all ?? pictures.get("pose");
      if (show.key === "coach" && glass && press) {
        const g = mix(1, 1.98, out);
        const w = (0.592 * SCREEN.w * g) / 2;
        const h = (w * PRESS.h) / PRESS.w;
        const feet = (0.5 - 1712 / 2255) * SCREEN.h - 0.2 * out;
        place(shade);
        gl.uniform4f(shade.where("uQuad"), -0.13 * out, feet + 0.02, 0.26 * g, 0.075 * g);
        gl.uniform1f(shade.where("uLift"), FRONT + 0.002);
        gl.uniform2f(shade.where("uCorner"), 0.05, 0.07 * g);
        gl.uniform1f(shade.where("uAlpha"), 0.42);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        /* up in 1.1 s, a moment at the top, down in 1.6 s, a moment at the shoulders */
        const beat = still ? 0.9 : time % 3.3;
        const lift = beat < 1.1 ? beat / 1.1 : beat < 1.35 ? 1 : beat < 2.95 ? 1 - (beat - 1.35) / 1.6 : 0;
        const pose = Math.round(lift * (PRESS.poses - 1));
        place(athlete);
        gl.bindTexture(gl.TEXTURE_2D, press);
        gl.uniform4f(athlete.where("uQuad"), -0.13 * out, feet + h * 0.955, w, h);
        gl.uniform1f(athlete.where("uLift"), FRONT + 0.004 + 0.3 * out);
        if (all) gl.uniform4f(athlete.where("uFrom"), (pose % PRESS.cols) / PRESS.cols, Math.floor(pose / PRESS.cols) / PRESS.rows, 1 / PRESS.cols, 1 / PRESS.rows);
        else gl.uniform4f(athlete.where("uFrom"), 0, 0, 1, 1);
        gl.uniform1f(athlete.where("uAlpha"), smooth(-0.3, 0.02, t));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      if (show.key === "tasks" && glass) {
        /* a voice, as glass columns: the app writes down what is said to it */
        place(voice);
        gl.uniform4f(voice.where("uQuad"), 0, -0.62, 0.84, 0.36);
        gl.uniform1f(voice.where("uLift"), FRONT + 0.36 * out + 0.01);
        gl.uniform1f(voice.where("uAlpha"), out);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      gl.depthMask(true);
      gl.disable(gl.DEPTH_TEST);

      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, rough.frame);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, sheet.frame);
      gl.blitFramebuffer(0, 0, sheet.w, sheet.h, 0, 0, sheet.w, sheet.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, onto.frame);
      gl.viewport(0, 0, onto.w, onto.h);
      common(lay);
      gl.bindTexture(gl.TEXTURE_2D, sheet.texture);
      gl.uniform1i(lay.where("uText"), 1);
      gl.uniform4f(lay.where("uRect"), ...eye);
      gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.disable(gl.BLEND);
    });
    gl.bindVertexArray(null);
  };

  return {
    measure,
    draw,
    dispose() {
      gone = true;
      clearTimeout(early);
      for (const w of words.flat()) gl.deleteTexture(w.texture);
      for (const t of pictures.values()) gl.deleteTexture(t);
      for (const p of [body, panel, shade, tree, athlete, voice, word, halo, lay]) gl.deleteProgram(p.p);
      gl.deleteFramebuffer(rough.frame);
      gl.deleteFramebuffer(sheet.frame);
      gl.deleteRenderbuffer(rough.colour);
      gl.deleteRenderbuffer(rough.depth);
      gl.deleteTexture(sheet.texture);
      gl.deleteBuffer(corners);
      gl.deleteBuffer(square);
      gl.deleteVertexArray(solid);
      gl.deleteVertexArray(flat);
    },
  };
}
