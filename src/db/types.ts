export type Unit = 'lb' | 'kg'

export interface Exercise {
  id: string
  name: string
  muscleGroup: string
  builtIn: boolean
}

/** One logged set. Weight is always stored in kg; convert for display. */
export interface SetEntry {
  exerciseId: string
  weightKg: number
  reps: number
}

export interface Session {
  id: string
  startedAt: number // epoch ms
  endedAt?: number
  templateId?: string
  sets: SetEntry[]
}

export interface TemplateExercise {
  exerciseId: string
  targetSets: number
  targetReps: number
}

export interface WorkoutTemplate {
  id: string
  name: string
  builtIn: boolean
  exercises: TemplateExercise[]
}

export interface Settings {
  unit: Unit
}
