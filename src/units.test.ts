import { describe, expect, it } from 'vitest'
import { toDisplay, toKg } from './units'

describe('units', () => {
  it('converts lb to kg and back', () => {
    expect(toDisplay(toKg(135, 'lb'), 'lb')).toBe(135)
    expect(toKg(100, 'kg')).toBe(100)
  })
  it('rounds display to 0.1', () => {
    expect(toDisplay(100, 'lb')).toBe(220.5)
  })
})
