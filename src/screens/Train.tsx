import { useMemo, useState } from 'react'
import { exerciseName } from '../exercises/catalog.ts'
import { addDays, dayLabel, isSameDay, weekStart } from '../lib/days.ts'
import { inWeek } from '../lib/progress.ts'
import { starterRoutines } from '../lib/starter-routines.ts'
import type { Routine, Workout } from '../lib/types.ts'
import type { Change } from '../sync/changes.ts'
import { RoutineEditor } from './RoutineEditor.tsx'

type Props = {
  workouts: Workout[]
  routines: Routine[]
  uses: Map<string, number>
  now: Date
  /** Only one workout can be in progress. */
  isTraining: boolean
  onStart: (plan: Pick<Routine, 'name' | 'exercises'>) => void
  onChange: (...changes: Change[]) => Promise<void>
}

export function Train({ workouts, routines, uses, now, isTraining, onStart, onChange }: Props) {
  const [draft, setDraft] = useState<Routine | null>(null)
  const planned = useMemo(() => byLastDone(routines, workouts), [routines, workouts])

  const addStarters = () =>
    onChange(
      ...starterRoutines().map((record): Change => ({ type: 'save', table: 'routines', record })),
    )

  return (
    <div className="space-y-4">
      <h1 className="title py-2">Train</h1>
      <Week workouts={workouts} now={now} />

      {routines.length === 0 && (
        <section className="card">
          <h2 className="font-bold">Start with a routine</h2>
          <p className="mt-1 text-sm text-muted">
            A routine is a list of exercises you repeat. Add a push, pull and legs split and change it
            to your liking, or make your own.
          </p>
          <button type="button" className="button-primary mt-4 w-full" onClick={addStarters}>
            Add Push / Pull / Legs
          </button>
        </section>
      )}

      {planned.map(({ routine, lastDone }, index) => (
        <section key={routine.id} className="card">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="truncate text-xl font-extrabold">{routine.name}</h2>
              <p className="text-sm text-muted">
                {index === 0 && !isTraining && <strong className="text-ink">Next up · </strong>}
                {lastDone ? `Last done ${dayLabel(lastDone)}` : 'Not done yet'}
              </p>
            </div>
            <button
              type="button"
              className="link -mt-2 min-h-11 text-sm"
              aria-label={`Edit ${routine.name}`}
              onClick={() => setDraft(routine)}
            >
              Edit
            </button>
          </div>
          <p className="mt-2 text-sm">
            {routine.exercises.map(({ exerciseId }) => exerciseName(exerciseId)).join(', ')}
          </p>
          {!isTraining && (
            <button
              type="button"
              className={`mt-4 w-full ${index === 0 ? 'button-primary' : 'button-quiet'}`}
              aria-label={`Start ${routine.name}`}
              onClick={() => onStart(routine)}
            >
              Start
            </button>
          )}
        </section>
      ))}

      <div className="flex justify-between gap-4">
        <button
          type="button"
          className="link min-h-11"
          onClick={() => setDraft({ id: crypto.randomUUID(), name: '', exercises: [] })}
        >
          New routine
        </button>
        {!isTraining && (
          <button
            type="button"
            className="link min-h-11"
            onClick={() => onStart({ name: 'Workout', exercises: [] })}
          >
            Start empty workout
          </button>
        )}
      </div>

      {draft && (
        <RoutineEditor
          routine={draft}
          isNew={!routines.some(({ id }) => id === draft.id)}
          uses={uses}
          onChange={onChange}
          onClose={() => setDraft(null)}
        />
      )}
    </div>
  )
}

/** The routine that was left the longest comes first. */
function byLastDone(routines: Routine[], workouts: Workout[]) {
  const latestByName = new Map<string, string>()
  for (const workout of workouts) {
    if (!latestByName.has(workout.name)) latestByName.set(workout.name, workout.started_at)
  }
  return routines
    .map((routine) => ({
      routine,
      lastDone: latestByName.get(routine.name),
    }))
    .toSorted((a, b) => Date.parse(a.lastDone ?? '1970-01-01') - Date.parse(b.lastDone ?? '1970-01-01'))
}

function Week({ workouts, now }: Pick<Props, 'workouts' | 'now'>) {
  const start = weekStart(now)
  const thisWeek = inWeek(workouts, start)
  const days = Array.from({ length: 7 }, (_, index) => addDays(start, index))

  return (
    <section>
      <p className="font-bold">
        {thisWeek.length} {thisWeek.length === 1 ? 'workout' : 'workouts'} this week
      </p>
      <ul className="mt-2 grid grid-cols-7 gap-2 text-center text-xs" aria-hidden="true">
        {days.map((day) => {
          const isTrained = thisWeek.some(({ started_at }) => isSameDay(started_at, day))
          return (
            <li
              key={day.getTime()}
              className={`grid h-11 place-items-center rounded-md border-2 ${
                isTrained ? 'bg-accent font-bold text-on-accent' : 'text-muted'
              } ${isTrained || isSameDay(day, now) ? 'border-edge' : 'border-line'}`}
            >
              {day.toLocaleDateString('en-GB', { weekday: 'narrow' })}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
