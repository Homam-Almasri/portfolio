import { useEffect, useRef, useState } from "react";
import { CV_URL, portfolio } from "../data/portfolio";

const LINKS = [
  ["work", "Work"],
  ["experience", "Experience"],
  ["skills", "Skills"],
  ["hire", "Hire me"],
  ["contact", "Contact"],
] as const;

export default function Header() {
  const [open, setOpen] = useState(false);
  const bar = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    const down = (e: PointerEvent) => {
      if (!bar.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", key);
    window.addEventListener("pointerdown", down);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("pointerdown", down);
    };
  }, [open]);

  return (
    <header ref={bar} className={`bar ${open ? "is-open" : ""}`}>
      <a className="bar__name" href="#top" onClick={() => setOpen(false)}>
        {portfolio.personal.name}
      </a>
      <button
        ref={toggle}
        className="bar__toggle"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="sections"
      >
        {open ? "Close" : "Menu"}
      </button>
      <nav id="sections" className="bar__nav" aria-label="Sections">
        {LINKS.map(([id, label]) => (
          <a key={id} href={`#${id}`} onClick={() => setOpen(false)}>
            {label}
          </a>
        ))}
        <a className="bar__cv" href={CV_URL} target="_blank" rel="noopener noreferrer">
          CV (PDF)
        </a>
      </nav>
    </header>
  );
}
