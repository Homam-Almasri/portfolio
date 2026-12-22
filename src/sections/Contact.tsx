import { CV_URL, portfolio } from "../data/portfolio";
import { lit } from "../lib/lights";

const { personal, languages } = portfolio;
const tel = (n: string) => `tel:${n.replace(/\s/g, "")}`;

export default function Contact() {
  return (
    <section className="contact" id="contact" data-scene="surface" {...lit("gold")}>
      <h2>Let’s build something that adds up.</h2>
      <div className="contact__foot">
        <a className="pill pill--bright contact__mail" href={`mailto:${personal.email}`}>
          {personal.email}
        </a>
        <div className="contact__rest">
          <p>
            <a href={tel(personal.phone)}>{personal.phone}</a>
            <br />
            <a href={tel(personal.phone2)}>{personal.phone2}</a>
          </p>
          <p>
            <a href={personal.socials.linkedin} target="_blank" rel="noopener noreferrer">
              LinkedIn
            </a>
            <br />
            <a href={personal.socials.github} target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
            <br />
            <a href={CV_URL} target="_blank" rel="noopener noreferrer">
              CV (PDF)
            </a>
          </p>
          <p>
            Open to new opportunities. {personal.location}.
            <br />
            {languages.map((l) => `${l.name} (${l.level.toLowerCase()})`).join(", ")}.
          </p>
        </div>
        <footer>
          © {new Date().getFullYear()} {personal.name}
        </footer>
      </div>
    </section>
  );
}
