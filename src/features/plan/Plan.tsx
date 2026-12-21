import { useEffect, useMemo, useState } from 'react'
import HoldButton from '../../components/HoldButton'
import { CalendarIcon, CheckIcon, PencilIcon } from '../../components/Icons'
import TemplateBuilder from '../workout/TemplateBuilder'
import { getActivePlan, listExercises, listSessions, savePlan } from '../../db/store'
import type { Exercise, Plan as PlanT, Session } from '../../db/types'
import { hasDraft } from '../../lib/draft'
import { WEEKDAYS, addDays, planStatus, type PlanDayStatus, type PlanWeek } from '../../lib/plan'
import { EQUIPMENT } from '../../lib/planBuilder'
import NewPlan from './NewPlan'
import './plan.css'

interface Props {
  /** Start day `dayIndex` of `plan` in the Workout tab. */
  onStart: (plan: PlanT, dayIndex: number) => void
  onOpenWorkout: () => void
}

const fmtDate = (ts: number) => new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
/** Weeks listed one by one before the rest fold into a "Weeks 6 – 16" row. */
const AHEAD = 2

export default function Plan({ onStart, onOpenWorkout }: Props) {
  const [plan, setPlan] = useState<PlanT | null | undefined>(undefined)
  const [sessions, setSessions] = useState<Session[]>([])
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [creating, setCreating] = useState(false)
  const [now] = useState(() => Date.now())
  const [open, setOpen] = useState<Set<number> | null>(null)
  const [showAll, setShowAll] = useState(false)
  const [busy] = useState(hasDraft)
  const [editing, setEditing] = useState<number | null>(null)

  useEffect(() => {
    getActivePlan().then(setPlan)
    listSessions().then(setSessions)
    listExercises().then(setExercises)
  }, [])

  const status = useMemo(() => (plan ? planStatus(plan, sessions, now) : null), [plan, sessions, now])

  if (plan === undefined) return null

  // Editing one of the plan's workouts: the same editor as saved workouts; changes apply to every week.
  if (plan && editing !== null && plan.days[editing]) {
    const day = plan.days[editing]
    return (
      <>
        <TemplateBuilder
          template={{ id: `${plan.id}-day-${editing}`, name: day.name, builtIn: false, exercises: day.exercises }}
          exercises={exercises}
          isNew={false}
          canDelete={false}
          heading="Edit plan workout"
          onSave={async (t) => {
            const p = { ...plan, days: plan.days.map((d, i) => (i === editing ? { ...d, name: t.name, exercises: t.exercises } : d)) }
            await savePlan(p)
            setPlan(p)
          }}
          onDone={() => setEditing(null)}
        />
        <p className="field-hint">Changes apply to this workout in every week of the plan. Logged workouts aren't changed.</p>
      </>
    )
  }

  const form = creating && (
    <NewPlan
      exercises={exercises}
      sessions={sessions}
      replacing={!!plan}
      onClose={() => setCreating(false)}
      onCreated={(p) => {
        setCreating(false)
        setPlan(p)
        setOpen(null)
        setShowAll(false)
      }}
    />
  )

  if (!plan || !status) {
    return (
      <>
        <h1>Plan</h1>
        <div className="empty plan-empty">
          <CalendarIcon />
          <strong>Follow a plan</strong>
          <p>
            Pick how long and how many days a week. The app lays out your workouts week by week, and the weights step up as you hit
            your reps.
          </p>
        </div>
        <button className="primary" onClick={() => setCreating(true)}>
          Create a plan
        </button>
        {form}
      </>
    )
  }

  const { weeks, current, finished, next, doneTotal, total } = status
  const openSet = open ?? new Set(finished ? [] : [current])
  const toggle = (w: number) =>
    setOpen(() => {
      const s = new Set(openSet)
      if (s.has(w)) s.delete(w)
      else s.add(w)
      return s
    })
  const lastShown = showAll ? weeks.length - 1 : Math.min(weeks.length - 1, Math.max(current, 0) + AHEAD)
  const hidden = weeks.length - 1 - lastShown

  const dayRow = (w: PlanWeek, d: PlanDayStatus) => {
    const isCur = w.index === current
    const isNext = isCur && next?.index === d.index
    const status = d.session
      ? `Done · ${fmtDate(d.session.startedAt)}`
      : w.index < current
        ? 'Missed'
        : isNext
          ? 'Up next'
          : isCur
            ? 'Not done yet'
            : 'Upcoming'
    return (
      <div key={d.index} className={`plan-day${d.session ? ' done' : ''}`}>
        <span className="d">{WEEKDAYS[d.day.weekday]}</span>
        <span className="n">
          <b>{d.day.name}</b>
          <small>
            {status} · {d.day.exercises.length} exercises
          </small>
        </span>
        <button className="icon plan-edit" aria-label={`Edit ${d.day.name}`} onClick={() => { setEditing(d.index); document.querySelector('main')?.scrollTo(0, 0) }}>
          <PencilIcon />
        </button>
        {d.session ? (
          <span className="plan-chk ok" aria-label="Done">
            <CheckIcon />
          </span>
        ) : isCur ? (
          <button
            className={`plan-go${isNext ? '' : ' ghost'}`}
            onClick={() => (busy ? onOpenWorkout() : onStart(plan, d.index))}
            aria-label={`Start ${d.day.name}`}
          >
            Start
          </button>
        ) : (
          <span className="plan-chk" aria-hidden="true" />
        )}
      </div>
    )
  }

  return (
    <>
      <div className="plan-head">
        <h1>Plan</h1>
        <button className="link" onClick={() => setCreating(true)}>
          New plan
        </button>
      </div>
      <div className="cap">
        {plan.days.length} days a week · {plan.weeks} weeks · started {fmtDate(plan.createdAt)}
      </div>
      <div className="cap plan-meta">
        {plan.focus === 'full' ? 'Full body' : plan.focus.join(', ')} · {EQUIPMENT.find((e) => e.id === plan.equipment)?.label}
      </div>
      <div className="bar plan-bar" role="progressbar" aria-valuenow={doneTotal} aria-valuemax={total} aria-label="Workouts done">
        <i style={{ width: `${(doneTotal / total) * 100}%` }} />
      </div>
      <div className="plan-sum">
        <b>{finished ? 'Plan complete' : `Week ${current + 1} of ${plan.weeks}`}</b>
        <span className="num">
          {doneTotal} / {total} workouts
        </span>
      </div>
      {busy && !finished && (
        <div className="nudge plan-note">
          A workout is in progress. Finish it in the Workout tab before starting the next one.
        </div>
      )}
      {!finished && !next && (
        <div className="nudge plan-note">
          Week {current + 1} done. {current + 1 < plan.weeks ? `Week ${current + 2} opens Monday.` : 'That was the last week.'}
        </div>
      )}
      {finished && (
        <div className="nudge plan-note">
          You finished all {plan.weeks} weeks. Start a new plan to keep going.
        </div>
      )}
      <p className="plan-help">
        {plan.useHistory
          ? 'Weights start from your logged history, then step up each time you hit all your reps.'
          : "You pick each lift's weight the first time you do it in this plan, then it steps up each time you hit all your reps."}{' '}
        Tap the pencil to change a workout for every week, or swap exercises during any workout.
      </p>

      <div className="plan-weeks">
        {weeks.slice(0, lastShown + 1).map((w) => {
          const isOpen = openSet.has(w.index)
          const label =
            w.index === current
              ? `${w.done} / ${plan.days.length} done · this week`
              : w.index < current
                ? `${w.done} / ${plan.days.length} done`
                : `${fmtDate(w.start)} – ${fmtDate(addDays(w.start, 6))}`
          return (
            <div key={w.index} className={`plan-wk${w.index === current ? ' cur' : ''}`}>
              <button className="plan-wk-h" aria-expanded={isOpen} onClick={() => toggle(w.index)}>
                <b>Week {w.index + 1}</b>
                <span>{label}</span>
              </button>
              {isOpen && w.days.map((d) => dayRow(w, d))}
            </div>
          )
        })}
        {hidden > 0 && (
          <div className="plan-wk">
            <button className="plan-wk-h" onClick={() => setShowAll(true)}>
              <b>
                Weeks {lastShown + 2}
                {hidden > 1 ? ` – ${weeks.length}` : ''}
              </b>
              <span>Show</span>
            </button>
          </div>
        )}
      </div>

      <HoldButton
        className="plan-end"
        label="End plan"
        onConfirm={async () => {
          await savePlan({ ...plan, endedAt: Date.now() })
          setPlan(null)
        }}
      >
        Hold to end plan
      </HoldButton>
      {form}
    </>
  )
}
