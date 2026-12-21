import { dbPromise } from '../db/db'
import { parseBackup, serializeBackup } from './format'

export async function exportBackupText(unit: 'lb' | 'kg'): Promise<string> {
  const db = await dbPromise
  const [exercises, sessions, templates, plans] = await Promise.all([
    db.getAll('exercises'),
    db.getAll('sessions'),
    db.getAll('templates'),
    db.getAll('plans'),
  ])
  return serializeBackup({ unit, exercises, sessions, templates, plans })
}

/** Merge a backup into the database (same id overwrites). Returns counts. */
export async function importBackupText(text: string) {
  const backup = parseBackup(text)
  const db = await dbPromise
  const tx = db.transaction(['exercises', 'sessions', 'templates', 'plans'], 'readwrite')
  await Promise.all([
    ...backup.exercises.map((e) => tx.objectStore('exercises').put(e)),
    ...backup.sessions.map((s) => tx.objectStore('sessions').put(s)),
    ...backup.templates.map((t) => tx.objectStore('templates').put(t)),
    ...(backup.plans ?? []).map((p) => tx.objectStore('plans').put(p)),
    tx.done,
  ])
  return { sessions: backup.sessions.length, exercises: backup.exercises.length, templates: backup.templates.length }
}
