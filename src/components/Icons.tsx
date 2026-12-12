import type { ReactNode } from 'react'

/** Minimal inline icon set (24px grid, 1.8 stroke, currentColor). Decorative: hidden from screen readers. */
const Svg = ({ children }: { children: ReactNode }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
)

export const DumbbellIcon = () => (
  <Svg>
    <path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11" />
  </Svg>
)
export const ClockIcon = () => (
  <Svg>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </Svg>
)
export const ChartIcon = () => (
  <Svg>
    <path d="M4 19.5h16M6.5 15l4-4.5 3 3 5-6" />
  </Svg>
)
export const ListIcon = () => (
  <Svg>
    <path d="M9 6.5h11M9 12h11M9 17.5h11" />
    <circle cx="4.5" cy="6.5" r=".8" />
    <circle cx="4.5" cy="12" r=".8" />
    <circle cx="4.5" cy="17.5" r=".8" />
  </Svg>
)
export const PlusIcon = () => (
  <Svg>
    <path d="M12 5v14M5 12h14" />
  </Svg>
)
export const MinusIcon = () => (
  <Svg>
    <path d="M5 12h14" />
  </Svg>
)
export const ChevronIcon = ({ open }: { open?: boolean }) => (
  <svg
    className={`chev${open ? ' open' : ''}`}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="m9 6 6 6-6 6" />
  </svg>
)
export const CloseIcon = () => (
  <Svg>
    <path d="m6 6 12 12M18 6 6 18" />
  </Svg>
)
export const UpIcon = () => (
  <Svg>
    <path d="m6 14 6-6 6 6" />
  </Svg>
)
export const DownIcon = () => (
  <Svg>
    <path d="m6 10 6 6 6-6" />
  </Svg>
)
export const TrendIcon = () => (
  <Svg>
    <path d="M4 16l5-5 3 3 7-7M14 7h5v5" />
  </Svg>
)
export const SparkIcon = () => (
  <Svg>
    <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18" />
  </Svg>
)
export const CheckIcon = () => (
  <Svg>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </Svg>
)
