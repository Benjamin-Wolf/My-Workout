import { openDB, type DBSchema } from 'idb'
import type { Exercise, Session, WorkoutTemplate } from './types'

interface WorkoutDB extends DBSchema {
  exercises: { key: string; value: Exercise }
  sessions: { key: string; value: Session; indexes: { byStart: number } }
  templates: { key: string; value: WorkoutTemplate }
}

export const dbPromise = openDB<WorkoutDB>('workout-tracker', 1, {
  upgrade(db) {
    db.createObjectStore('exercises', { keyPath: 'id' })
    db.createObjectStore('templates', { keyPath: 'id' })
    db.createObjectStore('sessions', { keyPath: 'id' }).createIndex('byStart', 'startedAt')
  },
})
