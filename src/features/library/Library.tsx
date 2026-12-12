import { useEffect, useState } from 'react'
import { addExercise, deleteExercise, listExercises } from '../../db/store'
import Backup from '../../backup/Backup'
import type { Exercise } from '../../db/types'
import { useUnit } from '../../useUnit'

const GROUPS = ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core', 'Other']

export default function Library() {
  const { unit, setUnit } = useUnit()
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [query, setQuery] = useState('')
  const [name, setName] = useState('')
  const [group, setGroup] = useState('Other')

  const refresh = () => listExercises().then(setExercises)
  useEffect(() => {
    refresh()
  }, [])

  const add = async () => {
    if (!name.trim()) return
    await addExercise(name.trim(), group)
    setName('')
    refresh()
  }

  const shown = exercises.filter((e) => e.name.toLowerCase().includes(query.toLowerCase()))
  const byGroup = GROUPS.map((g) => [g, shown.filter((e) => e.muscleGroup === g)] as const).filter(
    ([, list]) => list.length,
  )

  return (
    <>
      <h1>Library</h1>
      <div className="card row">
        <span className="card-title">Units</span>
        <div className="seg">
          {(['lb', 'kg'] as const).map((u) => (
            <button key={u} className={u === unit ? 'on' : ''} aria-pressed={u === unit} onClick={() => setUnit(u)}>
              {u}
            </button>
          ))}
        </div>
      </div>

      <div className="card stack">
        <span className="card-title">Add exercise</span>
        <input aria-label="Exercise name" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
        <select aria-label="Muscle group" value={group} onChange={(e) => setGroup(e.target.value)}>
          {GROUPS.map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
        <button className="primary" onClick={add}>
          Add
        </button>
      </div>

      <input
        type="search"
        className="search"
        style={{ marginTop: 'var(--s-4)' }}
        aria-label="Search exercises"
        placeholder="Search exercises"
        value={query} onChange={(e) => setQuery(e.target.value)} />
      {byGroup.map(([g, list]) => (
        <section key={g}>
          <h2>{g}</h2>
          {list.map((e) => (
            <div key={e.id} className="card row lib-row">
              <span className="ex-name">{e.name}</span>
              {!e.builtIn && (
                <button
                  className="link danger"
                  aria-label={`Delete ${e.name}`}
                  onClick={async () => {
                    await deleteExercise(e.id)
                    refresh()
                  }}
                >
                  Delete
                </button>
              )}
            </div>
          ))}
        </section>
      ))}
      {!!query && !byGroup.length && (
        <div className="empty">
          <strong>No matches</strong>
          <p>Nothing in the library matches that search.</p>
        </div>
      )}
      <Backup />
    </>
  )
}
