import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ensureSeeded } from './db/store'
import History from './features/history/History'
import Library from './features/library/Library'
import Progress from './features/progress/Progress'
import Workout from './features/workout/Workout'
import { ChartIcon, ClockIcon, DumbbellIcon, ListIcon } from './components/Icons'
import { UnitProvider } from './UnitProvider'

const TABS = ['Workout', 'History', 'Progress', 'Library'] as const
type Tab = (typeof TABS)[number]
const ICONS = { Workout: <DumbbellIcon />, History: <ClockIcon />, Progress: <ChartIcon />, Library: <ListIcon /> }

export default function App() {
  const [tab, setTab] = useState<Tab>('Workout')
  const [ready, setReady] = useState(false)
  // Remember each tab's scroll position so switching tabs doesn't lose your place.
  const scrolls = useRef<Record<string, number>>({})
  const mainEl = useRef<HTMLElement>(null)
  const switchTab = (t: Tab) => {
    if (mainEl.current) scrolls.current[tab] = mainEl.current.scrollTop
    setTab(t)
  }
  useLayoutEffect(() => {
    const el = mainEl.current
    const y = scrolls.current[tab] ?? 0
    if (!el) return
    el.scrollTop = y
    if (!y) return
    // Content loads from IndexedDB a moment after mount, so retry until the page is tall enough.
    const ids = [60, 160, 360].map((ms) => window.setTimeout(() => (el.scrollTop = y), ms))
    return () => ids.forEach(window.clearTimeout)
  }, [tab, ready])

  useEffect(() => {
    ensureSeeded().then(() => setReady(true))
  }, [])

  return (
    <UnitProvider>
      <div className="app">
        <main ref={mainEl}>
          {!ready ? null : tab === 'Workout' ? (
            <Workout />
          ) : tab === 'History' ? (
            <History />
          ) : tab === 'Library' ? (
            <Library />
          ) : (
            <Progress />
          )}
        </main>
        <nav>
          <span className="nav-glide" aria-hidden="true" style={{ ['--i' as string]: TABS.indexOf(tab) }}>
            <i />
          </span>
          {TABS.map((t) => (
            <button
              key={t}
              className={t === tab ? 'active' : ''}
              aria-current={t === tab ? 'page' : undefined}
              onClick={() => switchTab(t)}
            >
              {ICONS[t]}
              {t}
            </button>
          ))}
        </nav>
      </div>
    </UnitProvider>
  )
}
