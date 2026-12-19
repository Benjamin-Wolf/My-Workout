import { describe, expect, it } from 'vitest'
import { isPersonalBest } from './progress'
import { suggest } from './suggest'
import { fmtSecs, isTimed } from './timed'

describe('timed exercises', () => {
  it('formats seconds', () => {
    expect(fmtSecs(45)).toBe('45s')
    expect(fmtSecs(119)).toBe('119s')
    expect(fmtSecs(125)).toBe('2:05')
  })
  it('finds timed exercises', () => {
    const ex = [{ id: 'p', name: 'Plank', muscleGroup: 'Core', builtIn: true, kind: 'time' as const }, { id: 'b', name: 'Bench', muscleGroup: 'Chest', builtIn: true }]
    expect(isTimed(ex, 'p')).toBe(true)
    expect(isTimed(ex, 'b')).toBe(false)
  })
  it('suggests holding 5 seconds longer, or the target if below it', () => {
    const last = [{ exerciseId: 'p', weightKg: 0, reps: 40 }, { exerciseId: 'p', weightKg: 0, reps: 45 }]
    expect(suggest(last, 'lb', undefined, true)?.reps).toBe(45)
    expect(suggest(last, 'lb', 60, true)?.reps).toBe(60)
  })
  it('counts a longer hold as a personal best', () => {
    const sess = [{ id: 'a', startedAt: 1, sets: [{ exerciseId: 'p', weightKg: 0, reps: 40 }] }]
    expect(isPersonalBest(sess, [], 'p', 50, true)).toBe(true)
    expect(isPersonalBest(sess, [], 'p', 40, true)).toBe(false)
    // a weighted hold is compared only with holds at the same weight
    expect(isPersonalBest(sess, [], 'p', 20, true, 5)).toBe(false)
  })
})

import { holdVariants } from './timed'
describe('holdVariants', () => {
  it('lists distinct added weights and the latest one', () => {
    const s = [
      { id: 'a', startedAt: 1, sets: [{ exerciseId: 'p', weightKg: 0, reps: 60 }] },
      { id: 'b', startedAt: 2, sets: [{ exerciseId: 'p', weightKg: 4.54, reps: 30 }, { exerciseId: 'p', weightKg: 0, reps: 50 }] },
    ]
    const v = holdVariants(s, 'p')
    expect(v.kgs).toEqual([0, 4.54])
    expect(v.latestKg).toBe(0)
  })
})
