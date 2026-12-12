import { useEffect, useMemo, useRef, useState } from 'react'
import ExercisePicker from '../../components/ExercisePicker'
import { listExercises, listSessions, listTemplates, saveSession } from '../../db/store'
import type { Exercise, Session, SetEntry, TemplateExercise, WorkoutTemplate } from '../../db/types'
import { lastSetsFrom, suggest } from '../../lib/suggest'
import { toDisplay, toKg } from '../../units'
import { useUnit } from '../../useUnit'
import TemplateBuilder from './TemplateBuilder'

const DRAFT_KEY = 'draft-session'

interface Draft {
  startedAt: number
  templateId?: string
  /** Exercises in this workout, in order. targetReps 0 means "no target". */
  plan: TemplateExercise[]
  sets: SetEntry[]
}

const loadDraft = (): Draft | null => {
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? 'null')
    if (!d) return null
    // Older drafts had no plan: derive it from the sets.
    const plan: TemplateExercise[] =
      d.plan ??
      [...new Set<string>(d.sets.map((s: SetEntry) => s.exerciseId))].map((exerciseId) => ({
        exerciseId,
        targetSets: 0,
        targetReps: 0,
      }))
    return { ...d, plan }
  } catch {
    return null
  }
}

const blankTemplate = (): WorkoutTemplate => ({ id: `custom-${Date.now()}`, name: '', builtIn: false, exercises: [] })

export default function Workout() {
  const { unit } = useUnit()
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([])
  const [sessions, setSessions] = useState<Session[]>([])
  const [draft, setDraft] = useState<Draft | null>(loadDraft)
  const [exerciseId, setExerciseId] = useState('')
  const [weight, setWeight] = useState('')
  const [reps, setReps] = useState('')
  const [picking, setPicking] = useState(false)
  const entryCard = useRef<HTMLDivElement>(null)
  const [building, setBuilding] = useState<{ t: WorkoutTemplate; isNew: boolean } | null>(null)

  const reload = () => {
    listTemplates().then(setTemplates)
    listSessions().then(setSessions)
  }
  useEffect(() => {
    listExercises().then(setExercises)
    reload()
  }, [])

  // Persist the in-progress session so a refresh or app close doesn't lose it.
  useEffect(() => {
    if (draft) localStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
    else localStorage.removeItem(DRAFT_KEY)
  }, [draft])

  const nameOf = (id: string) => exercises.find((e) => e.id === id)?.name ?? 'Unknown'

  const suggestions = useMemo(() => {
    const m = new Map<string, ReturnType<typeof suggest>>()
    for (const p of draft?.plan ?? []) {
      m.set(p.exerciseId, suggest(lastSetsFrom(sessions, p.exerciseId), unit, p.targetReps || undefined))
    }
    return m
  }, [draft?.plan, sessions, unit])

  const select = (id: string) => {
    setExerciseId(id)
    setTimeout(() => entryCard.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 0)
    const sug = suggestions.get(id)
    if (sug) {
      setWeight(String(toDisplay(sug.weightKg, unit)))
      setReps(String(sug.reps))
    } else {
      setWeight('')
      setReps('')
    }
  }

  const addToPlan = (id: string) => {
    setDraft((d) => {
      const base = d ?? { startedAt: Date.now(), plan: [], sets: [] }
      if (base.plan.some((p) => p.exerciseId === id)) return base
      return { ...base, plan: [...base.plan, { exerciseId: id, targetSets: 0, targetReps: 0 }] }
    })
    // Suggestion for an exercise added mid-workout is computed here (plan has no target).
    const sug = suggest(lastSetsFrom(sessions, id), unit)
    setExerciseId(id)
    setWeight(sug ? String(toDisplay(sug.weightKg, unit)) : '')
    setReps(sug ? String(sug.reps) : '')
  }

  const startFrom = (t: WorkoutTemplate) => {
    setDraft({ startedAt: Date.now(), templateId: t.id, plan: t.exercises, sets: [] })
    const first = t.exercises[0]
    if (first) {
      const sug = suggest(lastSetsFrom(sessions, first.exerciseId), unit, first.targetReps || undefined)
      setExerciseId(first.exerciseId)
      setWeight(sug ? String(toDisplay(sug.weightKg, unit)) : '')
      setReps(sug ? String(sug.reps) : '')
    }
  }

  const addSet = () => {
    const w = parseFloat(weight)
    const r = parseInt(reps, 10)
    if (!exerciseId || !(w >= 0) || !(r > 0)) return
    const set: SetEntry = { exerciseId, weightKg: toKg(w, unit), reps: r }
    setDraft((d) => (d ? { ...d, sets: [...d.sets, set] } : d))
  }

  const removeSet = (i: number) => setDraft((d) => (d ? { ...d, sets: d.sets.filter((_, idx) => idx !== i) } : d))

  const finish = async () => {
    if (!draft?.sets.length) return
    await saveSession({
      id: `session-${draft.startedAt}`,
      startedAt: draft.startedAt,
      endedAt: Date.now(),
      templateId: draft.templateId,
      sets: draft.sets,
    })
    setDraft(null)
    setExerciseId('')
    reload()
  }

  const discard = () => {
    if (confirm('Discard this workout?')) {
      setDraft(null)
      setExerciseId('')
    }
  }

  if (building) {
    return (
      <TemplateBuilder
        template={building.t}
        isNew={building.isNew}
        exercises={exercises}
        onDone={() => {
          setBuilding(null)
          reload()
        }}
      />
    )
  }

  // ---- No workout in progress: start screen ----
  if (!draft) {
    return (
      <>
        <h1>Workout</h1>
        <button className="primary" onClick={() => setPicking(true)}>
          Start empty workout
        </button>
        <h2>Workouts</h2>
        {templates.map((t) => (
          <div key={t.id} className="card stack">
            <button className="plain" onClick={() => startFrom(t)}>
              <strong>{t.name}</strong>
              <div className="muted">
                {t.exercises.map((e) => nameOf(e.exerciseId)).join(', ')}
              </div>
            </button>
            <div className="row">
              <button className="link" onClick={() => startFrom(t)}>
                Start
              </button>
              {t.builtIn ? (
                <button
                  className="link"
                  onClick={() =>
                    setBuilding({ t: { ...t, id: `custom-${Date.now()}`, name: `${t.name} (copy)`, builtIn: false }, isNew: true })
                  }
                >
                  Copy and edit
                </button>
              ) : (
                <button className="link" onClick={() => setBuilding({ t, isNew: false })}>
                  Edit
                </button>
              )}
            </div>
          </div>
        ))}
        <button className="card row pick" onClick={() => setBuilding({ t: blankTemplate(), isNew: true })}>
          <span>+ New custom workout</span>
        </button>
        {picking && (
          <ExercisePicker
            exercises={exercises}
            onClose={() => setPicking(false)}
            onPick={(e) => {
              setPicking(false)
              addToPlan(e.id)
            }}
          />
        )}
      </>
    )
  }

  // ---- Workout in progress ----
  const sug = exerciseId ? suggestions.get(exerciseId) : null
  const lastSets = exerciseId ? lastSetsFrom(sessions, exerciseId) : []
  const template = templates.find((t) => t.id === draft.templateId)

  return (
    <>
      <h1>{template?.name ?? 'Workout'}</h1>

      <h2>Exercises</h2>
      {draft.plan.map((p) => {
        const done = draft.sets.filter((s) => s.exerciseId === p.exerciseId).length
        const s = suggestions.get(p.exerciseId)
        const active = p.exerciseId === exerciseId
        return (
          <button key={p.exerciseId} className={`card row pick${active ? ' active' : ''}`} onClick={() => select(p.exerciseId)}>
            <span>
              {nameOf(p.exerciseId)}
              <br />
              <span className="muted small">
                {s ? `Suggest ${toDisplay(s.weightKg, unit)} ${unit} × ${s.reps}` : 'No history yet'}
              </span>
            </span>
            <span className={done && done >= p.targetSets ? 'done' : 'muted'}>
              {done}
              {p.targetSets ? ` / ${p.targetSets}` : ''} sets
            </span>
          </button>
        )
      })}
      <button className="link" onClick={() => setPicking(true)}>
        + Add exercise
      </button>

      {exerciseId && (
        <div className="card stack" ref={entryCard}>
          <strong>{nameOf(exerciseId)}</strong>
          {sug && (
            <div className="muted small">
              Suggested: {toDisplay(sug.weightKg, unit)} {unit} × {sug.reps} ({sug.reason})
              {lastSets.length > 0 &&
                ` · Last: ${lastSets.map((x) => `${toDisplay(x.weightKg, unit)}×${x.reps}`).join(', ')}`}
            </div>
          )}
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
          <button className="primary" onClick={addSet}>
            Add set
          </button>
        </div>
      )}

      {draft.sets.length > 0 && <h2>Logged sets</h2>}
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
      <button className="primary" onClick={finish} disabled={!draft.sets.length}>
        Finish workout
      </button>
      <button className="link" onClick={discard}>
        Discard
      </button>

      {picking && (
        <ExercisePicker
          exercises={exercises}
          onClose={() => setPicking(false)}
          onPick={(e) => {
            setPicking(false)
            addToPlan(e.id)
          }}
        />
      )}
    </>
  )
}
