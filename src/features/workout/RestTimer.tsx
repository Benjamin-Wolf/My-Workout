import { useEffect, useState } from 'react'
import { REST_STEP_SECONDS, formatClock, remainingSeconds } from '../../lib/rest'
import './restTimer.css'

interface Props {
  endsAt: number | null
  onAdjust: (deltaSeconds: number) => void
  onDismiss: () => void
}

export default function RestTimer({ endsAt, onAdjust, onDismiss }: Props) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [])
  const left = endsAt === null ? 0 : remainingSeconds(endsAt, now)
  const idle = endsAt === null
  const done = !idle && left === 0
  if (idle)
    return (
      <div className="rest rest-idle" role="timer" aria-live="off">
        <span className="rest-label">Rest</span>
        <span className="rest-clock">Timer starts when you log a set</span>
      </div>
    )
  return (
    <div className={`rest${done ? ' rest-done' : ''}${idle ? ' rest-idle' : ''}`} role="timer" aria-live="off">
      <span className="rest-label">{done ? 'Rest over' : 'Rest'}</span>
      <span className="rest-clock">{formatClock(left)}</span>
      <span className="rest-actions">
        <button onClick={() => onAdjust(-REST_STEP_SECONDS)} aria-label={`Subtract ${REST_STEP_SECONDS} seconds`}>
          −{REST_STEP_SECONDS}s
        </button>
        <button onClick={() => onAdjust(REST_STEP_SECONDS)} aria-label={`Add ${REST_STEP_SECONDS} seconds`}>
          +{REST_STEP_SECONDS}s
        </button>
        <button onClick={onDismiss} aria-label="Dismiss rest timer">
          Skip
        </button>
      </span>
    </div>
  )
}
