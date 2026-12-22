import { useState } from "react";

/* Made-up drivers and rates. Money is counted in fils (1 KWD = 1,000 fils)
   so that sums are exact, the way a payroll has to do it. */
const DRIVERS = [
  { name: "Driver 1", deliveries: 412 },
  { name: "Driver 2", deliveries: 238 },
  { name: "Driver 3", deliveries: 365 },
  { name: "Driver 4", deliveries: 501 },
  { name: "Driver 5", deliveries: 190 },
  { name: "Driver 6", deliveries: 447 },
];
const TIER = 250;
const BASE = 350;
const FROZEN_RATE = 500;
const CHANGED_RATE = 550;

const pay = (deliveries: number, rate: number) =>
  Math.min(deliveries, TIER) * BASE + Math.max(0, deliveries - TIER) * rate;

const kwd = (fils: number) => (fils / 1000).toLocaleString("en", { minimumFractionDigits: 3 });

export default function PayrollDemo() {
  const [rate, setRate] = useState(FROZEN_RATE);
  const sheets = DRIVERS.map((d) => {
    const now = pay(d.deliveries, rate);
    const frozen = pay(d.deliveries, FROZEN_RATE);
    return { ...d, now, frozen, off: now - frozen };
  });
  const off = sheets.reduce((sum, s) => sum + s.off, 0);
  const changed = sheets.filter((s) => s.off !== 0).length;

  return (
    <figure className="payroll">
      <div className="payroll__sheet">
        <div className="payroll__rate">
          <p>
            Rate after {TIER} deliveries: <strong>{kwd(rate)} KWD</strong>
          </p>
          <button
            className={`pill ${off ? "pill--glass" : "pill--bright"}`}
            onClick={() => setRate(off ? FROZEN_RATE : CHANGED_RATE)}
          >
            {off ? "Undo the change" : `Change it to ${kwd(CHANGED_RATE)}`}
          </button>
        </div>
        <table>
          <thead>
            <tr>
              <th scope="col">Sheet</th>
              <th scope="col" className="payroll__count">Deliveries</th>
              <th scope="col">Pay now</th>
              <th scope="col">Frozen pay</th>
              <th scope="col">Difference</th>
            </tr>
          </thead>
          <tbody>
            {sheets.map((s) => (
              <tr key={s.name} className={s.off ? "is-off" : ""}>
                <th scope="row">{s.name}</th>
                <td className="payroll__count">{s.deliveries}</td>
                <td>{kwd(s.now)}</td>
                <td>{kwd(s.frozen)}</td>
                <td>{kwd(s.off)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className={`payroll__verdict ${off ? "is-off" : ""}`} role="status">
          {off
            ? `Deploy blocked. ${changed} of ${sheets.length} sheets moved, by ${kwd(off)} KWD in total.`
            : "Every sheet matches. Safe to deploy."}
        </p>
      </div>
      <figcaption>
        A small working model of the check, with made-up drivers and rates. Change the rate and see it caught.
      </figcaption>
    </figure>
  );
}
