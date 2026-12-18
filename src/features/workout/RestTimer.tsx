import { useEffect, useRef, useState, type ReactNode } from 'react'
import { REST_STEP_SECONDS, formatClock, getRestSeconds, remainingSeconds } from '../../lib/rest'
import { playAlert } from '../../lib/restAlert'
import './restTimer.css'

interface Props {
  /** Small uppercase context line, e.g. "Push Day - 2 of 5". */
  caption: string
  /** Current exercise (or screen) name. */
  title: ReactNode
  endsAt: number | null
  onAdjust: (deltaSeconds: number) => void
  onDismiss: () => void
}

/**
 * Sticky live-tracker header: context + exercise name on the left, rest clock on the right,
 * and a fixed-height control row underneath. Every element is always rendered (idle state is
 * just dimmed/disabled) so starting or stopping the timer never shifts the page layout.
 */
export default function RestTimer({ caption, title, endsAt, onAdjust, onDismiss }: Props) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [])
  const idle = endsAt === null
  const left = idle ? 0 : remainingSeconds(endsAt, now)
  const done = !idle && left === 0
  // Alert once when the countdown reaches zero (not when returning to a timer that already ended).
  const wasDone = useRef(done)
  useEffect(() => {
    if (done && !wasDone.current) playAlert()
    wasDone.current = done
  }, [done])
  const pct = idle ? 0 : Math.min(100, Math.max(0, (1 - left / getRestSeconds()) * 100))

  return (
    <header className={`wk-head${idle ? ' is-idle' : ''}${done ? ' is-done' : ''}`}>
      <div className="wk-head-row">
        <div className="wk-head-l">
          <div className="cap">{caption}</div>
          <h1>{title}</h1>
        </div>
        <div className="rest" role="timer" aria-live="off">
          <span className="cap">
            <i />
            {done ? 'Rest over' : 'Rest'}
          </span>
          <div className="rest-clock num">{idle ? '0:00' : formatClock(left)}</div>
        </div>
      </div>
      <div className="rest-ctl">
        <span className="rest-hint">{idle ? 'Starts after a set' : done ? 'Go again' : 'Resting'}</span>
        <button disabled={idle} onClick={() => onAdjust(-REST_STEP_SECONDS)} aria-label={`Subtract ${REST_STEP_SECONDS} seconds`}>
          −{REST_STEP_SECONDS}s
        </button>
        <button disabled={idle} onClick={() => onAdjust(REST_STEP_SECONDS)} aria-label={`Add ${REST_STEP_SECONDS} seconds`}>
          +{REST_STEP_SECONDS}s
        </button>
        <button disabled={idle} onClick={onDismiss} aria-label="Dismiss rest timer">
          Skip
        </button>
      </div>
      <div className="rest-bar" aria-hidden="true">
        <b style={{ width: `${pct}%` }} />
      </div>
    </header>
  )
}
