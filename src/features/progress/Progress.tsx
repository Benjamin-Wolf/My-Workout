import { useEffect, useMemo, useState } from 'react'
import { ChartIcon } from '../../components/Icons'
import ExercisePicker from '../../components/ExercisePicker'
import LineChart from '../../components/LineChart'
import { listExercises, listSessions } from '../../db/store'
import type { Exercise, Session } from '../../db/types'
import { loggedExerciseIds, progressFor } from '../../lib/progress'
import { toDisplay } from '../../units'
import { useUnit } from '../../useUnit'

const SELECTED_KEY = 'progress-exercise'

export default function Progress() {
  const { unit } = useUnit()
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [sessions, setSessions] = useState<Session[] | null>(null)
  const [selected, setSelected] = useState(() => localStorage.getItem(SELECTED_KEY) ?? '')
  const [picking, setPicking] = useState(false)

  useEffect(() => {
    listExercises().then(setExercises)
    listSessions().then(setSessions)
  }, [])

  const logged = useMemo(() => loggedExerciseIds(sessions ?? []), [sessions])
  const loggedExercises = useMemo(() => exercises.filter((e) => logged.has(e.id)), [exercises, logged])
  const exercise = loggedExercises.find((e) => e.id === selected) ?? loggedExercises[0]

  const points = useMemo(
    () => (exercise ? progressFor(sessions ?? [], exercise.id) : []),
    [sessions, exercise],
  )
  const times = useMemo(() => points.map((p) => p.t), [points])
  const weights = useMemo(() => points.map((p) => toDisplay(p.topWeightKg, unit)), [points, unit])
  const reps = useMemo(() => points.map((p) => p.bestReps), [points])

  if (!sessions) return null

  if (!loggedExercises.length) {
    return (
      <>
        <h1>Progress</h1>
        <div className="empty">
          <ChartIcon />
          <strong>Nothing to chart yet</strong>
          <p>Finish a workout and your exercises will show up here.</p>
        </div>
      </>
    )
  }

  const latest = points[points.length - 1]
  const first = points[0]
  const best = Math.max(...weights)
  const delta = weights[weights.length - 1] - weights[0]

  return (
    <>
      <h1>Progress</h1>
      <button className="card row pick" onClick={() => setPicking(true)}>
        <span className="card-title">{exercise.name}</span>
        <span className="pill accent">Change</span>
      </button>

      <div className="stats">
        <div className="card">
          <div className="stat-label">Best</div>
          <strong>
            {best}
            <small>{unit}</small>
          </strong>
        </div>
        <div className="card">
          <div className="stat-label">Latest</div>
          <strong>
            {toDisplay(latest.topWeightKg, unit)}
            <small>
              {unit} × {latest.topSetReps}
            </small>
          </strong>
        </div>
        <div className="card">
          <div className="stat-label">Change</div>
          <strong className={points.length >= 2 && delta > 0 ? 'up' : ''}>
            {points.length < 2 ? '–' : `${delta > 0 ? '+' : ''}${Math.round(delta * 10) / 10}`}
            {points.length >= 2 && <small>{unit}</small>}
          </strong>
        </div>
      </div>

      <h2>Top set weight ({unit})</h2>
      <div className="card chart-card">
        <LineChart times={times} values={weights} label={`Weight (${unit})`} />
      </div>
      <h2>Best reps in a set</h2>
      <div className="card chart-card">
        <LineChart times={times} values={reps} label="Reps" />
      </div>
      {points.length < 2 && (
        <p className="muted" style={{ fontSize: 'var(--fs-sm)', marginTop: 'var(--s-3)' }}>
          One session so far (
          {new Date(first.t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}). Log this exercise
          again to see a trend.
        </p>
      )}

      {picking && (
        <ExercisePicker
          title="Exercise"
          exercises={loggedExercises}
          onClose={() => setPicking(false)}
          onPick={(e) => {
            setSelected(e.id)
            localStorage.setItem(SELECTED_KEY, e.id)
            setPicking(false)
          }}
        />
      )}
    </>
  )
}
