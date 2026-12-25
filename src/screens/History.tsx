import { useState } from 'react'
import { ConfirmButton } from '../components/ConfirmButton.tsx'
import { Sheet } from '../components/Sheet.tsx'
import { exerciseName, findExercise } from '../exercises/catalog.ts'
import { dayLabel, timeLabel } from '../lib/days.ts'
import { formatDuration, formatNumber, formatSet } from '../lib/format.ts'
import { totalsOf } from '../lib/progress.ts'
import type { Routine, Workout } from '../lib/types.ts'
import type { Change } from '../sync/changes.ts'

const PAGE_SIZE = 30

type Props = {
  workouts: Workout[]
  /** Only one workout can be in progress. */
  isTraining: boolean
  onRepeat: (plan: Pick<Routine, 'name' | 'exercises'>) => void
  onEdit: (workout: Workout) => void
  onChange: (...changes: Change[]) => Promise<void>
}

export function History({ workouts, isTraining, onRepeat, onEdit, onChange }: Props) {
  const [openId, setOpenId] = useState<string | null>(null)
  const [shownCount, setShownCount] = useState(PAGE_SIZE)
  const open = workouts.find(({ id }) => id === openId)
  const close = () => setOpenId(null)

  return (
    <div className="space-y-4">
      <h1 className="py-2 title">History</h1>
      {workouts.length === 0 && (
        <p className="card text-sm text-muted">No workouts logged yet. Finish a session to see it here.</p>
      )}
      {workouts.slice(0, shownCount).map((workout) => (
        <button
          key={workout.id}
          type="button"
          className="card pressable block w-full text-left"
          onClick={() => setOpenId(workout.id)}
        >
          <span className="flex justify-between gap-3">
            <span className="min-w-0 truncate font-bold">{workout.name}</span>
            <span className="shrink-0 text-sm text-muted">{dayLabel(workout.started_at)}</span>
          </span>
          <Facts workout={workout} />
          <span className="mt-1 line-clamp-2 block text-sm">
            {workout.exercises
              .map(({ exerciseId, sets }) => `${sets.length}\u00a0× ${exerciseName(exerciseId)}`)
              .join(', ')}
          </span>
        </button>
      ))}
      {shownCount < workouts.length && (
        <button
          type="button"
          className="button-quiet w-full"
          onClick={() => setShownCount(shownCount + PAGE_SIZE)}
        >
          Show more
        </button>
      )}

      {open && (
        <Sheet title={open.name} onClose={close}>
          <p className="text-sm text-muted">
            {dayLabel(open.started_at)}, {timeLabel(open.started_at)}
          </p>
          <Facts workout={open} />
          {open.note && <p className="card mt-3 text-sm whitespace-pre-line">{open.note}</p>}
          <Sets workout={open} />
          <div className="mt-4 space-y-2">
            {!isTraining && (
              <>
                <button
                  type="button"
                  className="button-primary w-full"
                  onClick={() =>
                    onRepeat({
                      name: open.name,
                      exercises: open.exercises.map(({ exerciseId, sets }) => ({
                        exerciseId,
                        setCount: sets.length,
                      })),
                    })
                  }
                >
                  Repeat workout
                </button>
                <button
                  type="button"
                  className="button-quiet w-full"
                  onClick={() => onEdit(open)}
                >
                  Edit
                </button>
              </>
            )}
            <ConfirmButton
              label="Delete"
              question="Delete for good?"
              className="min-h-11 w-full text-sm text-bad"
              onConfirm={() => {
                close()
                const deletedAt = new Date().toISOString()
                void onChange({ type: 'delete', table: 'workouts', id: open.id, deletedAt })
              }}
            />
          </div>
        </Sheet>
      )}
    </div>
  )
}

function Facts({ workout }: { workout: Workout }) {
  const { setCount, volume } = totalsOf(workout)
  return (
    <span className="block text-sm text-muted">
      {formatDuration(workout.started_at, workout.finished_at)} · {setCount}{' '}
      {setCount === 1 ? 'set' : 'sets'}
      {volume > 0 && ` · ${formatNumber(volume)} kg`}
    </span>
  )
}

function Sets({ workout }: { workout: Workout }) {
  return (
    <ul className="card mt-3 divide-y divide-line py-1">
      {workout.exercises.map(({ id, exerciseId, sets }) => {
        const exercise = findExercise(exerciseId)
        return (
          <li key={id} className="py-3">
            <span className="font-bold">{exerciseName(exerciseId)}</span>
            {sets.map((set) => (
              <span key={set.id} className="block text-sm text-muted">
                {formatSet(exercise?.measure ?? 'weight-reps', set)}
                {set.isWarmup && ' (warm-up)'}
              </span>
            ))}
          </li>
        )
      })}
    </ul>
  )
}
