export type Unit = 'lb' | 'kg'

export interface Exercise {
  id: string
  name: string
  muscleGroup: string
  builtIn: boolean
  /** 'time' = held/timed exercise (plank): a set's `reps` field holds seconds. Absent = normal reps. */
  kind?: 'time'
}

/** One logged set. Weight is always stored in kg; convert for display. */
export interface SetEntry {
  exerciseId: string
  weightKg: number
  reps: number // seconds when the exercise is timed
}

export interface Session {
  id: string
  startedAt: number // epoch ms
  endedAt?: number
  templateId?: string
  /** Set when the workout was a day of a plan: the plan's id and the day's index in `Plan.days`. */
  planId?: string
  planDay?: number
  sets: SetEntry[]
}

/** One workout in a plan's weekly rotation. */
export interface PlanDay {
  name: string
  /** Suggested day of the week, 0 = Monday ... 6 = Sunday. The order is flexible. */
  weekday: number
  exercises: TemplateExercise[]
}

/** A multi-week program: the same weekly rotation repeated for `weeks` weeks. */
export interface Plan {
  id: string
  createdAt: number
  /** Local midnight of the Monday that begins week 1. */
  weekOneStart: number
  weeks: number
  days: PlanDay[]
  /** Answers from the plan builder, kept for display. Focus is 'full' or the chosen muscle groups. */
  focus: 'full' | string[]
  equipment: 'gym' | 'home' | 'free'
  /**
   * true: suggestions in plan workouts use all logged history.
   * false: they only use sessions from this plan, so each lift's first weight is picked on the day.
   */
  useHistory: boolean
  endedAt?: number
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
