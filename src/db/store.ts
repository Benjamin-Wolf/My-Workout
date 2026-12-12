import { dbPromise } from './db'
import { SEED_EXERCISES, slug } from './seed'
import type { Exercise, SetEntry, Session } from './types'

/** Insert any built-in exercises that are missing. Safe to call on every launch. */
export async function ensureSeeded() {
  const db = await dbPromise
  const tx = db.transaction('exercises', 'readwrite')
  for (const ex of SEED_EXERCISES) {
    if (!(await tx.store.get(ex.id))) await tx.store.put(ex)
  }
  await tx.done
}

export async function listExercises(): Promise<Exercise[]> {
  const all = await (await dbPromise).getAll('exercises')
  return all.sort((a, b) => a.name.localeCompare(b.name))
}

export async function addExercise(name: string, muscleGroup: string): Promise<Exercise> {
  const ex: Exercise = { id: `custom-${slug(name)}-${Date.now()}`, name, muscleGroup, builtIn: false }
  await (await dbPromise).put('exercises', ex)
  return ex
}

export async function deleteExercise(id: string) {
  await (await dbPromise).delete('exercises', id)
}

export async function saveSession(session: Session) {
  await (await dbPromise).put('sessions', session)
}

export async function deleteSession(id: string) {
  await (await dbPromise).delete('sessions', id)
}

/** Newest first. */
export async function listSessions(): Promise<Session[]> {
  const all = await (await dbPromise).getAllFromIndex('sessions', 'byStart')
  return all.reverse()
}

/** Sets from the most recent saved session that included this exercise. */
export async function lastSetsFor(exerciseId: string): Promise<SetEntry[]> {
  const sessions = await listSessions()
  for (const s of sessions) {
    const sets = s.sets.filter((x) => x.exerciseId === exerciseId)
    if (sets.length) return sets
  }
  return []
}
