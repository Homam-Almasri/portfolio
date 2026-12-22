import type { CSSProperties } from "react";

/** Ten single-hue palettes, each running from almost black to almost white. */
export const LIGHTS = {
  emerald: { name: "Midnight Emerald", tones: ["#071D16", "#0E3B2E", "#174D38", "#2E7D5B", "#5EBE97", "#D6F7E8"] },
  coral: { name: "Sunset Coral", tones: ["#351016", "#A52E36", "#E25454", "#FF806A", "#FFB29D", "#FFE5DE"] },
  arctic: { name: "Arctic Ice", tones: ["#0B2A3D", "#104E6F", "#1E7EA0", "#4DB6D6", "#A9E4F7", "#E6F8FF"] },
  sapphire: { name: "Royal Sapphire", tones: ["#091747", "#0D2C8E", "#1746A2", "#3B82F6", "#7DB2FF", "#E6F0FF"] },
  gold: { name: "Champagne Gold", tones: ["#2E1A05", "#5C3311", "#A66B2E", "#D1A450", "#F2D7A4", "#FFF5E1"] },
  rose: { name: "Dusty Rose", tones: ["#381A27", "#6E2D40", "#98546D", "#C27C92", "#E7A9BA", "#F7E4E9"] },
  lime: { name: "Cyber Lime", tones: ["#0B1405", "#1F3D0D", "#4A7C0E", "#8FD728", "#C7F45B", "#EAFED6"] },
  teal: { name: "Teal Ocean", tones: ["#062C30", "#0B6B6E", "#0FA3A8", "#2ED4C7", "#82ECE4", "#D9FAF6"] },
  amethyst: { name: "Amethyst", tones: ["#24103D", "#4B1E7A", "#7038A5", "#A56DE2", "#D6B6F5", "#F3E8FF"] },
  copper: { name: "Burnt Copper", tones: ["#3B1F0E", "#6A2E14", "#A14E22", "#D2693C", "#E8A067", "#FCE9D8"] },
} as const;

export type Light = keyof typeof LIGHTS;

/** Lights a section: its tones become --c0 (darkest) to --c5 (lightest), and the scene behind follows. */
export const lit = (light: Light) => ({
  "data-light": light,
  style: Object.fromEntries(LIGHTS[light].tones.map((tone, i) => [`--c${i}`, tone])) as CSSProperties,
});
