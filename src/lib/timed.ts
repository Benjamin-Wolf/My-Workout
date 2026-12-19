import type { Exercise } from '../db/types'

export const isTimed = (exercises: Exercise[], id: string) => exercises.find((e) => e.id === id)?.kind === 'time'

/** Seconds as "45s", or "1:30" once past a minute. */
export const fmtSecs = (s: number) => (s >= 120 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s}s`)

/** A set's work: "135 lb × 8" for reps, "45s" (or "+10 lb · 45s") for holds. `weight` is already in display units. */
export function fmtSet(weight: number, unit: string, reps: number, timed: boolean): string {
  if (!timed) return `${weight} ${unit} × ${reps}`
  return weight > 0 ? `+${weight} ${unit} · ${fmtSecs(reps)}` : fmtSecs(reps)
}
