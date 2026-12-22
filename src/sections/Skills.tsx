import type { CSSProperties } from "react";
import { portfolio } from "../data/portfolio";
import { lit } from "../lib/lights";
import { whole } from "../lib/text";
import { useSeen } from "../lib/use-seen";

const { skills } = portfolio;

/* tallest in the middle, like the columns at the top of the page */
const GROUPS = [
  { name: "Tools", items: skills.tools, tall: 0, tone: 1 },
  { name: "Leading teams", items: skills.management, tall: 0.62, tone: 2 },
  { name: "Backend", items: skills.backend, tall: 1, tone: 3 },
  { name: "Architecture", items: skills.concepts, tall: 0.62, tone: 2 },
  { name: "Front end", items: skills.frontend, tall: 0, tone: 1 },
];

export default function Skills() {
  const [ref, seen] = useSeen<HTMLDivElement>();
  return (
    <section className="skills" id="skills" {...lit("lime")}>
      <h2>Skills</h2>
      <div ref={ref} className={`skills__columns ${seen ? "is-seen" : ""}`}>
        {GROUPS.map((g, i) => (
          <div
            key={g.name}
            style={
              {
                "--i": Math.abs(i - 2),
                "--tall": g.tall,
                "--tone": `var(--c${g.tone})`,
                "--text": g.tone > 2 ? "var(--c0)" : "#fff",
              } as CSSProperties
            }
          >
            <h3>{g.name}</h3>
            <ul>
              {g.items.map((s) => (
                <li key={s}>{whole(s)}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
