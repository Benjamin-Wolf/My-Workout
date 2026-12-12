import { useState } from 'react'
import ExercisePicker from '../../components/ExercisePicker'
import { deleteTemplate, saveTemplate } from '../../db/store'
import type { Exercise, TemplateExercise, WorkoutTemplate } from '../../db/types'

interface Props {
  template: WorkoutTemplate
  exercises: Exercise[]
  isNew: boolean
  onDone: () => void
}

const num = (v: string, min: number, fallback: number) => {
  const n = parseInt(v, 10)
  return Number.isFinite(n) ? Math.max(min, n) : fallback
}

export default function TemplateBuilder({ template, exercises, isNew, onDone }: Props) {
  const [name, setName] = useState(template.name)
  const [items, setItems] = useState<TemplateExercise[]>(template.exercises)
  const [picking, setPicking] = useState(false)

  const nameOf = (id: string) => exercises.find((e) => e.id === id)?.name ?? 'Unknown'
  const patch = (i: number, p: Partial<TemplateExercise>) =>
    setItems((l) => l.map((x, idx) => (idx === i ? { ...x, ...p } : x)))
  const move = (i: number, d: -1 | 1) =>
    setItems((l) => {
      const j = i + d
      if (j < 0 || j >= l.length) return l
      const c = [...l]
      ;[c[i], c[j]] = [c[j], c[i]]
      return c
    })

  const save = async () => {
    if (!name.trim() || !items.length) return
    await saveTemplate({ ...template, name: name.trim(), exercises: items })
    onDone()
  }

  return (
    <>
      <h1>{isNew ? 'New workout' : 'Edit workout'}</h1>
      <div className="card stack">
        <input placeholder="Workout name" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      {!items.length && <p className="muted">Add at least one exercise.</p>}
      {items.map((it, i) => (
        <div key={i} className="card stack">
          <div className="row">
            <strong>{nameOf(it.exerciseId)}</strong>
            <span>
              <button className="link" onClick={() => move(i, -1)} aria-label="Move up">
                Up
              </button>
              <button className="link" onClick={() => move(i, 1)} aria-label="Move down">
                Down
              </button>
              <button className="link" onClick={() => setItems((l) => l.filter((_, idx) => idx !== i))}>
                Remove
              </button>
            </span>
          </div>
          <div className="inputs">
            <label>
              Sets
              <input
                inputMode="numeric"
                value={it.targetSets}
                onChange={(e) => patch(i, { targetSets: num(e.target.value, 1, 1) })}
              />
            </label>
            <label>
              Target reps
              <input
                inputMode="numeric"
                value={it.targetReps}
                onChange={(e) => patch(i, { targetReps: num(e.target.value, 1, 1) })}
              />
            </label>
          </div>
        </div>
      ))}
      <button className="card row pick" onClick={() => setPicking(true)}>
        <span>+ Add exercise</span>
      </button>
      <button className="primary" onClick={save} disabled={!name.trim() || !items.length}>
        Save workout
      </button>
      <button className="link" onClick={onDone}>
        Cancel
      </button>
      {!isNew && (
        <button
          className="link"
          onClick={async () => {
            if (confirm('Delete this workout?')) {
              await deleteTemplate(template.id)
              onDone()
            }
          }}
        >
          Delete workout
        </button>
      )}
      {picking && (
        <ExercisePicker
          exercises={exercises}
          onClose={() => setPicking(false)}
          onPick={(e) => {
            setItems((l) => [...l, { exerciseId: e.id, targetSets: 3, targetReps: 10 }])
            setPicking(false)
          }}
        />
      )}
    </>
  )
}
