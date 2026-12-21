import { describe, expect, it } from 'vitest'
import { SEED_EXERCISES } from '../db/seed'
import { ALL_POOL_IDS, DAY_COUNTS, EQUIPMENT, GROUPS, buildWeek, groupOf, needOf, type Focus } from './planBuilder'

const ids = new Set(SEED_EXERCISES.map((e) => e.id))
const FOCUSES: Focus[] = ['full', ['Arms'], ['Legs'], ['Chest', 'Arms'], ['Chest', 'Back', 'Legs'], [...GROUPS], ['Core']]
const groupsOf = (d: { exercises: { exerciseId: string }[] }) => new Set(d.exercises.map((e) => groupOf(e.exerciseId)))

describe('buildWeek', () => {
  it('only uses exercises that exist', () => {
    for (const id of ALL_POOL_IDS) expect(ids.has(id), id).toBe(true)
  })

  for (const n of DAY_COUNTS)
    for (const focus of FOCUSES)
      for (const { id: eq } of EQUIPMENT)
        it(`${n} days, ${focus === 'full' ? 'full body' : focus.join('+')}, ${eq}`, () => {
          const week = buildWeek(n, focus, eq)
          expect(week).toHaveLength(n)
          expect(new Set(week.map((d) => d.weekday)).size).toBe(n)
          expect(new Set(week.map((d) => d.name)).size, 'day names are unique').toBe(n)
          for (const d of week) {
            expect(d.exercises.length, d.name).toBeGreaterThan(0)
            expect(d.exercises.length).toBeLessThanOrEqual(6)
            const exIds = d.exercises.map((e) => e.exerciseId)
            expect(new Set(exIds).size, `duplicate in ${d.name}`).toBe(exIds.length)
            expect(exIds.filter((id) => /deadlift/.test(id)).length, `two hinges in ${d.name}`).toBeLessThanOrEqual(1)
            for (const id of exIds) {
              const need = needOf(id)
              if (eq === 'free') expect(['F', 'K'], id).toContain(need)
              else expect(need, id).not.toBe('K')
              if (eq === 'home') expect(need, id).not.toBe('G')
            }
          }
          if (focus !== 'full') {
            // About half the week (rounded up) is focus days that train only the chosen groups.
            const focusDays = week.filter((d) => [...groupsOf(d)].every((g) => focus.includes(g!)))
            expect(focusDays.length).toBeGreaterThanOrEqual(Math.ceil(n / 2))
          }
        })

  it('arms focus, 6 days: 3 arms days alternating with back, legs and chest', () => {
    const week = buildWeek(6, ['Arms'], 'gym')
    expect(week.map((d) => d.name)).toEqual(['Arms A', 'Back', 'Arms B', 'Legs', 'Arms C', 'Chest'])
    // Arms days have biceps and triceps, and differ from each other.
    expect(week[0].exercises.map((e) => e.exerciseId)).not.toEqual(week[2].exercises.map((e) => e.exerciseId))
    expect(week[0].exercises.some((e) => /curl/.test(e.exerciseId))).toBe(true)
    expect(week[0].exercises.some((e) => /tricep|skull|close-grip/.test(e.exerciseId))).toBe(true)
    // Balance days get a bit of abs.
    expect(groupsOf(week[1])).toEqual(new Set(['Back', 'Core']))
  })

  it('full body is a balanced split, not full body every day', () => {
    expect(buildWeek(6, 'full', 'gym').map((d) => d.name)).toEqual(['Push A', 'Pull A', 'Legs A', 'Push B', 'Pull B', 'Legs B'])
    expect(buildWeek(3, 'full', 'gym').map((d) => d.name)).toEqual(['Push', 'Pull', 'Legs'])
    expect(buildWeek(4, 'full', 'gym').map((d) => d.name)).toEqual(['Upper A', 'Lower A', 'Upper B', 'Lower B'])
    for (const n of DAY_COUNTS) {
      const week = buildWeek(n, 'full', 'gym')
      const trained = new Set(week.flatMap((d) => [...groupsOf(d)]))
      expect(trained.size, `${n} days cover every group`).toBe(GROUPS.length)
      expect(week.some((d) => groupsOf(d).has('Core')), 'some abs').toBe(true)
      for (const d of week) expect(groupsOf(d).size, d.name).toBeLessThan(GROUPS.length)
    }
  })

  it('push days get triceps, pull days get biceps, and repeats rotate', () => {
    const [pushA, pullA, , pushB] = buildWeek(6, 'full', 'gym')
    expect(groupsOf(pushA)).toEqual(new Set(['Chest', 'Shoulders', 'Arms']))
    expect(pullA.exercises.some((e) => /curl/.test(e.exerciseId))).toBe(true)
    expect(pushA.exercises.map((e) => e.exerciseId)).not.toEqual(pushB.exercises.map((e) => e.exerciseId))
  })
})
