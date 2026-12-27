import { useEffect, useRef } from "react";
import { APP_FILES } from "../data/apps";
import type { Light } from "../lib/lights";
import type { Scene } from "../lib/scene";

/** The scene that fills the window behind the page. Without WebGL 2 the page keeps its plain colours. */
export default function Backdrop({ light, resting }: { light: Light; resting: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<Scene | null>(null);
  const first = useRef(light);

  useEffect(() => {
    let gone = false;
    const root = document.documentElement;
    const dark = () => root.classList.remove("has-scene");
    const name = document.querySelector<HTMLElement>(".hero__name");
    // the scene draws the name itself, so give its typeface a moment; it redraws if the font comes later
    const font = Promise.race([
      document.fonts.load("300 80px Unbounded", "Homam Almasri").catch(() => {}),
      new Promise((done) => setTimeout(done, 2000)),
    ]);
    Promise.all([import("../lib/scene"), font])
      .then(([{ createScene }]) => {
        if (gone || !canvas.current || !name) return;
        const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
        scene.current = createScene(canvas.current, { name, light: first.current, files: APP_FILES, still, onLost: dark });
        root.classList.add("has-scene");
      })
      .catch((e) => {
        console.warn("The 3D scene is off:", e);
        dark();
      });
    return () => {
      gone = true;
      dark();
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  useEffect(() => {
    first.current = light;
    scene.current?.relight(light);
  }, [light]);

  useEffect(() => scene.current?.rest(resting), [resting]);

  return <canvas ref={canvas} className="backdrop" aria-hidden="true" />;
}
