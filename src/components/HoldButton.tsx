import { useEffect, useRef, useState, type ReactNode } from 'react'
import './holdButton.css'

interface Props {
  onConfirm: () => void
  children: ReactNode
  className?: string
  /** How long to hold, in ms. */
  holdMs?: number
  /** When false the button confirms on a plain tap (nothing to lose). */
  needsHold?: boolean
  label?: string
}

/** Destructive button that must be held down (a ring fills) before it fires: no accidental taps, no dialogs. */
export default function HoldButton({ onConfirm, children, className = '', holdMs = 900, needsHold = true, label }: Props) {
  const [holding, setHolding] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const fired = useRef(false)

  const stop = () => {
    window.clearTimeout(timer.current)
    setHolding(false)
  }
  const start = () => {
    fired.current = false
    setHolding(true)
    timer.current = window.setTimeout(() => {
      fired.current = true
      setHolding(false)
      onConfirm()
    }, holdMs)
  }
  useEffect(() => () => window.clearTimeout(timer.current), [])

  if (!needsHold) {
    return (
      <button type="button" className={`hold ${className}`} aria-label={label} onClick={onConfirm}>
        <span className="hold-label">{children}</span>
      </button>
    )
  }
  return (
    <button
      type="button"
      className={`hold needs${holding ? ' holding' : ''} ${className}`}
      style={{ ['--hold-ms' as string]: `${holdMs}ms` }}
      aria-label={label ? `${label} (press and hold)` : undefined}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
          e.preventDefault()
          start()
        }
      }}
      onKeyUp={stop}
      onBlur={stop}
    >
      <span className="hold-fill" aria-hidden="true" />
      <span className="hold-label">{holding ? 'Keep holding…' : children}</span>
    </button>
  )
}
