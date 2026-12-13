import { describe, expect, it } from 'vitest'
import { moveExercise, moveSet, removeSetAt, updateSet } from './sessions'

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
  it('moves one set or a whole exercise', () => {
    expect(moveSet(s, 1, 'y').sets.map((x) => x.exerciseId)).toEqual(['x', 'y'])
    expect(moveExercise(s, 'x', 'y').sets.every((x) => x.exerciseId === 'y')).toBe(true)
    expect(s.sets[0].exerciseId).toBe('x')
  })
})
