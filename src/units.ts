import type { Unit } from './db/types'

export const KG_PER_LB = 0.45359237

/** Convert a stored kg value to the display unit, rounded to 0.1. */
export const toDisplay = (kg: number, unit: Unit) =>
  Math.round((unit === 'lb' ? kg / KG_PER_LB : kg) * 10) / 10

/** Convert a value entered in the display unit to kg for storage. */
export const toKg = (value: number, unit: Unit) => (unit === 'lb' ? value * KG_PER_LB : value)
