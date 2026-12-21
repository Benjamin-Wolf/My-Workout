import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import InfoButton from '../../components/ExerciseInfo'
import ExerciseLink from '../../components/ExerciseDetail'
import HoldButton from '../../components/HoldButton'
import { isPersonalBest } from '../../lib/progress'
import { fmtSecs, fmtSet, isTimed } from '../../lib/timed'
import ExercisePicker from '../../components/ExercisePicker'
import { MinusIcon, PencilIcon, PlayIcon, PlusIcon, DumbbellIcon } from '../../components/Icons'
import { deleteTemplate, getActivePlan, listExercises, listSessions, listTemplates, saveSession } from '../../db/store'
import type { Exercise, Plan, Session, SetEntry, TemplateExercise, WorkoutTemplate } from '../../db/types'
import { DRAFT_KEY } from '../../lib/draft'
import { historyFor, planStatus } from '../../lib/plan'
import { moveExercise, moveSet, updateSet } from '../../lib/sessions'
import { lastSetsFrom, suggest } from '../../lib/suggest'
import { toDisplay, toKg } from '../../units'
import { useUnit } from '../../useUnit'
import { backupNudge, readLastBackup } from '../../backup/nudge'
import { extendRest, getRestSeconds, loadRestEndsAt, saveRestEndsAt } from '../../lib/rest'
import { primeAlert } from '../../lib/restAlert'
import { useWakeLock } from '../../lib/useWakeLock'
import SwipeRow from '../../components/SwipeRow'
import RestTimer from './RestTimer'
import TemplateBuilder from './TemplateBuilder'
import './workout.css'

interface Draft {
  startedAt: number
  templateId?: string
  /** Plan workouts: which plan and which day of its rotation, plus the day's name for the header. */
  planId?: string
  planDay?: number
  name?: string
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

const ENTRY_KEY = 'draft-entry'
/** The exercise and weight/reps being typed survive tab switches and reloads (only while a workout is running). */
const loadEntry = (d: Draft | null): { exerciseId: string; weight: string; reps: string } => {
  const blank = { exerciseId: '', weight: '', reps: '' }
  try {
    const e = JSON.parse(localStorage.getItem(ENTRY_KEY) ?? 'null')
    return d && e && d.plan.some((p) => p.exerciseId === e.exerciseId) ? { ...blank, ...e } : blank
  } catch {
    return blank
  }
}

/** Add `delta` to a numeric text field (blank counts as 0), never below 0, without float noise. */
const bump = (v: string, delta: number) => {
  const n = parseFloat(v)
  const next = Math.max(0, (Number.isFinite(n) ? n : 0) + delta)
  return String(Math.round(next * 100) / 100)
}

const blankTemplate = (): WorkoutTemplate => ({ id: `custom-${Date.now()}`, name: '', builtIn: false, exercises: [] })

/** A plan day to start as soon as the Workout tab opens (picked in the Plan tab). */
export interface PlanStart {
  plan: Plan
  day: number
}

interface Props {
  planStart?: PlanStart | null
  onPlanStarted?: () => void
}

export default function Workout({ planStart, onPlanStarted }: Props) {
  const { unit } = useUnit()
  const [today] = useState(() => new Date())
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([])
  const [sessions, setSessions] = useState<Session[]>([])
  const [loaded, setLoaded] = useState(false)
  const [plan, setPlan] = useState<Plan | null>(null)
  const [draft, setDraft] = useState<Draft | null>(loadDraft)
  const [entry0] = useState(() => loadEntry(draft))
  const [exerciseId, setExerciseId] = useState(entry0.exerciseId)
  const [weight, setWeight] = useState(entry0.weight)
  const [reps, setReps] = useState(entry0.reps)
  const [pulse, setPulse] = useState(false)
  // Stopwatch for timed exercises: the start time is saved so it keeps running across tab switches.
  const [swStart, setSwStart] = useState<number | null>(() => Number(localStorage.getItem('stopwatch-start')) || null)
  const [swNow, setSwNow] = useState(() => Date.now())
  const [prFlash, setPrFlash] = useState('')
  const [entryErr, setEntryErr] = useState('')
  const [editErr, setEditErr] = useState('')
  const [hintSeen, setHintSeen] = useState(() => localStorage.getItem('hint-swipe') === '1')
  const [picking, setPicking] = useState(false)
  // Logged set being edited (index) and whether its exercise picker is open.
  const [editIdx, setEditIdx] = useState<number | null>(null)
  const [eWeight, setEWeight] = useState('')
  const [eReps, setEReps] = useState('')
  const [movingIdx, setMovingIdx] = useState<number | null>(null)
  const entryCard = useRef<HTMLDivElement>(null)
  const [building, setBuilding] = useState<{ t: WorkoutTemplate; isNew: boolean } | null>(null)
  const [restEndsAt, setRestEndsAt] = useState<number | null>(() => (loadDraft() ? loadRestEndsAt() : null))
  const [viewing, setViewing] = useState<WorkoutTemplate | null>(null)
  const [changing, setChanging] = useState<string | null>(null)
  useWakeLock(!!draft)

  const reload = () => {
    listTemplates().then(setTemplates)
    Promise.all([listSessions(), getActivePlan()]).then(([s, p]) => {
      setSessions(s)
      setPlan(p)
      setLoaded(true)
    })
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
  useEffect(() => saveRestEndsAt(restEndsAt), [restEndsAt])
  useEffect(() => {
    if (swStart === null) localStorage.removeItem('stopwatch-start')
    else localStorage.setItem('stopwatch-start', String(swStart))
  }, [swStart])
  useEffect(() => {
    if (swStart === null) return
    const id = setInterval(() => setSwNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [swStart])
  // Switching exercise (or finishing) ends a running stopwatch.
  const prevEx = useRef(exerciseId)
  useEffect(() => {
    if (prevEx.current !== exerciseId) setSwStart(null)
    prevEx.current = exerciseId
  }, [exerciseId])
  useEffect(() => {
    if (draft) localStorage.setItem(ENTRY_KEY, JSON.stringify({ exerciseId, weight, reps }))
    else localStorage.removeItem(ENTRY_KEY)
  }, [draft, exerciseId, weight, reps])
  // Starting a workout from a card further down the page shouldn't leave the new screen scrolled.
  const started = !!draft
  const wasStarted = useRef(started)
  useEffect(() => {
    if (started && !wasStarted.current) document.querySelector('main')?.scrollTo(0, 0)
    wasStarted.current = started
  }, [started])

  const nameOf = (id: string) => exercises.find((e) => e.id === id)?.name ?? 'Unknown'
  const timedOf = (id: string) => isTimed(exercises, id)

  // History that suggestions and "Last time" may use. A plan made without sharing history only sees its own sessions.
  const draftPlan = plan && draft?.planId === plan.id ? plan : null
  const histOf = (p: Plan | null) => (p ? historyFor(p, sessions) : sessions)
  const hist = useMemo(() => histOf(draftPlan), [draftPlan, sessions]) // eslint-disable-line react-hooks/exhaustive-deps
  const suggestOne = (id: string, targetReps: number | undefined, p: Plan | null = draftPlan) =>
    suggest(lastSetsFrom(histOf(p), id), unit, targetReps || undefined, isTimed(exercises, id))
  const suggestions = useMemo(() => {
    const m = new Map<string, ReturnType<typeof suggest>>()
    for (const p of draft?.plan ?? []) {
      m.set(p.exerciseId, suggest(lastSetsFrom(hist, p.exerciseId), unit, p.targetReps || undefined, isTimed(exercises, p.exerciseId)))
    }
    return m
  }, [draft?.plan, hist, unit, exercises])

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
    const sug = suggest(lastSetsFrom(hist, id), unit, undefined, timedOf(id))
    setExerciseId(id)
    setWeight(sug ? String(toDisplay(sug.weightKg, unit)) : '')
    setReps(sug ? String(sug.reps) : '')
  }

  const startFrom = (t: WorkoutTemplate) => {
    setDraft({ startedAt: Date.now(), templateId: t.id, plan: t.exercises, sets: [] })
    prefillFirst(t.exercises, null)
  }

  /** Start one day of a plan: its exercises become the workout, and the session is tagged with the plan day. */
  const startPlanDay = (p: Plan, day: number) => {
    const d = p.days[day]
    if (!d) return
    setDraft({ startedAt: Date.now(), planId: p.id, planDay: day, name: d.name, plan: d.exercises, sets: [] })
    prefillFirst(d.exercises, p)
  }

  const prefillFirst = (list: TemplateExercise[], inPlan: Plan | null) => {
    const first = list[0]
    if (first) {
      const sug = suggestOne(first.exerciseId, first.targetReps, inPlan)
      setExerciseId(first.exerciseId)
      setWeight(sug ? String(toDisplay(sug.weightKg, unit)) : '')
      setReps(sug ? String(sug.reps) : '')
    }
  }

  // A day picked in the Plan tab: start it once history has loaded (so the first exercise gets its suggestion).
  // If a workout is already running, keep it; the Plan tab warned about that.
  useEffect(() => {
    if (!planStart || !loaded) return
    // One-shot request from the Plan tab, consumed once the data it needs has loaded.
    // eslint-disable-next-line react/set-state-in-effect
    if (!draft) startPlanDay(planStart.plan, planStart.day)
    onPlanStarted?.()
  }, [planStart, loaded]) // eslint-disable-line react-hooks/exhaustive-deps

  const addSet = () => {
    const timed = timedOf(exerciseId)
    const w = timed && weight.trim() === '' ? 0 : parseFloat(weight) // timed holds: blank weight = bodyweight
    const r = parseInt(reps, 10)
    if (!exerciseId) return
    if (!(w >= 0)) return setEntryErr('Enter a weight first (use 0 for bodyweight).')
    if (!(r > 0)) return setEntryErr(timed ? 'Enter how many seconds you held.' : 'Enter at least 1 rep.')
    setEntryErr('')
    const set: SetEntry = { exerciseId, weightKg: toKg(w, unit), reps: r }
    if (isPersonalBest(sessions, draft?.sets ?? [], exerciseId, timed ? r : set.weightKg, timed, set.weightKg)) {
      setPrFlash(fmtSet(toDisplay(set.weightKg, unit), unit, r, timed))
      setTimeout(() => setPrFlash(''), 3000)
    }
    setPulse(true)
    setTimeout(() => setPulse(false), 450)
    setDraft((d) => (d ? { ...d, sets: [...d.sets, set] } : d))
    primeAlert()
    setRestEndsAt(Date.now() + getRestSeconds() * 1000)
  }

  const suggestFor = (id: string, targetReps?: number) => {
    const sug = suggestOne(id, targetReps)
    setWeight(sug ? String(toDisplay(sug.weightKg, unit)) : '')
    setReps(sug ? String(sug.reps) : '')
  }

  /** Swap a workout exercise for another one; its logged sets and targets move with it. */
  const changePlanExercise = (oldId: string, newId: string) => {
    if (oldId === newId) return
    setDraft((d) => {
      if (!d) return d
      const target = d.plan.find((p) => p.exerciseId === oldId)
      const exists = d.plan.some((p) => p.exerciseId === newId)
      const plan = exists
        ? d.plan.filter((p) => p.exerciseId !== oldId)
        : d.plan.map((p) => (p.exerciseId === oldId ? { ...p, exerciseId: newId } : p))
      return { ...moveExercise(d, oldId, newId), plan: target || exists ? plan : [...plan, { exerciseId: newId, targetSets: 0, targetReps: 0 }] }
    })
    setExerciseId(newId)
    suggestFor(newId, draft?.plan.find((p) => p.exerciseId === oldId)?.targetReps)
  }

  /** Drop an exercise from the workout (and any sets already logged for it, after a confirm). */
  const removePlanExercise = (id: string, confirmed = false) => {
    if (!draft) return
    const n = draft.sets.filter((s) => s.exerciseId === id).length
    if (n && !confirmed && !confirm(`Remove ${nameOf(id)} and its ${n} logged ${n === 1 ? 'set' : 'sets'}?`)) return
    const plan = draft.plan.filter((p) => p.exerciseId !== id)
    setDraft({ ...draft, plan, sets: draft.sets.filter((s) => s.exerciseId !== id) })
    if (exerciseId === id) {
      const next = plan[0]?.exerciseId ?? ''
      setExerciseId(next)
      if (next) suggestFor(next, plan[0].targetReps)
    }
  }

  const startEditSet = (i: number) => {
    const s = draft?.sets[i]
    if (!s) return
    setEditErr('')
    setEditIdx(i)
    setEWeight(String(toDisplay(s.weightKg, unit)))
    setEReps(String(s.reps))
  }
  const saveEditSet = () => {
    const w = parseFloat(eWeight)
    const r = parseInt(eReps, 10)
    if (editIdx === null) return
    const timedSet = timedOf(draft?.sets[editIdx]?.exerciseId ?? '')
    const wv = timedSet && eWeight.trim() === '' ? 0 : w
    if (!(wv >= 0)) return setEditErr('Enter a weight (0 for bodyweight).')
    if (!(r > 0)) return setEditErr(timedSet ? 'Enter how many seconds.' : 'Enter at least 1 rep.')
    setEditErr('')
    setDraft((d) => (d ? updateSet(d, editIdx, toKg(wv, unit), r) : d))
    setEditIdx(null)
  }
  const moveEditedSet = (id: string) => {
    if (movingIdx === null) return
    const i = movingIdx
    setDraft((d) => {
      if (!d) return d
      const moved = moveSet(d, i, id)
      const plan = d.plan.some((p) => p.exerciseId === id)
        ? d.plan
        : [...d.plan, { exerciseId: id, targetSets: 0, targetReps: 0 }]
      return { ...moved, plan }
    })
    setMovingIdx(null)
  }

  const removeSet = (i: number) => setDraft((d) => (d ? { ...d, sets: d.sets.filter((_, idx) => idx !== i) } : d))

  const finish = async () => {
    if (!draft?.sets.length) return
    await saveSession({
      id: `session-${draft.startedAt}`,
      startedAt: draft.startedAt,
      endedAt: Date.now(),
      templateId: draft.templateId,
      ...(draft.planId ? { planId: draft.planId, planDay: draft.planDay } : {}),
      sets: draft.sets,
    })
    localStorage.setItem('hint-swipe', '1')
    setHintSeen(true)
    setDraft(null)
    setRestEndsAt(null)
    setExerciseId('')
    reload()
  }

  const discard = () => {
    setDraft(null)
    setRestEndsAt(null)
    setExerciseId('')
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
    const planNow = plan ? planStatus(plan, sessions, today.getTime()) : null
    return (
      <>
        <div className="cap">{today.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</div>
        <h1 className="start-title">Workout</h1>
        {planNow && !planNow.finished && (
          <div className="card plan-strip">
            <span className="grow">
              <span className="cap">
                Plan · Week {planNow.current + 1} · {planNow.next ? 'up next' : 'done'}
              </span>
              <b>{planNow.next ? planNow.next.day.name : 'Next week opens Monday'}</b>
            </span>
            {planNow.next && (
              <button className="plan-go" onClick={() => startPlanDay(plan!, planNow.next!.index)}>
                Start
              </button>
            )}
          </div>
        )}
        {nudge && <div className="nudge" role="status">{nudge}</div>}
        {!sessions.length && (
          <div className="teach">
            <b>New here?</b> Tap a workout below to preview it, or start an empty one and add exercises as you go. Your finished
            sessions, stats and progress charts will show up in the other tabs.
          </div>
        )}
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
          <SwipeRow
            key={t.id}
            className="sw-card sw-round"
            label={t.name}
            disabled={t.builtIn}
            onDelete={async () => {
              await deleteTemplate(t.id)
              reload()
            }}
          >
          <div className="card stack tpl">
            <button className="plain tpl-open" onClick={() => setViewing(t)} aria-label={`View ${t.name} workout`}>
              <div className="tpl-top">
                <span className="tpl-badge">
                  <DumbbellIcon />
                </span>
                <span className="grow">
                  <span className="card-title" style={{ display: 'block' }}>
                    {t.name}
                  </span>
                  <span className="cap">{t.exercises.length} exercises</span>
                </span>
              </div>
              <div className="card-sub tpl-names">{t.exercises.map((e) => nameOf(e.exerciseId)).join(', ')}</div>
            </button>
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
          </SwipeRow>
        ))}
        <button className="card row pick add" onClick={() => setBuilding({ t: blankTemplate(), isNew: true })}>
          <span>+ New custom workout</span>
        </button>
        {viewing && createPortal(
          <div className="sheet" role="dialog" aria-label={`${viewing.name} workout`}>
            <div className="sheet-head">
              <strong>{viewing.name}</strong>
              <button className="link" onClick={() => setViewing(null)}>
                Close
              </button>
            </div>
            <div className="sheet-list tpl-detail">
              <div className="cap">
                {viewing.exercises.length} exercises · {viewing.exercises.reduce((n, e) => n + e.targetSets, 0)} sets
              </div>
              {viewing.exercises.map((e, i) => {
                const s = suggest(lastSetsFrom(sessions, e.exerciseId), unit, e.targetReps || undefined, timedOf(e.exerciseId))
                return (
                  <div key={e.exerciseId} className="tpl-ex">
                    <span className="idx">{String(i + 1).padStart(2, '0')}</span>
                    <span className="nm">
                      <b>
                        <ExerciseLink exerciseId={e.exerciseId} name={nameOf(e.exerciseId)} />
                      </b>
                      <small>
                        {e.targetSets ? `${e.targetSets} × ${e.targetReps ? (timedOf(e.exerciseId) ? fmtSecs(e.targetReps) : e.targetReps) : '–'}` : 'No target'}
                        {s ? ` · next ${toDisplay(s.weightKg, unit)} ${unit}` : ' · No history yet'}
                      </small>
                    </span>
                    <InfoButton exerciseId={e.exerciseId} name={nameOf(e.exerciseId)} />
                  </div>
                )
              })}
            </div>
            <div className="tpl-detail-actions">
              <button
                className="primary"
                onClick={() => {
                  const t = viewing
                  setViewing(null)
                  startFrom(t)
                }}
              >
                Start workout
              </button>
              <button
                className="link center"
                onClick={() => {
                  const t = viewing
                  setViewing(null)
                  setBuilding(
                    t.builtIn
                      ? { t: { ...t, id: `custom-${Date.now()}`, name: `${t.name} (copy)`, builtIn: false }, isNew: true }
                      : { t, isNew: false },
                  )
                }}
              >
                {viewing.builtIn ? 'Copy and edit' : 'Edit'}
              </button>
            </div>
          </div>,
          document.body,
        )}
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
  const lastSets = exerciseId ? lastSetsFrom(hist, exerciseId) : []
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
  const activeIdx = draft.plan.findIndex((p) => p.exerciseId === exerciseId)
  const vol = (w: number, r: number) => Math.round(toDisplay(w, unit) * r)
  const fmt = (n: number) => n.toLocaleString('en-US')
  const totalTargetSets = draft.plan.reduce((n, p) => n + p.targetSets, 0)
  const wkName = draft.name ?? template?.name ?? 'Workout'
  const caption = exerciseId && activeIdx >= 0 ? `${wkName} · ${activeIdx + 1} of ${draft.plan.length}` : `${wkName} · ${draft.plan.length} ${draft.plan.length === 1 ? 'exercise' : 'exercises'}`
  const blockCount = activeTarget || activeDone + 1
  const complete = activeTarget > 0 && activeDone >= activeTarget
  const totalVol = draft.sets.reduce((n, s) => n + (timedOf(s.exerciseId) ? 0 : vol(s.weightKg, s.reps)), 0)
  const timed = !!exerciseId && timedOf(exerciseId)

  return (
    <>
      <RestTimer
        caption={caption}
        title={exerciseId ? <ExerciseLink exerciseId={exerciseId} name={nameOf(exerciseId)} /> : wkName}
        endsAt={restEndsAt}
        onAdjust={(s) => setRestEndsAt((t) => (t === null ? t : extendRest(t, Date.now(), s)))}
        onDismiss={() => setRestEndsAt(null)}
      />

      {exerciseId ? (
        <div ref={entryCard}>
          <div className="howto">
            <InfoButton exerciseId={exerciseId} name={nameOf(exerciseId)} />
            <button className="howto-act" onClick={() => setChanging(exerciseId)}>
              Change
            </button>
            <span className="grow" />
            <HoldButton
              className="howto-act danger"
              needsHold={draft.sets.some((s) => s.exerciseId === exerciseId)}
              onConfirm={() => removePlanExercise(exerciseId, true)}
              label="Remove exercise"
            >
              Remove
            </HoldButton>
          </div>
          <div className="setblk">
            <div className="setline">
              <span className="big">
                {complete ? (
                  <>
                    <b className="ok">Done</b> · {activeDone} of {activeTarget}
                  </>
                ) : activeTarget ? (
                  <>
                    Set <b>{activeDone + 1}</b> of {activeTarget}
                  </>
                ) : (
                  <>
                    Set <b>{activeDone + 1}</b>
                  </>
                )}
              </span>
              <span className="cap">
                {activeTarget ? `Target ${activeTarget} × ${activePlan?.targetReps ? (timed ? fmtSecs(activePlan.targetReps) : activePlan.targetReps) : '–'}` : 'No target'}
              </span>
            </div>
            <div className="blocks" aria-hidden="true">
              {Array.from({ length: blockCount }, (_, i) => (
                <i key={i} className={i < activeDone ? 'd' : i === activeDone ? 'c' : ''} />
              ))}
            </div>
          </div>

          {sug && (
            <div className="sug">
              <div className="sug-body">
                <strong>
                  Suggested: <span className="num">{fmtSet(toDisplay(sug.weightKg, unit), unit, sug.reps, timed)}</span>
                </strong>
                <span className="sug-why">{sug.reason}</span>
                <button className="sug-use" onClick={applySuggestion}>
                  Use suggestion
                </button>
              </div>
            </div>
          )}
          {lastSets.length > 0 && (
            <div className="last">
              <span className="cap">Last time</span>
              {lastSets.map((x, i) => (
                <span key={i} className="chip num">
                  {timed ? fmtSet(toDisplay(x.weightKg, unit), unit, x.reps, true) : `${toDisplay(x.weightKg, unit)}×${x.reps}`}
                </span>
              ))}
            </div>
          )}

        </div>
      ) : (
        <div className="hint">Pick an exercise below to start logging sets.</div>
      )}

      <div className="sh">
        <h2>Exercises</h2>
        <span className="r num">
          {draft.sets.length}
          {totalTargetSets ? ` / ${totalTargetSets}` : ''} sets
        </span>
      </div>
      <div className="rows">
        {draft.plan.map((p, i) => {
          const done = draft.sets.filter((s) => s.exerciseId === p.exerciseId).length
          const s = suggestions.get(p.exerciseId)
          const active = p.exerciseId === exerciseId
          const full = p.targetSets > 0 && done >= p.targetSets
          const blocks = p.targetSets || Math.max(done, 1)
          return (
            <SwipeRow key={p.exerciseId} label={nameOf(p.exerciseId)} onDelete={() => removePlanExercise(p.exerciseId)}>
            <div
              className={`pick ex-row${active ? ' cur' : ''}`}
              onClick={() => select(p.exerciseId)}
            >
              <span className="idx">{String(i + 1).padStart(2, '0')}</span>
              <span className="nm">
                <b>
                  <ExerciseLink exerciseId={p.exerciseId} name={nameOf(p.exerciseId)} />
                </b>
                <small>
                  {p.targetSets ? `${p.targetSets} × ${p.targetReps ? (timedOf(p.exerciseId) ? fmtSecs(p.targetReps) : p.targetReps) : '–'}` : 'No target'}
                  {s ? ` · ${toDisplay(s.weightKg, unit)} ${unit}` : ' · No history yet'}
                </small>
              </span>
              <span className="mt" aria-hidden="true">
                {Array.from({ length: Math.min(blocks, 8) }, (_, k) => (
                  <i key={k} className={k < done ? 'd' : ''} />
                ))}
              </span>
              <span className={`frac num${full ? ' full' : ''}`}>
                {done}
                {p.targetSets ? `/${p.targetSets}` : ''}
              </span>
            </div>
            </SwipeRow>
          )
        })}
      </div>
      <button className="link center" onClick={() => setPicking(true)}>
        + Add exercise
      </button>

      {draft.sets.length > 0 && (
        <div className="sh">
          <h2>Logged sets</h2>
          <span className="r num">
            {totalVol > 0 ? `${fmt(totalVol)} ${unit.toUpperCase()}` : ''}
          </span>
        </div>
      )}
      {draft.sets.length > 0 && !hintSeen && <p className="field-hint">Swipe a set left to delete it, or tap the pencil to edit.</p>}
      <div className="log rows">
        {draft.sets.map((s, i) => (
          editIdx === i ? (
            <div key={i} className="log-edit">
              <div className="log-edit-inputs">
                <label>
                  <span className="cap">{timedOf(s.exerciseId) ? `Added weight (${unit})` : `Weight (${unit})`}</span>
                  <input inputMode="decimal" value={eWeight} onChange={(e) => setEWeight(e.target.value)} />
                </label>
                <label>
                  <span className="cap">{timedOf(s.exerciseId) ? 'Seconds' : 'Reps'}</span>
                  <input inputMode="numeric" value={eReps} onChange={(e) => setEReps(e.target.value)} />
                </label>
              </div>
              {editErr && (
                <p className="field-err" role="alert">
                  {editErr}
                </p>
              )}
              <button className="log-edit-btn" onClick={() => setMovingIdx(i)}>
                Exercise: {nameOf(s.exerciseId)} · change
              </button>
              <div className="log-edit-actions">
                <button className="log-edit-btn" onClick={() => setEditIdx(null)}>
                  Cancel
                </button>
                <button className="log-edit-btn solid" onClick={saveEditSet}>
                  Save set
                </button>
              </div>
            </div>
          ) : (
          <SwipeRow key={i} label={`set ${i + 1}`} onDelete={() => removeSet(i)}>
          <div className="log-row">
            <span className="idx">{String(i + 1).padStart(2, '0')}</span>
            <span className="grow">
              <span className="cap log-ex">
                <ExerciseLink exerciseId={s.exerciseId} name={nameOf(s.exerciseId)} />
              </span>
              <span className="set-line">
                {(!timedOf(s.exerciseId) || s.weightKg > 0) && (
                  <>
                    <span className="w num">
                      {timedOf(s.exerciseId) && '+'}
                      {toDisplay(s.weightKg, unit)}
                      <span className="unit">{unit}</span>
                    </span>
                    <span className="x">{timedOf(s.exerciseId) ? '·' : '×'}</span>
                  </>
                )}
                <span className="rp num">
                  {s.reps}
                  <span className="unit">{timedOf(s.exerciseId) ? 'sec' : 'reps'}</span>
                </span>
              </span>
            </span>
            <span className="vol num">{timedOf(s.exerciseId) ? '' : fmt(vol(s.weightKg, s.reps))}</span>
            <button className="icon" aria-label={`Edit set ${i + 1}`} onClick={() => startEditSet(i)}>
              <PencilIcon />
            </button>
          </div>
          </SwipeRow>
          )
        ))}
      </div>
      <div className="finish-zone">
        <button className="primary" onClick={finish} disabled={!draft.sets.length}>
          Finish workout
        </button>
        {!draft.sets.length && <p className="field-hint">Log at least one set to finish.</p>}
        <HoldButton className="link danger center" onConfirm={discard} needsHold={!!draft.sets.length} label="Discard workout">
          Discard
        </HoldButton>
      </div>

      {exerciseId && (
        <div className="pinlog">
          {entryErr && (
            <p className="field-err" role="alert">
              {entryErr}
            </p>
          )}
          {prFlash && (
            <div className="pr-flash" role="status">
              <b>New personal best</b> {prFlash}
            </div>
          )}
          <div className="pin-row">
            {(
            <div className="mini">
              <button aria-label={`Decrease weight by ${step}`} onClick={() => setWeight(bump(weight, -step))}>
                <MinusIcon />
              </button>
              <label className="v">
                <input
                  className="num"
                  aria-label={timed ? `Added weight (${unit})` : `Weight (${unit})`}
                  inputMode="decimal"
                  value={weight}
                  placeholder="0"
                  onChange={(e) => setWeight(e.target.value)}
                />
                <small>{unit}</small>
              </label>
              <button aria-label={`Increase weight by ${step}`} onClick={() => setWeight(bump(weight, step))}>
                <PlusIcon />
              </button>
            </div>
            )}
            <div className="mini">
              <button aria-label={timed ? 'Decrease seconds' : 'Decrease reps'} onClick={() => setReps(bump(reps, timed ? -5 : -1))}>
                <MinusIcon />
              </button>
              <label className="v">
                <input
                  className="num"
                  aria-label={timed ? 'Seconds' : 'Reps'}
                  inputMode="numeric"
                  value={reps}
                  placeholder="0"
                  onChange={(e) => setReps(e.target.value)}
                />
                <small>{timed ? 'seconds' : 'reps'}</small>
              </label>
              <button aria-label={timed ? 'Increase seconds' : 'Increase reps'} onClick={() => setReps(bump(reps, timed ? 5 : 1))}>
                <PlusIcon />
              </button>
            </div>
          </div>
          {timed && (
            <button
              className={`sw-btn${swStart !== null ? ' running' : ''}`}
              onClick={() => {
                if (swStart === null) {
                  setSwNow(Date.now())
                  setSwStart(Date.now())
                } else {
                  setReps(String(Math.max(1, Math.round((Date.now() - swStart) / 1000))))
                  setSwStart(null)
                }
              }}
            >
              {swStart === null ? 'Start stopwatch' : `Stop · ${fmtSecs(Math.max(0, Math.round((swNow - swStart) / 1000)))}`}
            </button>
          )}
          <button className={`add${pulse ? ' pulse' : ''}`} onClick={addSet}>
            <span>Add set {activeDone + 1}</span>
            <span className="num">
              {timed ? fmtSet(parseFloat(weight) || 0, unit, parseInt(reps, 10) || 0, true) : `${weight || 0} × ${reps || 0}`}
            </span>
          </button>
        </div>
      )}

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
      {changing !== null && (
        <ExercisePicker
          title="Change exercise"
          exercises={exercises}
          onClose={() => setChanging(null)}
          onPick={(e) => {
            const from = changing
            setChanging(null)
            changePlanExercise(from, e.id)
          }}
        />
      )}
      {movingIdx !== null && (
        <ExercisePicker
          title="Change exercise"
          exercises={exercises}
          onClose={() => setMovingIdx(null)}
          onPick={(e) => moveEditedSet(e.id)}
        />
      )}
    </>
  )
}
