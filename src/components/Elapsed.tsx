import { useClock } from '../hooks/useClock.ts'
import { formatClock } from '../lib/format.ts'

export function Elapsed({ since }: { since: string }) {
  const now = useClock()
  return <span className="tabular-nums">{formatClock((now - Date.parse(since)) / 1000)}</span>
}
