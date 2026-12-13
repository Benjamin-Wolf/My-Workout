import { useEffect, useRef } from 'react'
import uPlot from 'uplot'
import 'uplot/dist/uPlot.min.css'
import './lineChart.css'

interface Props {
  times: number[] // epoch ms
  values: number[]
  label: string
  suffix?: string // shown after the value in the readout, e.g. "lb"
  height?: number
  /** 'line' = smooth line with soft area fill; 'bars' = one bar per session, latest highlighted. */
  variant?: 'line' | 'bars'
}

// Colours come from the design tokens (read at draw time since canvas cannot use var()).
const tok = (name: string, fallback: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback
const withAlpha = (hex: string, a: number) => {
  const m = /^#([0-9a-f]{6})$/i.exec(hex)
  if (!m) return hex
  const n = parseInt(m[1], 16)
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`
}

const fmtDate = (s: number) => new Date(s * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
const fmtDateLong = (s: number) =>
  new Date(s * 1000).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })

// Round tick values: step is 1, 2, 2.5, 5 or 10 times a power of ten (at least minStep).
function niceTicks(min: number, max: number, target: number, minStep: number, mults = [1, 2, 2.5, 5, 10]): number[] {
  const raw = Math.max((max - min) / target, 1e-6)
  const pow = Math.pow(10, Math.floor(Math.log10(raw)))
  const step = Math.max(mults.map((m) => m * pow).find((c) => c >= raw) ?? raw, minStep)
  const out: number[] = []
  for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) out.push(Math.round(v * 100) / 100)
  return out
}

/** Date labels at the first, middle and last session only (deduped, never crowded), so 1-2 sessions stay clean. */
function dateSplits(times: number[], min: number, max: number): number[] {
  const n = times.length
  if (!n) return []
  const cand = [...new Set([0, Math.round((n - 1) / 2), n - 1])].map((i) => times[i])
  const out: number[] = []
  for (const t of cand) {
    const prev = out[out.length - 1]
    if (prev === undefined || (t - prev) / (max - min) >= 0.22) out.push(t)
  }
  return out
}

/** Single-series dark chart on uPlot: smooth area line or bars, highlighted latest point, touch/hover readout. */
export default function LineChart({ times, values, label, suffix = '', height = 210, variant = 'line' }: Props) {
  const host = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = host.current
    if (!el) return
    const font = `11px ${tok('--font-mono', 'ui-monospace, Menlo, monospace')}`
    const ACCENT = tok('--accent', '#ff5a1f')
    const STOPS = tok('--accent-stops', '').split(',').map((x) => x.trim()).filter(Boolean)
    const AXIS = tok('--dim', '#8a837b')
    const GRID = tok('--border', '#2a2623')
    const BG = tok('--bg', '#0b0a0a')
    const TEXT = tok('--text', '#f2efea')
    const BAR = '#4a433e'
    const isBars = variant === 'bars'
    const xs = times.map((t) => t / 1000)
    const n = values.length
    const dpr = () => window.devicePixelRatio || 1

    const tip = document.createElement('div')
    tip.className = 'chart-tip'
    tip.hidden = true
    const many = n > 14

    const lastX = (u: uPlot) => u.valToPos(xs[n - 1], 'x', true)

    const plot = new uPlot(
      {
        width: el.clientWidth || 300,
        height,
        legend: { show: false },
        padding: [20, 0, 0, 14],
        cursor: {
          y: false,
          drag: { x: false, y: false },
          points: isBars ? { show: false } : { size: 10, fill: ACCENT, stroke: BG, width: 2.5 },
          x: !isBars,
        },
        select: { show: false, left: 0, top: 0, width: 0, height: 0 },
        hooks: {
          draw: [
            (u) => {
              if (!n) return
              const r = dpr()
              const ctx = u.ctx
              ctx.save()
              if (isBars) {
                // Value above the latest bar.
                const x = lastX(u)
                const y = u.valToPos(values[n - 1], 'y', true)
                ctx.fillStyle = TEXT
                ctx.font = `800 ${12 * r}px ${tok('--font-mono', 'ui-monospace, Menlo, monospace')}`
                ctx.textAlign = 'center'
                ctx.fillText(String(values[n - 1]), x, y - 6 * r)
              } else {
                // Highlight the latest point: dashed drop line, thin halo ring, solid dot.
                const x = lastX(u)
                const y = u.valToPos(values[n - 1], 'y', true)
                const base = u.bbox.top + u.bbox.height
                ctx.strokeStyle = withAlpha(ACCENT, 0.55)
                ctx.lineWidth = r
                ctx.setLineDash([2 * r, 3 * r])
                ctx.beginPath()
                ctx.moveTo(x, y + 9 * r)
                ctx.lineTo(x, base)
                ctx.stroke()
                ctx.setLineDash([])
                ctx.strokeStyle = withAlpha(ACCENT, 0.35)
                ctx.lineWidth = 1.5 * r
                ctx.beginPath()
                ctx.arc(x, y, 9 * r, 0, Math.PI * 2)
                ctx.stroke()
                ctx.fillStyle = ACCENT
                ctx.strokeStyle = BG
                ctx.lineWidth = 2 * r
                ctx.beginPath()
                ctx.arc(x, y, 5 * r, 0, Math.PI * 2)
                ctx.fill()
                ctx.stroke()
              }
              ctx.restore()
            },
          ],
          setCursor: [
            (u) => {
              const i = u.cursor.idx
              if (i == null || u.cursor.left == null || u.cursor.left < 0) {
                tip.hidden = true
                return
              }
              tip.hidden = false
              tip.innerHTML = ''
              const v = document.createElement('b')
              v.textContent = `${values[i]}${suffix ? ' ' + suffix : ''}`
              const d = document.createElement('span')
              d.textContent = fmtDateLong(xs[i])
              tip.append(v, d)
              const x = u.valToPos(xs[i], 'x')
              const w = tip.offsetWidth
              tip.style.left = `${Math.min(Math.max(x + u.bbox.left / dpr() - w / 2, 4), el.clientWidth - w - 4)}px`
            },
          ],
        },
        scales: {
          x: {
            time: true,
            // Keep a few days of span so a single session still gets sane ticks; pad so end points are not clipped.
            range: (_u, min, max) => {
              if (max - min < 4 * 86400) return [(min + max) / 2 - 2 * 86400, (min + max) / 2 + 2 * 86400]
              const pad = (max - min) * (isBars ? 0.05 : 0.04)
              return [min - pad, max + pad]
            },
          },
          y: {
            range: (_u, min, max) => {
              if (isBars) return [0, Math.max(max, 1) * 1.25]
              const span = max - min || Math.max(Math.abs(max) * 0.2, 2)
              return [min - span * 0.25, max + span * 0.2]
            },
          },
        },
        axes: [
          {
            stroke: AXIS,
            grid: { show: false },
            ticks: { show: false },
            border: { show: true, stroke: GRID, width: 1 },
            font,
            size: 30,
            gap: 6,
            splits: (_u, _ax, min, max) => dateSplits(xs, min, max),
            values: (_u, splits) => {
              const seen = new Set<string>()
              return splits.map((s) => {
                const l = fmtDate(s)
                if (seen.has(l)) return ''
                seen.add(l)
                return l
              })
            },
          },
          {
            side: 1,
            align: 2,
            alignTo: 2,
            stroke: AXIS,
            grid: { stroke: GRID, width: 1 },
            ticks: { show: false },
            border: { show: false },
            font,
            size: 38,
            gap: 6,
            splits: (_u, _ax, min, max) => isBars ? niceTicks(min, max, 3, 1, [1, 2, 4, 5, 10]) : niceTicks(min, max, 4, 1),
            values: (_u, splits) => splits.map((v) => String(Math.round(v * 10) / 10)),
          },
        ],
        series: isBars
          ? [
              {},
              {
                label,
                fill: BAR,
                stroke: BAR,
                paths: uPlot.paths.bars?.({ size: [0.55, 22, 4], radius: 0.15 }),
                points: { show: false },
              },
              {
                label,
                fill: ACCENT,
                stroke: ACCENT,
                paths: uPlot.paths.bars?.({ size: [0.55, 22, 4], radius: 0.15 }),
                points: { show: false },
              },
            ]
          : [
              {},
              {
                label,
                stroke:
                  STOPS.length > 1
                    ? (u: uPlot) => {
                        const g = u.ctx.createLinearGradient(u.bbox.left, 0, u.bbox.left + u.bbox.width, 0)
                        STOPS.forEach((c, i) => g.addColorStop(i / (STOPS.length - 1), c))
                        return g
                      }
                    : ACCENT,
                width: 2.5,
                paths: uPlot.paths.spline?.(),
                fill: (u) => {
                  const g = u.ctx.createLinearGradient(0, u.bbox.top, 0, u.bbox.top + u.bbox.height)
                  g.addColorStop(0, withAlpha(ACCENT, 0.2))
                  g.addColorStop(1, withAlpha(ACCENT, 0))
                  return g
                },
                points: { show: !many, size: 5, fill: BG, stroke: ACCENT, width: 1.5 },
              },
            ],
      },
      isBars
        ? [xs, values.map((v, i) => (i < n - 1 ? v : null)), values.map((v, i) => (i === n - 1 ? v : null))]
        : [xs, values],
      el,
    )
    el.appendChild(tip)
    const ro = new ResizeObserver(() => plot.setSize({ width: el.clientWidth, height }))
    ro.observe(el)
    return () => {
      ro.disconnect()
      plot.destroy()
      tip.remove()
    }
  }, [times, values, label, suffix, height, variant])

  return <div ref={host} className="chart" role="img" aria-label={`${label} over time`} />
}
