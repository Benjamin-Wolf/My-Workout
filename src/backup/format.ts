import type { Exercise, Plan, Session, WorkoutTemplate } from '../db/types'

export const BACKUP_VERSION = 1

export interface Backup {
  app: 'workout-tracker'
  version: number
  exportedAt: number
  unit?: 'lb' | 'kg'
  exercises: Exercise[]
  sessions: Session[]
  templates: WorkoutTemplate[]
  /** Added after v1 shipped; older backups have none. */
  plans?: Plan[]
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null

const isExercise = (x: unknown): x is Exercise =>
  isObj(x) && typeof x.id === 'string' && typeof x.name === 'string' && typeof x.muscleGroup === 'string'

const isSession = (x: unknown): x is Session =>
  isObj(x) &&
  typeof x.id === 'string' &&
  typeof x.startedAt === 'number' &&
  Array.isArray(x.sets) &&
  x.sets.every(
    (s) =>
      isObj(s) && typeof s.exerciseId === 'string' && typeof s.weightKg === 'number' && typeof s.reps === 'number',
  )

const isTemplate = (x: unknown): x is WorkoutTemplate =>
  isObj(x) && typeof x.id === 'string' && typeof x.name === 'string' && Array.isArray(x.exercises)

const isPlan = (x: unknown): x is Plan =>
  isObj(x) && typeof x.id === 'string' && typeof x.weekOneStart === 'number' && typeof x.weeks === 'number' && Array.isArray(x.days)

export function serializeBackup(data: Omit<Backup, 'app' | 'version' | 'exportedAt'>, now = Date.now()): string {
  const backup: Backup = { app: 'workout-tracker', version: BACKUP_VERSION, exportedAt: now, ...data }
  return JSON.stringify(backup, null, 2)
}

/** Parse and validate a backup file. Throws an Error with a user-readable message. */
export function parseBackup(text: string): Backup {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('That file is not valid JSON.')
  }
  if (!isObj(raw) || raw.app !== 'workout-tracker') throw new Error('That is not a Workout Tracker backup.')
  if (typeof raw.version !== 'number' || raw.version > BACKUP_VERSION)
    throw new Error('This backup was made by a newer version of the app.')
  const { exercises, sessions, templates, plans } = raw
  if (!Array.isArray(exercises) || !exercises.every(isExercise)) throw new Error('Backup has invalid exercises.')
  if (!Array.isArray(sessions) || !sessions.every(isSession)) throw new Error('Backup has invalid sessions.')
  if (!Array.isArray(templates) || !templates.every(isTemplate)) throw new Error('Backup has invalid workouts.')
  if (plans !== undefined && (!Array.isArray(plans) || !plans.every(isPlan))) throw new Error('Backup has invalid plans.')
  return {
    app: 'workout-tracker',
    version: raw.version,
    exportedAt: typeof raw.exportedAt === 'number' ? raw.exportedAt : 0,
    unit: raw.unit === 'kg' || raw.unit === 'lb' ? raw.unit : undefined,
    exercises,
    sessions,
    templates,
    plans: (plans as Plan[] | undefined) ?? [],
  }
}
