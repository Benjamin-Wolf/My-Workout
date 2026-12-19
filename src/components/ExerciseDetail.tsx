import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { listExercises, listSessions } from '../db/store'
import type { Session } from '../db/types'
import { bestPoint, progressFor } from '../lib/progress'
import { fmtSecs, fmtSet, holdVariants } from '../lib/timed'
import HoldVariants from './HoldVariants'
import { toDisplay } from '../units'
import { useUnit } from '../useUnit'
import LineChart from './LineChart'
import './exerciseDetail.css'

const fmtDate = (t: number, long = false) =>
  new Date(t).toLocaleDateString(undefined, long ? { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' } : { month: 'short', day: 'numeric' })

function Detail({ exerciseId, name, onClose }: { exerciseId: string; name: string; onClose: () => void }) {
  const { unit } = useUnit()
  const [sessions, setSessions] = useState<Session[] | null>(null)
  const [timed, setTimed] = useState(false)
  const [variantKg, setVariantKg] = useState<number | null>(null)
  useEffect(() => {
    listSessions().then(setSessions)
    listExercises().then((l) => setTimed(l.find((e) => e.id === exerciseId)?.kind === 'time'))
  }, [exerciseId])

  const stats = useMemo(() => {
    const mine = (sessions ?? []).filter((s) => s.sets.some((x) => x.exerciseId === exerciseId))
    const vkg = timed ? (variantKg ?? holdVariants(sessions ?? [], exerciseId).latestKg) : undefined
    const points = progressFor(sessions ?? [], exerciseId, vkg)
    const sets = mine.flatMap((s) => s.sets.filter((x) => x.exerciseId === exerciseId))
    return {
      mine, // newest first
      points,
      best: bestPoint(points),
      setCount: sets.length,
      repCount: sets.reduce((n, x) => n + x.reps, 0), // seconds for timed exercises
      bestSecs: Math.max(0, ...points.map((p) => p.bestReps)),
      volumeKg: sets.reduce((n, x) => n + x.weightKg * x.reps, 0),
    }
  }, [sessions, exerciseId, timed, variantKg])
  const variants = useMemo(() => (timed ? holdVariants(sessions ?? [], exerciseId) : { kgs: [], latestKg: 0 }), [sessions, exerciseId, timed])

  const times = stats.points.map((p) => p.t)
  const compact = (kg: number) => Math.round(toDisplay(kg, unit)).toLocaleString('en-US')

  return (
    <div className="sheet xd-sheet" role="dialog" aria-label={`${name} history`} onClick={(e) => e.stopPropagation()}>
      <div className="sheet-head">
        <strong>{name}</strong>
        <button className="link" onClick={onClose}>
          Close
        </button>
      </div>
      <div className="xd-body">
        {sessions && !stats.mine.length && (
          <div className="empty">
            <strong>No history yet</strong>
            <p>Log {name} in a workout and its stats will appear here.</p>
          </div>
        )}
        {stats.best && (
          <>
            {timed && <HoldVariants kgs={variants.kgs} value={variantKg ?? variants.latestKg} unit={unit} onChange={setVariantKg} />}
            <div className="xd-grid">
              <div>
                <span className="mc">{timed ? 'Longest hold' : 'Best set'}</span>
                <b className="mn">
                  {timed ? (
                    fmtSecs(stats.bestSecs)
                  ) : (
                    <>
                      {toDisplay(stats.best.topWeightKg, unit)}
                      <span className="mu">{unit}</span> × {stats.best.topSetReps}
                    </>
                  )}
                </b>
                <span className="xd-sub">{fmtDate(stats.best.t)}</span>
              </div>
              <div>
                <span className="mc">Sessions</span>
                <b className="mn">{stats.mine.length}</b>
                <span className="xd-sub">last {fmtDate(stats.mine[0].startedAt)}</span>
              </div>
              <div>
                <span className="mc">Total sets</span>
                <b className="mn">{stats.setCount}</b>
                <span className="xd-sub">{timed ? `${fmtSecs(stats.repCount)} held` : `${stats.repCount} reps`}</span>
              </div>
              <div>
                <span className="mc">{timed ? 'Total time' : 'Total lifted'}</span>
                <b className="mn">
                  {timed ? (
                    fmtSecs(stats.repCount)
                  ) : (
                    <>
                      {compact(stats.volumeKg)}
                      <span className="mu">{unit}</span>
                    </>
                  )}
                </b>
                <span className="xd-sub">{timed ? 'all sessions' : 'weight × reps'}</span>
              </div>
            </div>
            <div className="xd-chart">
              <span className="mc">{timed ? 'Longest hold · seconds' : `Top set weight · ${unit}`}</span>
              <LineChart
                times={times}
                values={stats.points.map((p) => (timed ? p.bestReps : toDisplay(p.topWeightKg, unit)))}
                label={timed ? 'Hold (seconds)' : `Weight (${unit})`}
                suffix={timed ? 's' : unit}
                height={170}
              />
            </div>
            {!timed && (
              <div className="xd-chart">
                <span className="mc">Best reps in a set</span>
                <LineChart variant="bars" times={times} values={stats.points.map((p) => p.bestReps)} label="Reps" suffix="reps" height={130} />
              </div>
            )}
            <h2 className="xd-h">All sessions</h2>
            {stats.mine.map((s) => {
              const sets = s.sets.filter((x) => x.exerciseId === exerciseId)
              return (
                <div key={s.id} className="xd-sess">
                  <span className="mc">{fmtDate(s.startedAt, true)}</span>
                  <div className="xd-sets">
                    {sets.map((x, i) => (
                      <span key={i} className="mn">
                        {timed ? fmtSet(toDisplay(x.weightKg, unit), unit, x.reps, true) : `${toDisplay(x.weightKg, unit)} × ${x.reps}`}
                      </span>
                    ))}
                  </div>
                </div>
              )
            })}
          </>
        )}
      </div>
    </div>
  )
}

/** The exercise name as a tappable link that opens its full history and stats. */
export default function ExerciseLink({ exerciseId, name, className }: { exerciseId: string; name: string; className?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        className={`xd-link${className ? ` ${className}` : ''}`}
        onClick={(e) => {
          e.stopPropagation()
          setOpen(true)
        }}
        aria-label={`${name} history and stats`}
      >
        {name}
      </button>
      {open && createPortal(<Detail exerciseId={exerciseId} name={name} onClose={() => setOpen(false)} />, document.body)}
    </>
  )
}

