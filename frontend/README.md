# GBT Management — Frontend

React interface for the GBT Management API.

## Stack

- React + TypeScript
- Vite (dev server and build)
- Tailwind CSS (styling)
- Fontsource (Jost and Inter fonts, served locally, no internet needed)
- ESLint (code checks)

## Visual identity

Brand colors and fonts live in one place: the `@theme` block in `src/index.css`.
Each color there becomes a Tailwind class (`--color-marinho` → `bg-marinho`, `text-marinho`...).
Logos are in `public/` (`logo-horizontal-claro.svg` for the sidebar, `favicon.svg` for the browser tab).

## Commands

Run from inside the `frontend/` folder:

| Command | What it does |
|---|---|
| `npm install` | Installs the dependencies listed in `package.json` |
| `npm run dev` | Starts the dev server at http://localhost:5173 (reloads on save) |
| `npm run build` | Type-checks and builds the production files into `dist/` |
| `npm run lint` | Checks the code with ESLint |

The backend API must be running for the pages that load data.
