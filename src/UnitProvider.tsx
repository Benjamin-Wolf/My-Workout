import { useState, type ReactNode } from 'react'
import type { Unit } from './db/types'
import { UnitContext } from './useUnit'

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
