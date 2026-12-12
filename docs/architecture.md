# Architecture

## Hosting and install
Static build deployed to GitHub Pages by `.github/workflows/deploy.yml` on push to `main`. Installed on iPhone via Safari Share, then Add to Home Screen. A service worker (vite-plugin-pwa) provides offline use.

## Data model (`src/db/types.ts`)
- `Exercise` — id, name, muscleGroup, builtIn
- `Session` — id, startedAt, endedAt, optional templateId, `sets: SetEntry[]`
- `SetEntry` — exerciseId, weightKg, reps
- `WorkoutTemplate` — id, name, builtIn, `exercises: {exerciseId, targetSets, targetReps}[]`
- `Settings` — unit (lb | kg)

Stored in IndexedDB (`src/db/db.ts`) with stores `exercises`, `sessions` (index `byStart`), `templates`.

## Suggestion rule (initial)
For an exercise, look at the last session: if every set reached the target reps, suggest the last weight plus the smallest increment (2.5 kg / 5 lb). Otherwise suggest repeating the weight. To be refined once there is data.

## Open questions
- Home-screen icon: iOS needs a PNG apple-touch-icon (180x180); currently only an SVG favicon.
- Seed list of built-in exercises and pre-built workouts.
