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
}

// Chart tokens. Single series: one accent hue, recessive grid/axes (dataviz: thin marks, 2px line, surface ring on points).
const AXIS = '#8f8f9e'
const GRID = 'rgba(255,255,255,0.055)'
const ACCENT = '#9a80ff'
const SURFACE = '#121217'

const fmtDate = (s: number) => new Date(s * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
const fmtDateLong = (s: number) =>
  new Date(s * 1000).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })

/** Single-series dark area/line chart on uPlot with gradient fill, highlighted last point and a touch/hover readout. */
// Round tick values: step is 1, 2, 2.5, 5 or 10 times a power of ten (at least minStep).
function niceTicks(min: number, max: number, target: number, minStep: number): number[] {
  const raw = Math.max((max - min) / target, 1e-6)
  const pow = Math.pow(10, Math.floor(Math.log10(raw)))
  const step = Math.max([1, 2, 2.5, 5, 10].map((m) => m * pow).find((c) => c >= raw) ?? raw, minStep)
  const out: number[] = []
  for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) out.push(Math.round(v * 100) / 100)
  return out
}

export default function LineChart({ times, values, label, suffix = '', height = 210 }: Props) {
  const host = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = host.current
    if (!el) return
    const font = '11px -apple-system, system-ui, sans-serif'

    const tip = document.createElement('div')
    tip.className = 'chart-tip'
    tip.hidden = true
    const many = times.length > 14

    const plot = new uPlot(
      {
        width: el.clientWidth || 300,
        height,
        legend: { show: false },
        padding: [18, 14, 0, 0],
        cursor: {
          y: false,
          drag: { x: false, y: false },
          points: { size: 11, fill: ACCENT, stroke: SURFACE, width: 2.5 },
          x: true,
        },
        select: { show: false, left: 0, top: 0, width: 0, height: 0 },
        hooks: {
          draw: [
            (u) => {
              // Highlight the latest point: soft glow + ring.
              const n = u.data[0].length
              if (!n) return
              const x = u.valToPos(u.data[0][n - 1], 'x', true)
              const y = u.valToPos(u.data[1][n - 1] as number, 'y', true)
              const r = devicePixelRatio
              const ctx = u.ctx
              ctx.save()
              const g = ctx.createRadialGradient(x, y, 0, x, y, 16 * r)
              g.addColorStop(0, 'rgba(154,128,255,0.45)')
              g.addColorStop(1, 'rgba(154,128,255,0)')
              ctx.fillStyle = g
              ctx.beginPath()
              ctx.arc(x, y, 16 * r, 0, Math.PI * 2)
              ctx.fill()
              ctx.fillStyle = ACCENT
              ctx.strokeStyle = SURFACE
              ctx.lineWidth = 2.5 * r
              ctx.beginPath()
              ctx.arc(x, y, 5.5 * r, 0, Math.PI * 2)
              ctx.fill()
              ctx.stroke()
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
              v.textContent = `${u.data[1][i]}${suffix ? ' ' + suffix : ''}`
              const d = document.createElement('span')
              d.textContent = fmtDateLong(u.data[0][i])
              tip.append(v, d)
              const x = u.valToPos(u.data[0][i], 'x')
              const w = tip.offsetWidth
              tip.style.left = `${Math.min(Math.max(x + u.bbox.left / devicePixelRatio - w / 2, 4), el.clientWidth - w - 4)}px`
            },
          ],
        },
        scales: {
          x: {
            time: true,
            // Keep a few days of span so a single session still gets sane ticks; pad so end points are not clipped.
            range: (_u, min, max) => {
              if (max - min < 4 * 86400) return [(min + max) / 2 - 2 * 86400, (min + max) / 2 + 2 * 86400]
              const pad = (max - min) * 0.04
              return [min - pad, max + pad]
            },
          },
          y: {
            range: (_u, min, max) => {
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
            border: { show: false },
            font,
            size: 30,
            gap: 4,
            values: (_u, splits) => splits.map(fmtDate),
          },
          {
            stroke: AXIS,
            grid: { stroke: GRID, width: 1 },
            ticks: { show: false },
            border: { show: false },
            font,
            size: 40,
            gap: 2,
            splits: (_u, _ax, min, max) => niceTicks(min, max, 4, 1),
            values: (_u, splits) => splits.map((v) => String(Math.round(v * 10) / 10)),
          },
        ],
        series: [
          {},
          {
            label,
            stroke: ACCENT,
            width: 2.25,
            paths: uPlot.paths.spline?.(),
            fill: (u) => {
              const g = u.ctx.createLinearGradient(0, u.bbox.top, 0, u.bbox.top + u.bbox.height)
              g.addColorStop(0, 'rgba(139,109,255,0.38)')
              g.addColorStop(1, 'rgba(139,109,255,0)')
              return g
            },
            points: { show: !many, size: 7, fill: SURFACE, stroke: ACCENT, width: 2 },
          },
        ],
      },
      [times.map((t) => t / 1000), values],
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
  }, [times, values, label, suffix, height])

  return <div ref={host} className="chart" role="img" aria-label={`${label} over time`} />
}
