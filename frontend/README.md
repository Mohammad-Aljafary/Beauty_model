# Skin Journey: Cosmetic Product Recommender

An interactive website for a cosmetic product recommender system. It guides users from understanding their skin type to personalized product recommendations and a future AI assistant.

## Tech stack

- React 18 + Vite
- GSAP + ScrollTrigger for scroll-driven animation
- Plain CSS

## Requirements

- Node.js 20.19+ on the 20.x line, or 22.12+
- npm 9 or newer

## Getting started

```bash
npm install
npm run dev
```

Then open the local URL shown in the terminal.

The recommendation form and assistant call the backend at `http://localhost:8000` by default. Start the backend as described in [its README](../backend/README.md). Set `VITE_API_URL` to a different API origin if needed. Chat also needs a `GROQ_API_KEY` on the backend.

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

- Product cards show results returned by the recommendation API.
- The assistant can search for new recommendations through chat, even without using the form first.

## Accessibility

The site respects `prefers-reduced-motion`.
