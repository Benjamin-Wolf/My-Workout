import { useEffect, useState } from 'react'
import { addExercise, deleteExercise, listExercises } from '../../db/store'
import Backup from '../../backup/Backup'
import ExerciseLink from '../../components/ExerciseDetail'
import RestSettings from '../../components/RestSettings'
import InfoButton from '../../components/ExerciseInfo'
import ThemePicker from '../../components/ThemePicker'
import type { Exercise } from '../../db/types'
import SwipeRow from '../../components/SwipeRow'
import { useUnit } from '../../useUnit'
import '../../components/micro.css'
import './library.css'

const GROUPS = ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core', 'Kettlebell', 'Other']

export default function Library() {
  const { unit, setUnit } = useUnit()
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [query, setQuery] = useState('')
  const [name, setName] = useState('')
  const [group, setGroup] = useState('Other')
  const [timed, setTimed] = useState(false)

  const refresh = () => listExercises().then(setExercises)
  useEffect(() => {
    refresh()
  }, [])

  const [nameErr, setNameErr] = useState('')
  const add = async () => {
    if (!name.trim()) return setNameErr('Give the exercise a name first.')
    setNameErr('')
    await addExercise(name.trim(), group, timed ? 'time' : undefined)
    setTimed(false)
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

      <div className="lib-card lib-unit">
        <div className="grow">
          <span className="mc">Units</span>
          <span className="lib-card-title">Weights in {unit === 'lb' ? 'pounds' : 'kilograms'}</span>
        </div>
        <div className="lib-seg" role="group" aria-label="Weight unit">
          <span className="seg-glide" aria-hidden="true" style={{ ['--i' as string]: unit === 'lb' ? 0 : 1, ['--n' as string]: 2 }} />
          {(['lb', 'kg'] as const).map((u) => (
            <button key={u} className={u === unit ? 'on' : ''} aria-pressed={u === unit} onClick={() => setUnit(u)}>
              {u}
            </button>
          ))}
        </div>
      </div>

      <RestSettings />

      <ThemePicker />

      <div className="lib-card lib-add">
        <span className="mc">Add exercise</span>
        <label className="field-label cap" htmlFor="new-ex-name">
          Name
        </label>
        <input
          id="new-ex-name"
          placeholder="e.g. Cable Lateral Raise"
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            setNameErr('')
          }}
          onKeyDown={(e) => e.key === 'Enter' && add()}
        />
        {nameErr && (
          <p className="field-err" role="alert">
            {nameErr}
          </p>
        )}
        <label className="lib-timed">
          <input type="checkbox" checked={timed} onChange={(e) => setTimed(e.target.checked)} />
          <span>
            Timed exercise <small>(log seconds instead of reps, like a plank)</small>
          </span>
        </label>
        <div className="lib-groups" role="group" aria-label="Muscle group">
          {GROUPS.map((g) => (
            <button key={g} className={g === group ? 'on' : ''} aria-pressed={g === group} onClick={() => setGroup(g)}>
              {g}
            </button>
          ))}
        </div>
        <button className="lib-add-btn" disabled={!name.trim()} onClick={add}>
          Add
        </button>
      </div>

      <h2 className="lib-h mc">Exercises</h2>
      <input
        type="search"
        className="search"
        aria-label="Search exercises"
        placeholder="Search exercises"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {byGroup.map(([g, list]) => (
        <section key={g} className="lib-group">
          <div className="lib-group-head">
            <h2>{g}</h2>
            <span>{list.length}</span>
          </div>
          <div className="lib-list">
            {list.map((e) => {
              const row = (
                <div className="lib-item">
                  <span className="lib-item-name">
                    <ExerciseLink exerciseId={e.id} name={e.name} />
                  </span>
                  <InfoButton exerciseId={e.id} name={e.name} />
                  {e.kind === 'time' && <span className="lib-custom">Timed</span>}
                  {e.builtIn ? null : <span className="lib-custom">Custom</span>}
                </div>
              )
              return e.builtIn ? (
                <div key={e.id}>{row}</div>
              ) : (
                <SwipeRow
                  key={e.id}
                  label={e.name}
                  onDelete={async () => {
                    await deleteExercise(e.id)
                    refresh()
                  }}
                >
                  {row}
                </SwipeRow>
              )
            })}
          </div>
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
