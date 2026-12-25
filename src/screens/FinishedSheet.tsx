import { Sheet } from '../components/Sheet.tsx'
import { findExercise } from '../exercises/catalog.ts'
import { formatDuration, formatNumber, formatScore } from '../lib/format.ts'
import { recordsIn, totalsOf } from '../lib/progress.ts'
import type { Workout } from '../lib/types.ts'

type Props = { workout: Workout; workouts: Workout[]; onClose: () => void }

export function FinishedSheet({ workout, workouts, onClose }: Props) {
  const { setCount, volume } = totalsOf(workout)
  const records = recordsIn(workout, workouts, findExercise)
  const facts = [
    { label: 'Time', value: formatDuration(workout.started_at, workout.finished_at) },
    { label: 'Working sets', value: String(setCount) },
    ...(volume > 0 ? [{ label: 'Total lifted', value: `${formatNumber(volume)} kg` }] : []),
  ]

  return (
    <Sheet title="Workout saved" closeLabel="Done" onClose={onClose}>
      <dl className={`card grid gap-2 ${facts.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {facts.map(({ label, value }) => (
          <div key={label}>
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="font-bold">{value}</dd>
          </div>
        ))}
      </dl>
      {records.length > 0 && (
        <section className="card mt-3">
          <h3 className="font-bold">
            {records.length} new {records.length === 1 ? 'record' : 'records'}
          </h3>
          <ul className="mt-1 divide-y divide-line">
            {records.map(({ exercise, score, previous }) => (
              <li key={exercise.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <span>
                  {exercise.name}
                  {exercise.measure === 'weight-reps' && (
                    <span className="block text-muted">Estimated one-rep max</span>
                  )}
                </span>
                <span className="shrink-0 text-right">
                  <span className="font-bold text-good">
                    ↑ {formatScore(exercise.measure, score)}
                  </span>
                  <span className="block text-muted">
                    was {formatScore(exercise.measure, previous)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Sheet>
  )
}
