import type { CSSProperties } from "react";
import { LIGHTS, type Light } from "../lib/lights";

const ALL = Object.keys(LIGHTS) as Light[];

/** Ten small columns. The chosen one stands tallest and its neighbours follow, like the curve above. */
export default function LightSwitch({ light, onLight }: { light: Light; onLight: (light: Light) => void }) {
  const chosen = ALL.indexOf(light);
  return (
    <fieldset className="switch">
      <legend>
        Change the light: <strong>{LIGHTS[light].name}</strong>
      </legend>
      <div className="switch__row">
        {ALL.map((id, i) => {
          const tones = LIGHTS[id].tones;
          const tall = Math.exp(-((i - chosen) ** 2) / 5);
          return (
            <label key={id} style={{ "--tall": tall, "--tone": tones[3], "--edge": tones[5] } as CSSProperties}>
              <input type="radio" name="light" value={id} checked={id === light} onChange={() => onLight(id)} />
              <span aria-hidden="true" />
              <span className="unseen">{LIGHTS[id].name}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
