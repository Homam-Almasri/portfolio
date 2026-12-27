import { useEffect, useRef, useState, type CSSProperties } from "react";
import ahmed from "../assets/work/ahmed.webp";
import anas from "../assets/work/anas.webp";
import ayman from "../assets/work/ayman.webp";
import nour from "../assets/work/nour.webp";
import riyad from "../assets/work/riyad.webp";
import { lit } from "../lib/lights";

/* `at`: which part of the picture shows while the window is closed, from its left edge to its right. */
const SITES = [
  { name: "Nour", what: "Peace and development organization", url: "https://nour-org.joybox-me.com/", image: nour, at: 24, tall: 0.1 },
  { name: "Riyad Al-Salihin", what: "TV channel, live streams and library", url: "https://riyadalsalihin.tv/", image: riyad, at: 90, tall: 0.62 },
  { name: "Ahmed Alshrbaji", what: "Fitness coach and champion", url: "https://ahmed-alshrbaji.github.io/", image: ahmed, at: 50, tall: 1 },
  { name: "Sheikh Anas Al-Dawamneh", what: "Lectures, sermons and events", url: "https://anasdawamna.com/", image: anas, at: 92, tall: 0.62 },
  { name: "Dr. Ayman Al-Basatneh", what: "Launch page", url: "https://dr-ayman.net/", image: ayman, at: 25, tall: 0.1 },
];

/** Five windows in the shape of the columns. The one under the pointer opens to the whole site. */
export default function Sites() {
  const [open, setOpen] = useState(2);
  const row = useRef<HTMLDivElement>(null);
  // on a phone the windows stand in a row that slides: start in its middle
  useEffect(() => {
    const e = row.current;
    if (e) e.scrollLeft = (e.scrollWidth - e.clientWidth) / 2;
  }, []);
  return (
    <section className="sites" aria-labelledby="sites-title" {...lit("sapphire")}>
      <h2 id="sites-title">Live on the web</h2>
      <div ref={row} className="windows">
        {SITES.map((s, i) => (
          <a
            key={s.name}
            className={`window ${open === i ? "is-open" : ""}`}
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
            onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(i)}
            onFocus={() => setOpen(i)}
            style={{ "--tall": s.tall, "--at": `${s.at}%` } as CSSProperties}
          >
            <img src={s.image} alt="" width={1360} height={765} loading="lazy" decoding="async" />
            <span className="window__say">
              <strong>{s.name}</strong>
              <span>{s.what}</span>
              <span>{new URL(s.url).host}</span>
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}
