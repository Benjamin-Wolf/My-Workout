import { describe, expect, it } from 'vitest'
import type { Session } from '../db/types'
import { loggedExerciseIds, progressFor } from './progress'

const s = (t: number, sets: [string, number, number][]): Session => ({
  id: `s${t}`,
  startedAt: t,
  sets: sets.map(([exerciseId, weightKg, reps]) => ({ exerciseId, weightKg, reps })),
})

describe('progressFor', () => {
  const sessions = [
    s(300, [['a', 100, 5]]),
    s(100, [['a', 80, 10], ['a', 90, 6], ['a', 90, 8], ['b', 10, 12]]),
    s(200, [['b', 20, 10]]),
  ]
  it('returns oldest-first points with top weight and best reps', () => {
    expect(progressFor(sessions, 'a')).toEqual([
      { t: 100, topWeightKg: 90, bestReps: 10, topSetReps: 8 },
      { t: 300, topWeightKg: 100, bestReps: 5, topSetReps: 5 },
    ])
  })
  it('is empty for an exercise never logged', () => {
    expect(progressFor(sessions, 'zzz')).toEqual([])
  })
  it('lists logged exercise ids', () => {
    expect([...loggedExerciseIds(sessions)].sort()).toEqual(['a', 'b'])
  })
})
