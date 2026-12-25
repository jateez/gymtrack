import { formatNumber } from '../lib/format.ts'

type Props = { muscles: { name: string; count: number }[] }

export function MuscleBars({ muscles }: Props) {
  const max = Math.max(...muscles.map(({ count }) => count), 1)

  return (
    <ul className="space-y-2 text-sm">
      {muscles.map(({ name, count }) => (
        <li key={name} className="grid grid-cols-[6.5rem_minmax(0,1fr)_2.5rem] items-center gap-2">
          <span className="truncate">{name}</span>
          <span
            className="h-4 border-2 border-edge"
            style={{ width: `${(count / max) * 100}%`, background: 'var(--accent)' }}
          />
          <span className="text-right text-muted tabular-nums">{formatNumber(count)}</span>
        </li>
      ))}
    </ul>
  )
}
