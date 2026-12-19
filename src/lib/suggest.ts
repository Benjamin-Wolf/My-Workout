import type { Session, SetEntry, Unit } from '../db/types'
import { toDisplay, toKg } from '../units'

/** Default rep range for double progression when no target reps are given. */
export const DEFAULT_REP_RANGE = { low: 8, high: 12 }

export interface Suggestion {
  weightKg: number
  reps: number
  /** True when the suggestion adds load (or a rep for bodyweight work) over last time. */
  progress: boolean
  /** Short human explanation, e.g. "Hit 12 reps on every set". */
  reason: string
}

/** Sets from the most recent session (sessions newest first) that included the exercise. */
export function lastSetsFrom(sessions: Session[], exerciseId: string): SetEntry[] {
  for (const s of sessions) {
    const sets = s.sets.filter((x) => x.exerciseId === exerciseId)
    if (sets.length) return sets
  }
  return []
}

/**
 * Rule-based progression (see docs/architecture.md).
 *
 * Work sets = the sets at the heaviest weight of the last session (warm-ups and
 * lighter back-off sets are ignored).
 *  - With a target (templates): if every work set reached targetReps, add one
 *    increment and aim for targetReps; otherwise repeat the weight, aim for targetReps.
 *  - Without a target: double progression over 8-12 reps. If every work set hit 12,
 *    add one increment and reset to 8; otherwise repeat the weight and aim for
 *    one more rep than the weakest work set (capped at 12).
 *  - Bodyweight (0 weight): no load change; aim for one more rep than the weakest set.
 * Increment is 5 lb or 2.5 kg, applied in the user's display unit.
 */
export function suggest(lastSets: SetEntry[], unit: Unit, targetReps?: number, timed = false): Suggestion | null {
  if (!lastSets.length) return null
  if (timed) {
    // Timed holds (plank): the shortest hold last time, plus 5 seconds; never below the target.
    const top = Math.max(...lastSets.map((s) => s.weightKg))
    const minSecs = Math.min(...lastSets.filter((s) => Math.abs(s.weightKg - top) < 0.01).map((s) => s.reps))
    const secs = targetReps && minSecs < targetReps ? targetReps : minSecs + 5
    return { weightKg: top, reps: secs, progress: true, reason: `Last time ${minSecs}s: hold 5s longer` }
  }
  const top = Math.max(...lastSets.map((s) => s.weightKg))
  const work = lastSets.filter((s) => Math.abs(s.weightKg - top) < 0.01)
  const minReps = Math.min(...work.map((s) => s.reps))
  const { low, high } = targetReps ? { low: targetReps, high: targetReps } : DEFAULT_REP_RANGE

  if (top <= 0) {
    return { weightKg: 0, reps: minReps + 1, progress: true, reason: `Bodyweight: beat ${minReps} reps` }
  }

  if (minReps >= high) {
    const inc = unit === 'lb' ? 5 : 2.5
    const next = toKg(toDisplay(top, unit) + inc, unit)
    return {
      weightKg: next,
      reps: low,
      progress: true,
      reason: `Hit ${high}+ reps on all ${work.length} set${work.length > 1 ? 's' : ''}: add weight`,
    }
  }

  return {
    weightKg: top,
    reps: targetReps ? targetReps : Math.min(high, minReps + 1),
    progress: false,
    reason: `Lowest set was ${minReps} reps: repeat weight`,
  }
}
