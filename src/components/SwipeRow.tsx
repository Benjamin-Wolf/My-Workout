import { useRef, useState, type PointerEvent, type ReactNode } from 'react'
import './swipeRow.css'

const REVEAL = 88 // px of the Delete action when open

interface Props {
  /** Called when the revealed Delete action is tapped. */
  onDelete: () => void
  /** What is being deleted; used for the accessible name ("Delete <label>"). */
  label: string
  children: ReactNode
  className?: string
  disabled?: boolean
}

/**
 * Swipe left to reveal a red Delete action (iOS style). Horizontal drags only: vertical scrolling is
 * untouched. The Delete button is always in the DOM so keyboard / screen-reader users can reach it
 * (focusing it reveals it).
 */
export default function SwipeRow({ onDelete, label, children, className = '', disabled }: Props) {
  const [x, setX] = useState(0)
  const [dragging, setDragging] = useState(false)
  const g = useRef({ id: -1, sx: 0, sy: 0, base: 0, locked: false, moved: false, x: 0 })

  const set = (v: number) => {
    g.current.x = v
    setX(v)
  }

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || !e.isPrimary) return
    if ((e.target as HTMLElement).closest('input, select, textarea, [data-noswipe]')) return
    e.stopPropagation() // a nested swipe row wins over its parent
    Object.assign(g.current, { id: e.pointerId, sx: e.clientX, sy: e.clientY, base: g.current.x, locked: false })
  }

  const move = (e: PointerEvent<HTMLDivElement>) => {
    const s = g.current
    if (e.pointerId !== s.id) return
    const dx = e.clientX - s.sx
    const dy = e.clientY - s.sy
    if (!s.locked) {
      if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) {
        s.id = -1 // vertical scroll, not ours
        return
      }
      if (Math.abs(dx) <= 8) return
      s.locked = true
      e.currentTarget.setPointerCapture(e.pointerId)
      setDragging(true)
    }
    let nx = s.base + dx
    if (nx > 0) nx = 0
    if (nx < -REVEAL) nx = -REVEAL + (nx + REVEAL) * 0.25 // rubber band past the action
    s.x = nx
    setX(nx)
  }

  const up = (e: PointerEvent<HTMLDivElement>) => {
    const s = g.current
    if (e.pointerId !== s.id) return
    s.id = -1
    if (!s.locked) return
    s.locked = false
    s.moved = true // swallow the click that follows a drag
    setDragging(false)
    set(s.x < -REVEAL / 2 ? -REVEAL : 0)
  }

  const clickCapture = (e: React.MouseEvent) => {
    const s = g.current
    if (s.moved) {
      s.moved = false
      e.stopPropagation()
      e.preventDefault()
    } else if (s.x !== 0) {
      e.stopPropagation() // tapping an open row just closes it
      e.preventDefault()
      set(0)
    }
  }

  return (
    <div className={`sw ${className}`}>
      <div className={`sw-action${dragging ? ' drag' : ''}`} style={{ width: Math.max(0, -x) }}>
        <button
          className="sw-del"
          aria-label={`Delete ${label}`}
          onFocus={() => set(-REVEAL)}
          onBlur={() => set(0)}
          onClick={() => {
            set(0)
            onDelete()
          }}
        >
          Delete
        </button>
      </div>
      <div
        className={`sw-body${dragging ? ' drag' : ''}`}
        style={{ transform: `translateX(${x}px)` }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClickCapture={clickCapture}
      >
        {children}
      </div>
    </div>
  )
}
