import { useEffect, useRef } from 'react'
import uPlot from 'uplot'
import 'uplot/dist/uPlot.min.css'

interface Props {
  times: number[] // epoch ms
  values: number[]
  label: string
  height?: number
}

const AXIS = '#8a8a98'
const GRID = '#25252f'
const ACCENT = '#7c5cff'

/** Single-series dark line chart on uPlot. Resizes with its container. */
export default function LineChart({ times, values, label, height = 220 }: Props) {
  const host = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = host.current
    if (!el) return
    const font = '12px -apple-system, system-ui, sans-serif'
    const plot = new uPlot(
      {
        width: el.clientWidth || 300,
        height,
        legend: { show: false },
        cursor: { show: false },
        select: { show: false, left: 0, top: 0, width: 0, height: 0 },
        scales: { x: { time: true } },
        axes: [
          { stroke: AXIS, grid: { stroke: GRID, width: 1 }, ticks: { show: false }, font },
          { stroke: AXIS, grid: { stroke: GRID, width: 1 }, ticks: { show: false }, font, size: 48 },
        ],
        series: [
          {},
          {
            label,
            stroke: ACCENT,
            width: 2.5,
            points: { show: true, size: 8, fill: ACCENT, stroke: '#0b0b0f', width: 2 },
          },
        ],
      },
      [times.map((t) => t / 1000), values],
      el,
    )
    const ro = new ResizeObserver(() => plot.setSize({ width: el.clientWidth, height }))
    ro.observe(el)
    return () => {
      ro.disconnect()
      plot.destroy()
    }
  }, [times, values, label, height])

  return <div ref={host} className="chart" />
}
