import { useEffect, useState } from 'react'
import { deleteSession, listExercises, listSessions } from '../../db/store'
import type { Exercise, Session } from '../../db/types'
import { toDisplay } from '../../units'
import { useUnit } from '../../useUnit'

export default function History() {
  const { unit } = useUnit()
  const [sessions, setSessions] = useState<Session[]>([])
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [open, setOpen] = useState<string | null>(null)

  const refresh = () => listSessions().then(setSessions)
  useEffect(() => {
    refresh()
    listExercises().then(setExercises)
  }, [])

  const nameOf = (id: string) => exercises.find((e) => e.id === id)?.name ?? 'Unknown'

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
                {names.map((n) => (
                  <div key={n}>
                    <div>{n}</div>
                    <div className="muted">
                      {s.sets
                        .filter((x) => nameOf(x.exerciseId) === n)
                        .map((x) => `${toDisplay(x.weightKg, unit)} ${unit} × ${x.reps}`)
                        .join('  ·  ')}
                    </div>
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
