const DAY = 24 * 60 * 60 * 1000
export const NUDGE_AFTER_DAYS = 14
export const LAST_BACKUP_KEY = 'last-backup-at'

export interface NudgeInput {
  now: number
  lastBackupAt: number | null
  firstSessionAt: number | null
  sessionCount: number
}

/** A reminder message when the user has data worth protecting and no recent backup; else null. */
export function backupNudge({ now, lastBackupAt, firstSessionAt, sessionCount }: NudgeInput): string | null {
  if (sessionCount === 0) return null
  const ref = lastBackupAt ?? firstSessionAt ?? now
  const days = Math.floor((now - ref) / DAY)
  if (days < NUDGE_AFTER_DAYS) return null
  return lastBackupAt
    ? `Last backup was ${days} days ago. Export one from Library.`
    : `You haven't backed up your ${sessionCount} workouts yet. Export one from Library.`
}

export const readLastBackup = (): number | null => {
  const v = Number(localStorage.getItem(LAST_BACKUP_KEY))
  return v > 0 ? v : null
}
