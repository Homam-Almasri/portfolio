import type { PictureFile } from "../data/apps";
import { createApps } from "./apps";
import { createSand } from "./sand";
import { createTubes } from "./tubes";
import { createWhole } from "./whole";
import { LIGHTS, type Light } from "./lights";
import { BLUR, COLUMN, COLUMN_VERTEX, FINISH, QUAD, WORLD } from "./shaders";

/* The camera. Distances are in world units; a column is about 0.7 wide. */
const TAN = 0.36;
const REST_HEIGHT = 0.08; // above the water, for each unit of distance
const SINK = 0.275; // travelled down for each screen scrolled, for each unit of distance
const ROWS = [
  { z: -16, gap: 1.02, radius: 0.42 },
  { z: -9, gap: 0.94, radius: 0.4 },
  { z: -4, gap: 0.88, radius: 0.38 },
  { z: 0, gap: 0.82, radius: 0.36 },
];

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

const tones = (light: Light) =>
  LIGHTS[light].tones.flatMap((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255));

export interface Scene {
  /** Changes the light above the water. */
  relight: (light: Light) => void;
  /** Holds the picture still, except while the page scrolls, to leave the graphics chip to something else. */
  rest: (on: boolean) => void;
  dispose: () => void;
}

export interface Program {
  p: WebGLProgram;
  where: (key: string) => WebGLUniformLocation | null;
}
/** What the other parts of the scene need from it. */
export interface Kit {
  gl: WebGL2RenderingContext;
  program: (vertex: string, fragment: string) => Program;
  /** Uses a program and tells it what every program here knows: the time, the camera, the light. */
  common: (p: Program) => void;
  wake: () => void;
}

export interface SceneOptions {
  /** drawn into the scene so that the glass can bend it; its own text is hidden by the page */
  name: HTMLElement;
  light: Light;
  /** pictures of the apps: a screen for each phone, and what stands in front of it */
  files: PictureFile[];
  /** no motion of its own: drawn only when the page scrolls or changes size */
  still: boolean;
  onLost: () => void;
}

export function createScene(canvas: HTMLCanvasElement, { name, light, files, still, onLost }: SceneOptions): Scene {
  const context = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
  if (!context) throw new Error("WebGL 2 is not available");
  const gl = context;

  /* ── programs ── */
  const program: Kit["program"] = (vertex, fragment) => {
    const p = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, source);
      gl.compileShader(s);
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.bindAttribLocation(p, 0, "corner");
    gl.bindAttribLocation(p, 1, "column");
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      const why = gl.getAttachedShaders(p)?.map((s) => gl.getShaderInfoLog(s)).join("\n");
      throw new Error(why || gl.getProgramInfoLog(p) || "shader did not link");
    }
    const at = new Map<string, WebGLUniformLocation | null>();
    const where = (key: string) => {
      if (!at.has(key)) at.set(key, gl.getUniformLocation(p, key));
      return at.get(key)!;
    };
    return { p, where };
  };
  const world = program(QUAD, WORLD);
  const columns = program(COLUMN_VERTEX, COLUMN);
  const blur = program(QUAD, BLUR);
  const finish = program(QUAD, FINISH);

  /* ── one square, and a row of columns made of it ── */
  const square = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, square);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const places = gl.createBuffer();
  const plain = gl.createVertexArray();
  const many = gl.createVertexArray();
  for (const array of [plain, many]) {
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, square);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, places);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(1, 1);

  /* ── pictures drawn on the way to the screen ── */
  const target = () => {
    const texture = gl.createTexture();
    const frame = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    const t = {
      texture,
      frame,
      w: 1,
      h: 1,
      size(w: number, h: number) {
        t.w = Math.max(1, Math.round(w));
        t.h = Math.max(1, Math.round(h));
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, t.w, t.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      },
    };
    return t;
  };
  type Target = ReturnType<typeof target>;
  const picture = target();
  const mirror = target();
  const bloomA = target();
  const bloomB = target();

  const letters = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, letters);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  /* ── what the page looks like ── */
  let width = 0;
  let height = 0;
  let aspect = 1;
  let dist = 20; // from the camera to the nearest columns; further on tall screens, to fit more of them
  /* how the page is laid out at its very top and very bottom */
  let opening = { horizon: 0, peak: 0 };
  let ending = { horizon: 0, peak: 0 };
  let quality = 1;
  let count = 0;
  let rest = 0; // where the curve peaks when nobody is pointing: the gap in the name
  let stops: { top: number; tones: number[] }[] = [];
  let work = 0;
  let edge = 1; // where the page's own content ends, 0..1 from the middle
  let finale = Infinity;
  let last: Light = light;

  /** Copies the name, letter by letter, from where the page has set it. */
  const writeName = () => {
    const scale = Math.min(window.devicePixelRatio, 2);
    const sheet = document.createElement("canvas");
    sheet.width = Math.round(width * scale);
    sheet.height = Math.round(height * scale);
    const ink = sheet.getContext("2d")!;
    const style = getComputedStyle(name);
    ink.scale(scale, scale);
    ink.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    ink.fillStyle = "#fff";
    const ascent = ink.measureText("H").fontBoundingBoxAscent;
    const range = document.createRange();
    const words: DOMRect[] = [];
    for (const word of name.children) {
      words.push(word.getBoundingClientRect());
      const text = word.firstChild as Text;
      for (let i = 0; i < text.length; i++) {
        range.setStart(text, i);
        range.setEnd(text, i + 1);
        const box = range.getBoundingClientRect();
        ink.fillText(text.data[i], box.left, box.top + window.scrollY + ascent);
      }
    }
    const [a, b] = words;
    const oneLine = Math.abs(a.top - b.top) < a.height / 2;
    rest = oneLine ? (a.right + b.left) / width - 1 : 0.1;
    gl.bindTexture(gl.TEXTURE_2D, letters);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
  };

  const plant = () => {
    const list: number[] = [];
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (const { z, gap, radius } of ROWS) {
      const half = Math.ceil(((dist - z) * TAN * aspect * 1.04) / gap);
      for (let i = -half; i <= half; i++) list.push((i + 0.5) * gap, z, radius, random());
    }
    count = list.length / 4;
    gl.bindBuffer(gl.ARRAY_BUFFER, places);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.STATIC_DRAW);
  };

  const sizePictures = () => {
    const budget = Math.sqrt(2_700_000 / (width * height));
    const scale = Math.min(window.devicePixelRatio, 2, budget) * quality;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    picture.size(canvas.width, canvas.height);
    mirror.size(canvas.width / 2, canvas.height / 2);
    bloomA.size(canvas.width / 4, canvas.height / 4);
    bloomB.size(canvas.width / 4, canvas.height / 4);
  };

  /** A horizon and a column height that put the water at one line of the page and the tallest top at another. */
  const compose = (water: number, top: number) => {
    const up = (y: number) => 1 - (2 * y) / height;
    return {
      horizon: up(water) + REST_HEIGHT / TAN,
      peak: Math.max(1, (up(top) - up(water)) * dist * TAN - 0.3),
    };
  };

  /** Reads where each section starts and which light it asks for. */
  const survey = () => {
    const top = (e: Element) => e.getBoundingClientRect().top + window.scrollY;
    stops = [];
    finale = Infinity;
    for (const e of document.querySelectorAll<HTMLElement>("[data-light]")) {
      if (e.dataset.scene === "hero") continue;
      if (e.dataset.scene === "surface") {
        finale = top(e);
        last = e.dataset.light as Light;
      } else stops.push({ top: top(e), tones: tones(e.dataset.light as Light) });
    }
    work = top(document.querySelector(".whole__stage")!.parentElement!) + height * 0.7; // here the columns part, to make room
    const column = document.querySelector(".jobs .chart")?.getBoundingClientRect();
    edge = column ? column.width / width : 0.9;

    const box = (query: string) => document.querySelector(query)!.getBoundingClientRect();
    const line = name.lastElementChild!.getBoundingClientRect();
    opening = compose(box(".hero__foot").top + window.scrollY, line.top + line.height * 0.5 + window.scrollY);
    const bottom = document.documentElement.scrollHeight - height - window.scrollY;
    const mail = box(".contact__mail");
    ending = compose(mail.top + mail.height / 2 - bottom, box(".contact h2").bottom + height * 0.045 - bottom);
  };

  const measure = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    if (w !== width || h !== height) {
      width = w;
      height = h;
      aspect = w / h;
      dist = mix(30, 20, clamp((aspect - 0.45) / 0.55));
      sizePictures();
      plant();
      writeName();
    }
    survey();
    apps?.measure(width, height);
    for (const act of acts) act.measure(width, height);
    wake();
  };

  /* ── what moves ── */
  let time = still ? 8 : 0;
  let scroll = window.scrollY;
  let risen = still || scroll > window.innerHeight / 2 ? 1 : 0;
  let wanted = tones(light);
  const air = [...wanted];
  let ended = false;
  let mean: number | null = null;
  const pointer = { x: 0, y: 3, seen: false };
  const torch = { x: 0, y: 3 };

  /* what every program knows about the moment */
  const now = { lean: 0, fit: 1, cam: 0, horizon: 0, line: 0, sun: 0, scroll: 0, glow: 1, sea: air as number[] };
  const common: Kit["common"] = (p) => {
    gl.useProgram(p.p);
    gl.uniform1f(p.where("uTime"), time);
    gl.uniform1f(p.where("uAspect"), aspect);
    gl.uniform1f(p.where("uTan"), TAN);
    gl.uniform1f(p.where("uDist"), dist);
    gl.uniform1f(p.where("uFit"), now.fit);
    gl.uniform1f(p.where("uLean"), now.lean);
    gl.uniform1f(p.where("uCam"), now.cam);
    gl.uniform1f(p.where("uHorizon"), now.horizon);
    gl.uniform1f(p.where("uLine"), now.line);
    gl.uniform1f(p.where("uSun"), now.sun);
    gl.uniform1f(p.where("uScroll"), now.scroll);
    gl.uniform1f(p.where("uGlow"), now.glow);
    gl.uniform2f(p.where("uPointer"), torch.x, torch.y);
    gl.uniform3fv(p.where("uAir"), air);
    gl.uniform3fv(p.where("uSea"), now.sea);
    gl.uniform1i(p.where("uName"), 0);
  };
  const kit: Kit = { gl, program, common, wake: () => wake() };
  const apps = createApps(kit, files);
  const acts = [createWhole(kit), createTubes(kit), createSand(kit)].filter((a) => a !== null);

  const draw = () => {
    const s = scroll;
    /* down to the water, through it, and on down */
    const touch = height * 0.95;
    const drop = clamp(s / touch);
    const eased = drop * drop * (3 - 2 * drop);
    let cam = REST_HEIGHT * dist * (1 - eased);
    let horizon = opening.horizon * (1 - eased);
    if (s > touch) {
      const past = (s - touch) / height;
      cam = -SINK * dist * (past - 0.35 * (1 - Math.exp(-past / 0.35)));
    }
    let line = mix(-1.3, 1.3, clamp((s - height * 0.45) / height));
    let peak = opening.peak;
    let shade = 1;

    /* the last section comes up for air, through a moment of dark */
    const turn = (s + height * 0.55 - finale) / (height * 0.42);
    if (turn > -1) shade = smooth(0, 1, Math.abs(turn));
    const end = turn > 0;
    if (end) {
      cam = REST_HEIGHT * dist;
      horizon = ending.horizon;
      line = -1.3;
      peak = ending.peak;
    }
    if (end !== ended) {
      ended = end;
      air.splice(0, air.length, ...(end ? tones(last) : wanted));
    }

    /* the light of the section in the middle of the screen */
    const middle = s + height * 0.5;
    let sea = stops[0]?.tones ?? air;
    for (const stop of stops.slice(1)) {
      const t = smooth(stop.top - height * 0.3, stop.top + height * 0.3, middle);
      if (t > 0) sea = sea.map((v, i) => mix(v, stop.tones[i], t));
    }
    const apart = smooth(work - height * 1.1, work - height * 0.2, s);
    const calm = Math.max(apart, 0.8 * smooth(height * 0.75, height * 1.2, s));

    const reach = dist * TAN * aspect;
    /* the sun shrinks on narrow screens, and when there is little room above the water */
    const room = clamp(peak / (dist * TAN * 0.6), 0.4, 1);
    const fit = clamp(aspect / 1.4, 0.42, 1) * (end ? room : 1);
    /* the columns rise when the page opens, and again with the scroll at the end */
    const dawn = end ? mix(0.1, 1, smooth(finale - height * 0.34, finale - height * 0.08, s)) : 1;
    const rise = (1 - (1 - risen) ** 3) * dawn;
    Object.assign(now, { lean: still ? 0 : torch.x * 0.55, fit, cam, horizon, line, sun: end ? 0.4 : rest, scroll: end ? 9 : window.scrollY / height, glow: mix(0.25, 1, rise), sea });
    const into = (t: Target | null) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, t?.frame ?? null);
      gl.viewport(0, 0, t?.w ?? canvas.width, t?.h ?? canvas.height);
    };
    const show = (unit: number, texture: WebGLTexture) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
    };
    const drawColumns = (flip: number, onto: Target) => {
      common(columns);
      const u = columns.where;
      gl.uniform1f(u("uMean"), (end ? 0.4 : (mean ?? rest)) * reach);
      gl.uniform1f(u("uSpread"), Math.min(3.1, reach * 0.33));
      gl.uniform1f(u("uPeak"), peak * rise);
      gl.uniform1f(u("uApart"), end ? 0.7 : apart * 1.6);
      gl.uniform1f(u("uSplit"), end ? 0.4 * reach : 0);
      gl.uniform1f(u("uEdge"), edge);
      gl.uniform1f(u("uFlip"), flip);
      gl.uniform1f(u("uPixel"), 2 / onto.w);
      gl.uniform1f(u("uCalm"), calm);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindVertexArray(many);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(plain);
    };

    gl.bindVertexArray(plain);
    show(0, letters);
    if (line < 1.3) {
      into(mirror);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      drawColumns(-1, mirror);
    }
    into(picture);
    common(world);
    show(1, mirror.texture);
    gl.uniform1i(world.where("uMirror"), 1);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    show(1, bloomA.texture);
    drawColumns(1, picture);
    const view = { width, height, aspect, w: canvas.width, h: canvas.height, time, still, scroll: s, pointer: torch };
    apps?.draw(view, picture);
    into(picture);
    for (const act of acts) {
      gl.bindVertexArray(plain);
      act.draw(view);
    }
    gl.bindVertexArray(plain);
    gl.activeTexture(gl.TEXTURE0);
    show(0, letters);

    gl.useProgram(blur.p);
    gl.uniform1i(blur.where("uImage"), 1);
    const smear = (from: Target, to: Target, x: number, y: number, cut: number) => {
      into(to);
      show(1, from.texture);
      gl.uniform2f(blur.where("uStep"), x / to.w, y / to.h);
      gl.uniform1f(blur.where("uCut"), cut);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    smear(picture, bloomA, 1, 0, 0.42);
    smear(bloomA, bloomB, 0, 1, 0);
    smear(bloomB, bloomA, 2.4, 0, 0);
    smear(bloomA, bloomB, 0, 2.4, 0);

    into(null);
    common(finish);
    show(1, picture.texture);
    show(2, bloomB.texture);
    gl.uniform1i(finish.where("uImage"), 1);
    gl.uniform1i(finish.where("uBloom"), 2);
    gl.uniform1f(finish.where("uShade"), shade);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  /* ── the clock ── */
  let raf = 0;
  let stopped = false;
  let resting = false;
  let before = 0;
  const pace = { frames: 0, time: 0 };

  const giveUp = () => {
    stopped = true;
    for (const act of acts) act.quit?.();
    onLost();
  };

  /** On a slow graphics chip, draw fewer pixels rather than fewer frames, and in the end nothing. */
  const keepUp = (dt: number) => {
    pace.frames++;
    pace.time += dt;
    if (pace.frames < 45) return;
    const pause = pace.time / pace.frames;
    if (pause > 0.024 && quality > 0.5) {
      quality *= 0.75;
      sizePictures();
    } else if (pause > 0.05) giveUp();
    pace.frames = pace.time = 0;
  };

  const frame = (now: number) => {
    raf = 0;
    const dt = Math.min(0.1, Math.max(0, now - before) / 1000);
    before = now;
    const ease = (speed: number) => 1 - Math.exp(-dt * speed);
    if (still) {
      scroll = window.scrollY;
      wanted.forEach((v, i) => !ended && (air[i] = v));
    } else {
      if (!resting) keepUp(dt);
      time += dt;
      risen = Math.min(1, risen + dt / 2.6);
      scroll += (window.scrollY - scroll) * ease(10);
      if (!ended) wanted.forEach((v, i) => (air[i] += (v - air[i]) * ease(3.2)));
      const goal = pointer.seen ? mix(rest, pointer.x, 0.85) : rest + Math.sin(time * 0.35) * 0.05;
      mean = mean === null ? goal : mean + (goal - mean) * ease(2.4);
      torch.x += (pointer.x - torch.x) * ease(6);
      torch.y += (pointer.y - torch.y) * ease(6);
    }
    draw();
    if (!still && (!resting || Math.abs(window.scrollY - scroll) > 0.5)) wake();
  };
  function wake() {
    if (raf || !width || stopped) return;
    if (performance.now() - before > 200) before = performance.now();
    raf = requestAnimationFrame(frame);
  }

  const point = (e: PointerEvent) => {
    if (still || e.pointerType !== "mouse") return;
    pointer.x = (e.clientX / width) * 2 - 1;
    pointer.y = 1 - (e.clientY / height) * 2;
    pointer.seen = true;
  };
  const leave = () => {
    pointer.seen = false;
    pointer.y = 3;
  };
  const lost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(raf);
    giveUp();
  };
  const redraw = () => {
    width = 0;
    measure();
  };
  document.fonts.addEventListener("loadingdone", redraw);
  const sizes = new ResizeObserver(measure);
  sizes.observe(canvas);
  sizes.observe(document.body);
  window.addEventListener("scroll", wake, { passive: true });
  window.addEventListener("pointermove", point, { passive: true });
  document.documentElement.addEventListener("pointerleave", leave);
  canvas.addEventListener("webglcontextlost", lost);
  measure();

  return {
    relight(next) {
      wanted = tones(next);
      wake();
    },
    rest(on) {
      resting = on;
      wake();
    },
    dispose() {
      cancelAnimationFrame(raf);
      document.fonts.removeEventListener("loadingdone", redraw);
      sizes.disconnect();
      window.removeEventListener("scroll", wake);
      window.removeEventListener("pointermove", point);
      document.documentElement.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("webglcontextlost", lost);
      apps?.dispose();
      for (const act of acts) act.dispose();
      for (const p of [world, columns, blur, finish]) gl.deleteProgram(p.p);
      for (const t of [picture, mirror, bloomA, bloomB]) {
        gl.deleteTexture(t.texture);
        gl.deleteFramebuffer(t.frame);
      }
      gl.deleteTexture(letters);
      gl.deleteBuffer(square);
      gl.deleteBuffer(places);
      gl.deleteVertexArray(plain);
      gl.deleteVertexArray(many);
    },
  };
}
