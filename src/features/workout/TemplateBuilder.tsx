import { useState } from 'react'
import ExercisePicker from '../../components/ExercisePicker'
import { DownIcon, UpIcon } from '../../components/Icons'
import { isTimed } from '../../lib/timed'
import ExerciseLink from '../../components/ExerciseDetail'
import HoldButton from '../../components/HoldButton'
import SwipeRow from '../../components/SwipeRow'
import { deleteTemplate, saveTemplate } from '../../db/store'
import type { Exercise, TemplateExercise, WorkoutTemplate } from '../../db/types'

interface Props {
  template: WorkoutTemplate
  exercises: Exercise[]
  isNew: boolean
  onDone: () => void
  /** Save somewhere other than the saved-workouts store (e.g. a plan day). */
  onSave?: (t: WorkoutTemplate) => Promise<void> | void
  heading?: string
  /** Plan days can't be deleted (the plan's week would lose a day). */
  canDelete?: boolean
}

const num = (v: string, min: number, fallback: number) => {
  const n = parseInt(v, 10)
  return Number.isFinite(n) ? Math.max(min, n) : fallback
}

export default function TemplateBuilder({ template, exercises, isNew, onDone, onSave, heading, canDelete = true }: Props) {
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
    const t = { ...template, name: name.trim(), exercises: items }
    if (onSave) await onSave(t)
    else await saveTemplate(t)
    onDone()
  }

  return (
    <>
      <h1>{heading ?? (isNew ? 'New workout' : 'Edit workout')}</h1>
      <div className="card stack">
        <label className="field-label cap" htmlFor="wk-name">
          Workout name
        </label>
        <input id="wk-name" placeholder="e.g. Push Day" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      {!items.length && (
        <div className="empty">
          <strong>No exercises yet</strong>
          <p>Add at least one exercise to build this workout.</p>
        </div>
      )}
      {items.map((it, i) => (
        <SwipeRow key={i} className="sw-card sw-round" label={nameOf(it.exerciseId)} onDelete={() => setItems((l) => l.filter((_, idx) => idx !== i))}>
        <div className="card stack">
          <div className="row">
            <span className="card-title grow">
              <ExerciseLink exerciseId={it.exerciseId} name={nameOf(it.exerciseId)} />
            </span>
            <span className="row" style={{ gap: 0 }}>
              <button className="icon" onClick={() => move(i, -1)} aria-label="Move up" disabled={i === 0}>
                <UpIcon />
              </button>
              <button className="icon" onClick={() => move(i, 1)} aria-label="Move down" disabled={i === items.length - 1}>
                <DownIcon />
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
              {isTimed(exercises, it.exerciseId) ? 'Target seconds' : 'Target reps'}
              <input
                inputMode="numeric"
                value={it.targetReps}
                onChange={(e) => patch(i, { targetReps: num(e.target.value, 1, 1) })}
              />
            </label>
          </div>
        </div>
        </SwipeRow>
      ))}
      <button className="card row pick add" onClick={() => setPicking(true)}>
        <span>+ Add exercise</span>
      </button>
      <button className="primary" onClick={save} disabled={!name.trim() || !items.length}>
        Save workout
      </button>
      {(!name.trim() || !items.length) && (
        <p className="field-hint">{!name.trim() ? 'Name the workout to save it.' : 'Add at least one exercise to save it.'}</p>
      )}
      <button className="link center" onClick={onDone}>
        Cancel
      </button>
      {!isNew && canDelete && (
        <HoldButton
          className="link danger center"
          label="Delete workout"
          onConfirm={async () => {
            await deleteTemplate(template.id)
            onDone()
          }}
        >
          Delete workout
        </HoldButton>
      )}
      {picking && (
        <ExercisePicker
          exercises={exercises}
          onClose={() => setPicking(false)}
          onPick={(e) => {
            setItems((l) => [...l, { exerciseId: e.id, targetSets: 3, targetReps: e.kind === 'time' ? 30 : 10 }])
            setPicking(false)
          }}
        />
      )}
    </>
  )
}
