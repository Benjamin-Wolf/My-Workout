import { useState } from 'react'
import { REST_STEP_SECONDS, formatClock, getBeepMode, getRestSeconds, getRestSound, getRestVibrate, setBeepMode, setRestSeconds, setRestSound, setRestVibrate, type BeepMode } from '../lib/rest'
import { canVibrate, playAlert, primeAlert } from '../lib/restAlert'
import './restSettings.css'

export default function RestSettings() {
  const [secs, setSecs] = useState(getRestSeconds)
  const [sound, setSound] = useState(getRestSound)
  const [vibrate, setVibrate] = useState(getRestVibrate)
  const [mode, setMode] = useState<BeepMode>(getBeepMode)
  const change = (d: number) => {
    const n = Math.min(600, Math.max(15, secs + d))
    setSecs(n)
    setRestSeconds(n)
  }
  return (
    <div className="lib-card rs">
      <div className="rs-row">
        <div className="grow">
          <span className="mc">Rest timer</span>
          <span className="lib-card-title">Default rest</span>
        </div>
        <div className="rs-step">
          <button aria-label="Shorter rest" onClick={() => change(-REST_STEP_SECONDS)} disabled={secs <= 15}>
            −
          </button>
          <b className="mn" aria-live="polite">
            {formatClock(secs)}
          </b>
          <button aria-label="Longer rest" onClick={() => change(REST_STEP_SECONDS)} disabled={secs >= 600}>
            +
          </button>
        </div>
      </div>
      <div className="rs-row">
        <span className="grow">Sound when rest ends</span>
        <button
          className={`rs-sw${sound ? ' on' : ''}`}
          role="switch"
          aria-checked={sound}
          aria-label="Sound when rest ends"
          onClick={() => {
            setSound(!sound)
            setRestSound(!sound)
          }}
        >
          <i />
        </button>
      </div>
      {sound && (
        <>
          <div className="rs-modes" role="group" aria-label="Beep style">
            {(
              [
                ['mix', 'Over music'],
                ['pause', 'Pause music'],
                ['quiet', 'Silent switch'],
              ] as [BeepMode, string][]
            ).map(([m, label]) => (
              <button
                key={m}
                className={mode === m ? 'on' : ''}
                aria-pressed={mode === m}
                onClick={() => {
                  setMode(m)
                  setBeepMode(m)
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="rs-note">
            {mode === 'pause' && 'Your music pauses for the beep. Some apps, including Spotify, may not start again by themselves.'}
            {mode === 'mix' && 'The beep plays on top of your music, which keeps playing.'}
            {mode === 'quiet' && 'Plays through your phone speaker but stays silent when the ring/silent switch is on.'}
          </p>
        </>
      )}
      {canVibrate() && (
        <div className="rs-row">
          <span className="grow">Vibrate when rest ends</span>
          <button
            className={`rs-sw${vibrate ? ' on' : ''}`}
            role="switch"
            aria-checked={vibrate}
            aria-label="Vibrate when rest ends"
            onClick={() => {
              setVibrate(!vibrate)
              setRestVibrate(!vibrate)
            }}
          >
            <i />
          </button>
        </div>
      )}
      <button
        className="rs-test"
        onClick={() => {
          primeAlert()
          setTimeout(() => playAlert(true), 150)
        }}
      >
        Test alert
      </button>
    </div>
  )
}
