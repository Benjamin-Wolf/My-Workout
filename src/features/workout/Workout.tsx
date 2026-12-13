import { useEffect, useMemo, useRef, useState } from 'react'
import ExercisePicker from '../../components/ExercisePicker'
import { CheckIcon, CloseIcon, MinusIcon, PlayIcon, PlusIcon, TrendIcon, DumbbellIcon } from '../../components/Icons'
import { listExercises, listSessions, listTemplates, saveSession } from '../../db/store'
import type { Exercise, Session, SetEntry, TemplateExercise, WorkoutTemplate } from '../../db/types'
import { lastSetsFrom, suggest } from '../../lib/suggest'
import { toDisplay, toKg } from '../../units'
import { useUnit } from '../../useUnit'
import { backupNudge, readLastBackup } from '../../backup/nudge'
import { DEFAULT_REST_SECONDS } from '../../lib/rest'
import { useWakeLock } from '../../lib/useWakeLock'
import RestTimer from './RestTimer'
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

/** Add `delta` to a numeric text field (blank counts as 0), never below 0, without float noise. */
const bump = (v: string, delta: number) => {
  const n = parseFloat(v)
  const next = Math.max(0, (Number.isFinite(n) ? n : 0) + delta)
  return String(Math.round(next * 100) / 100)
}

const blankTemplate = (): WorkoutTemplate => ({ id: `custom-${Date.now()}`, name: '', builtIn: false, exercises: [] })

export default function Workout() {
  const { unit } = useUnit()
  const [today] = useState(() => new Date())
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
  const [restEndsAt, setRestEndsAt] = useState<number | null>(null)
  useWakeLock(!!draft)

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
    setRestEndsAt(Date.now() + DEFAULT_REST_SECONDS * 1000)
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
    setRestEndsAt(null)
    setExerciseId('')
    reload()
  }

  const discard = () => {
    if (confirm('Discard this workout?')) {
      setDraft(null)
      setRestEndsAt(null)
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
    const nudge = backupNudge({
      now: today.getTime(),
      lastBackupAt: readLastBackup(),
      firstSessionAt: sessions.length ? sessions[sessions.length - 1].startedAt : null,
      sessionCount: sessions.length,
    })
    return (
      <>
        <h1>Workout</h1>
        <div className="page-sub">
          {today.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
        </div>
        {nudge && <div className="nudge" role="status">{nudge}</div>}
        <button className="start-cta" onClick={() => setPicking(true)}>
          <span>
            <b>Start empty workout</b>
            <span className="sub">Add exercises as you go</span>
          </span>
          <span className="go">
            <PlayIcon />
          </span>
        </button>
        <h2>Workouts</h2>
        {templates.map((t) => (
          <div key={t.id} className="card stack tpl">
            <div>
              <div className="tpl-top">
                <span className="tpl-badge">
                  <DumbbellIcon />
                </span>
                <span className="grow">
                  <span className="card-title" style={{ display: 'block' }}>
                    {t.name}
                  </span>
                  <span className="faint small">{t.exercises.length} exercises</span>
                </span>
              </div>
              <div className="card-sub" style={{ marginTop: 'var(--s-3)' }}>{t.exercises.map((e) => nameOf(e.exerciseId)).join(', ')}</div>
            </div>
            <div className="tpl-actions">
              <button className="startbtn" onClick={() => startFrom(t)}>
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
        <button className="card row pick add" onClick={() => setBuilding({ t: blankTemplate(), isNew: true })}>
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
  const step = unit === 'lb' ? 5 : 2.5 // matches the suggestion increment in lib/suggest.ts
  const applySuggestion = () => {
    if (!sug) return
    setWeight(String(toDisplay(sug.weightKg, unit)))
    setReps(String(sug.reps))
  }
  const activePlan = draft.plan.find((p) => p.exerciseId === exerciseId)
  const activeDone = draft.sets.filter((s) => s.exerciseId === exerciseId).length
  const activeTarget = activePlan?.targetSets ?? 0

  return (
    <>
      <h1>{template?.name ?? 'Workout'}</h1>
      <RestTimer
        endsAt={restEndsAt}
        onAdjust={(s) => setRestEndsAt((t) => (t === null ? t : t + s * 1000))}
        onDismiss={() => setRestEndsAt(null)}
      />
      <div className="page-sub">
        <span className="pill accent">
          {draft.sets.length} {draft.sets.length === 1 ? 'set' : 'sets'} logged
        </span>
        <span>
          {draft.plan.length} {draft.plan.length === 1 ? 'exercise' : 'exercises'}
        </span>
      </div>

      {exerciseId ? (
        <div className="hero" ref={entryCard}>
          <div className="hero-top">
            <Ring done={activeDone} target={activeTarget} />
            <div className="grow">
              <div className="hero-title">{nameOf(exerciseId)}</div>
              <div className="hero-meta">
                {activeTarget ? `${activeDone} of ${activeTarget} sets` : `${activeDone} ${activeDone === 1 ? 'set' : 'sets'} done`}
                {activePlan?.targetReps ? ` · ${activePlan.targetReps} reps target` : ''}
              </div>
            </div>
          </div>
          {sug && (
            <button className="suggest" onClick={applySuggestion} aria-label="Use suggestion">
              <TrendIcon />
              <span>
                Suggested: <b>{toDisplay(sug.weightKg, unit)} {unit} × {sug.reps}</b>
                <br />
                <span className="small">{sug.reason}</span>
              </span>
              <span className="use">Use</span>
            </button>
          )}
          {lastSets.length > 0 && (
            <div className="last">
              <span className="faint">Last time</span>
              {lastSets.map((x, i) => (
                <span key={i} className="chip num">
                  {toDisplay(x.weightKg, unit)}×{x.reps}
                </span>
              ))}
            </div>
          )}
          <div className="dials">
            <div className="dial">
              <label>
                Weight ({unit})
                <input inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} />
              </label>
              <div className="dial-btns">
                <button aria-label={`Decrease weight by ${step}`} onClick={() => setWeight(bump(weight, -step))}>
                  <MinusIcon />
                </button>
                <button aria-label={`Increase weight by ${step}`} onClick={() => setWeight(bump(weight, step))}>
                  <PlusIcon />
                </button>
              </div>
            </div>
            <div className="dial">
              <label>
                Reps
                <input inputMode="numeric" value={reps} onChange={(e) => setReps(e.target.value)} />
              </label>
              <div className="dial-btns">
                <button aria-label="Decrease reps" onClick={() => setReps(bump(reps, -1))}>
                  <MinusIcon />
                </button>
                <button aria-label="Increase reps" onClick={() => setReps(bump(reps, 1))}>
                  <PlusIcon />
                </button>
              </div>
            </div>
          </div>
          <button className="primary big" onClick={addSet}>
            Add set
          </button>
        </div>
      ) : (
        <div className="hint">Pick an exercise below to start logging sets.</div>
      )}

      <h2>Exercises</h2>
      {draft.plan.map((p) => {
        const done = draft.sets.filter((s) => s.exerciseId === p.exerciseId).length
        const s = suggestions.get(p.exerciseId)
        const active = p.exerciseId === exerciseId
        const complete = p.targetSets > 0 && done >= p.targetSets
        return (
          <button
            key={p.exerciseId}
            className={`card pick ex-row${active ? ' active' : ''}`}
            aria-pressed={active}
            onClick={() => select(p.exerciseId)}
          >
            <span className="row">
              <span className="grow">
                <span className="ex-name">{nameOf(p.exerciseId)}</span>
                <br />
                <span className="faint small">
                  {s ? `Suggest ${toDisplay(s.weightKg, unit)} ${unit} × ${s.reps}` : 'No history yet'}
                </span>
              </span>
              <span className={`pill${complete ? ' ok' : done ? ' accent' : ''}`}>
                {complete && <CheckIcon />}
                {done}
                {p.targetSets ? ` / ${p.targetSets}` : ''} sets
              </span>
            </span>
            {p.targetSets > 0 && (
              <span className={`bar${complete ? ' ok' : ''}`} style={{ display: 'block' }}>
                <i style={{ width: `${Math.min(100, (done / p.targetSets) * 100)}%` }} />
              </span>
            )}
          </button>
        )
      })}
      <button className="link center" onClick={() => setPicking(true)}>
        + Add exercise
      </button>

      {draft.sets.length > 0 && <h2>Logged sets</h2>}
      {draft.sets.map((s, i) => (
        <div key={i} className="card row set-row">
          <span className="set-idx">{i + 1}</span>
          <span className="grow">
            <span className="faint small">{nameOf(s.exerciseId)}</span>
            <br />
            <span className="set-line">
              {toDisplay(s.weightKg, unit)} {unit} × {s.reps}
            </span>
          </span>
          <button className="icon" onClick={() => removeSet(i)} aria-label={`Remove set ${i + 1}`}>
            <CloseIcon />
          </button>
        </div>
      ))}
      <div className="finish-zone">
        <button className="primary" onClick={finish} disabled={!draft.sets.length}>
          Finish workout
        </button>
        <button className="link danger center" onClick={discard}>
          Discard
        </button>
      </div>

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

/** Circular sets-done indicator. With no target it just shows the count on a full track. */
function Ring({ done, target }: { done: number; target: number }) {
  const r = 36
  const c = 2 * Math.PI * r
  const frac = target ? Math.min(1, done / target) : done ? 1 : 0
  const complete = target > 0 && done >= target
  return (
    <div className={`ring${complete ? ' ok' : ''}`}>
      <svg viewBox="0 0 84 84" aria-hidden="true">
        <circle className="track" cx="42" cy="42" r={r} fill="none" strokeWidth="7" />
        <circle
          className="arc"
          cx="42"
          cy="42"
          r={r}
          fill="none"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - frac)}
        />
      </svg>
      <div className="ring-num">
        {done}
        {target > 0 && <small>of {target}</small>}
        {!target && <small>sets</small>}
      </div>
    </div>
  )
}
