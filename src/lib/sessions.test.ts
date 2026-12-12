import { describe, expect, it } from 'vitest'
import { removeSetAt, updateSet } from './sessions'

const s = { id: 'a', startedAt: 1, sets: [{ exerciseId: 'x', weightKg: 1, reps: 1 }, { exerciseId: 'x', weightKg: 2, reps: 2 }] }

describe('sessions', () => {
  it('updates a set immutably', () => {
    const n = updateSet(s, 1, 5, 6)
    expect(n.sets[1]).toEqual({ exerciseId: 'x', weightKg: 5, reps: 6 })
    expect(s.sets[1].weightKg).toBe(2)
  })
  it('removes a set', () => {
    expect(removeSetAt(s, 0).sets).toHaveLength(1)
  })
})
