import { useState } from 'react'
import { ACCENTS, THEME_KEY, applyAccent, fillOf, getStoredAccentId, type AccentGroup } from '../theme'
import './themePicker.css'

const GROUPS: AccentGroup[] = ['Solid', 'Gradient', 'Matte']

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
      <div className="tp-card" role="radiogroup" aria-label="Accent color">
        {GROUPS.map((g) => (
          <div key={g} className="tp-group">
            <span className="tp-label">{g}</span>
            <div className={`tp-row${g === 'Gradient' ? ' tp-wide' : ''}`}>
              {ACCENTS.filter((a) => a.group === g).map((a) => (
                <button
                  key={a.id}
                  role="radio"
                  aria-checked={a.id === id}
                  aria-label={a.name}
                  className={`tp-swatch${a.id === id ? ' on' : ''}`}
                  style={{ ['--sw' as string]: a.accent }}
                  onClick={() => pick(a.id)}
                >
                  <span className="tp-dot" style={{ background: fillOf(a) }} />
                  <span className="tp-name">{a.name}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
