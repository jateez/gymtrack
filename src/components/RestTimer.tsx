import { useEffect } from 'react'
import { useClock } from '../hooks/useClock.ts'
import { playChime } from '../lib/chime.ts'
import { formatClock } from '../lib/format.ts'

const STEP_MS = 15_000
// Coming back to the app long after the rest ended should not make a sound.
const LATE_MS = 5_000

type Props = { endsAt: number; onChange: (endsAt: number | null) => void }

export function RestTimer({ endsAt, onChange }: Props) {
  const now = useClock()
  const remainingMs = Math.max(0, endsAt - now)
  const isOver = remainingMs === 0

  useEffect(() => {
    if (!isOver) return
    if (Date.now() - endsAt < LATE_MS) playChime()
    onChange(null)
    // Only the end of the rest matters here, not a new callback.
    // oxlint-disable-next-line react/exhaustive-deps
  }, [isOver])

  const button = 'min-h-10 rounded-lg px-2.5 font-bold transition hover:bg-on-accent/15'

  return (
    <div className="flex items-center justify-between rounded-xl border-2 border-edge bg-accent py-1.5 pr-1.5 pl-4 text-on-accent shadow-brutal">
      <div className="flex items-baseline gap-2">
        <span className="text-xs font-bold tracking-wider uppercase opacity-80">Rest</span>
        <span role="timer" className="text-2xl font-extrabold tabular-nums">
          {formatClock(Math.ceil(remainingMs / 1000))}
        </span>
      </div>
      <span className="flex items-center gap-0.5 text-sm">
        <button
          type="button"
          className={button}
          aria-label="Subtract 15 seconds"
          onClick={() => onChange(endsAt - STEP_MS <= Date.now() ? null : endsAt - STEP_MS)}
        >
          −15s
        </button>
        <button
          type="button"
          className={button}
          aria-label="Add 15 seconds"
          onClick={() => onChange(endsAt + STEP_MS)}
        >
          +15s
        </button>
        <button type="button" className={button} onClick={() => onChange(null)}>
          Skip
        </button>
      </span>
    </div>
  )
}
