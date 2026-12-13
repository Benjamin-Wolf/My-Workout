import { describe, expect, it } from 'vitest'
import { ACCENTS, fillOf, mix } from './theme'

describe('theme presets', () => {
  it('has unique ids and valid hex colors', () => {
    expect(new Set(ACCENTS.map((a) => a.id)).size).toBe(ACCENTS.length)
    for (const a of ACCENTS) {
      for (const c of [a.accent, a.on, ...(a.stops ?? [])]) expect(c).toMatch(/^#[0-9a-f]{6}$/i)
    }
  })
  it('gradient presets have 2+ stops, others are solid', () => {
    for (const a of ACCENTS) {
      if (a.group === 'Gradient') expect(a.stops!.length).toBeGreaterThanOrEqual(2)
      else expect(a.stops).toBeUndefined()
    }
  })
  it('fillOf returns a solid color or a left-to-right gradient', () => {
    const solid = ACCENTS.find((a) => a.id === 'sage')!
    const grad = ACCENTS.find((a) => a.id === 'spectrum')!
    expect(fillOf(solid)).toBe(solid.accent)
    expect(fillOf(grad)).toBe('linear-gradient(90deg, #3b82ff, #9b5cff, #ff3b5c)')
  })
  it('mix blends toward the other color', () => {
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080')
    expect(mix('#ff0000', '#000000', 0)).toBe('#ff0000')
  })
})
