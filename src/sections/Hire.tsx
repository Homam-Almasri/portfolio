import { useState, type CSSProperties } from "react";
import { HIRE, type Kind, type Question } from "../data/hire";
import { portfolio } from "../data/portfolio";
import { lit } from "../lib/lights";

const { personal } = portfolio;
const KINDS = Object.keys(HIRE) as Kind[];

type Answer = string[];

function Ask({ q, answer, onAnswer }: { q: Question; answer: Answer; onAnswer: (answer: Answer) => void }) {
  if (!q.options) {
    return (
      <label className="ask ask--text">
        <span>{q.ask}</span>
        <input
          type="text"
          dir="auto"
          maxLength={80}
          autoComplete="off"
          value={answer[0] ?? ""}
          onChange={(e) => onAnswer([e.target.value])}
        />
      </label>
    );
  }
  const last = q.options.length - 1;
  return (
    <fieldset className={`ask ${q.columns ? "ask--columns" : ""}`}>
      <legend>
        {q.ask} {q.many && <small>Pick as many as you like</small>}
      </legend>
      <div>
        {q.options.map((option, i) => (
          <label
            key={option}
            className={q.columns && i === last ? "is-unknown" : ""}
            style={{ "--tall": i === last ? 0.3 : (i + 1) / last } as CSSProperties}
          >
            <input
              type={q.many ? "checkbox" : "radio"}
              name={q.say}
              checked={answer.includes(option)}
              onChange={(e) =>
                onAnswer(
                  q.many
                    ? // keeps the order of the options, whatever the order of the clicks
                      q.options!.filter((o) => (o === option ? e.target.checked : answer.includes(o)))
                    : [option],
                )
              }
            />
            <span>{option}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** A short form that turns into a WhatsApp message. The site itself sends and stores nothing. */
export default function Hire() {
  const [kind, setKind] = useState<Kind>("project");
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [name, setName] = useState("");
  const [more, setMore] = useState("");

  const { opening, questions }: { opening: string; questions: Question[] } = HIRE[kind];
  const answerTo = (q: Question) => answers[kind + q.say] ?? [];
  const greeting = name.trim() ? `Hi Homam, this is ${name.trim()}. ${opening}` : `Hi Homam, ${opening}`;
  const lines = questions
    .map((q) => [q.say, answerTo(q).join(", ").trim()] as const)
    .filter(([, answer]) => answer);
  const details = more.trim();

  const write = (bold: string) =>
    [greeting, lines.map(([say, answer]) => `${bold}${say}:${bold} ${answer}`).join("\n"), details].filter(Boolean).join("\n\n");
  const whatsapp = `https://wa.me/${personal.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(write("*"))}`;
  const email = `mailto:${personal.email}?subject=${encodeURIComponent(opening.replace(".", ""))}&body=${encodeURIComponent(write(""))}`;

  return (
    <section className="hire" id="hire" aria-labelledby="hire-title" {...lit("rose")}>
      <h2 id="hire-title">What do you need?</h2>
      <div className="hire__grid">
        <form onSubmit={(e) => e.preventDefault()}>
          <fieldset className="hire__kind">
            <legend className="unseen">Project or job offer</legend>
            {KINDS.map((k) => (
              <label key={k}>
                <input type="radio" name="kind" checked={k === kind} onChange={() => setKind(k)} />
                <span>{HIRE[k].pick}</span>
              </label>
            ))}
          </fieldset>
          {questions.map((q) => (
            <Ask
              key={kind + q.say}
              q={q}
              answer={answerTo(q)}
              onAnswer={(answer) => setAnswers({ ...answers, [kind + q.say]: answer })}
            />
          ))}
          <label className="ask ask--text">
            <span>Anything else I should know?</span>
            <textarea dir="auto" rows={3} maxLength={1200} value={more} onChange={(e) => setMore(e.target.value)} />
          </label>
          <label className="ask ask--text">
            <span>Your name</span>
            <input type="text" dir="auto" maxLength={60} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
        </form>

        <div className="hire__send">
          <p className="hire__label">Your message</p>
          <div className="hire__message">
            <p dir="auto">{greeting}</p>
            {lines.length > 0 && (
              <dl>
                {lines.map(([say, answer]) => (
                  <div key={say}>
                    <dt>{say}:</dt> <dd dir="auto">{answer}</dd>
                  </div>
                ))}
              </dl>
            )}
            {details && <p dir="auto">{details}</p>}
          </div>
          <a className="pill pill--bright" href={whatsapp} target="_blank" rel="noopener noreferrer">
            Send it on WhatsApp
          </a>
          <p className="hire__note">
            WhatsApp opens with the message already written, and you press send. No WhatsApp? <a href={email}>Email it</a>.
          </p>
        </div>
      </div>
    </section>
  );
}
