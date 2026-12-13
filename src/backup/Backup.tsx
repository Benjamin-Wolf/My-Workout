import { useRef, useState } from 'react'
import { useUnit } from '../useUnit'
import '../components/micro.css'
import './backup.css'
import { exportBackupText, importBackupText } from './io'
import { LAST_BACKUP_KEY, readLastBackup } from './nudge'

export default function Backup() {
  const { unit } = useUnit()
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  const [lastBackup, setLastBackup] = useState(readLastBackup)
  const markBackedUp = () => {
    const now = Date.now()
    localStorage.setItem(LAST_BACKUP_KEY, String(now))
    setLastBackup(now)
  }

  const doExport = async () => {
    const text = await exportBackupText(unit)
    const file = new File([text], `workout-backup-${new Date().toISOString().slice(0, 10)}.json`, {
      type: 'application/json',
    })
    // iOS: the share sheet lets you save to Files / iCloud / AirDrop.
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] })
        markBackedUp()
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
    markBackedUp()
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
    <section className="bk">
      <h2 className="bk-h mc">Backup</h2>
      <div className="bk-card">
        <div className="bk-status">
          <span className={`bk-dot${lastBackup ? ' ok' : ''}`} aria-hidden="true" />
          <div>
            <span className="mc">Data lives on this phone</span>
            <p className="bk-note">{lastBackup ? `Last backup: ${new Date(lastBackup).toLocaleDateString()}` : 'Never backed up'}</p>
          </div>
        </div>
        <p className="bk-help">Export a copy now and then so a lost phone is not a lost history.</p>
        <button className="bk-row" onClick={doExport}>
          <span className="bk-ico bk-up">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 15V4M8 8l4-4 4 4M5 14v4.5a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5V14" />
            </svg>
          </span>
          <span className="grow">
            <b>Export backup</b>
            <i>Save a JSON copy to Files or AirDrop</i>
          </span>
        </button>
        <button className="bk-row" onClick={() => fileRef.current?.click()}>
          <span className="bk-ico">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 4v11M8 11l4 4 4-4M5 14v4.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V14" />
            </svg>
          </span>
          <span className="grow">
            <b>Import backup</b>
            <i>Restore from a previous export</i>
          </span>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => doImport(e.target.files?.[0])}
        />
        {msg && (
          <span className="bk-msg" role="status">
            {msg}
          </span>
        )}
      </div>
    </section>
  )
}
