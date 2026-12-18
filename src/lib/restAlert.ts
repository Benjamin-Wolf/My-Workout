import { getRestSound, getRestVibrate } from './rest'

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
    v.setInt16(44 + i * 2, Math.sin((2 * Math.PI * 988 * k) / rate) * env * 0.7 * 32767, true)
  }
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }))
}

let audio: HTMLAudioElement | null = null
const el = () => (audio ??= new Audio(beepUrl()))

/** Call from a tap (e.g. Add set): iOS only lets audio play later if it was started by a user gesture. */
export function primeAlert() {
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

/** Sound and/or vibration, per the user's settings. */
export function playAlert(force = false) {
  if ((force || getRestSound())) {
    const a = el()
    a.muted = false
    a.currentTime = 0
    a.play().catch(() => {})
  }
  if ((force || getRestVibrate()) && canVibrate()) navigator.vibrate([200, 100, 200, 100, 200])
}
