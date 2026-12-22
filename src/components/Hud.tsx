import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { journey, onStation, scrollToId, STATIONS } from "../lib/journey";

const LATENCY = [12, 18, 24, 31, 16, 9];
const CV_URL = `${import.meta.env.BASE_URL}Homam-Almasri-CV.pdf`;

export default function Hud({ ready }: { ready: boolean }) {
  const [station, setStation] = useState(0);
  const [menu, setMenu] = useState(false);
  const top = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const pct = useRef<HTMLSpanElement>(null);

  useEffect(() => onStation(setStation), []);

  // the small-screen menu closes on Escape or on a tap outside the bar
  useEffect(() => {
    if (!menu) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMenu(false);
      menuButton.current?.focus();
    };
    const down = (e: PointerEvent) => {
      if (!top.current?.contains(e.target as Node)) setMenu(false);
    };
    window.addEventListener("keydown", key);
    window.addEventListener("pointerdown", down);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("pointerdown", down);
    };
  }, [menu]);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const p = journey.progress;
      if (bar.current) bar.current.style.transform = `scaleX(${p})`;
      if (pct.current) pct.current.textContent = String(Math.round(p * 100)).padStart(3, "0");
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const s = STATIONS[station];

  return (
    <motion.div
      className="hud"
      initial={{ opacity: 0 }}
      animate={{ opacity: ready ? 1 : 0 }}
      transition={{ duration: 0.6, delay: 0.1 }}
    >
      <header className="hud__top" ref={top}>
        <button className="hud__brand" onClick={() => scrollToId("hero")} aria-label="Back to top">
          <span className="hud__dot" />
          homam<span className="hud__brand-dim">.almasri</span>
        </button>
        <button
          ref={menuButton}
          className="hud__menu"
          onClick={() => setMenu(!menu)}
          aria-expanded={menu}
          aria-controls="sections"
        >
          {menu ? "close" : "menu"}
        </button>
        <nav id="sections" className={`hud__nav ${menu ? "is-open" : ""}`} aria-label="Sections">
          {STATIONS.slice(1).map((st, i) => (
            <button
              key={st.id}
              className={`hud__link ${station === i + 1 ? "is-active" : ""}`}
              aria-current={station === i + 1 ? "true" : undefined}
              onClick={() => {
                setMenu(false);
                scrollToId(st.id);
              }}
            >
              <span className="hud__link-num">0{i + 1}</span>
              {st.route}
            </button>
          ))}
        </nav>
        <a className="hud__cv" href={CV_URL} target="_blank" rel="noopener noreferrer">
          CV <span aria-hidden>↓</span>
        </a>
      </header>

      <div className="hud__req" aria-hidden="true">
        <AnimatePresence mode="wait">
          <motion.div
            key={s.id}
            className="hud__req-line"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
          >
            <span className="hud__method">{s.method}</span>
            <span className="hud__route">{s.route}</span>
            <span className="hud__status">200</span>
            <span className="hud__ms">{LATENCY[station]}ms</span>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="hud__progress">
        <span className="hud__progress-label">payload</span>
        <span className="hud__progress-track">
          <span ref={bar} className="hud__progress-fill" />
        </span>
        <span ref={pct} className="hud__progress-pct">000</span>
      </div>
    </motion.div>
  );
}
