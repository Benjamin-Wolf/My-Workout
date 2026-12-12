import { useEffect, useState } from 'react'
import { lastSetsFor, listExercises, saveSession } from '../../db/store'
import type { Exercise, SetEntry } from '../../db/types'
import { toDisplay, toKg } from '../../units'
import { useUnit } from '../../useUnit'

const DRAFT_KEY = 'draft-session'

interface Draft {
  startedAt: number
  sets: SetEntry[]
}

const loadDraft = (): Draft | null => {
  try {
    return JSON.parse(localStorage.getItem(DRAFT_KEY) ?? 'null')
  } catch {
    return null
  }
}

export default function Workout() {
  const { unit } = useUnit()
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [draft, setDraft] = useState<Draft | null>(loadDraft)
  const [exerciseId, setExerciseId] = useState('')
  const [weight, setWeight] = useState('')
  const [reps, setReps] = useState('')

  useEffect(() => {
    listExercises().then(setExercises)
  }, [])

  // Persist the in-progress session so a refresh or app close doesn't lose it.
  useEffect(() => {
    if (draft) localStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
    else localStorage.removeItem(DRAFT_KEY)
  }, [draft])

  const nameOf = (id: string) => exercises.find((e) => e.id === id)?.name ?? 'Unknown'

  const pick = async (id: string) => {
    setExerciseId(id)
    const last = id ? await lastSetsFor(id) : []
    const prev = last[last.length - 1]
    setWeight(prev ? String(toDisplay(prev.weightKg, unit)) : '')
    setReps(prev ? String(prev.reps) : '')
  }

  const addSet = () => {
    const w = parseFloat(weight)
    const r = parseInt(reps, 10)
    if (!exerciseId || !(w >= 0) || !(r > 0)) return
    const set: SetEntry = { exerciseId, weightKg: toKg(w, unit), reps: r }
    setDraft((d) => ({ startedAt: d?.startedAt ?? Date.now(), sets: [...(d?.sets ?? []), set] }))
  }

  const removeSet = (i: number) =>
    setDraft((d) => {
      if (!d) return d
      const sets = d.sets.filter((_, idx) => idx !== i)
      return sets.length ? { ...d, sets } : null
    })

  const finish = async () => {
    if (!draft?.sets.length) return
    await saveSession({
      id: `session-${draft.startedAt}`,
      startedAt: draft.startedAt,
      endedAt: Date.now(),
      sets: draft.sets,
    })
    setDraft(null)
    setExerciseId('')
  }

  const discard = () => {
    if (confirm('Discard this workout?')) setDraft(null)
  }

  return (
    <>
      <h1>Workout</h1>
      <div className="card stack">
        <select value={exerciseId} onChange={(e) => pick(e.target.value)}>
          <option value="">Choose exercise…</option>
          {exercises.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </select>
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
        <button className="primary" onClick={addSet} disabled={!exerciseId}>
          Add set
        </button>
      </div>

      {draft && (
        <>
          <h2>This session</h2>
          {draft.sets.map((s, i) => (
            <div key={i} className="card row">
              <span>
                {nameOf(s.exerciseId)}
                <br />
                <span className="muted">
                  {toDisplay(s.weightKg, unit)} {unit} × {s.reps}
                </span>
              </span>
              <button className="link" onClick={() => removeSet(i)}>
                Remove
              </button>
            </div>
          ))}
          <button className="primary" onClick={finish}>
            Finish workout
          </button>
          <button className="link" onClick={discard}>
            Discard
          </button>
        </>
      )}
    </>
  )
}
