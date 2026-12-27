import { useEffect, useState } from "react";
import { PICTURES_IN } from "../data/apps";

/** True once the scene has its pictures: from then on the line is free for the ones further down the page. */
export function usePicturesIn() {
  const [there, setThere] = useState(false);
  useEffect(() => {
    const yes = () => setThere(true);
    document.addEventListener(PICTURES_IN, yes, { once: true });
    return () => document.removeEventListener(PICTURES_IN, yes);
  }, []);
  return there;
}
