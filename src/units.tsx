import { createContext, useContext, useState, type ReactNode } from 'react'
import type { Unit } from './db/types'

const KG_PER_LB = 0.45359237

export const toDisplay = (kg: number, unit: Unit) =>
  Math.round((unit === 'lb' ? kg / KG_PER_LB : kg) * 10) / 10

export const toKg = (value: number, unit: Unit) => (unit === 'lb' ? value * KG_PER_LB : value)

interface Ctx {
  unit: Unit
  setUnit: (u: Unit) => void
}
const UnitContext = createContext<Ctx>({ unit: 'lb', setUnit: () => {} })

export function UnitProvider({ children }: { children: ReactNode }) {
  const [unit, setUnitState] = useState<Unit>(() =>
    localStorage.getItem('unit') === 'kg' ? 'kg' : 'lb',
  )
  const setUnit = (u: Unit) => {
    localStorage.setItem('unit', u)
    setUnitState(u)
  }
  return <UnitContext.Provider value={{ unit, setUnit }}>{children}</UnitContext.Provider>
}

export const useUnit = () => useContext(UnitContext)
