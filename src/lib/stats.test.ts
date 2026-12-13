import { describe, expect, it } from 'vitest'
import { sessionsPerWeek, shareOfMax, formatCompact, formatMinutes, groupByMonth, inRange, percentChange, sessionMinutes, sessionVolumeKg, topSetOf } from './stats'

const mk = (startedAt: number, sets: [number, number][], endedAt?: number) => ({
  id: String(startedAt),
  startedAt,
  endedAt,
  sets: sets.map(([weightKg, reps]) => ({ exerciseId: 'x', weightKg, reps })),
})

describe('stats', () => {
  it('computes volume and top set', () => {
    const s = mk(1, [[100, 5], [100, 8], [60, 10]])
    expect(sessionVolumeKg(s)).toBe(1900)
    expect(topSetOf(s)).toEqual({ exerciseId: 'x', weightKg: 100, reps: 8 })
    expect(topSetOf(mk(1, []))).toBeNull()
  })
  it('computes minutes only for sane durations', () => {
    expect(sessionMinutes(mk(0, [], 52 * 60000))).toBe(52)
    expect(sessionMinutes(mk(0, []))).toBeNull()
    expect(sessionMinutes(mk(10, [], 5))).toBeNull()
  })
  it('groups by month in order', () => {
    const a = mk(new Date(2026, 5, 20).getTime(), [])
    const b = mk(new Date(2026, 5, 2).getTime(), [])
    const c = mk(new Date(2026, 4, 28).getTime(), [])
    expect(groupByMonth([a, b, c]).map((g) => g.sessions.length)).toEqual([2, 1])
  })
  it('formats', () => {
    expect(formatMinutes(52)).toBe('52 min')
    expect(formatMinutes(65)).toBe('1 h 05 min')
    expect(formatMinutes(120)).toBe('2 h')
    expect(formatCompact(950)).toBe('950')
    expect(formatCompact(1234)).toBe('1,234')
    expect(formatCompact(12450)).toBe('12.5k')
  })
  it('filters ranges and keeps newest', () => {
    const now = 100 * 86400000
    const items = [{ t: now - 80 * 86400000 }, { t: now - 10 * 86400000 }]
    expect(inRange(items, '1M', now)).toHaveLength(1)
    expect(inRange(items, 'All', now)).toHaveLength(2)
    expect(inRange([{ t: 0 }], '1M', now)).toHaveLength(1)
  })
  it('percent change', () => {
    expect(percentChange(100, 110)).toBeCloseTo(10)
    expect(percentChange(0, 5)).toBeNull()
  })
})

describe('shareOfMax / sessionsPerWeek', () => {
  it('scales to the largest value', () => {
    expect(shareOfMax([50, 100, 25])).toEqual([0.5, 1, 0.25])
    expect(shareOfMax([0, 0])).toEqual([0, 0])
    expect(shareOfMax([])).toEqual([])
  })
  it('averages sessions per week, flooring the span at one week', () => {
    const d = 86400000
    expect(sessionsPerWeek([])).toBe(0)
    expect(sessionsPerWeek([0, 1 * d, 2 * d])).toBe(3)
    expect(sessionsPerWeek([0, 14 * d])).toBe(1)
  })
})
