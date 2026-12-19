import type { Session } from '../db/types'

/** Total volume (sum of weight x reps) of a session, in kg. Display-only. */
export function sessionVolumeKg(s: Session, timed?: (exerciseId: string) => boolean): number {
  // Timed sets store seconds in `reps`, so weight x reps is meaningless for them.
  return s.sets.reduce((sum, x) => sum + (timed?.(x.exerciseId) ? 0 : x.weightKg * x.reps), 0)
}

/** Session length in whole minutes, or null when it was never finished / looks invalid. */
export function sessionMinutes(s: Session): number | null {
  if (!s.endedAt || s.endedAt <= s.startedAt) return null
  const min = Math.round((s.endedAt - s.startedAt) / 60000)
  return min >= 1 && min < 24 * 60 ? min : null
}

/** The heaviest set of a session (most reps on ties), or null when empty. */
export function topSetOf(s: Session, timed?: (exerciseId: string) => boolean) {
  let top: Session['sets'][number] | null = null
  // Prefer rep-based sets; a session of only holds falls back to its longest hold.
  const pool = s.sets.filter((x) => !timed?.(x.exerciseId))
  const sets = pool.length ? pool : s.sets
  for (const x of sets) {
    if (!top || x.weightKg > top.weightKg || (x.weightKg === top.weightKg && x.reps > top.reps)) top = x
  }
  return top
}

/** Group sessions (already sorted newest first) by calendar month, preserving order. */
export function groupByMonth(sessions: Session[]): { key: string; t: number; sessions: Session[] }[] {
  const out: { key: string; t: number; sessions: Session[] }[] = []
  for (const s of sessions) {
    const d = new Date(s.startedAt)
    const key = `${d.getFullYear()}-${d.getMonth()}`
    const last = out[out.length - 1]
    if (last && last.key === key) last.sessions.push(s)
    else out.push({ key, t: s.startedAt, sessions: [s] })
  }
  return out
}

/** "52 min" / "1 h 05 min". */
export function formatMinutes(min: number): string {
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m ? `${h} h ${String(m).padStart(2, '0')} min` : `${h} h`
}

/** Compact number: 12,450 -> "12.5k" once >= 10,000; otherwise grouped. */
export function formatCompact(n: number): string {
  const r = Math.round(n)
  if (r >= 10000) return `${Math.round(r / 100) / 10}k`
  return r.toLocaleString('en-US')
}

export type RangeKey = '1M' | '3M' | '6M' | 'All'
const RANGE_DAYS: Record<RangeKey, number> = { '1M': 30, '3M': 91, '6M': 182, All: Infinity }

/** Keep items whose time t is within the range ending at `now`. Always keeps at least the newest item. */
export function inRange<T extends { t: number }>(items: T[], range: RangeKey, now: number): T[] {
  const cutoff = now - RANGE_DAYS[range] * 86400000
  const kept = items.filter((i) => i.t >= cutoff)
  return kept.length || !items.length ? kept : [items[items.length - 1]]
}

/** Percent change from first to last, or null if not computable. */
export function percentChange(first: number, last: number): number | null {
  return first > 0 ? ((last - first) / first) * 100 : null
}

/** Each value as a fraction (0..1) of the largest one; all zeros stay 0. Display-only (month share bars). */
export function shareOfMax(values: number[]): number[] {
  const max = Math.max(0, ...values)
  return values.map((v) => (max > 0 ? v / max : 0))
}

/** Average sessions per week over the span between the oldest and newest session (span floored at one week). */
export function sessionsPerWeek(times: number[]): number {
  if (!times.length) return 0
  const span = Math.max(...times) - Math.min(...times)
  return times.length / Math.max(1, span / (7 * 86400000))
}
