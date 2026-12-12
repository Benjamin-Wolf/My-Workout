import { useRef, useState } from 'react'
import { useUnit } from '../useUnit'
import { exportBackupText, importBackupText } from './io'

export default function Backup() {
  const { unit } = useUnit()
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')

  const doExport = async () => {
    const text = await exportBackupText(unit)
    const file = new File([text], `workout-backup-${new Date().toISOString().slice(0, 10)}.json`, {
      type: 'application/json',
    })
    // iOS: the share sheet lets you save to Files / iCloud / AirDrop.
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] })
        setMsg('Backup shared.')
        return
      } catch (e) {
        if ((e as Error).name === 'AbortError') return
      }
    }
    const url = URL.createObjectURL(file)
    const a = document.createElement('a')
    a.href = url
    a.download = file.name
    a.click()
    URL.revokeObjectURL(url)
    setMsg('Backup downloaded.')
  }

  const doImport = async (file: File | undefined) => {
    if (!file) return
    try {
      const n = await importBackupText(await file.text())
      setMsg(`Imported ${n.sessions} sessions, ${n.exercises} exercises, ${n.templates} workouts. Reload to see everything.`)
    } catch (e) {
      setMsg((e as Error).message)
    }
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <section>
      <h2>Backup</h2>
      <div className="card stack">
        <span className="muted" style={{ fontSize: 'var(--fs-sm)' }}>Your data lives only on this phone. Export a copy now and then.</span>
        <button className="primary" style={{ marginBottom: 0 }} onClick={doExport}>
          Export backup
        </button>
        <button className="secondary" style={{ marginBottom: 0 }} onClick={() => fileRef.current?.click()}>
          Import backup
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => doImport(e.target.files?.[0])}
        />
        {msg && <span className="msg" role="status">{msg}</span>}
      </div>
    </section>
  )
}
