import { slug } from '../db/seed'
import type { PlanDay, TemplateExercise } from '../db/types'

/** What the user can train with. */
export type Equipment = 'gym' | 'home' | 'free'
export type Group = 'Chest' | 'Back' | 'Shoulders' | 'Arms' | 'Legs' | 'Core'
export const GROUPS: Group[] = ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core']
/** 'full' = a balanced split over the week; otherwise most sessions train these groups, with a few others for balance. */
export type Focus = 'full' | Group[]

export const EQUIPMENT: { id: Equipment; label: string; detail: string }[] = [
  { id: 'gym', label: 'Gym', detail: 'Barbells, dumbbells, cables and machines' },
  { id: 'home', label: 'Home gym', detail: 'Barbell and rack, bench, dumbbells, pull-up bar' },
  { id: 'free', label: 'Free weights only', detail: 'Dumbbells or kettlebells, no bench or machines' },
]

// What each exercise needs: F = free weights (dumbbells / bodyweight), H = home gym, G = full gym.
// K = kettlebell stand-ins, only used when free weights are all there is.
type Need = 'F' | 'H' | 'G' | 'K'
const ALLOWED: Record<Equipment, Need[]> = { gym: ['F', 'H', 'G'], home: ['F', 'H'], free: ['F', 'K'] }

/** Finer than muscle groups so push days get triceps and pull days get biceps. */
type Slot = 'Chest' | 'Back' | 'Shoulders' | 'Biceps' | 'Triceps' | 'Legs' | 'Core'
const SLOTS_OF: Record<Group, Slot[]> = {
  Chest: ['Chest'],
  Back: ['Back'],
  Shoulders: ['Shoulders'],
  Arms: ['Biceps', 'Triceps'],
  Legs: ['Legs'],
  Core: ['Core'],
}
const GROUP_OF_SLOT: Record<Slot, Group> = {
  Chest: 'Chest',
  Back: 'Back',
  Shoulders: 'Shoulders',
  Biceps: 'Arms',
  Triceps: 'Arms',
  Legs: 'Legs',
  Core: 'Core',
}

type Item = [name: string, need: Need, sets: number, reps: number]
/** Per slot, in rotation order: alternating patterns so consecutive picks differ (squat/hinge, press/fly...). */
const POOLS: Record<Slot, Item[]> = {
  Chest: [
    ['Barbell Bench Press', 'H', 4, 6],
    ['Incline Dumbbell Press', 'H', 3, 10],
    ['Chest Fly', 'F', 3, 12],
    ['Dumbbell Bench Press', 'F', 3, 10],
    ['Incline Barbell Bench Press', 'H', 3, 8],
    ['Dip', 'H', 3, 10],
    ['Push-Up', 'F', 3, 12],
    ['Cable Crossover', 'G', 3, 12],
  ],
  Back: [
    ['Pull-Up', 'H', 3, 8],
    ['Barbell Row', 'H', 3, 8],
    ['Deadlift', 'H', 3, 5],
    ['Dumbbell Row', 'F', 3, 10],
    ['Lat Pulldown', 'G', 3, 10],
    ['Kettlebell Deadlift', 'K', 3, 10],
    ['Seated Cable Row', 'G', 3, 10],
    ['Chin-Up', 'H', 3, 8],
    ['Kettlebell Row', 'K', 3, 10],
  ],
  Shoulders: [
    ['Overhead Press', 'H', 3, 8],
    ['Lateral Raise', 'F', 3, 12],
    ['Dumbbell Shoulder Press', 'F', 3, 10],
    ['Rear Delt Fly', 'F', 3, 15],
    ['Face Pull', 'G', 3, 15],
    ['Kettlebell Press', 'K', 3, 8],
    ['Shrug', 'F', 3, 12],
  ],
  Biceps: [
    ['Barbell Curl', 'H', 3, 10],
    ['Hammer Curl', 'F', 3, 12],
    ['Incline Dumbbell Curl', 'H', 3, 10],
    ['Cable Curl', 'G', 3, 12],
    ['Dumbbell Curl', 'F', 3, 12],
    ['Preacher Curl', 'G', 3, 10],
    ['Concentration Curl', 'F', 3, 12],
  ],
  Triceps: [
    ['Close-Grip Bench Press', 'H', 3, 8],
    ['Overhead Triceps Extension', 'F', 3, 12],
    ['Triceps Pushdown', 'G', 3, 12],
    ['Skull Crusher', 'H', 3, 10],
    ['Triceps Kickback', 'F', 3, 12],
  ],
  Legs: [
    // squat, hinge, single leg, hamstrings, calves; then the second set of variations
    ['Back Squat', 'H', 4, 6],
    ['Romanian Deadlift', 'F', 3, 8],
    ['Bulgarian Split Squat', 'F', 3, 10],
    ['Leg Curl', 'G', 3, 12],
    ['Calf Raise', 'F', 3, 12],
    ['Goblet Squat', 'F', 3, 10],
    ['Hip Thrust', 'F', 3, 10],
    ['Front Squat', 'H', 3, 8],
    ['Leg Press', 'G', 3, 10],
    ['Lunge', 'F', 3, 10],
    ['Leg Extension', 'G', 3, 12],
  ],
  Core: [
    ['Hanging Leg Raise', 'H', 3, 12],
    ['Plank', 'F', 3, 30],
    ['Cable Crunch', 'G', 3, 12],
    ['Ab Wheel Rollout', 'F', 3, 10],
  ],
}

/** Suggested training days for each count (0 = Monday), spread out for recovery. */
export const WEEKDAY_SLOTS: Record<number, number[]> = {
  2: [0, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 4],
  5: [0, 1, 2, 4, 5],
  6: [0, 1, 2, 3, 4, 5],
}
export const DAY_COUNTS = [2, 3, 4, 5, 6]

/** A session before exercises are picked: its name and how many exercises from each slot. */
interface Session {
  name: string
  quota: [Slot, number][]
}

// Balanced week ("full body"): push / pull / legs (abs on pull and legs days), or upper / lower when days are few.
const PUSH: Session = { name: 'Push', quota: [['Chest', 3], ['Shoulders', 2], ['Triceps', 1]] }
const PULL: Session = { name: 'Pull', quota: [['Back', 3], ['Biceps', 2], ['Core', 1]] }
const LEGS: Session = { name: 'Legs', quota: [['Legs', 5], ['Core', 1]] }
const UPPER: Session = { name: 'Upper', quota: [['Chest', 2], ['Back', 2], ['Shoulders', 1], ['Biceps', 1]] }
const UPPER_T: Session = { name: 'Upper', quota: [['Chest', 2], ['Back', 2], ['Shoulders', 1], ['Triceps', 1]] }
const LOWER: Session = { name: 'Lower', quota: [['Legs', 5], ['Core', 1]] }
const SPLITS: Record<number, Session[]> = {
  2: [UPPER, LOWER],
  3: [PUSH, PULL, LEGS],
  4: [UPPER, LOWER, UPPER_T, LOWER],
  5: [PUSH, PULL, LEGS, UPPER, LOWER],
  6: [PUSH, PULL, LEGS, PUSH, PULL, LEGS],
}

/** Order other groups are added in for balance around a focus (big movers first). */
const BALANCE_ORDER: Group[] = ['Back', 'Legs', 'Chest', 'Shoulders', 'Arms', 'Core']
/** Groups that sit well together when several are chosen. */
const PAIR_ORDER: Group[] = ['Chest', 'Shoulders', 'Back', 'Arms', 'Legs', 'Core']

const letter = (i: number) => String.fromCharCode(65 + i)
const joinNames = (g: Group[]) => (g.length < 3 ? g.join(' & ') : `${g.slice(0, -1).join(', ')} & ${g[g.length - 1]}`)

/** Split `total` exercises across the slots of these groups (remainder to the first slots). */
function spread(groups: Group[], total: number): [Slot, number][] {
  const slots = groups.flatMap((g) => SLOTS_OF[g])
  return slots.map((s, i) => [s, Math.floor(total / slots.length) + (i < total % slots.length ? 1 : 0)] as [Slot, number]).filter(([, n]) => n > 0)
}

/** Heavy hip hinges: at most one per workout (deadlift + Romanian deadlift in one session is too much lower back). */
const HINGES = new Set(['Deadlift', 'Romanian Deadlift', 'Kettlebell Deadlift'].map((n) => `builtin-${slug(n)}`))

/**
 * Pick `count` exercises from a slot. `used` counts picks per slot across the whole week, so each new day
 * continues further along the pool and repeat days get different exercises.
 */
function pick(slot: Slot, equipment: Equipment, count: number, used: Map<Slot, number>, taken: Set<string>) {
  const pool = POOLS[slot].filter(([, need]) => ALLOWED[equipment].includes(need))
  const out: TemplateExercise[] = []
  const start = used.get(slot) ?? 0
  for (let k = 0; k < pool.length && out.length < count; k++) {
    const [name, , targetSets, targetReps] = pool[(start + k) % pool.length]
    const exerciseId = `builtin-${slug(name)}`
    if (taken.has(exerciseId)) continue
    if (HINGES.has(exerciseId) && [...taken].some((t) => HINGES.has(t))) continue
    taken.add(exerciseId)
    out.push({ exerciseId, targetSets, targetReps })
  }
  used.set(slot, start + out.length)
  return out
}

/** Sessions for a focus week: about half the days train the focus, alternating with balance days for the rest. */
function focusSessions(days: number, focus: Group[]): Session[] {
  const chosen = PAIR_ORDER.filter((g) => focus.includes(g))
  const others = BALANCE_ORDER.filter((g) => !focus.includes(g))
  const nFocus = others.length ? Math.ceil(days / 2) : days
  const nBalance = days - nFocus

  // One or two focus groups train together every focus day; more are paired up and rotate.
  const parts: Group[][] = []
  if (chosen.length <= 2) parts.push(chosen)
  else for (let i = 0; i < chosen.length; i += 2) parts.push(chosen.slice(i, i + 2))
  const focusDays: Session[] = Array.from({ length: nFocus }, (_, i) => {
    const part = parts[i % parts.length]
    return { name: joinNames(part), quota: spread(part, 6) }
  })

  // Balance days: one other group each (back, legs, chest... first); squeeze several into a day when days are few.
  const cover = others.slice(0, Math.max(nBalance, Math.min(3, others.length)))
  const buckets: Group[][] = Array.from({ length: nBalance }, () => [])
  cover.forEach((g, i) => buckets[i % nBalance]?.push(g))
  const balanceDays: Session[] = buckets.map((gs) => {
    // A few abs here and there: balance days get one core exercise unless core is the day's group.
    const withCore = !gs.includes('Core') && !focus.includes('Core')
    return { name: joinNames(gs), quota: [...spread(gs, withCore ? 4 : 5), ...(withCore ? [['Core', 1] as [Slot, number]] : [])] }
  })

  // Alternate focus and balance days so the focus muscles get a rest day between sessions.
  const week: Session[] = []
  for (let i = 0; week.length < days; i++) {
    if (focusDays[i]) week.push(focusDays[i])
    if (balanceDays[i]) week.push(balanceDays[i])
  }
  return week
}

/** Every exercise id the builder can produce (for tests). */
export const ALL_POOL_IDS = Object.values(POOLS).flatMap((p) => p.map(([n]) => `builtin-${slug(n)}`))
const SLOT_OF_ID = new Map(Object.entries(POOLS).flatMap(([slot, p]) => p.map(([n]) => [`builtin-${slug(n)}`, slot as Slot])))
export const groupOf = (exerciseId: string) => {
  const s = SLOT_OF_ID.get(exerciseId)
  return s && GROUP_OF_SLOT[s]
}
export const needOf = (exerciseId: string) => Object.values(POOLS).flat().find(([n]) => `builtin-${slug(n)}` === exerciseId)?.[1]

/**
 * Build a week of workouts.
 * - Full body: a balanced split (push / pull / legs, or upper / lower for 2 and 4 days), with abs on some days.
 * - Chosen groups: about half the sessions train them; the rest train other groups (one each) to stay balanced.
 * Exercises rotate across the week, so repeated session types get different lifts. Repeats are lettered A, B, C.
 */
export function buildWeek(daysPerWeek: number, focus: Focus, equipment: Equipment): PlanDay[] {
  const slots = WEEKDAY_SLOTS[daysPerWeek] ?? WEEKDAY_SLOTS[3]
  if (focus !== 'full' && !focus.length) return []
  const sessions = focus === 'full' ? SPLITS[slots.length] : focusSessions(slots.length, focus)
  const used = new Map<Slot, number>()
  const counts = new Map<string, number>()
  for (const s of sessions) counts.set(s.name, (counts.get(s.name) ?? 0) + 1)
  const seen = new Map<string, number>()
  return sessions.map((s, i) => {
    const taken = new Set<string>()
    const exercises = s.quota.flatMap(([slot, n]) => pick(slot, equipment, n, used, taken))
    const k = seen.get(s.name) ?? 0
    seen.set(s.name, k + 1)
    return { name: counts.get(s.name)! > 1 ? `${s.name} ${letter(k)}` : s.name, weekday: slots[i], exercises }
  })
}
