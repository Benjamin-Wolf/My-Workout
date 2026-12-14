import { useEffect, useRef, useState } from 'react'
import type { Exercise } from '../db/types'
import InfoButton from './ExerciseInfo'

interface Props {
  exercises: Exercise[]
  onPick: (e: Exercise) => void
  onClose: () => void
  title?: string
  emptyText?: string
}

/** Full-screen searchable exercise picker. */
export default function ExercisePicker({ exercises, onPick, onClose, title = 'Choose exercise', emptyText }: Props) {
  const [query, setQuery] = useState('')
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => input.current?.focus(), [])

  const q = query.trim().toLowerCase()
  const shown = exercises.filter(
    (e) => !q || e.name.toLowerCase().includes(q) || e.muscleGroup.toLowerCase().includes(q),
  )

  return (
    <div className="sheet" role="dialog" aria-label={title}>
      <div className="sheet-head">
        <strong>{title}</strong>
        <button className="link" onClick={onClose}>
          Cancel
        </button>
      </div>
      <input
        ref={input}
        className="search"
        aria-label="Search exercises"
        type="search"
        placeholder="Search exercises"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="sheet-list">
        {!shown.length && (
          <div className="empty">
            <strong>Nothing found</strong>
            <p>{emptyText ?? 'No matching exercises.'}</p>
          </div>
        )}
        {shown.map((e) => (
          <div key={e.id} className="pick-wrap">
            <button className="card row pick" onClick={() => onPick(e)}>
              <span className="ex-name">{e.name}</span>
              <span className="pill">{e.muscleGroup}</span>
            </button>
            <InfoButton exerciseId={e.id} name={e.name} />
          </div>
        ))}
      </div>
    </div>
  )
}
