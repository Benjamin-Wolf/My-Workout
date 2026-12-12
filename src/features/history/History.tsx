import { useEffect, useState } from 'react'
import { ChevronIcon, ClockIcon, PencilIcon, TrashIcon } from '../../components/Icons'
import { deleteSession, listExercises, listSessions, saveSession } from '../../db/store'
import type { Exercise, Session } from '../../db/types'
import { removeSetAt, updateSet } from '../../lib/sessions'
import { formatCompact, formatMinutes, groupByMonth, sessionMinutes, sessionVolumeKg, topSetOf } from '../../lib/stats'
import { toDisplay, toKg } from '../../units'
import { useUnit } from '../../useUnit'
import './history.css'

export default function History() {
  const { unit } = useUnit()
  const [sessions, setSessions] = useState<Session[]>([])
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [open, setOpen] = useState<string | null>(null)
  const [editing, setEditing] = useState<{ sid: string; i: number } | null>(null)
  const [weight, setWeight] = useState('')
  const [reps, setReps] = useState('')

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
    setEditing({ sid: s.id, i })
    setWeight(String(toDisplay(s.sets[i].weightKg, unit)))
    setReps(String(s.sets[i].reps))
  }

  const saveEdit = (s: Session, i: number) => {
    const w = parseFloat(weight)
    const r = parseInt(reps, 10)
    if (!(w >= 0) || !(r > 0)) return
    persist(updateSet(s, i, toKg(w, unit), r))
  }

  const months = groupByMonth(sessions)

  return (
    <>
      <h1>History</h1>
      {!sessions.length && (
        <div className="hist-empty">
          <div className="ring">
            <ClockIcon />
          </div>
          <strong>No workouts yet</strong>
          <p>Finish your first session in the Workout tab and it will land here.</p>
        </div>
      )}
      {months.map((m) => {
        const monthVol = m.sessions.reduce((a, s) => a + sessionVolumeKg(s), 0)
        return (
          <section key={m.key}>
            <div className="hist-month">
              <h2>{new Date(m.t).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2>
              <span>
                {m.sessions.length} {m.sessions.length === 1 ? 'workout' : 'workouts'} · {formatCompact(toDisplay(monthVol, unit))} {unit}
              </span>
            </div>
            {m.sessions.map((s) => {
              const exIds = [...new Set(s.sets.map((x) => x.exerciseId))]
              const isOpen = open === s.id
              const d = new Date(s.startedAt)
              const mins = sessionMinutes(s)
              const top = topSetOf(s)
              return (
                <div key={s.id} className={`sess${isOpen ? ' open' : ''}`}>
                  <button className="plain sess-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : s.id)}>
                    <span className="sess-top">
                      <span className="sess-date" aria-hidden="true">
                        <b>{d.getDate()}</b>
                        <i>{d.toLocaleDateString(undefined, { month: 'short' })}</i>
                      </span>
                      <span className="grow">
                        <span className="sess-title" style={{ display: 'block' }}>
                          {d.toLocaleDateString(undefined, { weekday: 'long' })}
                        </span>
                        <span className="sess-sub" style={{ display: 'block' }}>
                          {s.sets.length} {s.sets.length === 1 ? 'set' : 'sets'} · {exIds.length}{' '}
                          {exIds.length === 1 ? 'exercise' : 'exercises'}
                        </span>
                      </span>
                      <ChevronIcon open={isOpen} />
                    </span>
                    <span className="sess-stats">
                      <span>
                        <span>Volume</span>
                        <strong>
                          {formatCompact(toDisplay(sessionVolumeKg(s), unit))}
                          <small>{unit}</small>
                        </strong>
                      </span>
                      <span>
                        <span>Time</span>
                        <strong>{mins ? formatMinutes(mins) : '–'}</strong>
                      </span>
                      <span>
                        <span>Top set</span>
                        <strong>
                          {top ? toDisplay(top.weightKg, unit) : '–'}
                          {top && <small>× {top.reps}</small>}
                        </strong>
                      </span>
                    </span>
                    <span className="chips" style={{ display: 'flex' }}>
                      {exIds.map((id) => (
                        <span key={id} className="chip">
                          {nameOf(id)}
                        </span>
                      ))}
                    </span>
                  </button>
                  <div className="sess-body">
                    <div>
                      {(
                        <div className="sess-detail">
                          {exIds.map((exId) => {
                            let n = 0
                            return (
                              <div key={exId} className="ex-block">
                                <h3>{nameOf(exId)}</h3>
                                <div className="set-rows">
                                  {s.sets.map((x, i) => {
                                    if (x.exerciseId !== exId) return null
                                    n++
                                    if (editing?.sid === s.id && editing.i === i)
                                      return (
                                        <div key={i} className="edit-card">
                                          <div className="inputs">
                                            <label>
                                              Weight ({unit})
                                              <input inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} />
                                            </label>
                                            <label>
                                              Reps
                                              <input inputMode="numeric" value={reps} onChange={(e) => setReps(e.target.value)} />
                                            </label>
                                          </div>
                                          <div className="edit-actions">
                                            <button className="secondary" onClick={() => setEditing(null)}>
                                              Cancel
                                            </button>
                                            <button className="primary" onClick={() => saveEdit(s, i)}>
                                              Save set
                                            </button>
                                          </div>
                                        </div>
                                      )
                                    return (
                                      <div key={i} className="hset">
                                        <span className="hset-n">{n}</span>
                                        <span className="hset-line">
                                          {toDisplay(x.weightKg, unit)} {unit} <em>×</em> {x.reps}
                                        </span>
                                        {top === x && <span className="hset-top-badge">Top</span>}
                                        <button className="icon" aria-label={`Edit set ${n}`} onClick={() => startEdit(s, i)}>
                                          <PencilIcon />
                                        </button>
                                        <button
                                          className="icon danger"
                                          aria-label={`Delete set ${n}`}
                                          onClick={() => {
                                            if (confirm(s.sets.length === 1 ? 'Delete last set and the session?' : 'Delete this set?'))
                                              persist(removeSetAt(s, i))
                                          }}
                                        >
                                          <TrashIcon />
                                        </button>
                                      </div>
                                    )
                                  })}
                                </div>
                              </div>
                            )
                          })}
                          <button
                            className="secondary sess-del"
                            onClick={async () => {
                              if (confirm('Delete this session?')) {
                                await deleteSession(s.id)
                                refresh()
                              }
                            }}
                          >
                            Delete session
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </section>
        )
      })}
    </>
  )
}
