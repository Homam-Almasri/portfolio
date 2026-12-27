import LightSwitch from "../components/LightSwitch";
import { CV_URL, portfolio } from "../data/portfolio";
import { lit, type Light } from "../lib/lights";

const { personal } = portfolio;
const [first, last] = personal.name.split(" ");

export default function Hero({ light, onLight }: { light: Light; onLight: (light: Light) => void }) {
  return (
    <section className="hero" id="top" data-scene="hero" {...lit(light)}>
      <h1 className="hero__name">
        <span>{first}</span> <span>{last}</span>
      </h1>
      <div className="hero__foot">
        <div className="hero__say">
          <p className="hero__role">{personal.title}</p>
          <p className="hero__lede">I do the whole job: planning, design, code, launch and hosting.</p>
          <div className="hero__go">
            <a className="pill pill--bright" href="#work">
              See the work
            </a>
            <a className="pill pill--glass" href={CV_URL} target="_blank" rel="noopener noreferrer">
              Download CV
            </a>
          </div>
        </div>
        <LightSwitch light={light} onLight={onLight} />
      </div>
    </section>
  );
}
