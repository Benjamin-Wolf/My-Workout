import { useEffect, useRef } from 'react'
import uPlot from 'uplot'
import 'uplot/dist/uPlot.min.css'

interface Props {
  times: number[] // epoch ms
  values: number[]
  label: string
  height?: number
}

// Chart tokens (kept in sync with src/index.css). Single series: one accent hue, recessive grid/axes.
const AXIS = '#8f8f9e'
const GRID = 'rgba(255,255,255,0.06)'
const ACCENT = '#8b6dff'
const SURFACE = '#121217'

/** Single-series dark line chart on uPlot with a touch/hover readout. Resizes with its container. */
export default function LineChart({ times, values, label, height = 200 }: Props) {
  const host = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = host.current
    if (!el) return
    const font = '11px -apple-system, system-ui, sans-serif'

    const tip = document.createElement('div')
    tip.className = 'chart-tip'
    tip.hidden = true
    const fmtDate = (s: number) => new Date(s * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

    const plot = new uPlot(
      {
        width: el.clientWidth || 300,
        height,
        legend: { show: false },
        padding: [12, 12, 0, 0],
        cursor: {
          y: false,
          drag: { x: false, y: false },
          points: { size: 12, fill: ACCENT, stroke: SURFACE, width: 2 },
          x: true,
        },
        select: { show: false, left: 0, top: 0, width: 0, height: 0 },
        hooks: {
          setCursor: [
            (u) => {
              const i = u.cursor.idx
              if (i == null || u.cursor.left == null || u.cursor.left < 0) {
                tip.hidden = true
                return
              }
              tip.hidden = false
              tip.textContent = `${fmtDate(u.data[0][i])}  ·  ${u.data[1][i]}`
              const x = u.valToPos(u.data[0][i], 'x')
              const w = tip.offsetWidth
              tip.style.left = `${Math.min(Math.max(x + u.bbox.left / devicePixelRatio - w / 2, 0), el.clientWidth - w)}px`
            },
          ],
        },
        scales: {
          x: {
            time: true,
            // Keep a few days of span so a single session (or two on one day) still gets sane date ticks.
            range: (_u, min, max) => (max - min < 4 * 86400 ? [(min + max) / 2 - 2 * 86400, (min + max) / 2 + 2 * 86400] : [min, max]),
          },
        },
        axes: [
          {
            stroke: AXIS,
            grid: { stroke: GRID, width: 1 },
            ticks: { show: false },
            font,
            size: 30,
            values: (_u, splits) => splits.map(fmtDate),
          },
          { stroke: AXIS, grid: { stroke: GRID, width: 1 }, ticks: { show: false }, font, size: 42 },
        ],
        series: [
          {},
          {
            label,
            stroke: ACCENT,
            width: 2,
            fill: 'rgba(139,109,255,0.10)',
            points: { show: true, size: 8, fill: ACCENT, stroke: SURFACE, width: 2 },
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
  }, [times, values, label, height])

  return <div ref={host} className="chart" role="img" aria-label={`${label} over time`} />
}
