import { useEffect, useMemo, useState } from 'react'
import { ArrowDownIcon, ArrowUpIcon, ChartIcon } from '../../components/Icons'
import ExercisePicker from '../../components/ExercisePicker'
import LineChart from '../../components/LineChart'
import { listExercises, listSessions } from '../../db/store'
import type { Exercise, Session } from '../../db/types'
import { bestPoint, loggedExerciseIds, newRecord, progressFor } from '../../lib/progress'
import { inRange, percentChange, type RangeKey } from '../../lib/stats'
import HoldVariants from '../../components/HoldVariants'
import { fmtSecs, holdVariants } from '../../lib/timed'
import { toDisplay } from '../../units'
import { useUnit } from '../../useUnit'
import '../../components/micro.css'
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

  const timed = exercise?.kind === 'time'
  // Timed exercises: bodyweight and weighted holds are tracked separately.
  const variants = useMemo(() => (exercise && timed ? holdVariants(sessions ?? [], exercise.id) : { kgs: [], latestKg: 0 }), [sessions, exercise, timed])
  const [variant, setVariant] = useState<{ id: string; kg: number } | null>(null)
  const variantKg = variant && variant.id === exercise?.id ? variant.kg : variants.latestKg
  const allPoints = useMemo(
    () => (exercise ? progressFor(sessions ?? [], exercise.id, timed ? variantKg : undefined) : []),
    [sessions, exercise, timed, variantKg],
  )
  const points = useMemo(() => inRange(allPoints, range, now), [allPoints, range, now])
  const times = useMemo(() => points.map((p) => p.t), [points])
  // For timed exercises the main series is the longest hold in seconds instead of weight.
  const weights = useMemo(() => points.map((p) => (timed ? p.bestReps : toDisplay(p.topWeightKg, unit))), [points, unit, timed])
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
  const bestPt = timed ? allPoints.reduce((b, p) => (p.bestReps >= b.bestReps ? p : b), allPoints[0]) : (bestPoint(allPoints) ?? latest)
  const pr = newRecord(allPoints)
  const delta = points.length >= 2 ? weights[weights.length - 1] - weights[0] : null
  const pct = delta === null ? null : percentChange(weights[0], weights[weights.length - 1])
  const dir = delta === null || delta === 0 ? 'flat' : delta > 0 ? 'up' : 'down'
  const round1 = (n: number) => Math.round(n * 10) / 10
  const shortDate = (t: number) => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

  return (
    <div className="prog">
      <h1>Progress</h1>
      <button className="prog-ex" onClick={() => setPicking(true)} aria-label={`Exercise: ${exercise.name}. Change`}>
        <span className="grow">
          <span className="mc">Exercise</span>
          <span className="prog-ex-name">{exercise.name}</span>
        </span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M7 9l5-5 5 5M7 15l5 5 5-5" />
        </svg>
      </button>

      {timed && exercise && (
        <HoldVariants kgs={variants.kgs} value={variantKg} unit={unit} onChange={(kg) => setVariant({ id: exercise.id, kg })} />
      )}

      <div className="prog-seg" role="group" aria-label="Time range">
        <span className="seg-glide" aria-hidden="true" style={{ ['--i' as string]: RANGES.indexOf(range), ['--n' as string]: RANGES.length }} />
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

      <div className="prog-hero">
        <div>
          <span className="mc">Best</span>
          <b className="mn prog-big">
            {timed ? (
              fmtSecs(bestPt.bestReps)
            ) : (
              <>
                {toDisplay(bestPt.topWeightKg, unit)}
                <span className="mu">{unit}</span>
              </>
            )}
          </b>
          <span className="prog-sub">
            {timed ? '' : `× ${bestPt.topSetReps} · `}
            {shortDate(bestPt.t)}
          </span>
        </div>
        <div>
          <span className="mc">Latest</span>
          <b className="mn prog-mid">
            {timed ? (
              fmtSecs(latest.bestReps)
            ) : (
              <>
                {toDisplay(latest.topWeightKg, unit)}
                <span className="mu">{unit}</span>
              </>
            )}
          </b>
          <span className="prog-sub">
            {timed ? '' : `× ${latest.topSetReps} · `}
            {shortDate(latest.t)}
          </span>
        </div>
        <div className={`trend-${dir}`}>
          <span className="mc">Change</span>
          <b className="mn prog-mid">
            {delta === null ? (
              '–'
            ) : (
              <>
                {dir === 'up' && <ArrowUpIcon />}
                {dir === 'down' && <ArrowDownIcon />}
                {dir === 'flat' ? '0' : round1(Math.abs(delta))}
              </>
            )}
          </b>
          <span className="prog-sub">
            {pct === null
              ? delta === null
                ? 'need 2 sessions'
                : ''
              : `${pct > 0 ? '+' : ''}${round1(pct)}% · ${range === 'All' ? 'all' : range}`}
          </span>
        </div>
      </div>

      <div className="prog-chart">
        <div className="prog-chart-head">
          <span className="mc">{timed ? 'Longest hold · seconds' : `Top set weight · ${unit}`}</span>
          <span className="prog-chart-v mn">
            {points.length} {points.length === 1 ? 'session' : 'sessions'}
          </span>
        </div>
        <LineChart
          times={times}
          values={weights}
          label={timed ? 'Hold (seconds)' : `Weight (${unit})`}
          suffix={timed ? 's' : unit}
        />
      </div>
      {!timed && (
      <div className="prog-chart">
        <div className="prog-chart-head">
          <span className="mc">Best reps in a set</span>
          <span className="prog-chart-v mn">{reps[reps.length - 1]} reps</span>
        </div>
        <LineChart variant="bars" times={times} values={reps} label="Reps" suffix="reps" height={150} />
      </div>
      )}
      {points.length < 2 && (
        <p className="prog-note">
          One session so far ({shortDate(points[0].t)}). Log this exercise again to see a trend.
        </p>
      )}

      {pr && !timed && (
        <div className="prog-pr">
          <div className="prog-pr-badge">
            <b>PR</b>
            <span className="mc">{shortDate(pr.t)}</span>
          </div>
          <div className="prog-pr-body">
            <span className="mc">New personal record</span>
            <b className="mn">
              {toDisplay(pr.weightKg, unit)}
              <span className="mu">{unit}</span> × {pr.reps}
            </b>
            <p>
              {round1(toDisplay(pr.weightKg, unit) - toDisplay(pr.previousKg, unit))} {unit} over your previous best
            </p>
          </div>
        </div>
      )}

      {picking && (
        <ExercisePicker
          title="Exercises you've logged"
          exercises={loggedExercises}
          onClose={() => setPicking(false)}
          onPick={(e) => {
            setSelected(e.id)
            localStorage.setItem(SELECTED_KEY, e.id)
            setPicking(false)
          }}
        />
      )}
    </div>
  )
}
