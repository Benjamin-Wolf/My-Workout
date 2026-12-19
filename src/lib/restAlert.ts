import { getBeepMode, getRestSound, getRestVibrate } from './rest'

/** A short three-beep WAV, generated once. Played through an <audio> element (not WebAudio) so it is less likely to be muted on iPhone. */
function beepUrl(): string {
  const rate = 22050
  const beep = Math.floor(rate * 0.14)
  const gap = Math.floor(rate * 0.1)
  const n = (beep + gap) * 3
  const buf = new ArrayBuffer(44 + n * 2)
  const v = new DataView(buf)
  const str = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)))
  str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVEfmt ')
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true)
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true)
  str(36, 'data'); v.setUint32(40, n * 2, true)
  for (let i = 0; i < n; i++) {
    const k = i % (beep + gap)
    const env = k < beep ? Math.min(1, k / 200, (beep - k) / 400) : 0
    v.setInt16(44 + i * 2, Math.sin((2 * Math.PI * (k < beep && Math.floor(i / (beep + gap)) % 2 ? 1319 : 988) * k) / rate) * env * 1.0 * 32767, true)
  }
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }))
}

let audio: HTMLAudioElement | null = null
const el = () => (audio ??= new Audio(beepUrl()))

/**
 * iOS lets a page choose how its audio treats other apps' audio (Safari 16.4+). 'transient' means
 * "short sound": music keeps playing / is ducked and carries on afterwards instead of being stopped.
 */
type AudioSessionNav = Navigator & { audioSession?: { type: string } }
// Note: don't switch back to 'auto' after a beep. Changing the session category again makes iOS stop other apps' music.
const setSession = (type: 'transient' | 'transient-solo') => {
  const s = (navigator as AudioSessionNav).audioSession
  if (s) {
    try {
      s.type = type
    } catch {
      /* unsupported value: ignore */
    }
  }
}

/** 'transient-solo' pauses other audio and lets it resume afterwards; 'transient' just mixes in. */
const sessionFor = () => (getBeepMode() === 'mix' ? 'transient' : 'transient-solo')

let ctx: AudioContext | null = null

/** Call from a tap (e.g. Add set): iOS only lets audio play later if it was started by a user gesture. */
export function primeAlert() {
  if (getBeepMode() === 'quiet') {
    ctx ??= new AudioContext()
    void ctx.resume()
    return
  }
  setSession(sessionFor())
  const a = el()
  a.muted = true
  a.play()
    .then(() => {
      a.pause()
      a.currentTime = 0
      a.muted = false
    })
    .catch(() => {
      a.muted = false
    })
}

export const canVibrate = () => typeof navigator !== 'undefined' && 'vibrate' in navigator

function playWebAudio() {
  ctx ??= new AudioContext()
  void ctx.resume()
  const t0 = ctx.currentTime
  for (let i = 0; i < 3; i++) {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.frequency.value = 988
    o.connect(g).connect(ctx.destination)
    const s = t0 + i * 0.24
    g.gain.setValueAtTime(0, s)
    g.gain.linearRampToValueAtTime(0.5, s + 0.01)
    g.gain.linearRampToValueAtTime(0, s + 0.14)
    o.start(s)
    o.stop(s + 0.16)
  }
}

/** Sound and/or vibration, per the user's settings. */
export function playAlert(force = false) {
  if (force || getRestSound()) {
    if (getBeepMode() === 'quiet') playWebAudio()
    else {
      setSession(sessionFor())
      const a = el()
      a.muted = false
      a.currentTime = 0
      a.play().catch(() => {})
    }
  }
  if ((force || getRestVibrate()) && canVibrate()) navigator.vibrate([200, 100, 200, 100, 200])
}
