/** localStorage key of the in-progress workout (owned by the Workout tab). */
export const DRAFT_KEY = 'draft-session'

export const hasDraft = () => !!localStorage.getItem(DRAFT_KEY)
