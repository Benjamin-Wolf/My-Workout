# Workout Tracker

Personal iPhone workout tracker. A dark, mobile-first PWA installed via Safari "Add to Home Screen". Hosted on GitHub Pages, no backend, data on-device only.

## Commands
- `npm run dev` — local dev server
- `npm run build` — typecheck + production build to `dist/`
- `npm run lint` — oxlint
- `npm run preview` — serve the production build

## Stack
React 19 + TypeScript + Vite, `vite-plugin-pwa` (offline), `idb` (IndexedDB), `uplot` (charts).

## Conventions
- Weights are stored in **kg** and converted for display (lb default, kg toggle).
- All persistence goes through `src/db/`; components never touch IndexedDB directly.
- Mobile-first: large tap targets, respect safe-area insets, dark theme only. Design tokens are CSS variables in `src/index.css` (see `docs/design.md`).
- Vite `base` is `./` so the build works under any GitHub repo name.
- Keep features in `src/features/<name>/`.

## Docs
- `docs/product.md` — scope, features, non-goals
- `docs/architecture.md` — data model, storage, suggestion rules
- `docs/design.md` — design system (tokens, principles)
