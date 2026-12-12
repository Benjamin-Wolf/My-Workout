import { describe, expect, it } from 'vitest'
import { parseBackup, serializeBackup } from './format'

const data = {
  unit: 'kg' as const,
  exercises: [{ id: 'e1', name: 'Squat', muscleGroup: 'Legs', builtIn: false }],
  sessions: [{ id: 's1', startedAt: 1, sets: [{ exerciseId: 'e1', weightKg: 100, reps: 5 }] }],
  templates: [{ id: 't1', name: 'Legs', builtIn: false, exercises: [] }],
}

describe('backup format', () => {
  it('round-trips', () => {
    const parsed = parseBackup(serializeBackup(data, 42))
    expect(parsed.exercises).toEqual(data.exercises)
    expect(parsed.sessions).toEqual(data.sessions)
    expect(parsed.templates).toEqual(data.templates)
    expect(parsed.unit).toBe('kg')
    expect(parsed.exportedAt).toBe(42)
  })
  it('rejects non-JSON, foreign JSON, and bad sessions', () => {
    expect(() => parseBackup('nope')).toThrow(/valid JSON/)
    expect(() => parseBackup('{"a":1}')).toThrow(/not a Workout Tracker/)
    const bad = JSON.parse(serializeBackup(data))
    bad.sessions[0].sets[0].reps = 'x'
    expect(() => parseBackup(JSON.stringify(bad))).toThrow(/invalid sessions/)
  })
  it('rejects newer versions', () => {
    const newer = JSON.parse(serializeBackup(data))
    newer.version = 99
    expect(() => parseBackup(JSON.stringify(newer))).toThrow(/newer version/)
  })
})
