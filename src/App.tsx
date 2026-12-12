import { useEffect, useState } from 'react'
import { ensureSeeded } from './db/store'
import History from './features/history/History'
import Library from './features/library/Library'
import Progress from './features/progress/Progress'
import Workout from './features/workout/Workout'
import { UnitProvider } from './UnitProvider'

const TABS = ['Workout', 'History', 'Progress', 'Library'] as const
type Tab = (typeof TABS)[number]

export default function App() {
  const [tab, setTab] = useState<Tab>('Workout')
  const [ready, setReady] = useState(false)

  useEffect(() => {
    ensureSeeded().then(() => setReady(true))
  }, [])

  return (
    <UnitProvider>
      <div className="app">
        <main>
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
          {TABS.map((t) => (
            <button key={t} className={t === tab ? 'active' : ''} onClick={() => setTab(t)}>
              {t}
            </button>
          ))}
        </nav>
      </div>
    </UnitProvider>
  )
}
