export const DEFAULT_REST_SECONDS = 60
export const REST_STEP_SECONDS = 15

/** Whole seconds left until `endsAt` (never negative). */
export const remainingSeconds = (endsAt: number, now: number) => Math.max(0, Math.ceil((endsAt - now) / 1000))

/** New end time after +/- seconds. A timer that already hit zero restarts from now, not from the moment it ended. */
export const extendRest = (endsAt: number, now: number, deltaSeconds: number) => Math.max(endsAt, now) + deltaSeconds * 1000

/** 75 -> "1:15" */
export const formatClock = (seconds: number) => {
  const s = Math.max(0, Math.floor(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

const REST_KEY = 'rest-seconds'
const ENDS_KEY = 'rest-ends-at'
const SOUND_KEY = 'rest-sound'
const VIBRATE_KEY = 'rest-vibrate'

/** The user's chosen rest length in seconds (setting, default 60). */
export const getRestSeconds = () => {
  const n = Number(localStorage.getItem(REST_KEY))
  return n >= 15 && n <= 600 ? n : DEFAULT_REST_SECONDS
}
export const setRestSeconds = (s: number) => localStorage.setItem(REST_KEY, String(Math.min(600, Math.max(15, s))))

export const getRestSound = () => localStorage.getItem(SOUND_KEY) !== 'off'
export const setRestSound = (on: boolean) => localStorage.setItem(SOUND_KEY, on ? 'on' : 'off')
export const getRestVibrate = () => localStorage.getItem(VIBRATE_KEY) !== 'off'
export const setRestVibrate = (on: boolean) => localStorage.setItem(VIBRATE_KEY, on ? 'on' : 'off')

/**
 * 'pause' = music pauses for the beep, then resumes; 'mix' = beep plays on top of music;
 * 'quiet' = Web Audio beep that follows the silent switch.
 */
export type BeepMode = 'pause' | 'mix' | 'quiet'
export const getBeepMode = (): BeepMode => {
  const m = localStorage.getItem('rest-beep-mode')
  return m === 'mix' || m === 'quiet' ? m : 'pause'
}
export const setBeepMode = (m: BeepMode) => localStorage.setItem('rest-beep-mode', m)

/** The running rest timer survives tab switches and reloads; a timer that ended long ago is dropped. */
export const loadRestEndsAt = (now = Date.now()): number | null => {
  const n = Number(localStorage.getItem(ENDS_KEY))
  return n && n > now - 10 * 60 * 1000 ? n : null
}
export const saveRestEndsAt = (t: number | null) =>
  t === null ? localStorage.removeItem(ENDS_KEY) : localStorage.setItem(ENDS_KEY, String(t))
