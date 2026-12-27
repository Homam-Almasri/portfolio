import { useState } from "react";
import { lit } from "../lib/lights";

/* Made-up drivers and rates. Money is counted in fils (1 KWD = 1,000 fils) so that sums are exact, the way a payroll has to do it. */
const DELIVERIES = [196, 243, 298, 341, 388, 431, 472, 501, 480, 446, 402, 356, 311, 229];
const TIER = 250;
const BASE = 350;
const FROZEN_RATE = 500;
const WRONG_RATE = 650;
const TOP = 268_000;

const pay = (deliveries: number, rate: number) => Math.min(deliveries, TIER) * BASE + Math.max(0, deliveries - TIER) * rate;
const kwd = (fils: number) => (fils / 1000).toLocaleString("en", { minimumFractionDigits: 3 });

export default function Fleet() {
  const [rate, setRate] = useState(FROZEN_RATE);
  const frozen = DELIVERIES.map((d) => pay(d, FROZEN_RATE));
  const now = DELIVERIES.map((d) => pay(d, rate));
  const moved = now.filter((n, i) => n !== frozen[i]).length;
  const by = now.reduce((sum, n, i) => sum + n - frozen[i], 0);
  const levels = JSON.stringify({ now: now.map((n) => n / TOP), frozen: frozen.map((n) => n / TOP) });

  return (
    <section className="fleet" aria-labelledby="fleet-title" {...lit("teal")}>
      <div className="fleet__top">
        <h3 id="fleet-title" className="big">
          FleetOps
        </h3>
        <p>
          The payroll of a delivery fleet in Kuwait: contracts, daily logs, tiered and zone-based pay, client billing, cash
          and bank sheets. Before every release the system calculates frozen months again. One payslip that moves stops the
          release.
        </p>
      </div>
      <div className="tubes" data-levels={levels} aria-hidden="true">
        {/* the same row in plain colours, for a browser without the scene */}
        {now.map((n, i) => (
          <i key={i} className={n > frozen[i] ? "is-over" : ""} style={{ height: `${(n / TOP) * 100}%` }} />
        ))}
      </div>
      <div className="fleet__foot">
        <p role="status" className={moved ? "is-off" : ""}>
          {moved ? (
            <>
              <strong>Release stopped.</strong> {moved} of {now.length} payslips moved, by {kwd(by)} KWD.
            </>
          ) : (
            <>
              <strong>Every payslip matches its frozen month.</strong> Safe to release.
            </>
          )}
        </p>
        <button className={`pill ${moved ? "pill--glass" : "pill--bright"}`} onClick={() => setRate(moved ? FROZEN_RATE : WRONG_RATE)}>
          {moved ? "Put the rate back" : "Type one rate wrong"}
        </button>
        <p className="fleet__facts">
          530+ automated tests, live since 2026
          <br />
          Laravel 13, React 19, MySQL
          <br />
          <small>Drivers and rates here are made up.</small>
        </p>
      </div>
    </section>
  );
}
