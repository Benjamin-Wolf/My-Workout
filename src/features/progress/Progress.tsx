import { useEffect, useMemo, useState } from 'react'
import { ArrowDownIcon, ArrowUpIcon, ChartIcon, ChevronIcon } from '../../components/Icons'
import ExercisePicker from '../../components/ExercisePicker'
import LineChart from '../../components/LineChart'
import { listExercises, listSessions } from '../../db/store'
import type { Exercise, Session } from '../../db/types'
import { loggedExerciseIds, progressFor } from '../../lib/progress'
import { inRange, percentChange, type RangeKey } from '../../lib/stats'
import { toDisplay } from '../../units'
import { useUnit } from '../../useUnit'
import './progress.css'

const SELECTED_KEY = 'progress-exercise'
const RANGE_KEY = 'progress-range'
const RANGES: RangeKey[] = ['1M', '3M', '6M', 'All']

export default function Progress() {
  const { unit } = useUnit()
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [sessions, setSessions] = useState<Session[] | null>(null)
  const [selected, setSelected] = useState(() => localStorage.getItem(SELECTED_KEY) ?? '')
  const [now] = useState(() => Date.now())
  const [picking, setPicking] = useState(false)
  const [range, setRange] = useState<RangeKey>(() => (localStorage.getItem(RANGE_KEY) as RangeKey) || 'All')

  useEffect(() => {
    listExercises().then(setExercises)
    listSessions().then(setSessions)
  }, [])

  const logged = useMemo(() => loggedExerciseIds(sessions ?? []), [sessions])
  const loggedExercises = useMemo(() => exercises.filter((e) => logged.has(e.id)), [exercises, logged])
  const exercise = loggedExercises.find((e) => e.id === selected) ?? loggedExercises[0]

  const allPoints = useMemo(
    () => (exercise ? progressFor(sessions ?? [], exercise.id) : []),
    [sessions, exercise],
  )
  const points = useMemo(() => inRange(allPoints, range, now), [allPoints, range, now])
  const times = useMemo(() => points.map((p) => p.t), [points])
  const weights = useMemo(() => points.map((p) => toDisplay(p.topWeightKg, unit)), [points, unit])
  const reps = useMemo(() => points.map((p) => p.bestReps), [points])

  if (!sessions) return null

  if (!loggedExercises.length) {
    return (
      <>
        <h1>Progress</h1>
        <div className="prog-empty">
          <div className="ring">
            <ChartIcon />
          </div>
          <strong>Nothing to chart yet</strong>
          <p>Finish a workout and your lifts will show up here with a trend line.</p>
        </div>
      </>
    )
  }

  const latest = allPoints[allPoints.length - 1]
  const first = points[0]
  const best = Math.max(...allPoints.map((p) => toDisplay(p.topWeightKg, unit)))
  const delta = points.length >= 2 ? weights[weights.length - 1] - weights[0] : null
  const pct = delta === null ? null : percentChange(weights[0], weights[weights.length - 1])
  const dir = delta === null || delta === 0 ? 'flat' : delta > 0 ? 'up' : 'down'
  const round1 = (n: number) => Math.round(n * 10) / 10

  return (
    <>
      <h1>Progress</h1>
      <button className="prog-ex pick" onClick={() => setPicking(true)} aria-label={`Exercise: ${exercise.name}. Change`}>
        <span className="grow">
          <span className="prog-ex-label">Exercise</span>
          <span className="prog-ex-name">{exercise.name}</span>
        </span>
        <span className="prog-ex-go">
          <ChevronIcon />
        </span>
      </button>

      <div className="prog-seg" role="group" aria-label="Time range">
        {RANGES.map((r) => (
          <button
            key={r}
            className={r === range ? 'on' : ''}
            aria-pressed={r === range}
            onClick={() => {
              setRange(r)
              localStorage.setItem(RANGE_KEY, r)
            }}
          >
            {r}
          </button>
        ))}
      </div>

      <div className="prog-stats">
        <div className="prog-tile">
          <span className="prog-tile-label">Best</span>
          <strong>
            {best}
            <small>{unit}</small>
          </strong>
          <span className="prog-tile-sub">all time</span>
        </div>
        <div className="prog-tile">
          <span className="prog-tile-label">Latest</span>
          <strong>
            {toDisplay(latest.topWeightKg, unit)}
            <small>{unit}</small>
          </strong>
          <span className="prog-tile-sub">× {latest.topSetReps} reps</span>
        </div>
        <div className={`prog-tile trend-${dir}`}>
          <span className="prog-tile-label">Change</span>
          <strong>
            {delta === null ? (
              '–'
            ) : (
              <>
                {dir === 'up' && <ArrowUpIcon />}
                {dir === 'down' && <ArrowDownIcon />}
                {dir === 'flat' ? '0' : round1(Math.abs(delta))}
                <small>{unit}</small>
              </>
            )}
          </strong>
          <span className="prog-tile-sub">
            {pct === null ? (delta === null ? 'need 2 sessions' : '') : `${pct > 0 ? '+' : ''}${round1(pct)}% · ${range === 'All' ? 'overall' : range}`}
          </span>
        </div>
      </div>

      <div className="prog-chart">
        <div className="prog-chart-head">
          <h2>Top set weight ({unit})</h2>
          <span>{points.length} {points.length === 1 ? 'session' : 'sessions'}</span>
        </div>
        <LineChart times={times} values={weights} label={`Weight (${unit})`} suffix={unit} />
      </div>
      <div className="prog-chart">
        <div className="prog-chart-head">
          <h2>Best reps in a set</h2>
        </div>
        <LineChart times={times} values={reps} label="Reps" suffix="reps" height={180} />
      </div>
      {points.length < 2 && (
        <p className="prog-note">
          One session so far ({new Date(first.t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}). Log
          this exercise again to see a trend.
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
