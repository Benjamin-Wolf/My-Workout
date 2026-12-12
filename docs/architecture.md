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

## Suggestion rule (src/lib/suggest.ts, tested)
Based on the most recent session containing the exercise. "Work sets" are the sets at that session's heaviest weight (warm-ups and lighter back-off sets are ignored).
- Template exercise with a target (targetReps): all work sets reached the target, so add one increment and aim for the target. Otherwise repeat the weight and aim for the target.
- No target (ad-hoc exercise): double progression over 8-12 reps. All work sets hit 12, so add one increment and reset to 8. Otherwise repeat the weight and aim for the weakest set + 1 rep (max 12).
- Bodyweight (0 weight): no load change; aim for weakest set + 1 rep.
- Increment: 5 lb or 2.5 kg, applied in the display unit (so 135 lb becomes 140 lb).
- No history: no suggestion. There is no deload rule yet (possible future work).
Suggestions appear per exercise in the Workout tab (the exercise list and the set-entry card, which is prefilled with the suggestion).

## Workouts (templates)
Built-in templates (Push, Pull, Legs, Upper, Lower, Full Body; `src/db/builtinTemplates.ts`) are inserted by `ensureSeeded` if missing and are read-only; "Copy and edit" makes a custom copy. Custom templates are created, edited and deleted from the Workout tab start screen. Starting one creates a draft whose `plan` is the template's exercises (targetSets/targetReps). The draft lives in localStorage (`draft-session`: startedAt, templateId, plan, sets); drafts from older versions without a plan are upgraded on load. No IndexedDB schema change (still v1).

## Progress
`src/lib/progress.ts`: one point per session per exercise. Weight chart = heaviest set of the session; reps chart = most reps in any single set. Charts use uPlot (`src/components/LineChart.tsx`).

## History editing
Individual sets in saved sessions can be edited or deleted; deleting the last set deletes the session.

## Open questions
- Home-screen icon: iOS needs a PNG apple-touch-icon (180x180); currently only an SVG favicon.
- Deload rule for stalled lifts.
