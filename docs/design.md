# Design system

"Bold, data-first". Dark only, flat, system font stack (SF on iPhone), no icon/CSS libraries. All tokens are CSS variables at the top of `src/index.css`; icons are inline SVG in `src/components/Icons.tsx`. Direction chosen from mockups A (layout), B (suggestion tile) and C (colorway + live tracker).

## Tokens
- Surfaces: `--bg` #0B0A0A (warm charcoal-black) < `--surface` #141211 < `--surface-2` #1C1917 < `--surface-3` #2B2622. Hairlines `--border` #2A2623 / `--border-strong` #3A3531 (1px). Separation comes from hairlines, not shadows. No glows, blurs or gradient washes; `--hi`, `--shadow-*`, `--glow`, `--grad-*` remain only as no-op aliases. The single gradient is `--grad-add`, on the Add set bar.
- Text: `--text` #F2EFEA, `--text-2` (secondary), `--muted` (labels, AA on `--surface`), `--dim` (decorative only: indices, inactive tabs, step hints).
- Accent: `--accent` #FF5A1F hot orange (text on it is `--on-accent` #120804, never white), `--accent-strong` #D9430E pressed, `--accent-hover`, `--accent-text` #FF8A5C for orange text/icons on dark, `--accent-soft` tint.
- Status: `--success` (#7BD88F) ONLY for positive change / done / complete; `--danger` ONLY for destructive or negative.
- Type: `--font-mono` for uppercase micro-labels (`.cap`, 10.5px, 0.12em tracking) and units (`.unit`); numerals use heavy weight 800, tight tracking and `tabular-nums`. Scale `--fs-*` (12/14/16/18/22/28, `--fs-hero` 68px for stepper numerals).
- Spacing `--s-1..6` (4px base). Radii: `--r-md`/`--r-lg` 10px panels, `--r-sm` 6px and 8px for small controls/buttons, `--r-pill` is just 4px (flat chips, no capsules). `--tap` 48px minimum control, `--nav-h` 64px.
- Motion: 140ms ease-out, 220ms sheet entrance; everything collapses under `prefers-reduced-motion`.

## Principles
- One-handed gym use first: weight and reps are huge steppers (+/- 5 lb or 2.5 kg matching `lib/suggest.ts`; reps +/- 1) with the number itself editable; Add set is the largest control and shows `weight x reps`; the suggestion tile's "Use suggestion" fills the steppers.
- Live tracker header (`RestTimer.tsx`, `.wk-head`): sticky, shows `Template - n of N`, the current exercise and the live rest clock; a fixed-height row below holds -15s / +15s / Skip. Every element is always rendered (idle = dimmed and disabled, hint "Starts after a set") so the timer starting or stopping never moves the layout.
- Set progress: segmented blocks, done = orange, current = hatched with an outline; exercise rows carry a block meter and `done/target` (green when complete).
- Rows are full-bleed hairline-separated lists (exercises, logged sets, picker), not cards; the current row has a 3px orange left rule. Cards (`.card`) are flat 1px-bordered panels.
- Tab bar: four tabs, flat square-cap icons + mono uppercase labels, a 3px orange indicator on the top edge of the active tab.
- Pressed states darken (primary -> `--accent-strong`, rows -> `--surface`); no scale transforms. Disabled primary buttons go neutral grey. Icon-only buttons always carry an `aria-label`; focus uses a 2px `--accent-text` outline (inputs: accent border).
- Charts (`LineChart.tsx`): one accent hue, recessive grid, touch/hover readout, min 4-day x span.
- Empty states use the `.empty` block (icon, title, one line of guidance).

## Accent themes (src/theme.ts)
The background stays warm black; only the accent changes. Presets are grouped Solid / Gradient / Matte and chosen in Library > Appearance (stored in localStorage `accent`, applied at startup by `applyAccent`).
- `--accent`: representative solid colour (text, borders, outlines, chart points).
- `--accent-fill`: used wherever the accent is painted as a fill (buttons, bars, tab indicator, set blocks). A solid colour, or a left-to-right `linear-gradient` for gradient presets. Use `background: var(--accent-fill)`, not `var(--accent)`, for fills.
- `--accent-stops`: comma list of gradient stops; the chart line reads it to draw a gradient stroke.
- Others derived from `--accent`: `--accent-strong` (pressed), `--accent-hover`, `--accent-text`, `--accent-soft`, `--on-accent` (text on the fill).
Matte presets are flat, desaturated solids. To add a preset, append to `ACCENTS`.

## Swipe to delete (src/components/SwipeRow.tsx)
Anything deletable is wrapped in `SwipeRow`: swipe left to reveal a red Delete action, tap it to delete. Used for history sessions and their sets, logged sets in a workout, custom exercises, custom workouts (start screen) and builder exercises. Horizontal drags only (vertical scrolling is untouched); a nested row wins over its parent; inputs are ignored. A real Delete button is always in the DOM (focusing it reveals it) for keyboard / screen-reader access. Built-in exercises and workouts are not swipeable. Cards should use `className="sw-card sw-round"` so the red strip matches the card.

## Pinned logger
During a workout the weight/reps steppers and Add set are pinned above the tab bar (`.pinlog`, sticky inside `main`), so a set never needs scrolling. The page above holds the exercise header, suggestion, plan and logged sets.
