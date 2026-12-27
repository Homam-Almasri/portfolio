import { useEffect, useRef, useState } from "react";
import { FLEET } from "../data/fleet";
import { lit, type Light } from "../lib/lights";

/** The whole job, one step after the other. The scene behind the page (lib/whole.ts) does to one screen what each line says. */
const STEPS: { does: string; light: Light; say: string }[] = [
  { does: "plan it,", light: "teal", say: "What goes in, what gets worked out, what comes out. Settled before the first line of code." },
  { does: "design it,", light: "amethyst", say: "Every screen, down to the last number on it." },
  { does: "code it,", light: "sapphire", say: "React in front, Laravel behind\u00a0it, MySQL under\u00a0both." },
  { does: "launch it", light: "gold", say: "More than 530 tests have to pass before anyone gets a new version." },
  { does: "and host it.", light: "emerald", say: "The server, the backups and the fixes are my job too." },
];

export default function Whole() {
  const box = useRef<HTMLElement>(null);
  const [now, setNow] = useState(0);
  const [plain, setPlain] = useState(false); // no scene here: the screen is shown as a picture

  useEffect(() => {
    let raf = 0;
    const look = () => {
      raf = 0;
      const stage = box.current?.querySelector(".whole__stage")?.getBoundingClientRect();
      const r = box.current?.getBoundingClientRect();
      if (!stage || !r) return;
      const pad = parseFloat(getComputedStyle(box.current!).paddingTop);
      const t = ((-r.top - pad) / Math.max(1, r.height - pad - stage.height)) * STEPS.length;
      if (t > -1 && !document.documentElement.classList.contains("has-scene")) setPlain(true);
      setNow(Math.min(STEPS.length - 1, Math.max(0, Math.floor(t + 0.08))));
    };
    const ask = () => (raf ||= requestAnimationFrame(look));
    look();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
    };
  }, []);

  return (
    <section ref={box} className="whole" data-scene="whole" data-steps={STEPS.length} aria-labelledby="whole-title" {...lit("teal")}>
      <div className="whole__stage" style={lit(STEPS[now].light).style}>
        <div className="whole__say">
          <h2 id="whole-title">
            {STEPS.map(({ does }, i) => (
              <span key={does} className={i === now ? "is-now" : i < now ? "is-done" : ""}>
                {i ? "" : "I "}
                {does}{" "}
              </span>
            ))}
          </h2>
          <div className="whole__lines">
            {STEPS.map(({ does, say }, i) => (
              <p key={does} className={i === now ? "is-now" : ""}>
                {say}
              </p>
            ))}
          </div>
        </div>
        <div className="whole__room" role="img" aria-label="The payroll screen of FleetOps: seven drivers, what each one earned and what is due">
          {plain && (
            <picture>
              <source srcSet={FLEET.payroll[0]} type="image/avif" />
              <img src={FLEET.payroll[1]} width="1440" height="900" alt="" decoding="async" />
            </picture>
          )}
        </div>
        <p className="whole__note">The real FleetOps, which I built and run. Names and amounts are made up.</p>
      </div>
      {/* where the light of the water changes from one step to the next */}
      {STEPS.slice(1).map(({ light }, i) => (
        <i key={light} className="whole__light" style={{ top: `calc(60svh + (100% - 160svh) * ${(i + 1) / STEPS.length} + 50svh)` }} data-light={light} aria-hidden="true" />
      ))}
    </section>
  );
}
