import { useEffect, useState } from 'react'
import { ChevronIcon, ClockIcon } from '../../components/Icons'
import { deleteSession, listExercises, listSessions, saveSession } from '../../db/store'
import type { Exercise, Session } from '../../db/types'
import { removeSetAt, updateSet } from '../../lib/sessions'
import { toDisplay, toKg } from '../../units'
import { useUnit } from '../../useUnit'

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

  return (
    <>
      <h1>History</h1>
      {!sessions.length && (
        <div className="empty">
          <ClockIcon />
          <strong>No workouts yet</strong>
          <p>Log one in the Workout tab.</p>
        </div>
      )}
      {sessions.map((s) => {
        const names = [...new Set(s.sets.map((x) => nameOf(x.exerciseId)))]
        const isOpen = open === s.id
        return (
          <div key={s.id} className="card stack">
            <button className="plain" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : s.id)}>
              <span className="row">
                <span className="grow">
                  <span className="card-title">
                    {new Date(s.startedAt).toLocaleDateString(undefined, {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                  <span className="card-sub" style={{ display: 'block' }}>
                    {s.sets.length} {s.sets.length === 1 ? 'set' : 'sets'} · {names.join(', ')}
                  </span>
                </span>
                <ChevronIcon open={isOpen} />
              </span>
            </button>
            {isOpen && (
              <div className="stack session-detail">
                {[...new Set(s.sets.map((x) => x.exerciseId))].map((exId) => (
                  <div key={exId} className="stack" style={{ gap: 2 }}>
                    <h3>{nameOf(exId)}</h3>
                    {s.sets.map((x, i) =>
                      x.exerciseId !== exId ? null : editing?.sid === s.id && editing.i === i ? (
                        <div key={i} className="stack edit-box">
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
                          <div className="row">
                            <button className="link" onClick={() => setEditing(null)}>
                              Cancel
                            </button>
                            <button className="link" onClick={() => saveEdit(s, i)}>
                              Save set
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div key={i} className="set-item">
                          <span className="set-line">
                            {toDisplay(x.weightKg, unit)} {unit} × {x.reps}
                          </span>
                          <span className="row" style={{ gap: 0 }}>
                            <button className="link" onClick={() => startEdit(s, i)}>
                              Edit
                            </button>
                            <button
                              className="link danger"
                              onClick={() => {
                                if (confirm(s.sets.length === 1 ? 'Delete last set and the session?' : 'Delete this set?'))
                                  persist(removeSetAt(s, i))
                              }}
                            >
                              Delete
                            </button>
                          </span>
                        </div>
                      ),
                    )}
                  </div>
                ))}
                <button
                  className="secondary"
                  style={{ color: 'var(--danger)', marginBottom: 0 }}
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
        )
      })}
    </>
  )
}
