import { dbPromise } from './db'
import { BUILTIN_TEMPLATES } from './builtinTemplates'
import { SEED_EXERCISES, slug } from './seed'
import type { Exercise, Plan, SetEntry, Session, WorkoutTemplate } from './types'

/** Insert any built-in exercises that are missing. Safe to call on every launch. */
export async function ensureSeeded() {
  const db = await dbPromise
  const tx = db.transaction('exercises', 'readwrite')
  for (const ex of SEED_EXERCISES) {
    const have = await tx.store.get(ex.id)
    if (!have) await tx.store.put(ex)
    else if (have.builtIn && have.kind !== ex.kind) await tx.store.put({ ...have, kind: ex.kind })
  }
  await tx.done
  const ttx = db.transaction('templates', 'readwrite')
  for (const t of BUILTIN_TEMPLATES) {
    // Built-in workouts are never edited in place (users copy them), so keep them in sync with the app.
    await ttx.store.put(t)
  }
  await ttx.done
}

export async function listExercises(): Promise<Exercise[]> {
  const all = await (await dbPromise).getAll('exercises')
  return all.sort((a, b) => a.name.localeCompare(b.name))
}

export async function addExercise(name: string, muscleGroup: string, kind?: 'time'): Promise<Exercise> {
  const ex: Exercise = { id: `custom-${slug(name)}-${Date.now()}`, name, muscleGroup, builtIn: false, ...(kind ? { kind } : {}) }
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

export async function listTemplates(): Promise<WorkoutTemplate[]> {
  const all = await (await dbPromise).getAll('templates')
  return all.sort((a, b) => Number(b.builtIn) - Number(a.builtIn) || a.name.localeCompare(b.name))
}

export async function saveTemplate(t: WorkoutTemplate) {
  await (await dbPromise).put('templates', t)
}

export async function deleteTemplate(id: string) {
  await (await dbPromise).delete('templates', id)
}

/** The plan being followed (the newest one that hasn't been ended), if any. */
export async function getActivePlan(): Promise<Plan | null> {
  const all = await (await dbPromise).getAll('plans')
  return all.filter((p) => !p.endedAt).sort((a, b) => b.createdAt - a.createdAt)[0] ?? null
}

export async function savePlan(p: Plan) {
  await (await dbPromise).put('plans', p)
}

/** Start a new plan, ending whichever one was active. */
export async function startPlan(p: Plan) {
  const db = await dbPromise
  const tx = db.transaction('plans', 'readwrite')
  for (const old of await tx.store.getAll()) if (!old.endedAt) await tx.store.put({ ...old, endedAt: p.createdAt })
  await tx.store.put(p)
  await tx.done
}
