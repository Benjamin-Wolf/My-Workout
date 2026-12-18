import { useState } from 'react'
import { createPortal } from 'react-dom'
import demos from '../db/demos.json'
import './exerciseInfo.css'

interface Demo {
  images: string[]
  muscles: string[]
  steps: string[]
}
const DEMOS = demos as Record<string, Demo>

/** Small "?" button that opens a pop-up with the exercise's photos, muscles and steps. Renders nothing if there is no demo (e.g. custom exercises). */
export default function InfoButton({ exerciseId, name }: { exerciseId: string; name: string }) {
  const [open, setOpen] = useState(false)
  const demo = DEMOS[exerciseId]
  if (!demo) return null
  return (
    <>
      <button
        type="button"
        className="info-btn"
        aria-label={`How to do ${name}`}
        onClick={(e) => {
          e.stopPropagation()
          setOpen(true)
        }}
      >
        ?
      </button>
      {open &&
        createPortal(
          <div className="sheet info-sheet" role="dialog" aria-label={`${name} demo`} onClick={(e) => e.stopPropagation()}>
            <div className="sheet-head">
              <strong>{name}</strong>
              <button className="link" onClick={() => setOpen(false)}>
                Close
              </button>
            </div>
            <div className="info-body">
              <div className={`info-photos${demo.images.length > 1 ? ' two' : ''}`}>
                {demo.images.map((f, i) => (
                  <img key={f} src={`${import.meta.env.BASE_URL}exercises/${f}`} alt={`${name}, ${i === 0 ? 'start' : 'end'} position`} />
                ))}
              </div>
              <div className="info-muscles">
                {demo.muscles.map((m) => (
                  <span key={m} className="pill">
                    {m}
                  </span>
                ))}
              </div>
              <ol className="info-steps">
                {demo.steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
