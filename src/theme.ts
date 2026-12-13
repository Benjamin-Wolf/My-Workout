export type AccentGroup = 'Solid' | 'Gradient' | 'Matte'

export interface Accent {
  id: string
  name: string
  group: AccentGroup
  /** Representative solid colour (text, borders, chart points, outlines). */
  accent: string
  /** Text colour used on top of the accent fill. */
  on: string
  /** Gradient stops, left to right, for fills (buttons, bars, chart line). Absent = solid. */
  stops?: string[]
  /** Optional explicit shades; derived from `accent` when omitted. */
  strong?: string
  hover?: string
  text?: string
}

const DARK = '#0b0a0a'

export const ACCENTS: Accent[] = [
  { id: 'ember', name: 'Ember', group: 'Solid', accent: '#ff5a1f', strong: '#d9430e', hover: '#ff7a45', text: '#ff8a5c', on: '#120804' },
  { id: 'lime', name: 'Lime', group: 'Solid', accent: '#c6ff3d', strong: '#a3d92a', hover: '#d8ff6e', text: '#c6ff3d', on: '#0a1000' },
  { id: 'electric', name: 'Electric', group: 'Solid', accent: '#3ba7ff', strong: '#1d86e0', hover: '#66bbff', text: '#7cc2ff', on: '#021018' },
  { id: 'magenta', name: 'Magenta', group: 'Solid', accent: '#ff3d8b', strong: '#d92370', hover: '#ff6aa8', text: '#ff7aa8', on: '#14040a' },
  { id: 'gold', name: 'Gold', group: 'Solid', accent: '#ffb020', strong: '#d98f0a', hover: '#ffc352', text: '#ffc352', on: '#141000' },
  { id: 'bone', name: 'Bone', group: 'Solid', accent: '#f2efea', strong: '#d6d2cb', hover: '#ffffff', text: '#f2efea', on: DARK },

  { id: 'citrus', name: 'Green → Yellow', group: 'Gradient', accent: '#8fe954', stops: ['#1fdc6e', '#f7e640'], on: '#06130a' },
  { id: 'spectrum', name: 'Blue → Purple → Red', group: 'Gradient', accent: '#a875ff', stops: ['#3b82ff', '#9b5cff', '#ff3b5c'], on: DARK },
  { id: 'sunset', name: 'Orange → Pink', group: 'Gradient', accent: '#ff6a63', stops: ['#ff9a3d', '#ff3d8b'], on: DARK },
  { id: 'aurora', name: 'Cyan → Green', group: 'Gradient', accent: '#2cdcc4', stops: ['#22d3ee', '#34e89e'], on: DARK },

  { id: 'sage', name: 'Sage', group: 'Matte', accent: '#a3b899', on: '#0e110d' },
  { id: 'clay', name: 'Clay', group: 'Matte', accent: '#d1957a', on: '#14090a' },
  { id: 'slate', name: 'Slate', group: 'Matte', accent: '#93a8be', on: '#0a0e12' },
  { id: 'sand', name: 'Sand', group: 'Matte', accent: '#d9c7a3', on: '#12100a' },
  { id: 'mauve', name: 'Mauve', group: 'Matte', accent: '#b9a0b5', on: '#100b10' },
]

export const THEME_KEY = 'accent'

const rgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
const hex = ([r, g, b]: number[]) => '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
/** Mix `a` toward `b` by t (0..1). */
export const mix = (a: string, b: string, t: number) => {
  const x = rgb(a)
  const y = rgb(b)
  return hex(x.map((v, i) => v + (y[i] - v) * t))
}
const soft = (color: string, alpha: number) => `rgba(${rgb(color).join(', ')}, ${alpha})`

/** CSS `background` value for an accent fill: solid colour or left-to-right gradient. */
export const fillOf = (a: Accent) => (a.stops && a.stops.length > 1 ? `linear-gradient(90deg, ${a.stops.join(', ')})` : a.accent)

export function getStoredAccentId(): string {
  const id = localStorage.getItem(THEME_KEY)
  return ACCENTS.some((a) => a.id === id) ? (id as string) : ACCENTS[0].id
}

/** Apply an accent preset by overriding the CSS variables on :root. */
export function applyAccent(id: string) {
  const a = ACCENTS.find((x) => x.id === id) ?? ACCENTS[0]
  const s = document.documentElement.style
  s.setProperty('--accent', a.accent)
  s.setProperty('--accent-fill', fillOf(a))
  s.setProperty('--accent-stops', a.stops?.join(',') ?? '')
  s.setProperty('--accent-strong', a.strong ?? mix(a.accent, '#000000', 0.22))
  s.setProperty('--accent-hover', a.hover ?? mix(a.accent, '#ffffff', 0.18))
  s.setProperty('--accent-text', a.text ?? a.accent)
  s.setProperty('--accent-soft', soft(a.accent, 0.14))
  s.setProperty('--on-accent', a.on)
}
