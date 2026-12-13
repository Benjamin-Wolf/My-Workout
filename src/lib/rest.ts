export const DEFAULT_REST_SECONDS = 90
export const REST_STEP_SECONDS = 15

/** Whole seconds left until `endsAt` (never negative). */
export const remainingSeconds = (endsAt: number, now: number) => Math.max(0, Math.ceil((endsAt - now) / 1000))

/** 75 -> "1:15" */
export const formatClock = (seconds: number) => {
  const s = Math.max(0, Math.floor(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
