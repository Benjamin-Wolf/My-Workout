import { useState } from 'react'

const TABS = ['Workout', 'History', 'Progress', 'Library'] as const
type Tab = (typeof TABS)[number]

export default function App() {
  const [tab, setTab] = useState<Tab>('Workout')
  return (
    <div className="app">
      <main>
        <h1>{tab}</h1>
        <p className="muted">Coming soon.</p>
      </main>
      <nav>
        {TABS.map((t) => (
          <button key={t} className={t === tab ? 'active' : ''} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </nav>
    </div>
  )
}
