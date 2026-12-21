import type { Plan, PlanDay, Session } from '../db/types'

export const PLAN_LENGTHS = [
  { label: '1 month', weeks: 4 },
  { label: '2 months', weeks: 8 },
  { label: '3 months', weeks: 12 },
  { label: '4 months', weeks: 16 },
  { label: '6 months', weeks: 24 },
] as const
export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

/** Local midnight of the Monday of the week containing `ts`. */
export function mondayOf(ts: number): number {
  const d = new Date(ts)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d.getTime()
}

/** Add whole days in local time (safe across daylight-saving changes). */
export function addDays(ts: number, days: number): number {
  const d = new Date(ts)
  d.setDate(d.getDate() + days)
  return d.getTime()
}

/**
 * Week 1 starts this Monday, or next Monday when the plan is made Friday to Sunday
 * (so week 1 isn't a two-day stub). Workouts done before then count toward week 1.
 */
export function weekOneStartFor(now: number): number {
  const dow = (new Date(now).getDay() + 6) % 7 // 0 = Monday
  const monday = mondayOf(now)
  return dow >= 4 ? addDays(monday, 7) : monday
}

/** 0-based plan week containing `ts`; before week 1 counts as week 1. May be >= plan.weeks once the plan is over. */
export function weekIndex(plan: Plan, ts: number): number {
  const days = Math.round((mondayOf(ts) - plan.weekOneStart) / 86_400_000)
  return Math.max(0, Math.floor(days / 7))
}

export interface PlanDayStatus {
  day: PlanDay
  index: number
  session?: Session
}
export interface PlanWeek {
  index: number
  start: number
  days: PlanDayStatus[]
  done: number
}
export interface PlanStatus {
  weeks: PlanWeek[]
  /** 0-based current week; equals plan.weeks when the plan is over. */
  current: number
  finished: boolean
  /** Next workout to do this week (the first one not done yet), or null if the week is complete or the plan is over. */
  next: PlanDayStatus | null
  doneTotal: number
  total: number
}

/** Where the plan stands: which days of which weeks have a logged session. Order within a week is flexible. */
export function planStatus(plan: Plan, sessions: Session[], now: number): PlanStatus {
  const weeks: PlanWeek[] = Array.from({ length: plan.weeks }, (_, w) => ({
    index: w,
    start: addDays(plan.weekOneStart, w * 7),
    days: plan.days.map((day, index) => ({ day, index })),
    done: 0,
  }))
  const mine = sessions.filter((s) => s.planId === plan.id && s.planDay !== undefined).sort((a, b) => a.startedAt - b.startedAt)
  for (const s of mine) {
    const wk = weeks[weekIndex(plan, s.startedAt)]
    const slot = wk?.days[s.planDay!]
    if (slot && !slot.session) {
      slot.session = s
      wk.done++
    }
  }
  const current = Math.min(weekIndex(plan, now), plan.weeks)
  const finished = current >= plan.weeks
  const next = finished ? null : (weeks[current].days.find((d) => !d.session) ?? null)
  return {
    weeks,
    current,
    finished,
    next,
    doneTotal: weeks.reduce((n, w) => n + w.done, 0),
    total: plan.weeks * plan.days.length,
  }
}

/**
 * The sessions that suggestions in this plan's workouts may learn from: everything when the user shared their
 * history, otherwise only this plan's own sessions (so each lift starts blank and is picked on the day).
 */
export function historyFor(plan: Plan, sessions: Session[]): Session[] {
  return plan.useHistory ? sessions : sessions.filter((s) => s.planId === plan.id)
}
