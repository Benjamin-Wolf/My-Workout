import { describe, expect, it } from 'vitest'
import { buildWeek } from './planBuilder'
import type { Plan, Session } from '../db/types'
import { addDays, historyFor, mondayOf, planStatus, weekIndex, weekOneStartFor } from './plan'

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime()

const plan = (over: Partial<Plan> = {}): Plan => ({
  id: 'p1',
  createdAt: at(2026, 12, 14),
  weekOneStart: mondayOf(at(2026, 12, 14)),
  weeks: 4,
  days: buildWeek(4, ['Chest', 'Back', 'Legs', 'Arms'], 'gym'),
  focus: 'full',
  equipment: 'gym',
  useHistory: true,
  ...over,
})
const sess = (ts: number, planDay: number, planId = 'p1', exerciseId = 'x'): Session => ({
  id: `s${ts}`,
  startedAt: ts,
  planId,
  planDay,
  sets: [{ exerciseId, weightKg: 50, reps: 8 }],
})

describe('week math', () => {
  it('finds the Monday of a week', () => {
    expect(new Date(mondayOf(at(2026, 12, 20))).getDate()).toBe(14) // Sunday -> previous Monday
    expect(new Date(mondayOf(at(2026, 12, 14, 0))).getDate()).toBe(14)
  })
  it('starts week 1 this Monday early in the week, next Monday from Friday on', () => {
    expect(new Date(weekOneStartFor(at(2026, 12, 16))).getDate()).toBe(14) // Wednesday
    expect(new Date(weekOneStartFor(at(2026, 12, 20))).getDate()).toBe(21) // Sunday
  })
  it('counts days before week 1 as week 1', () => {
    const p = plan({ weekOneStart: mondayOf(at(2026, 12, 21)) })
    expect(weekIndex(p, at(2026, 12, 20))).toBe(0)
    expect(weekIndex(p, at(2026, 12, 28))).toBe(1)
  })
  it('adds days across a daylight-saving change', () => {
    const d = new Date(addDays(at(2026, 3, 2, 0), 14))
    expect([d.getDate(), d.getHours()]).toEqual([16, 0])
  })
})

describe('planStatus', () => {
  it('marks done days and picks the first undone day this week as next', () => {
    const p = plan()
    const s = planStatus(p, [sess(at(2026, 12, 21), 0), sess(at(2026, 12, 22), 2)], at(2026, 12, 23))
    expect(s.current).toBe(1)
    expect(s.weeks[1].done).toBe(2)
    expect(s.next?.index).toBe(1)
    expect(s.doneTotal).toBe(2)
    expect(s.total).toBe(16)
  })
  it('ignores other plans and repeats of the same day in a week', () => {
    const s = planStatus(plan(), [sess(at(2026, 12, 15), 0), sess(at(2026, 12, 16), 0), sess(at(2026, 12, 16), 1, 'other')], at(2026, 12, 16))
    expect(s.weeks[0].done).toBe(1)
  })
  it('has no next workout once the week is complete', () => {
    const s = planStatus(plan(), [0, 1, 2, 3].map((i) => sess(at(2026, 12, 15 + i), i)), at(2026, 12, 20))
    expect(s.next).toBeNull()
    expect(s.finished).toBe(false)
  })
  it('is finished after the last week', () => {
    const s = planStatus(plan(), [], at(2027, 1, 20))
    expect(s.finished).toBe(true)
    expect(s.current).toBe(4)
  })
})

describe('historyFor', () => {
  const all = [sess(at(2026, 12, 15), 0), sess(at(2026, 12, 1), 0, 'old')]
  it('uses all history when shared', () => expect(historyFor(plan(), all)).toHaveLength(2))
  it('uses only this plan when not shared', () => expect(historyFor(plan({ useHistory: false }), all).map((s) => s.planId)).toEqual(['p1']))
})