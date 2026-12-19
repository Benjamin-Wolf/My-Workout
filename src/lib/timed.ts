import type { Exercise, Session } from '../db/types'

export const isTimed = (exercises: Exercise[], id: string) => exercises.find((e) => e.id === id)?.kind === 'time'

/** The distinct added weights (kg, ascending) used for a timed exercise, plus the weight of its most recent set. */
export function holdVariants(sessions: Session[], exerciseId: string): { kgs: number[]; latestKg: number } {
  const seen = new Set<number>()
  let latestKg = 0
  let latestT = -1
  for (const s of sessions) {
    for (const x of s.sets) {
      if (x.exerciseId !== exerciseId) continue
      seen.add(Math.round(x.weightKg * 100) / 100)
      if (s.startedAt >= latestT) {
        latestT = s.startedAt
        latestKg = x.weightKg
      }
    }
  }
  return { kgs: [...seen].sort((a, b) => a - b), latestKg }
}

/** Seconds as "45s", or "1:30" once past a minute. */
export const fmtSecs = (s: number) => (s >= 120 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s}s`)

/** A set's work: "135 lb × 8" for reps, "45s" (or "+10 lb · 45s") for holds. `weight` is already in display units. */
export function fmtSet(weight: number, unit: string, reps: number, timed: boolean): string {
  if (!timed) return `${weight} ${unit} × ${reps}`
  return weight > 0 ? `+${weight} ${unit} · ${fmtSecs(reps)}` : fmtSecs(reps)
}
