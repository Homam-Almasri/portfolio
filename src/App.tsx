import { useState } from "react";
import Backdrop from "./components/Backdrop";
import Header from "./components/Header";
import type { Light } from "./lib/lights";
import Apps from "./sections/Apps";
import Contact from "./sections/Contact";
import Experience from "./sections/Experience";
import Hero from "./sections/Hero";
import Hire from "./sections/Hire";
import More from "./sections/More";
import Skills from "./sections/Skills";
import Whole from "./sections/Whole";
import Work from "./sections/Work";

export default function App() {
  const [light, setLight] = useState<Light>("coral");
  const [resting, setResting] = useState(false);
  return (
    <>
      <Backdrop light={light} resting={resting} />
      <Header />
      <main>
        <Hero light={light} onLight={setLight} />
        <Whole />
        <Apps />
        <Work onBusy={setResting} />
        <More />
        <Experience />
        <Skills />
        <Hire />
        <Contact />
      </main>
    </>
  );
}
