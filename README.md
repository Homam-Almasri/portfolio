# Homam Almasri — portfolio

Live at **https://homam-almasri.github.io/portfolio/**

The page is one HTTP request travelling through a system. Each section is a station on its route, and a 3D camera moves along that route as you scroll.

## Stack

- React 19, TypeScript, Vite
- Three.js through React Three Fiber for the 3D scene
- Framer Motion for the interface, Lenis for smooth scrolling

## How it is put together

| Path | What it holds |
| --- | --- |
| `src/data/portfolio.ts` | All the content: experience, projects, skills, contact details |
| `src/lib/journey.ts` | Maps the scroll position to a station and a point on the camera's route |
| `src/components/World.tsx` | The 3D scene, loaded separately from the page |
| `src/sections/` | One file per section |
| `cv.html` | Source of `public/Homam-Almasri-CV.pdf` |

The scene draws fewer nodes on phones, stays still when the visitor prefers reduced motion, and is replaced by a flat background when WebGL is not available.

## Run it

```bash
npm install
npm run dev
```

`npm run build` type-checks and builds into `dist`. `npm run deploy` builds and publishes to GitHub Pages.
