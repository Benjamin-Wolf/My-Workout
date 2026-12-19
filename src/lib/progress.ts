import type { Session } from '../db/types'

export interface ProgressPoint {
  t: number // session start, epoch ms
  topWeightKg: number // heaviest set in the session
  bestReps: number // most reps in any single set
  topSetReps: number // reps of the heaviest set (most reps if tied)
}

/**
 * One point per session that included the exercise, oldest first.
 * Weight series = heaviest set; reps series = best single-set reps.
 */
export function progressFor(sessions: Session[], exerciseId: string, onlyWeightKg?: number): ProgressPoint[] {
  const points: ProgressPoint[] = []
  for (const s of sessions) {
    const sets = s.sets.filter(
      (x) => x.exerciseId === exerciseId && (onlyWeightKg === undefined || Math.abs(x.weightKg - onlyWeightKg) < 0.01),
    )
    if (!sets.length) continue
    let top = sets[0]
    let bestReps = 0
    for (const x of sets) {
      if (x.weightKg > top.weightKg || (x.weightKg === top.weightKg && x.reps > top.reps)) top = x
      bestReps = Math.max(bestReps, x.reps)
    }
    points.push({ t: s.startedAt, topWeightKg: top.weightKg, bestReps, topSetReps: top.reps })
  }
  return points.sort((a, b) => a.t - b.t)
}

/** Ids of exercises that have at least one logged set. */
export function loggedExerciseIds(sessions: Session[]): Set<string> {
  return new Set(sessions.flatMap((s) => s.sets.map((x) => x.exerciseId)))
}

export interface PersonalRecord {
  t: number
  weightKg: number
  reps: number
  /** The previous best weight (kg) that this record beat. */
  previousKg: number
}

/** The latest point when it set a new all-time top weight (strictly above every earlier one), else null. */
export function newRecord(points: ProgressPoint[]): PersonalRecord | null {
  if (points.length < 2) return null
  const last = points[points.length - 1]
  const previousKg = Math.max(...points.slice(0, -1).map((p) => p.topWeightKg))
  return last.topWeightKg > previousKg
    ? { t: last.t, weightKg: last.topWeightKg, reps: last.topSetReps, previousKg }
    : null
}

/** The point with the highest top weight (the most recent one on ties), or null when empty. */
export function bestPoint(points: ProgressPoint[]): ProgressPoint | null {
  let best: ProgressPoint | null = null
  for (const p of points) if (!best || p.topWeightKg >= best.topWeightKg) best = p
  return best
}

/**
 * True when `weightKg` beats everything logged before for this exercise (saved sessions plus sets
 * already in the current workout). Needs at least one earlier set, so a first-ever lift isn't a "record".
 */
export function isPersonalBest(
  sessions: Session[],
  currentSets: { exerciseId: string; weightKg: number; reps?: number }[],
  exerciseId: string,
  value: number,
  timed = false,
  weightKg = 0,
): boolean {
  // Timed exercises compare seconds (stored in `reps`) against holds at the same added weight; the rest compare weight.
  const pick = (x: { weightKg: number; reps?: number }) => (timed ? (x.reps ?? 0) : x.weightKg)
  const counts = (x: { exerciseId: string; weightKg: number }) =>
    x.exerciseId === exerciseId && (!timed || Math.abs(x.weightKg - weightKg) < 0.01)
  let best = -1
  for (const s of sessions) for (const x of s.sets) if (counts(x)) best = Math.max(best, pick(x))
  for (const x of currentSets) if (counts(x)) best = Math.max(best, pick(x))
  return best >= 0 && value > best + 1e-9
}
