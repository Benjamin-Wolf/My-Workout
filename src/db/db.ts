import { openDB, type DBSchema } from 'idb'
import type { Exercise, Plan, Session, WorkoutTemplate } from './types'

interface WorkoutDB extends DBSchema {
  exercises: { key: string; value: Exercise }
  sessions: { key: string; value: Session; indexes: { byStart: number } }
  templates: { key: string; value: WorkoutTemplate }
  plans: { key: string; value: Plan }
}

export const dbPromise = openDB<WorkoutDB>('workout-tracker', 2, {
  upgrade(db, oldVersion) {
    if (oldVersion < 1) {
      db.createObjectStore('exercises', { keyPath: 'id' })
      db.createObjectStore('templates', { keyPath: 'id' })
      db.createObjectStore('sessions', { keyPath: 'id' }).createIndex('byStart', 'startedAt')
    }
    if (oldVersion < 2) db.createObjectStore('plans', { keyPath: 'id' })
  },
})
