import { shortDayLabel } from '../lib/days.ts'

type Props = { weeks: { start: Date; count: number }[] }

/** Workouts per week, with the current week highlighted. */
export function WeekBars({ weeks }: Props) {
  const max = Math.max(...weeks.map(({ count }) => count), 1)
  const startsMonth = (index: number) =>
    weeks[index].start.getMonth() !== weeks[index - 1]?.start.getMonth()

  return (
    <ul className="flex gap-1">
      {weeks.map(({ start, count }, index) => {
        const isCurrent = index === weeks.length - 1
        return (
          <li
            key={start.getTime()}
            className={`flex min-w-0 flex-1 flex-col items-center text-xs ${isCurrent ? 'font-bold' : 'text-muted'}`}
          >
            <span className="flex h-28 w-full flex-col items-center justify-end border-b-2 border-edge">
              <span className="mb-1">{count}</span>
              <span
                className="w-7 border-2 border-b-0 border-edge"
                style={{
                  height: `${(count / max) * 78}%`,
                  background: isCurrent ? 'var(--accent)' : 'var(--card)',
                  display: count === 0 ? 'none' : undefined,
                }}
              />
            </span>
            <span className="py-2 text-[11px] whitespace-nowrap">
              <span className="sr-only">week of </span>
              {startsMonth(index) ? shortDayLabel(start) : start.getDate()}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
