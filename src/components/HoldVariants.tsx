import { toDisplay } from '../units'
import type { Unit } from '../db/types'
import './holdVariants.css'

/** Chips to pick which added weight a timed exercise's stats are shown for (bodyweight vs weighted holds are separate). */
export default function HoldVariants({ kgs, value, onChange, unit }: { kgs: number[]; value: number; onChange: (kg: number) => void; unit: Unit }) {
  if (kgs.length < 2) return null
  return (
    <div className="hv" role="group" aria-label="Added weight">
      {kgs.map((kg) => {
        const on = Math.abs(kg - value) < 0.01
        return (
          <button key={kg} className={on ? 'on' : ''} aria-pressed={on} onClick={() => onChange(kg)}>
            {kg > 0 ? `+${toDisplay(kg, unit)} ${unit}` : 'Bodyweight'}
          </button>
        )
      })}
    </div>
  )
}
