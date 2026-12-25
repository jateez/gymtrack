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
  const isOver = now >= endsAt

  useEffect(() => {
    if (!isOver) return
    if (Date.now() - endsAt < LATE_MS) playChime()
    onChange(null)
    // Only the end of the rest matters here, not a new callback.
    // oxlint-disable-next-line react/exhaustive-deps
  }, [isOver])

  const button = 'min-h-11 rounded-md px-3 font-bold'

  return (
    <div className="flex items-center justify-between rounded-md border-2 border-edge bg-accent py-1 pr-1 pl-4 text-on-accent">
      <span role="timer" className="text-2xl font-extrabold tabular-nums">
        {formatClock((endsAt - now) / 1000)}
      </span>
      <span className="text-sm">
        <button type="button" className={button} onClick={() => onChange(endsAt - STEP_MS)}>
          −15 s
        </button>
        <button type="button" className={button} onClick={() => onChange(endsAt + STEP_MS)}>
          +15 s
        </button>
        <button type="button" className={button} onClick={() => onChange(null)}>
          Skip
        </button>
      </span>
    </div>
  )
}
