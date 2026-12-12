# Skin Journey: Cosmetic Product Recommender

An interactive website for a cosmetic product recommender system. It guides users from understanding their skin type to personalized product recommendations and a future AI assistant.

## Tech stack

- React 18 + Vite
- GSAP + ScrollTrigger for scroll-driven animation
- Plain CSS

## Requirements

- Node.js 18 or newer
- npm 9 or newer

## Getting started

```bash
npm install
npm run dev
```

Then open the local URL shown in the terminal.

## Scripts

| Command                | What it does                         |
| ---------------------- | ------------------------------------ |
| `npm run dev`          | Start the development server         |
| `npm run build`        | Create a production build in `dist/` |
| `npm run preview`      | Preview the production build locally |
| `npm run format`       | Format frontend files with Prettier  |
| `npm run format:check` | Check frontend formatting            |

## Project structure

```text
src/
  components/    one component per story scene
  animations/    scrollAnimations.js (all GSAP logic)
  data/          projectData.js (scene content)
  styles/        global.css, animations.css
```

## Status

- Product cards use sample data and are labelled as such.
- The assistant is a UI prototype with no AI backend connected yet.

## Accessibility

The site respects `prefers-reduced-motion`.
