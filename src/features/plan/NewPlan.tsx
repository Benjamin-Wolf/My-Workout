import { useMemo, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { startPlan } from '../../db/store'
import type { Exercise, Plan, PlanDay, Session } from '../../db/types'
import TemplateBuilder from '../workout/TemplateBuilder'
import { PLAN_LENGTHS, WEEKDAYS, weekOneStartFor } from '../../lib/plan'
import { DAY_COUNTS, EQUIPMENT, GROUPS, buildWeek, type Equipment, type Group } from '../../lib/planBuilder'
import { lastSetsFrom, suggest } from '../../lib/suggest'
import { fmtSecs, isTimed } from '../../lib/timed'
import { toDisplay } from '../../units'
import { useUnit } from '../../useUnit'

interface Props {
  exercises: Exercise[]
  sessions: Session[]
  replacing: boolean
  onClose: () => void
  onCreated: (p: Plan) => void
}

const STEPS = ['Days', 'Length', 'Focus', 'Equipment', 'History', 'Review'] as const

/** A big selectable card used for each answer. */
function Opt({ on, onClick, title, detail }: { on: boolean; onClick: () => void; title: ReactNode; detail?: ReactNode }) {
  return (
    <button className={`plan-opt${on ? ' on' : ''}`} aria-pressed={on} onClick={onClick}>
      <b>{title}</b>
      {detail && <small>{detail}</small>}
    </button>
  )
}

/** Step-by-step plan builder: days, length, focus, equipment, whether to use past history, then a review of the week. */
export default function NewPlan({ exercises, sessions, replacing, onClose, onCreated }: Props) {
  const { unit } = useUnit()
  const [step, setStep] = useState(0)
  const [perWeek, setPerWeek] = useState<number | null>(null)
  const [weeks, setWeeks] = useState<number | null>(null)
  const [focusMode, setFocusMode] = useState<'full' | 'groups' | null>(null)
  const [groups, setGroups] = useState<Group[]>([])
  const [equipment, setEquipment] = useState<Equipment | null>(null)
  const [useHistory, setUseHistory] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)
  // Days edited on the review step; dropped if an earlier answer changes (the week is rebuilt).
  const [custom, setCustom] = useState<{ sig: string; days: PlanDay[] } | null>(null)
  const [editing, setEditing] = useState<number | null>(null)

  const focus = focusMode === 'full' ? 'full' : groups
  const generated = useMemo(
    () => (perWeek && focusMode && equipment ? buildWeek(perWeek, focusMode === 'full' ? 'full' : groups, equipment) : []),
    [perWeek, focusMode, groups, equipment],
  )
  const sig = JSON.stringify([perWeek, focusMode, groups, equipment])
  const days = custom?.sig === sig ? custom.days : generated
  const nameOf = (id: string) => exercises.find((e) => e.id === id)?.name ?? 'Unknown'
  const answered = [perWeek !== null, weeks !== null, focusMode === 'full' || (focusMode === 'groups' && groups.length > 0), equipment !== null, useHistory !== null, true]
  const toggleGroup = (g: Group) => setGroups((gs) => (gs.includes(g) ? gs.filter((x) => x !== g) : [...gs, g]))
  const scrollTop = () => document.querySelector('.plan-wiz-body')?.scrollTo(0, 0)
  const go = (d: number) => {
    setStep((s) => s + d)
    setTimeout(scrollTop, 0)
  }

  const create = async () => {
    if (!perWeek || !weeks || !equipment || useHistory === null) return
    setBusy(true)
    const now = Date.now()
    const plan: Plan = { id: `plan-${now}`, createdAt: now, weekOneStart: weekOneStartFor(now), weeks, days, focus, equipment, useHistory }
    await startPlan(plan)
    onCreated(plan)
  }

  const body = () => {
    switch (STEPS[step]) {
      case 'Days':
        return (
          <>
            <h2 className="plan-q">How many days a week do you want to work out?</h2>
            <div className="plan-days" role="group" aria-label="Days per week">
              {DAY_COUNTS.map((n) => (
                <button key={n} className={n === perWeek ? 'on' : ''} aria-pressed={n === perWeek} onClick={() => setPerWeek(n)}>
                  <b>{n}</b>
                  <small>days</small>
                </button>
              ))}
            </div>
          </>
        )
      case 'Length':
        return (
          <>
            <h2 className="plan-q">How long should the plan run?</h2>
            {PLAN_LENGTHS.map((l) => (
              <Opt key={l.weeks} on={l.weeks === weeks} onClick={() => setWeeks(l.weeks)} title={l.label} detail={`${l.weeks} weeks`} />
            ))}
          </>
        )
      case 'Focus':
        return (
          <>
            <h2 className="plan-q">What do you want to focus on?</h2>
            <Opt
              on={focusMode === 'full'}
              onClick={() => setFocusMode('full')}
              title="Full body"
              detail="A balanced split like push, pull and legs, with abs here and there"
            />
            <Opt
              on={focusMode === 'groups'}
              onClick={() => setFocusMode('groups')}
              title="Specific muscle groups"
              detail="About half your workouts train these; the rest work other muscles to keep you balanced"
            />
            {focusMode === 'groups' && (
              <div className="plan-groups" role="group" aria-label="Muscle groups">
                {GROUPS.map((g) => (
                  <button key={g} className={groups.includes(g) ? 'on' : ''} aria-pressed={groups.includes(g)} onClick={() => toggleGroup(g)}>
                    {g}
                  </button>
                ))}
              </div>
            )}
            {focusMode === 'groups' && !groups.length && <p className="field-hint">Pick at least one group.</p>}
          </>
        )
      case 'Equipment':
        return (
          <>
            <h2 className="plan-q">What can you train with?</h2>
            {EQUIPMENT.map((e) => (
              <Opt key={e.id} on={equipment === e.id} onClick={() => setEquipment(e.id)} title={e.label} detail={e.detail} />
            ))}
          </>
        )
      case 'History':
        return (
          <>
            <h2 className="plan-q">Use your workout history for starting weights?</h2>
            <Opt
              on={useHistory === true}
              onClick={() => setUseHistory(true)}
              title="Yes, use my history"
              detail={
                sessions.length
                  ? `Lifts you've logged before start from your last weights (${sessions.length} workouts on record)`
                  : "You haven't logged any workouts yet, so every lift starts fresh for now"
              }
            />
            <Opt
              on={useHistory === false}
              onClick={() => setUseHistory(false)}
              title="No, start fresh"
              detail="You pick each lift's weight the first time you do it; after that the plan steps it up"
            />
          </>
        )
      case 'Review':
        return (
          <>
            <h2 className="plan-q">Your week</h2>
            <p className="plan-help">
              {perWeek} days a week for {weeks} weeks · {focusMode === 'full' ? 'Full body' : groups.join(', ')} ·{' '}
              {EQUIPMENT.find((e) => e.id === equipment)?.label}. Days are a suggestion: do them in any order, and change
              exercises during any workout.
            </p>
            {days.map((d, i) => (
              <div key={i} className="card plan-rev">
                <div className="plan-rev-h">
                  <span className="cap">{WEEKDAYS[d.weekday]}</span>
                  <b>{d.name}</b>
                  <button className="link" aria-label={`Edit ${d.name}`} onClick={() => setEditing(i)}>
                    Edit
                  </button>
                </div>
                <ul>
                  {d.exercises.map((e) => {
                    const timed = isTimed(exercises, e.exerciseId)
                    const sug = useHistory ? suggest(lastSetsFrom(sessions, e.exerciseId), unit, e.targetReps, timed) : null
                    return (
                      <li key={e.exerciseId}>
                        <span>{nameOf(e.exerciseId)}</span>
                        <small className="num">
                          {e.targetSets} × {timed ? fmtSecs(e.targetReps) : e.targetReps}
                          {sug && sug.weightKg > 0 ? ` · ${toDisplay(sug.weightKg, unit)} ${unit}` : ''}
                        </small>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </>
        )
    }
  }

  const last = step === STEPS.length - 1
  if (editing !== null && days[editing]) {
    const day = days[editing]
    return createPortal(
      <div className="sheet" role="dialog" aria-label="Edit plan workout">
        <div className="sheet-list plan-wiz-body">
          <TemplateBuilder
            template={{ id: `draft-day-${editing}`, name: day.name, builtIn: false, exercises: day.exercises }}
            exercises={exercises}
            isNew={false}
            canDelete={false}
            heading="Edit plan workout"
            onSave={(t) => setCustom({ sig, days: days.map((d, i) => (i === editing ? { ...d, name: t.name, exercises: t.exercises } : d)) })}
            onDone={() => setEditing(null)}
          />
        </div>
      </div>,
      document.body,
    )
  }
  // Portaled to <body> like the other sheets: inside <main> (a touch-scrolling container) iOS Safari draws the
  // tab bar over a fixed sheet, hiding its bottom buttons.
  return createPortal(
    <div className="sheet" role="dialog" aria-label="New plan">
      <div className="sheet-head">
        <strong>New plan</strong>
        <button className="link" onClick={onClose}>
          Cancel
        </button>
      </div>
      <div className="plan-wiz-prog">
        <span className="cap">
          Step {step + 1} of {STEPS.length}
        </span>
        <div className="bar">
          <i style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
        </div>
      </div>
      <div className="sheet-list plan-wiz-body">{body()}</div>
      <div className="plan-form-foot">
        {last && replacing && <p className="field-hint">Starting a new plan ends your current one. Logged workouts stay in History.</p>}
        <div className="plan-wiz-nav">
          {step > 0 && (
            <button className="secondary" onClick={() => go(-1)}>
              Back
            </button>
          )}
          {last ? (
            <button className="primary" onClick={create} disabled={busy || !days.length}>
              Start plan
            </button>
          ) : (
            <button className="primary" onClick={() => go(1)} disabled={!answered[step]}>
              Next
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
