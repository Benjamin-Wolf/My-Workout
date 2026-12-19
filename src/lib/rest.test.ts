import { describe, expect, it } from 'vitest'
import { extendRest, formatClock, remainingSeconds } from './rest'

describe('rest timer helpers', () => {
  it('rounds remaining time up and never goes negative', () => {
    expect(remainingSeconds(10_000, 8_001)).toBe(2)
    expect(remainingSeconds(10_000, 10_000)).toBe(0)
    expect(remainingSeconds(10_000, 20_000)).toBe(0)
  })
  it('formats m:ss', () => {
    expect(formatClock(75)).toBe('1:15')
    expect(formatClock(9)).toBe('0:09')
    expect(formatClock(-3)).toBe('0:00')
  })
  it('adds time from now once the timer has already finished', () => {
    expect(extendRest(10_000, 20_000, 15)).toBe(35_000) // ended 10s ago, +15s -> 15s left
    expect(extendRest(40_000, 20_000, 15)).toBe(55_000) // still running: extends the end
  })
})
