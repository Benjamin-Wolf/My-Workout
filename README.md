# Workout Tracker

A sleek, dark, mobile-first app for logging workouts and tracking progress over time. It's a PWA (progressive web app): it installs on your iPhone from Safari, works offline, and keeps all data on your device.

- **App:** https://benjamin-wolf.github.io/My-Workout/
- **Source:** https://github.com/Benjamin-Wolf/My-Workout

## Install on iPhone

No App Store, no computer, no developer account needed.

1. Open **https://benjamin-wolf.github.io/My-Workout/** in **Safari**. It must be Safari, because other iOS browsers can't install web apps to the home screen.
2. Tap the **Share** button (square with an up arrow) in the toolbar.
3. Scroll down and tap **Add to Home Screen**, then **Add**.
4. Open **Workouts** from your home screen. It runs full-screen like a regular app.

Updates install automatically in the background. If you don't see a new version, close the app completely and open it again (it may take two launches).

## Your data

Everything is stored on your phone only. Safari can clear a web app's storage if you don't open it for a long time, so back up now and then: **Library → Backup → Export backup**, then save the file to Files or iCloud. **Import backup** restores it, including on a new phone.

## Features

- Exercise library with search, plus custom exercises
- Log weight and reps per set; in-progress workouts survive closing the app
- Pre-built workouts (Push, Pull, Legs, Upper, Lower, Full Body) and a builder for your own
- Suggested weight and reps from your last session (double progression)
- History of past sessions, with set editing
- Progress charts per exercise: weight and reps over time
- lb / kg toggle
- JSON backup and restore

## Development

Requires Node 22+.

```bash
npm install
npm run dev      # local dev server
npm test         # unit tests (vitest)
npm run e2e      # headless smoke test in Edge at an iPhone viewport
npm run build    # typecheck + production build
```

Pushing to `main` deploys to GitHub Pages via `.github/workflows/deploy.yml`. See `CLAUDE.md` and `docs/` for conventions and architecture.
