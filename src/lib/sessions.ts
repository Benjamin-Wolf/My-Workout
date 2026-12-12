import type { Session } from '../db/types'

/** Replace one set's weight/reps. Returns a new session. */
export function updateSet(s: Session, index: number, weightKg: number, reps: number): Session {
  return { ...s, sets: s.sets.map((x, i) => (i === index ? { ...x, weightKg, reps } : x)) }
}

/** Remove one set. Returns a new session (possibly with no sets). */
export function removeSetAt(s: Session, index: number): Session {
  return { ...s, sets: s.sets.filter((_, i) => i !== index) }
}
