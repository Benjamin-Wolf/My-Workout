import { dbPromise } from '../db/db'
import { parseBackup, serializeBackup } from './format'

export async function exportBackupText(unit: 'lb' | 'kg'): Promise<string> {
  const db = await dbPromise
  const [exercises, sessions, templates] = await Promise.all([
    db.getAll('exercises'),
    db.getAll('sessions'),
    db.getAll('templates'),
  ])
  return serializeBackup({ unit, exercises, sessions, templates })
}

/** Merge a backup into the database (same id overwrites). Returns counts. */
export async function importBackupText(text: string) {
  const backup = parseBackup(text)
  const db = await dbPromise
  const tx = db.transaction(['exercises', 'sessions', 'templates'], 'readwrite')
  await Promise.all([
    ...backup.exercises.map((e) => tx.objectStore('exercises').put(e)),
    ...backup.sessions.map((s) => tx.objectStore('sessions').put(s)),
    ...backup.templates.map((t) => tx.objectStore('templates').put(t)),
    tx.done,
  ])
  return { sessions: backup.sessions.length, exercises: backup.exercises.length, templates: backup.templates.length }
}
