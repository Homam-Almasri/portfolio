import { motion } from "framer-motion";
import { useRef, useState, type PointerEvent } from "react";
import SectionHead from "../components/SectionHead";
import { portfolio, type Project } from "../data/portfolio";

/** One wide card and two pairs fill the grid with no empty half. */
const FEATURED = 5;

const slug = (name: string) =>
  name
    .split("—")[0]
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const host = (url: string) => new URL(url).host;

function Media({ p }: { p: Project }) {
  if (p.image) {
    return (
      <div className="feature__media">
        <img src={p.image} alt={`Home page of ${host(p.url ?? "")}`} width={1264} height={648} loading="lazy" decoding="async" />
      </div>
    );
  }
  return (
    <div className="feature__media feature__media--metrics">
      <span className="feature__icon" aria-hidden>{p.icon}</span>
      <dl>
        {p.metrics?.map((m) => (
          <div key={m.label}>
            <dt>{m.label}</dt>
            <dd>{m.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Feature({ p, i }: { p: Project; i: number }) {
  const ref = useRef<HTMLElement>(null);

  const move = (e: PointerEvent<HTMLElement>) => {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--mx", `${x * 100}%`);
    el.style.setProperty("--my", `${y * 100}%`);
    el.style.setProperty("--rx", `${(0.5 - y) * 5}deg`);
    el.style.setProperty("--ry", `${(x - 0.5) * 6}deg`);
  };
  const leave = () => {
    ref.current?.style.setProperty("--rx", "0deg");
    ref.current?.style.setProperty("--ry", "0deg");
  };

  return (
    <motion.article
      ref={ref}
      className={`feature ${i === 0 ? "feature--wide" : ""}`}
      style={{ "--accent": p.color } as React.CSSProperties}
      onPointerMove={move}
      onPointerLeave={leave}
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.9, delay: i === 0 ? 0 : ((i - 1) % 2) * 0.1, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="feature__glare" aria-hidden />
      <Media p={p} />
      <div className="feature__body">
        <div className="feature__top">
          <span className="feature__num">{String(i + 1).padStart(2, "0")}</span>
          <span className="feature__type">{p.type}</span>
          {p.url ? (
            <span className="feature__status">
              <span className="pulse-dot" /> live
            </span>
          ) : (
            <span className="feature__status feature__status--private">private system</span>
          )}
        </div>
        <p className="feature__endpoint">GET /work/{slug(p.name)}</p>
        <h3 className="feature__name">{p.name}</h3>
        <p className="feature__desc">{p.description}</p>
        <ul className="feature__tech">
          {p.tech.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        {p.url && (
          <a className="feature__link" href={p.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${p.name} in a new tab`}>
            {host(p.url)} <span aria-hidden>↗</span>
          </a>
        )}
      </div>
    </motion.article>
  );
}

function Endpoint({ p, i }: { p: Project; i: number }) {
  // a mouse previews the description; a tap, click or Enter pins it open
  const [pinned, setPinned] = useState(false);
  const [hover, setHover] = useState(false);
  const shown = pinned || hover;
  const id = `work-${slug(p.name)}`;

  return (
    <motion.li
      className={`endpoint ${shown ? "is-open" : ""}`}
      style={{ "--accent": p.color } as React.CSSProperties}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
      onPointerLeave={() => setHover(false)}
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.5 }}
      transition={{ duration: 0.5, delay: i * 0.03 }}
    >
      <button className="endpoint__head" onClick={() => setPinned(!pinned)} aria-expanded={shown} aria-controls={id}>
        <span className="endpoint__method">GET</span>
        <span className="endpoint__path">/work/{slug(p.name)}</span>
        <span className="endpoint__name">{p.name}</span>
        <span className="endpoint__type">{p.type}</span>
        <span className="endpoint__toggle" aria-hidden>{shown ? "−" : "+"}</span>
      </button>
      <div className="endpoint__more" id={id} aria-hidden={!shown}>
        <div>
          <p className="endpoint__desc">{p.description}</p>
          <p className="endpoint__tech">{p.tech.join(" · ")}</p>
        </div>
      </div>
    </motion.li>
  );
}

export default function Projects() {
  const featured = portfolio.projects.slice(0, FEATURED);
  const rest = portfolio.projects.slice(FEATURED);

  return (
    <section className="station projects" id="projects">
      <div className="station__inner station__inner--wide">
        <SectionHead
          num="03"
          route="/work"
          title={<>Deployed to <em>production</em></>}
          sub="The systems I built, led or rescued. The first five are the ones I'd open first."
        />

        <div className="features">
          {featured.map((p, i) => (
            <Feature key={p.name} p={p} i={i} />
          ))}
        </div>

        <div className="endpoints">
          <p className="endpoints__head">
            <span>more endpoints</span>
            <span>{rest.length} routes</span>
          </p>
          <ul>
            {rest.map((p, i) => (
              <Endpoint key={p.name} p={p} i={i} />
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
