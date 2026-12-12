import { describe, expect, it } from 'vitest'
import type { Session, SetEntry } from '../db/types'
import { toDisplay, toKg } from '../units'
import { lastSetsFrom, suggest } from './suggest'

const sets = (...a: [number, number][]): SetEntry[] => a.map(([weightKg, reps]) => ({ exerciseId: 'x', weightKg, reps }))

describe('suggest', () => {
  it('returns null with no history', () => {
    expect(suggest([], 'lb')).toBeNull()
  })
  it('adds 5 lb when all work sets hit the target', () => {
    const w = toKg(135, 'lb')
    const s = suggest(sets([w, 8], [w, 9], [w, 8]), 'lb', 8)!
    expect(toDisplay(s.weightKg, 'lb')).toBe(140)
    expect(s.reps).toBe(8)
    expect(s.progress).toBe(true)
  })
  it('adds 2.5 kg in kg mode', () => {
    const s = suggest(sets([60, 5], [60, 5]), 'kg', 5)!
    expect(s.weightKg).toBe(62.5)
  })
  it('repeats weight when a set missed the target', () => {
    const s = suggest(sets([60, 8], [60, 6]), 'kg', 8)!
    expect(s).toMatchObject({ weightKg: 60, reps: 8, progress: false })
  })
  it('uses 8-12 double progression without a target', () => {
    expect(suggest(sets([50, 10], [50, 9]), 'kg')).toMatchObject({ weightKg: 50, reps: 10, progress: false })
    expect(suggest(sets([50, 12], [50, 12]), 'kg')).toMatchObject({ weightKg: 52.5, reps: 8, progress: true })
    expect(suggest(sets([50, 11], [50, 12]), 'kg')!.reps).toBe(12)
  })
  it('ignores warm-up and back-off sets', () => {
    const s = suggest(sets([20, 15], [60, 8], [60, 8], [40, 5]), 'kg', 8)!
    expect(s.weightKg).toBe(62.5)
  })
  it('bodyweight asks for one more rep', () => {
    expect(suggest(sets([0, 10], [0, 8]), 'lb')).toMatchObject({ weightKg: 0, reps: 9 })
  })
})

describe('lastSetsFrom', () => {
  it('finds the newest session containing the exercise', () => {
    const mk = (id: string, ex: string): Session => ({
      id,
      startedAt: 0,
      sets: [{ exerciseId: ex, weightKg: 1, reps: 1 }],
    })
    expect(lastSetsFrom([mk('n', 'b'), mk('o', 'a')], 'a')[0].exerciseId).toBe('a')
    expect(lastSetsFrom([], 'a')).toEqual([])
  })
})
