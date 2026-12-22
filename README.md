# Homam Almasri, portfolio

Live at **https://homam-almasri.github.io/portfolio/**

The page opens above the water: glass columns stand in front of a low sun, and their tops follow a bell curve that leans towards the pointer. Scrolling goes through the surface and down along the same columns, which carry on much deeper than they looked. Each project down there is lit by its own colour. The last section comes back up for air.

## Stack

- React 19, TypeScript, Vite
- WebGL 2 with no 3D library, loaded separately from the page
- Plain CSS, two typefaces (Unbounded and Instrument Sans)

## How it is put together

| Path | What it holds |
| --- | --- |
| `src/data/portfolio.ts` | All the content: experience, projects, skills, contact details |
| `src/data/hire.ts` | The questions in "What do you need?", whose answers become a WhatsApp message |
| `src/lib/lights.ts` | The ten colour palettes, and `lit()`, which gives a section its light |
| `src/lib/scene.ts` | The scene: reads the page's layout, moves the camera with the scroll, draws each frame |
| `src/lib/shaders.ts` | The sky, the water and the glass |
| `src/components/PayrollDemo.tsx` | The working model of the payroll check, with made-up figures |
| `src/sections/` | One file per section |
| `cv.html` | Source of `public/Homam-Almasri-CV.pdf` |

The scene draws the name in the first section itself, so that the glass can bend the letters. The heading stays in the page for screen readers and search engines, and shows normally when WebGL 2 is not available. Visitors who prefer reduced motion get a still scene that changes only as they scroll. On slow graphics chips the scene lowers its own resolution to stay smooth.

## Run it

```bash
npm install
npm run dev
```

`npm run build` type-checks and builds into `dist`. `npm run deploy` builds and publishes to GitHub Pages.
