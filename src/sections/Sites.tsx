import { useEffect, useRef, useState, type CSSProperties } from "react";
import ahmedAvif from "../assets/work/ahmed.avif";
import ahmed from "../assets/work/ahmed.webp";
import anasAvif from "../assets/work/anas.avif";
import anas from "../assets/work/anas.webp";
import aymanAvif from "../assets/work/ayman.avif";
import ayman from "../assets/work/ayman.webp";
import nourAvif from "../assets/work/nour.avif";
import nour from "../assets/work/nour.webp";
import riyadAvif from "../assets/work/riyad.avif";
import riyad from "../assets/work/riyad.webp";
import { lit } from "../lib/lights";
import { usePicturesIn } from "../lib/use-pictures-in";

/* `at`: which part of the picture shows while the window is closed, from its left edge to its right.
   `first`: a few blurred dots of it, there from the start. */
const SITES = [
  { name: "Nour", what: "Peace and development organization", url: "https://nour-org.joybox-me.com/", image: nour, light: nourAvif, first: "data:image/webp;base64,UklGRoAAAABXRUJQVlA4IHQAAAAQBACdASocABAAPu1iqU2ppaOiMAgBMB2JQBYdg22C5OiDkc7ravEAAAD+48x3h7cmY4/Xjs1ulWjjChawTtSpTqbF2qaBHz35ufWDlMI4dW/9+N+12a9Clh/hsgzvxps1sbBL3ONdEowgGyG0PRRjvqAAAA==", at: 24, tall: 0.1 },
  { name: "Riyad Al-Salihin", what: "TV channel, live streams and library", url: "https://riyadalsalihin.tv/", image: riyad, light: riyadAvif, first: "data:image/webp;base64,UklGRmwAAABXRUJQVlA4IGAAAAAQBACdASocABAAPu1iqk2ppaQiMAgBMB2JZQDE2CHh4nKEujBAeZPoAAD+8WuycJIl7qBADTqcSWMCS6Iz9GL9VmVhycFY2QEVA/DhCbE0GKtv490i+HM4qo2mH5lAAAA=", at: 90, tall: 0.62 },
  { name: "Ahmed Alshrbaji", what: "Fitness coach and champion", url: "https://ahmed-alshrbaji.github.io/", image: ahmed, light: ahmedAvif, first: "data:image/webp;base64,UklGRpAAAABXRUJQVlA4IIQAAABQBACdASocABAAPu1kqU2ppaQiMAgBMB2JagCdABujw3HluzgEib7SEnJAAP70MqMWlNFBisLFw39DbsJINRJit9iEgu7eVpQBiTlo074/WK1RPAlPTQ3AHBG/W/WKhWyRtxHWPfHeRyB5tf+nrCrSX/XJvLrBJKxonlGRgNV43lYAAAA=", at: 50, tall: 1 },
  { name: "Sheikh Anas Al-Dawamneh", what: "Lectures, sermons and events", url: "https://anasdawamna.com/", image: anas, light: anasAvif, first: "data:image/webp;base64,UklGRmYAAABXRUJQVlA4IFoAAADwAwCdASocABAAPu1orU2ppqSiMAgBMB2JYgC7AGlgQYAOPZACBFoAAP77eDDsqaz+Qp1yktnRs2bIgEZyVJ7xHSir69aWzZI3bnNKOTzTZTd76tYIT+1QAAA=", at: 92, tall: 0.62 },
  { name: "Dr. Ayman Al-Basatneh", what: "Launch page", url: "https://dr-ayman.net/", image: ayman, light: aymanAvif, first: "data:image/webp;base64,UklGRm4AAABXRUJQVlA4IGIAAABQBACdASocABAAPu1iqU2ppaOiMAgBMB2JQBUeg8NtMurQ59HfvZat1CWAAP7uoVdS55gdK6iryyRFmYLbUU+uTWWBkZOObgb+oc9k2PeGPix9agb4pNj/iGivpV6AYb+AAA==", at: 25, tall: 0.1 },
];

/** Five windows in the shape of the columns. The one under the pointer opens to the whole site. */
export default function Sites() {
  const [open, setOpen] = useState(2);
  const row = useRef<HTMLDivElement>(null);
  const early = usePicturesIn();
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
            style={{ "--tall": s.tall, "--at": `${s.at}%`, backgroundImage: `url(${s.first})` } as CSSProperties}
          >
            <picture>
              <source srcSet={s.light} type="image/avif" />
              <img src={s.image} alt="" width={1360} height={765} loading={early ? "eager" : "lazy"} decoding="async" />
            </picture>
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
