import { useEffect, useState } from 'react'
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
      {!sessions.length && <p className="muted">No workouts yet. Log one in the Workout tab.</p>}
      {sessions.map((s) => {
        const names = [...new Set(s.sets.map((x) => nameOf(x.exerciseId)))]
        const isOpen = open === s.id
        return (
          <div key={s.id} className="card stack">
            <button className="plain" onClick={() => setOpen(isOpen ? null : s.id)}>
              <strong>
                {new Date(s.startedAt).toLocaleDateString(undefined, {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                })}
              </strong>
              <div className="muted">
                {s.sets.length} sets · {names.join(', ')}
              </div>
            </button>
            {isOpen && (
              <>
                {[...new Set(s.sets.map((x) => x.exerciseId))].map((exId) => (
                  <div key={exId} className="stack">
                    <div>{nameOf(exId)}</div>
                    {s.sets.map((x, i) =>
                      x.exerciseId !== exId ? null : editing?.sid === s.id && editing.i === i ? (
                        <div key={i} className="stack">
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
                        <div key={i} className="row">
                          <span className="muted">
                            {toDisplay(x.weightKg, unit)} {unit} × {x.reps}
                          </span>
                          <span>
                            <button className="link" onClick={() => startEdit(s, i)}>
                              Edit
                            </button>
                            <button
                              className="link"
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
                  className="link"
                  onClick={async () => {
                    if (confirm('Delete this session?')) {
                      await deleteSession(s.id)
                      refresh()
                    }
                  }}
                >
                  Delete session
                </button>
              </>
            )}
          </div>
        )
      })}
    </>
  )
}
