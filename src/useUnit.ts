import { createContext, useContext } from 'react'
import type { Unit } from './db/types'

export interface UnitCtx {
  unit: Unit
  setUnit: (u: Unit) => void
}

export const UnitContext = createContext<UnitCtx>({ unit: 'lb', setUnit: () => {} })

export const useUnit = () => useContext(UnitContext)
