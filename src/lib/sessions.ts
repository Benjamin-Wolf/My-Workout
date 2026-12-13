import type { Session, SetEntry } from '../db/types'

/** Replace one set's weight/reps. Returns a new session. */
export function updateSet<T extends { sets: SetEntry[] }>(s: T, index: number, weightKg: number, reps: number): T {
  return { ...s, sets: s.sets.map((x, i) => (i === index ? { ...x, weightKg, reps } : x)) }
}

/** Remove one set. Returns a new session (possibly with no sets). */
export function removeSetAt(s: Session, index: number): Session {
  return { ...s, sets: s.sets.filter((_, i) => i !== index) }
}

/** Point one set at a different exercise. */
export function moveSet<T extends { sets: SetEntry[] }>(s: T, index: number, toId: string): T {
  return { ...s, sets: s.sets.map((x, i) => (i === index ? { ...x, exerciseId: toId } : x)) }
}

/** Point every set of one exercise at a different exercise (fixes "logged the wrong lift"). */
export function moveExercise<T extends { sets: SetEntry[] }>(s: T, fromId: string, toId: string): T {
  return { ...s, sets: s.sets.map((x) => (x.exerciseId === fromId ? { ...x, exerciseId: toId } : x)) }
}
