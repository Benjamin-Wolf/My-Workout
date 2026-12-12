# Design system

Dark only, system font stack (SF on iPhone), no icon/CSS libraries. All tokens are CSS variables at the top of `src/index.css`; icons are inline SVG in `src/components/Icons.tsx`.

## Tokens
- Surfaces: `--bg` (#08080b) < `--surface` < `--surface-2` < `--surface-3`; hairline borders `--border` / `--border-strong` (white at 8% / 16%). Elevation comes from lighter surface plus border, not shadows.
- Text: `--text`, `--text-2` (secondary, ~9:1), `--muted` (tertiary, >=5.5:1 on `--surface`). All AA or better.
- Brand: `--accent` #7c5cff for fills (white text on it passes AA); `--accent-text` for accent-coloured text/icons on dark. `--success` and `--danger` are reserved for state (set complete, positive change, destructive actions).
- Type scale `--fs-*` (12/14/16/18/22/32, plus 30 for entry numerals); spacing `--s-1..6` (4px base); radii `--r-sm/md/lg/pill`; `--tap` = 48px minimum control height (nav 56px, primary buttons 54-64px).
- Motion: 160ms ease-out transitions, 200ms sheet entrance; everything collapses under `prefers-reduced-motion`.

## Principles
- One-handed gym use first: weight and reps are big steppers (+/- 5 lb or 2.5 kg, matching `lib/suggest.ts`; reps +/- 1), Add set is the largest control on the screen, tapping the suggestion fills the fields.
- Numbers are tabular (`font-variant-numeric`) so columns of weights and reps do not jitter.
- Hierarchy: bold 32px screen title, uppercase 12px section labels, 18px card titles, secondary text in `--text-2`.
- Pressed states scale to 0.98 and darken; disabled primary buttons go neutral grey rather than faded purple.
- Icon-only buttons always carry an `aria-label`; focus uses a visible 2px `--accent-text` outline.
- Charts (`LineChart.tsx`): single series, one accent hue, 2px line, 8px markers with a surface-coloured ring, recessive grid, touch/hover readout (date and value), min 4-day x span so one session still has sane ticks.
- Empty states use the `.empty` block (icon, title, one line of guidance).
