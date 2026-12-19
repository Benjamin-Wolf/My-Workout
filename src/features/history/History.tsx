import { useEffect, useState } from 'react'
import { ChevronIcon, ClockIcon, PencilIcon } from '../../components/Icons'
import ExerciseLink from '../../components/ExerciseDetail'
import InfoButton from '../../components/ExerciseInfo'
import ExercisePicker from '../../components/ExercisePicker'
import SwipeRow from '../../components/SwipeRow'
import { deleteSession, listExercises, listSessions, saveSession } from '../../db/store'
import type { Exercise, Session } from '../../db/types'
import { moveExercise, moveSet, removeSetAt, updateSet } from '../../lib/sessions'
import {
  formatCompact,
  formatMinutes,
  groupByMonth,
  sessionMinutes,
  sessionsPerWeek,
  sessionVolumeKg,
  shareOfMax,
  topSetOf,
} from '../../lib/stats'
import { fmtSet, isTimed } from '../../lib/timed'
import { toDisplay, toKg } from '../../units'
import { useUnit } from '../../useUnit'
import '../../components/micro.css'
import './history.css'

export default function History() {
  const { unit } = useUnit()
  const [sessions, setSessions] = useState<Session[]>([])
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [open, setOpenRaw] = useState<string | null>(() => sessionStorage.getItem('history-open'))
  const setOpen = (id: string | null) => {
    setOpenRaw(id)
    if (id) sessionStorage.setItem('history-open', id)
    else sessionStorage.removeItem('history-open')
  }
  const [editing, setEditing] = useState<{ sid: string; i: number } | null>(null)
  const [weight, setWeight] = useState('')
  const [reps, setReps] = useState('')
  const [editErr, setEditErr] = useState('')
  // Changing exercise: a single set (index) or every set of an exercise block.
  const [moving, setMoving] = useState<{ s: Session; from: string; index?: number } | null>(null)

  const refresh = () => listSessions().then(setSessions)
  useEffect(() => {
    refresh()
    listExercises().then(setExercises)
  }, [])

  const nameOf = (id: string) => exercises.find((e) => e.id === id)?.name ?? 'Unknown'

  const persist = async (next: Session) => {
    if (next.sets.length) await saveSession(next)
    else await deleteSession(next.id)
    setEditing(null)
    refresh()
  }

  const startEdit = (s: Session, i: number) => {
    setEditErr('')
    setEditing({ sid: s.id, i })
    setWeight(String(toDisplay(s.sets[i].weightKg, unit)))
    setReps(String(s.sets[i].reps))
  }

  const saveEdit = (s: Session, i: number) => {
    const timedSet = isTimed(exercises, s.sets[i].exerciseId)
    const w = timedSet && weight.trim() === '' ? 0 : parseFloat(weight)
    const r = parseInt(reps, 10)
    if (!(w >= 0) || !(r > 0)) return setEditErr(!(w >= 0) ? 'Enter a weight (0 for bodyweight).' : timedSet ? 'Enter how many seconds.' : 'Enter at least 1 rep.')
    setEditErr('')
    persist(updateSet(s, i, toKg(w, unit), r))
  }

  const timedId = (id: string) => isTimed(exercises, id)
  const months = groupByMonth(sessions)
  const monthVols = months.map((m) => m.sessions.reduce((a, s) => a + sessionVolumeKg(s, timedId), 0))
  const shares = shareOfMax(monthVols)
  const totalVol = monthVols.reduce((a, v) => a + v, 0)
  const full = (kg: number) => Math.round(toDisplay(kg, unit)).toLocaleString('en-US')

  return (
    <div className="hist">
      <h1>History</h1>
      {!sessions.length && (
        <div className="hist-empty">
          <div className="hist-empty-ico">
            <ClockIcon />
          </div>
          <span className="mc">Log is empty</span>
          <strong>No workouts yet</strong>
          <p>Finish your first session in the Workout tab and it will land here, with its total weight lifted.</p>
        </div>
      )}
      {!!sessions.length && (
        <div className="hist-hero">
          <div>
            <span className="mc">Sessions</span>
            <b className="mn">{sessions.length}</b>
          </div>
          <div>
            <span className="mc">Lifted</span>
            <b className="mn">
              {formatCompact(toDisplay(totalVol, unit))}
              <span className="mu">{unit}</span>
            </b>
          </div>
          <div>
            <span className="mc">Per week</span>
            <b className="mn">{Math.round(sessionsPerWeek(sessions.map((s) => s.startedAt)) * 10) / 10}</b>
          </div>
        </div>
      )}
      {months.map((m, mi) => (
        <section key={m.key}>
          <div className="hist-month">
            <div>
              <span className="mc">
                {m.sessions.length} {m.sessions.length === 1 ? 'workout' : 'workouts'} · total lifted
              </span>
              <h2>{new Date(m.t).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2>
            </div>
            <b className="mn">
              {full(monthVols[mi])}
              <span className="mu">{unit}</span>
            </b>
          </div>
          <div className="hist-bar" aria-hidden="true">
            <b style={{ width: `${Math.max(shares[mi] * 100, 2)}%` }} />
          </div>
          {m.sessions.map((s) => {
            const exIds = [...new Set(s.sets.map((x) => x.exerciseId))]
            const isOpen = open === s.id
            const d = new Date(s.startedAt)
            const mins = sessionMinutes(s)
            const top = topSetOf(s, timedId)
            return (
              <SwipeRow
                key={s.id}
                label={`session on ${d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`}
                onDelete={async () => {
                  await deleteSession(s.id)
                  refresh()
                }}
              >
              <div className={`sess${isOpen ? ' open' : ''}`}>
                <div
                  className="sess-head"
                  onClick={() => setOpen(isOpen ? null : s.id)}
                >
                  <span className="sess-date" aria-hidden="true">
                    <b className="mn">{String(d.getDate()).padStart(2, '0')}</b>
                    <span className="mc">{d.toLocaleDateString(undefined, { weekday: 'short' })}</span>
                  </span>
                  <span className="sess-mid">
                    <span className="sess-title">{d.toLocaleDateString(undefined, { weekday: 'long' })}</span>
                    {top && (
                      <span className="sess-top">
                        Top{' '}
                        <b>
                          <ExerciseLink exerciseId={top.exerciseId} name={nameOf(top.exerciseId)} /> {isTimed(exercises, top.exerciseId) ? fmtSet(toDisplay(top.weightKg, unit), unit, top.reps, true) : `${toDisplay(top.weightKg, unit)} × ${top.reps}`}
                        </b>
                      </span>
                    )}
                    <span className="sess-sub">
                      {s.sets.length} {s.sets.length === 1 ? 'set' : 'sets'} · {exIds.length}{' '}
                      {exIds.length === 1 ? 'exercise' : 'exercises'}
                      {mins ? ` · ${formatMinutes(mins)}` : ''}
                    </span>
                    <span className="sess-chips">
                      {exIds.map((id) => (
                        <i key={id}>
                          <ExerciseLink exerciseId={id} name={nameOf(id)} />
                        </i>
                      ))}
                    </span>
                  </span>
                  <span className="sess-vol">
                    <b className="mn">{full(sessionVolumeKg(s, timedId))}</b>
                    <span className="mc">{unit}</span>
                    <ChevronIcon open={isOpen} />
                  </span>
                </div>
                <div className="sess-body">
                  <div>
                    <div className="sess-detail">
                      {exIds.map((exId) => {
                        let n = 0
                        const count = s.sets.filter((x) => x.exerciseId === exId).length
                        return (
                          <div key={exId} className="ex-block">
                            <h3>
                              <span className="h3-l">
                                <ExerciseLink exerciseId={exId} name={nameOf(exId)} />
                                <InfoButton exerciseId={exId} name={nameOf(exId)} />
                              </span>
                              <span className="h3-r">
                                <span className="mc">
                                  {count} {count === 1 ? 'set' : 'sets'}
                                </span>
                                <button
                                  className="icon"
                                  aria-label={`Change exercise for ${nameOf(exId)}`}
                                  onClick={() => setMoving({ s, from: exId })}
                                >
                                  <PencilIcon />
                                </button>
                              </span>
                            </h3>
                            <div className="set-rows">
                              {s.sets.map((x, i) => {
                                if (x.exerciseId !== exId) return null
                                n++
                                if (editing?.sid === s.id && editing.i === i)
                                  return (
                                    <div key={i} className="edit-card">
                                      <div className="inputs">
                                        <label>
                                          <span className="mc">{isTimed(exercises, exId) ? `Added weight (${unit})` : `Weight (${unit})`}</span>
                                          <input inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} />
                                        </label>
                                        <label>
                                          <span className="mc">{isTimed(exercises, exId) ? 'Seconds' : 'Reps'}</span>
                                          <input inputMode="numeric" value={reps} onChange={(e) => setReps(e.target.value)} />
                                        </label>
                                      </div>
                                      {editErr && (
                                        <p className="field-err" role="alert">
                                          {editErr}
                                        </p>
                                      )}
                                      <button className="hs-btn" onClick={() => setMoving({ s, from: exId, index: i })}>
                                        Exercise: {nameOf(exId)} · change
                                      </button>
                                      <div className="edit-actions">
                                        <button className="hs-btn" onClick={() => setEditing(null)}>
                                          Cancel
                                        </button>
                                        <button className="hs-btn solid" onClick={() => saveEdit(s, i)}>
                                          Save set
                                        </button>
                                      </div>
                                    </div>
                                  )
                                return (
                                  <SwipeRow
                                    key={i}
                                    label={`set ${n}`}
                                    onDelete={() => {
                                      if (s.sets.length > 1 || confirm('Delete last set and the session?')) persist(removeSetAt(s, i))
                                    }}
                                  >
                                  <div className={`hset${top === x ? ' pk' : ''}`}>
                                    <span className="hset-n">{n}</span>
                                    <span className="hset-line mn">
                                      {isTimed(exercises, x.exerciseId) ? (
                                        fmtSet(toDisplay(x.weightKg, unit), unit, x.reps, true)
                                      ) : (
                                        <>
                                          {toDisplay(x.weightKg, unit)} {unit} <em>×</em> {x.reps}
                                        </>
                                      )}
                                    </span>
                                    {top === x && <span className="hset-top-badge">Top</span>}
                                    <span className="hset-vol mn">{isTimed(exercises, x.exerciseId) ? '' : full(x.weightKg * x.reps)}</span>
                                    <button className="icon" aria-label={`Edit set ${n}`} onClick={() => startEdit(s, i)}>
                                      <PencilIcon />
                                    </button>
                                  </div>
                                  </SwipeRow>
                                )
                              })}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>
              </div>
              </SwipeRow>
            )
          })}
        </section>
      ))}
      {moving && (
        <ExercisePicker
          title="Change exercise"
          exercises={exercises}
          onClose={() => setMoving(null)}
          onPick={(e) => {
            const m = moving
            setMoving(null)
            persist(m.index === undefined ? moveExercise(m.s, m.from, e.id) : moveSet(m.s, m.index, e.id))
          }}
        />
      )}
    </div>
  )
}
