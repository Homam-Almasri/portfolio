import { useEffect, useRef, useState } from "react";
import { lit } from "../lib/lights";

/** Through the surface of the water: first what cannot be seen, then, on the way to the apps, what can. */
export default function Dive() {
  const mark = useRef<HTMLElement>(null);
  const [deep, setDeep] = useState(false);
  useEffect(() => {
    if (!mark.current) return;
    const watch = new IntersectionObserver(([e]) => setDeep(e.boundingClientRect.top < window.innerHeight * 0.5), {
      rootMargin: "0px 0px -50% 0px",
    });
    watch.observe(mark.current);
    return () => watch.disconnect();
  }, []);
  return (
    <section className={`dive ${deep ? "is-deep" : ""}`} data-scene="dive" {...lit("teal")}>
      <div className="dive__text">
        <div>
          <h2>I build the part you don’t see.</h2>
          <p>Backends that carry real money, real drivers and real stock, and the tests that prove every number adds up.</p>
        </div>
        <p className="dive__then">And the part you do.</p>
      </div>
      <i ref={mark} className="dive__mark" aria-hidden="true" />
    </section>
  );
}
