import { lit } from "../lib/lights";

const CURVE = `M0 100 ${Array.from({ length: 101 }, (_, i) => `L${i * 4} ${(100 - 98 * Math.exp(-(((i / 50 - 1) / 0.34) ** 2) / 2)).toFixed(2)}`).join(" ")} L400 100Z`;

/** The grains and their curve are drawn by the scene (lib/sand.ts), inside .sand__ground. */
export default function Zahi() {
  return (
    <section className="sand" data-scene="sand" aria-labelledby="zahi-title" {...lit("gold")}>
      <div className="sand__stage">
        <div className="sand__top">
          <h3 id="zahi-title">Zahi ERP</h3>
          <p className="sand__count">
            <span data-count>16,839</span>
          </p>
          <p>functions in its code. I had every one of them mapped, to know what a change touches before I make it.</p>
        </div>
        <div className="sand__ground" aria-hidden="true">
          {/* the same curve in plain dots, for a browser without the scene */}
          <svg viewBox="0 0 400 100" preserveAspectRatio="none">
            <defs>
              <pattern id="grain" width="2.4" height="2.4" patternUnits="userSpaceOnUse">
                <circle cx="1.2" cy="1.2" r="0.8" fill="var(--c4)" />
              </pattern>
            </defs>
            <path d={CURVE} fill="url(#grain)" />
          </svg>
        </div>
        <div className="sand__foot">
          <p>34 reports checked against the database. 51 invoices that were posted twice, traced and repaired. A trial balance that balances.</p>
          <p>Laravel 10, Angular 15, MySQL, Node.js</p>
        </div>
      </div>
    </section>
  );
}
