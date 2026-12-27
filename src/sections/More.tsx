import { useState, type CSSProperties } from "react";
import { portfolio, type Project } from "../data/portfolio";
import { LIGHTS, lit } from "../lib/lights";

const rest = portfolio.projects;
const tones = LIGHTS.arctic.tones;

/** The tone at t, from 0 (darkest) to 1 (lightest). */
const toneAt = (t: number) => {
  const at = t * (tones.length - 1);
  const i = Math.min(tones.length - 2, Math.floor(at));
  return `color-mix(in oklab, ${tones[i]}, ${tones[i + 1]} ${Math.round((at - i) * 100)}%)`;
};

function Slab({ p, i }: { p: Project; i: number }) {
  const [open, setOpen] = useState(false);
  const t = i / (rest.length - 1);
  const id = `more-${i}`;
  return (
    <li
      className={`slab ${open ? "is-open" : ""}`}
      style={{ "--tone": toneAt(t), "--text": t > 0.52 ? tones[0] : "#fff" } as CSSProperties}
    >
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={id}>
        <span className="slab__name">{p.name}</span>
        <span className="slab__type">{p.type}</span>
        <span className="slab__sign" aria-hidden="true" />
      </button>
      <div className="slab__fold" id={id}>
        <div>
          <p>{p.description}</p>
          <p>
            Built with {p.tech.join(", ")}
            {p.url && (
              <>
                {". "}
                <a href={p.url} target="_blank" rel="noopener noreferrer">
                  {p.url.replace("https://", "").replace(/\/$/, "")}
                </a>
              </>
            )}
          </p>
        </div>
      </div>
    </li>
  );
}

export default function More() {
  return (
    <section className="more" aria-labelledby="more-title" {...lit("arctic")}>
      <h2 id="more-title">{rest.length} more projects</h2>
      <ul>
        {rest.map((p, i) => (
          <Slab key={p.name} p={p} i={i} />
        ))}
      </ul>
    </section>
  );
}
