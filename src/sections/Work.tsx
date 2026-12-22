import type { CSSProperties, ReactNode } from "react";
import Live from "../components/Live";
import PayrollDemo from "../components/PayrollDemo";
import { portfolio, type Project } from "../data/portfolio";
import { lit, type Light } from "../lib/lights";
import { whole } from "../lib/text";
import { useSeen } from "../lib/use-seen";

/** "FleetOps — Fleet & Payroll Platform" is a name and what it is. */
const split = (name: string) => {
  const [title, kind] = name.split(" — ");
  return { title: whole(title), kind };
};
const host = (url: string) => new URL(url).host;

function Title({ p }: { p: Project }) {
  const { title, kind } = split(p.name);
  return (
    <h3 className="case__title">
      {title}
      {kind && <span>{kind}</span>}
    </h3>
  );
}

function Words({ p }: { p: Project }) {
  return (
    <div className="case__words">
      <p>{p.description}</p>
      <dl>
        <div>
          <dt>Scope</dt>
          <dd>{p.type}</dd>
        </div>
        <div>
          <dt>Built with</dt>
          <dd>{p.tech.join(", ")}</dd>
        </div>
      </dl>
      {p.url && (
        <a className="pill pill--glass" href={p.url} target="_blank" rel="noopener noreferrer">
          Visit {host(p.url)}
        </a>
      )}
    </div>
  );
}

function Shot({ p }: { p: Project }) {
  return (
    <a className="shot" href={p.url} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true">
      <img src={p.image} alt="" width={1264} height={648} loading="lazy" decoding="async" />
    </a>
  );
}

function Pipes({ count, say, hot }: { count: number; say: string; hot?: boolean }) {
  const [ref, seen] = useSeen<HTMLDivElement>();
  return (
    <div ref={ref} className={`pipes ${hot ? "pipes--hot" : ""} ${seen ? "is-seen" : ""}`}>
      <p>
        <strong>{count}</strong> {say}
      </p>
      <div aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
          <i key={i} style={{ "--i": i, "--tall": Math.exp(-(((i + 0.5) / count - 0.5) ** 2) / 0.07) } as CSSProperties} />
        ))}
      </div>
    </div>
  );
}

function Case({ p, light, kind, children }: { p: Project; light: Light; kind: string; children: ReactNode }) {
  return (
    <article className={`case case--${kind}`} {...lit(light)}>
      <Title p={p} />
      <div className="case__show">{children}</div>
      <Words p={p} />
    </article>
  );
}

export default function Work({ onBusy }: { onBusy: (busy: boolean) => void }) {
  const [fleet, joybox, zahi, anas, nour] = portfolio.projects;
  return (
    <>
      <section className="dive" data-scene="dive" {...lit("teal")}>
        <div className="dive__text">
          <h2>I build the part you don’t see.</h2>
          <p>
            Backends that carry real money, real drivers and real stock, and the tests that prove every number adds up.
            I lead the teams that ship them, and I use AI to bring the front end to life.
          </p>
        </div>
      </section>

      <section className="work" id="work" aria-labelledby="work-title">
        <h2 id="work-title" className="unseen">
          Selected work
        </h2>
        <Case p={fleet} light="teal" kind="fleet">
          <PayrollDemo />
        </Case>
        <Case p={joybox} light="sapphire" kind="wide">
          <Live url={joybox.url!} title="JoyBox website" onBusy={onBusy}>
            <Shot p={joybox} />
          </Live>
        </Case>
        <Case p={zahi} light="copper" kind="count">
          <Pipes count={34} say="reports checked against the database" />
          <Pipes count={27} say="wrong columns found" hot />
        </Case>
        <div className="pair" {...lit("emerald")}>
          {[anas, nour].map((p) => (
            <article key={p.name} className="case case--half">
              <Title p={p} />
              <div className="case__show">
                <Shot p={p} />
              </div>
              <Words p={p} />
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
