import type { Exercise } from './types'

const groups: Record<string, string[]> = {
  Chest: ['Barbell Bench Press', 'Incline Barbell Bench Press', 'Dumbbell Bench Press', 'Incline Dumbbell Press', 'Chest Fly', 'Push-Up', 'Cable Crossover'],
  Back: ['Deadlift', 'Barbell Row', 'Dumbbell Row', 'Pull-Up', 'Chin-Up', 'Lat Pulldown', 'Seated Cable Row'],
  Shoulders: ['Overhead Press', 'Dumbbell Shoulder Press', 'Lateral Raise', 'Rear Delt Fly', 'Face Pull', 'Shrug'],
  Arms: [
    'Barbell Curl', 'Dumbbell Curl', 'Hammer Curl', 'Triceps Pushdown', 'Skull Crusher', 'Overhead Triceps Extension', 'Dip',
    'Incline Dumbbell Curl', 'Cable Curl', 'Preacher Curl', 'Concentration Curl', 'Close-Grip Bench Press', 'Triceps Kickback',
  ],
  Legs: ['Back Squat', 'Front Squat', 'Leg Press', 'Romanian Deadlift', 'Lunge', 'Bulgarian Split Squat', 'Leg Extension', 'Leg Curl', 'Calf Raise', 'Hip Thrust'],
  Kettlebell: ['Kettlebell Swing', 'Goblet Squat', 'Kettlebell Clean', 'Kettlebell Snatch', 'Kettlebell Press', 'Turkish Get-Up', 'Kettlebell Row', 'Kettlebell Deadlift', 'Kettlebell Windmill', 'Kettlebell Halo', 'Farmer Carry'],
  Core: ['Plank', 'Hanging Leg Raise', 'Cable Crunch', 'Ab Wheel Rollout'],
}

/** Built-in exercises measured in seconds rather than reps. */
const TIMED = new Set(['Plank', 'Farmer Carry'])

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export const SEED_EXERCISES: Exercise[] = Object.entries(groups).flatMap(([muscleGroup, names]) =>
  names.map((name) => ({
    id: `builtin-${slug(name)}`,
    name,
    muscleGroup,
    builtIn: true,
    ...(TIMED.has(name) ? { kind: 'time' as const } : {}),
  })),
)
