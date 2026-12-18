import { describe, expect, it } from 'vitest'
import type { Session } from '../db/types'
import { loggedExerciseIds, progressFor, bestPoint, newRecord, isPersonalBest } from './progress'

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

describe('newRecord / bestPoint', () => {
  const p = (t: number, topWeightKg: number, topSetReps = 5) => ({ t, topWeightKg, bestReps: topSetReps, topSetReps })
  it('flags a latest point strictly above all earlier ones', () => {
    expect(newRecord([p(1, 100), p(2, 90), p(3, 105, 4)])).toEqual({ t: 3, weightKg: 105, reps: 4, previousKg: 100 })
  })
  it('is null for ties, drops, and a single session', () => {
    expect(newRecord([p(1, 100), p(2, 100)])).toBeNull()
    expect(newRecord([p(1, 100), p(2, 95)])).toBeNull()
    expect(newRecord([p(1, 100)])).toBeNull()
  })
  it('picks the most recent of equal best points', () => {
    expect(bestPoint([p(1, 100), p(2, 100), p(3, 90)])?.t).toBe(2)
    expect(bestPoint([])).toBeNull()
  })
})

describe('isPersonalBest', () => {
  const sess = [{ id: 'a', startedAt: 1, sets: [{ exerciseId: 'x', weightKg: 100, reps: 5 }] }]
  it('needs a heavier weight than anything before', () => {
    expect(isPersonalBest(sess, [], 'x', 105)).toBe(true)
    expect(isPersonalBest(sess, [], 'x', 100)).toBe(false)
    expect(isPersonalBest(sess, [{ exerciseId: 'x', weightKg: 110 }], 'x', 105)).toBe(false)
  })
  it('is not a record the first time an exercise is logged', () => {
    expect(isPersonalBest(sess, [], 'y', 50)).toBe(false)
  })
})
