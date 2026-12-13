import { useState } from 'react'
import { ACCENTS, THEME_KEY, applyAccent, getStoredAccentId } from '../theme'
import './themePicker.css'

export default function ThemePicker() {
  const [id, setId] = useState(getStoredAccentId)
  const pick = (next: string) => {
    localStorage.setItem(THEME_KEY, next)
    applyAccent(next)
    setId(next)
  }
  return (
    <section className="tp">
      <h2>Appearance</h2>
      <div className="tp-card">
        <span className="tp-label">Accent color</span>
        <div className="tp-row" role="radiogroup" aria-label="Accent color">
          {ACCENTS.map((a) => (
            <button
              key={a.id}
              role="radio"
              aria-checked={a.id === id}
              aria-label={a.name}
              className={`tp-swatch${a.id === id ? ' on' : ''}`}
              style={{ ['--sw' as string]: a.accent }}
              onClick={() => pick(a.id)}
            >
              <span className="tp-dot" />
              <span className="tp-name">{a.name}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
