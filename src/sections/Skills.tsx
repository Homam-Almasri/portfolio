import { portfolio } from "../data/portfolio";
import { lit } from "../lib/lights";

/** Everything at a glance, and who does what: him, or him and the agents. */
export default function Skills() {
  return (
    <section className="skills" id="skills" aria-labelledby="skills-title" {...lit("amethyst")}>
      <h2 id="skills-title">Skills</h2>
      <dl>
        {portfolio.skills.map(([name, items]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{items}</dd>
          </div>
        ))}
      </dl>
      <p className="skills__ai">
        I write the spec and the acceptance criteria, decide the architecture and direct AI coding agents, mainly Claude Code.
        Tests and a review run before any merge. PHP, Laravel and MySQL are my own ground; on React, Flutter and 3D I direct the
        work and own the result.
      </p>
    </section>
  );
}
