import { describe, expect, it } from 'vitest'
import { backupNudge } from './nudge'

const DAY = 86_400_000
const now = 100 * DAY

describe('backupNudge', () => {
  it('is silent with no data', () => {
    expect(backupNudge({ now, lastBackupAt: null, firstSessionAt: null, sessionCount: 0 })).toBeNull()
  })
  it('is silent shortly after the first workout or a recent backup', () => {
    expect(backupNudge({ now, lastBackupAt: null, firstSessionAt: now - 3 * DAY, sessionCount: 2 })).toBeNull()
    expect(backupNudge({ now, lastBackupAt: now - 5 * DAY, firstSessionAt: now - 60 * DAY, sessionCount: 20 })).toBeNull()
  })
  it('nudges when never backed up for 14+ days', () => {
    expect(backupNudge({ now, lastBackupAt: null, firstSessionAt: now - 20 * DAY, sessionCount: 6 })).toMatch(/haven't backed up/)
  })
  it('nudges when the last backup is stale', () => {
    expect(backupNudge({ now, lastBackupAt: now - 30 * DAY, firstSessionAt: now - 90 * DAY, sessionCount: 40 })).toMatch(/30 days ago/)
  })
})
