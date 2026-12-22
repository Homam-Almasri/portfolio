import { useState, type CSSProperties } from "react";
import { portfolio, type Job } from "../data/portfolio";
import { lit } from "../lib/lights";
import { useSeen } from "../lib/use-seen";

/* The chart runs from January 2023 to the end of the current year. */
const FIRST_YEAR = 2023;
const now = new Date();
const YEARS = Array.from({ length: now.getFullYear() - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i);
const MONTHS = YEARS.length * 12;

const month = ([year, m]: [number, number]) => (year - FIRST_YEAR) * 12 + (m - 1);

/** Where a job sits on the chart; its last month counts in full. */
const span = (job: Job) => {
  const from = month(job.start);
  const to = month(job.end ?? [now.getFullYear(), now.getMonth() + 1]) + 1;
  return { "--from": from / MONTHS, "--size": (to - from) / MONTHS } as CSSProperties;
};

export default function Experience() {
  const [picked, setPicked] = useState(0);
  const [ref, seen] = useSeen<HTMLDivElement>();
  const { experience, education } = portfolio;
  const job = experience[picked];

  return (
    <section className="jobs" id="experience" {...lit("amethyst")}>
      <h2>Experience</h2>
      <p className="jobs__hint">Pick a job to read what I did in it.</p>
      <div ref={ref} className={`chart ${seen ? "is-seen" : ""}`} style={{ "--years": YEARS.length } as CSSProperties}>
        <div className="chart__years" aria-hidden="true">
          {YEARS.map((y) => (
            <span key={y}>{y}</span>
          ))}
        </div>
        <ol>
          {experience.map((j, i) => (
            <li key={j.title}>
              <button onClick={() => setPicked(i)} aria-pressed={picked === i} aria-controls="job">
                <span className="chart__job">
                  <span className="chart__title">{j.title}</span>
                  <span className="chart__at">
                    {j.company}, {j.period}
                  </span>
                </span>
                <span className="chart__track" aria-hidden="true">
                  <span className="chart__bar" style={span(j)} />
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <div className="job" id="job" aria-live="polite">
        <div>
          <h3>{job.title}</h3>
          <p>
            {job.company}
            <br />
            {job.type}, {job.location}
          </p>
        </div>
        <ul>
          {job.highlights.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
      </div>
      <div className="job">
        <h3>Education</h3>
        <p className="jobs__degree">
          {education.degree}, {education.institution}, {education.period}. GPA {education.gpa}.
        </p>
      </div>
    </section>
  );
}
