import Live from "../components/Live";
import joyboxAvif from "../assets/work/joybox.avif";
import joybox from "../assets/work/joybox.webp";
import { lit } from "../lib/lights";
import { usePicturesIn } from "../lib/use-pictures-in";
import Fleet from "./Fleet";
import Sites from "./Sites";
import Zahi from "./Zahi";

const JOYBOX = "https://joybox-me.com/en/";
/** a few blurred dots of the picture, there from the start */
const FIRST = "data:image/webp;base64,UklGRoQAAABXRUJQVlA4IHgAAAAQBACdASocABAAPu1iqk2ppaQiMAgBMB2JbAABH68luC99vJ3e7sGgAAD+/GgeeQ0QP+y2VKuQE4Uk71c/qi8Rnn1O6yGF7JqosF/vfnSza61P+dt1R+e5Pg46aE4PADirzkJ5pwARyjhjULDCNWlCenKdYSYAAAA=";

export default function Work({ onBusy }: { onBusy: (busy: boolean) => void }) {
  const early = usePicturesIn();
  return (
    <>
      <Fleet />
      <Zahi />
      <section className="joybox" aria-labelledby="joybox-title" {...lit("sapphire")}>
        <h3 id="joybox-title" className="big">
          The Box
        </h3>
        <div className="joybox__show">
          <Live url={JOYBOX} title="JoyBox website" onBusy={onBusy}>
            <a className="shot" href={JOYBOX} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true" style={{ backgroundImage: `url(${FIRST})` }}>
              <picture>
                <source srcSet={joyboxAvif} type="image/avif" />
                <img src={joybox} alt="" width={1600} height={900} loading={early ? "eager" : "lazy"} decoding="async" />
              </picture>
            </a>
          </Live>
        </div>
        <div className="joybox__words">
          <p>
            JoyBox’s own site. The logo is a lit 3D object that opens as you scroll, with a fluid simulation, a game you can play
            and a lighter version for weak phones. Run it here, it is the real one.
          </p>
          <p>TypeScript, Three.js, WebGL, GSAP, Vite</p>
        </div>
      </section>
      <Sites />
    </>
  );
}
