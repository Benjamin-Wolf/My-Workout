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
export function progressFor(sessions: Session[], exerciseId: string): ProgressPoint[] {
  const points: ProgressPoint[] = []
  for (const s of sessions) {
    const sets = s.sets.filter((x) => x.exerciseId === exerciseId)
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
