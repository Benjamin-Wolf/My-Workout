# Product

## Goal
Log workouts quickly at the gym and see progress per exercise over time.

## v1 features
1. Exercise library (built-in list + custom exercises)
2. Log sets: weight and reps per exercise in a session
3. History: browse and open previous sessions
4. Progress: per-exercise graphs of weight and reps over time
5. Pre-built workouts (e.g. Push/Pull/Legs) and a custom workout builder with save
6. Suggestions: rule-based progression (e.g. hit all target reps last time, so suggest a small weight increase)
7. Export / import JSON backup (Safari can evict site data)

## Non-goals
App Store release, accounts, cloud sync, AI-generated suggestions.

## Design
Sleek, dark, minimal. Bottom tab bar: Workout, History, Progress, Library.

## In-workout helpers
- **Rest timer:** a bar at the top of an active workout; starts at 90 s after each logged set, with -15s / +15s / Skip. Idle hint when not running, so layout never shifts (`src/features/workout/RestTimer.tsx`, `src/lib/rest.ts`).
- **Keep screen awake:** Screen Wake Lock while a workout is in progress (`src/lib/useWakeLock.ts`); best effort, ignored where unsupported.
- **Backup reminder:** the Workout start screen nags when there are workouts and no backup in 14+ days; the last export date is kept in localStorage `last-backup-at` (`src/backup/nudge.ts`).

## Editing logged sets
In-progress workout and History both let you edit weight/reps and change a set's exercise (History also moves a whole exercise block).
