import { useEffect, useRef, useState } from "react";
import { APPS } from "../data/apps";
import { lit } from "../lib/lights";

/**
 * Three apps, one after the other, in a stage that stays put while the page scrolls under it.
 * The scene behind the page (lib/apps.ts) draws the phones and the big words; what is here is what can be read.
 */
export default function Apps() {
  const box = useRef<HTMLElement>(null);
  const [on, setOn] = useState(-1);

  useEffect(() => {
    let raf = 0;
    const look = () => {
      raf = 0;
      const r = box.current?.getBoundingClientRect();
      if (!r) return;
      const along = (-r.top / Math.max(1, r.height - window.innerHeight)) * APPS.length;
      const i = Math.floor(along);
      const t = along - i;
      setOn(i >= 0 && i < APPS.length && t > 0.1 && t < 0.88 ? i : -1);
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
    <section ref={box} className="apps" id="work" data-scene="apps" aria-labelledby="apps-title">
      <div className="apps__stage">
        <h2 id="apps-title" className="unseen">
          Apps
        </h2>
        {APPS.map((app, i) => (
          <article key={app.key} className={`app ${on === i ? "is-on" : ""}`} data-app={app.key} {...lit(app.light)} data-light={undefined}>
            <h3 className="app__name">
              <span className="app__word">{app.words[0]}</span>{" "}
              <span className="app__word" dir={app.rtl ? "rtl" : undefined} lang={app.rtl ? "ar" : undefined}>
                {app.words[1]}
              </span>
            </h3>
            <img className="app__still" src={app.still} alt="" loading="lazy" decoding="async" />
            <p className="app__say">{app.say}</p>
            <div className="app__facts">
              <p>{app.facts}</p>
              <p>{app.tech.join(", ")}</p>
            </div>
          </article>
        ))}
      </div>
      {/* where the light of the water changes from one app to the next */}
      {APPS.map((app, i) => (
        <i key={app.key} className="apps__light" style={{ top: `calc((100% - 100svh) * ${i / APPS.length} + ${i ? 40 : 0}svh)` }} data-light={app.light} aria-hidden="true" />
      ))}
    </section>
  );
}
