import { slug } from './seed'
import type { WorkoutTemplate } from './types'

type Spec = [name: string, sets: number, reps: number]

const make = (name: string, spec: Spec[]): WorkoutTemplate => ({
  id: `builtin-${slug(name)}`,
  name,
  builtIn: true,
  exercises: spec.map(([ex, targetSets, targetReps]) => ({
    exerciseId: `builtin-${slug(ex)}`,
    targetSets,
    targetReps,
  })),
})

export const BUILTIN_TEMPLATES: WorkoutTemplate[] = [
  make('Push', [
    ['Barbell Bench Press', 4, 6],
    ['Overhead Press', 3, 8],
    ['Incline Dumbbell Press', 3, 10],
    ['Lateral Raise', 3, 12],
    ['Triceps Pushdown', 3, 12],
  ]),
  make('Pull', [
    ['Deadlift', 3, 5],
    ['Pull-Up', 3, 8],
    ['Barbell Row', 3, 8],
    ['Face Pull', 3, 15],
    ['Dumbbell Curl', 3, 12],
  ]),
  make('Legs', [
    ['Back Squat', 4, 6],
    ['Romanian Deadlift', 3, 8],
    ['Leg Press', 3, 10],
    ['Leg Curl', 3, 12],
    ['Calf Raise', 4, 12],
  ]),
  make('Upper', [
    ['Barbell Bench Press', 3, 8],
    ['Barbell Row', 3, 8],
    ['Overhead Press', 3, 10],
    ['Lat Pulldown', 3, 10],
    ['Dumbbell Curl', 2, 12],
    ['Triceps Pushdown', 2, 12],
  ]),
  make('Lower', [
    ['Back Squat', 3, 8],
    ['Romanian Deadlift', 3, 8],
    ['Lunge', 3, 10],
    ['Leg Curl', 3, 12],
    ['Calf Raise', 3, 12],
    ['Hanging Leg Raise', 3, 12],
  ]),
  make('Full Body', [
    ['Back Squat', 3, 8],
    ['Barbell Bench Press', 3, 8],
    ['Barbell Row', 3, 8],
    ['Overhead Press', 2, 10],
    ['Romanian Deadlift', 2, 10],
    ['Plank', 2, 30],
  ]),
  make('Kettlebell Full Body', [
    ['Kettlebell Swing', 5, 15],
    ['Goblet Squat', 4, 10],
    ['Kettlebell Press', 3, 8],
    ['Kettlebell Row', 3, 10],
    ['Turkish Get-Up', 2, 3],
  ]),
  make('Kettlebell Power', [
    ['Kettlebell Swing', 6, 20],
    ['Kettlebell Clean', 4, 6],
    ['Kettlebell Snatch', 4, 6],
    ['Kettlebell Press', 3, 6],
    ['Farmer Carry', 3, 40],
  ]),
  make('Kettlebell Strength', [
    ['Goblet Squat', 4, 8],
    ['Kettlebell Deadlift', 4, 8],
    ['Kettlebell Press', 4, 6],
    ['Kettlebell Row', 3, 8],
    ['Kettlebell Windmill', 2, 5],
    ['Kettlebell Halo', 2, 10],
  ]),
]
