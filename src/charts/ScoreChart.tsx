import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import { dayLabel, shortDayLabel } from '../lib/days.ts'
import { formatClock, formatNumber, formatScore } from '../lib/format.ts'
import type { Measure } from '../lib/types.ts'
import { ticksAround } from './scale.ts'

const WIDTH = 340
const HEIGHT = 180
const PLOT = { left: 48, right: 328, top: 10, bottom: 156 }

type Point = { date: string; score: number }
type Props = { points: Point[]; measure: Measure }

/** The best set of every workout over time. */
export function ScoreChart({ points, measure }: Props) {
  const [picked, setPicked] = useState<number | null>(null)
  const index = Math.min(picked ?? points.length - 1, points.length - 1)
  const point = points[index]

  const scores = points.map(({ score }) => score)
  const ticks = ticksAround(Math.min(...scores), Math.max(...scores))
  const [low, high] = [ticks[0], ticks.at(-1)!]
  const times = points.map(({ date }) => Date.parse(date))
  const span = times.at(-1)! - times[0]
  const x = (time: number) =>
    span === 0
      ? (PLOT.left + PLOT.right) / 2
      : PLOT.left + 6 + ((time - times[0]) / span) * (PLOT.right - PLOT.left - 6)
  const y = (score: number) =>
    PLOT.bottom - ((score - low) / (high - low)) * (PLOT.bottom - PLOT.top)

  function pick(event: PointerEvent<SVGSVGElement>) {
    const bounds = event.currentTarget.getBoundingClientRect()
    const position = ((event.clientX - bounds.left) / bounds.width) * WIDTH
    const distances = times.map((time) => Math.abs(x(time) - position))
    setPicked(distances.indexOf(Math.min(...distances)))
  }

  function step(event: KeyboardEvent) {
    const change = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
    if (!change) return
    event.preventDefault()
    setPicked(Math.min(points.length - 1, Math.max(0, index + change)))
  }

  return (
    <div>
      <p className="text-sm" aria-live="polite">
        <span className="font-bold">{formatScore(measure, point.score)}</span>{' '}
        <span className="text-muted">{dayLabel(point.date)}</span>
      </p>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="mt-2 w-full touch-pan-y select-none"
        role="slider"
        aria-label="Best set by workout. Use the arrow keys to change the workout."
        aria-valuemin={1}
        aria-valuemax={points.length}
        aria-valuenow={index + 1}
        aria-valuetext={`${formatScore(measure, point.score)}, ${dayLabel(point.date)}`}
        tabIndex={0}
        onPointerDown={pick}
        onPointerMove={pick}
        onPointerLeave={(event) => {
          if (event.pointerType !== 'touch') setPicked(null)
        }}
        onKeyDown={step}
      >
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={PLOT.left} x2={PLOT.right} y1={y(tick)} y2={y(tick)} stroke="var(--line)" />
            <text x={PLOT.left - 6} y={y(tick) + 3.5} textAnchor="end" className="fill-muted text-[10px] tabular-nums">
              {measure === 'time' ? formatClock(tick) : formatNumber(tick)}
            </text>
          </g>
        ))}
        <text x={x(times[0])} y={HEIGHT - 8} textAnchor={span ? 'start' : 'middle'} className="fill-muted text-[10px]">
          {shortDayLabel(points[0].date)}
        </text>
        {span > 0 && (
          <text x={PLOT.right} y={HEIGHT - 8} textAnchor="end" className="fill-muted text-[10px]">
            {shortDayLabel(points.at(-1)!.date)}
          </text>
        )}
        <line x1={x(times[index])} x2={x(times[index])} y1={PLOT.top} y2={PLOT.bottom} stroke="var(--axis)" strokeDasharray="3 3" />
        <polyline
          points={points.map(({ score }, i) => `${x(times[i])},${y(score)}`).join(' ')}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
        <circle cx={x(times[index])} cy={y(point.score)} r={6} fill="var(--accent)" stroke="var(--edge)" strokeWidth={2} />
      </svg>
    </div>
  )
}
