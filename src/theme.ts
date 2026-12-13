export interface Accent {
  id: string
  name: string
  accent: string
  strong: string // pressed
  hover: string
  text: string // accent used as text on dark
  on: string // text on top of the accent
}

export const ACCENTS: Accent[] = [
  { id: 'ember', name: 'Ember', accent: '#ff5a1f', strong: '#d9430e', hover: '#ff7a45', text: '#ff8a5c', on: '#120804' },
  { id: 'lime', name: 'Lime', accent: '#c6ff3d', strong: '#a3d92a', hover: '#d8ff6e', text: '#c6ff3d', on: '#0a1000' },
  { id: 'electric', name: 'Electric', accent: '#3ba7ff', strong: '#1d86e0', hover: '#66bbff', text: '#7cc2ff', on: '#021018' },
  { id: 'magenta', name: 'Magenta', accent: '#ff3d8b', strong: '#d92370', hover: '#ff6aa8', text: '#ff7aa8', on: '#14040a' },
  { id: 'gold', name: 'Gold', accent: '#ffb020', strong: '#d98f0a', hover: '#ffc352', text: '#ffc352', on: '#141000' },
  { id: 'bone', name: 'Bone', accent: '#f2efea', strong: '#d6d2cb', hover: '#ffffff', text: '#f2efea', on: '#0b0a0a' },
]

export const THEME_KEY = 'accent'

const soft = (hex: string, alpha: number) => {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}

export function getStoredAccentId(): string {
  const id = localStorage.getItem(THEME_KEY)
  return ACCENTS.some((a) => a.id === id) ? (id as string) : ACCENTS[0].id
}

/** Apply an accent preset by overriding the CSS variables on :root. */
export function applyAccent(id: string) {
  const a = ACCENTS.find((x) => x.id === id) ?? ACCENTS[0]
  const s = document.documentElement.style
  s.setProperty('--accent', a.accent)
  s.setProperty('--accent-strong', a.strong)
  s.setProperty('--accent-hover', a.hover)
  s.setProperty('--accent-text', a.text)
  s.setProperty('--accent-soft', soft(a.accent, 0.14))
  s.setProperty('--on-accent', a.on)
}
