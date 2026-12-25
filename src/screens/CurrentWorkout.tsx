import { useMemo, useState } from 'react'
import { ConfirmButton } from '../components/ConfirmButton.tsx'
import { Elapsed } from '../components/Elapsed.tsx'
import { ErrorNote } from '../components/ErrorNote.tsx'
import { ExerciseList } from '../components/ExerciseList.tsx'
import { RestTimer } from '../components/RestTimer.tsx'
import { SetTable } from '../components/SetTable.tsx'
import { Sheet } from '../components/Sheet.tsx'
import { findExercise } from '../exercises/catalog.ts'
import { useAction } from '../hooks/useAction.ts'
import { useScreenOn } from '../hooks/useScreenOn.ts'
import {
  addSet,
  changeExercise,
  changeSet,
  countSets,
  finishWorkout,
  moveUp,
  planExercise,
  removeLastSet,
} from '../lib/active-workout.ts'
import { prepareChime } from '../lib/chime.ts'
import { lastSets } from '../lib/progress.ts'
import type { ActiveExercise, ActiveSet, ActiveWorkout, Exercise, Workout } from '../lib/types.ts'

type Props = {
  workout: ActiveWorkout
  history: Workout[]
  uses: Map<string, number>
  restSeconds: number
  onChange: (workout: ActiveWorkout) => void
  onFinish: (workout: Workout) => Promise<void>
  onDiscard: () => void
  onMinimize: () => void
  onShowDemo: (exercise: Exercise) => void
}

export function CurrentWorkout(props: Props) {
  const { workout, history, uses, restSeconds, onChange, onFinish, onDiscard, onMinimize } = props
  const { onShowDemo } = props
  const [isAdding, setIsAdding] = useState(false)
  const { isBusy, error, run } = useAction()
  const isEditing = workout.finishedAt !== null
  const { done, open } = countSets(workout)
  // While correcting an old workout, "last time" means before that workout.
  const earlier = useMemo(
    () => history.filter(({ id, started_at }) => id !== workout.id && Date.parse(started_at) < Date.parse(workout.startedAt)),
    [history, workout.id, workout.startedAt],
  )
  useScreenOn(!isEditing)

  function updateSet(exercise: ActiveExercise, setId: string, values: Partial<ActiveSet>) {
    const next = changeExercise(workout, exercise.id, (current) => changeSet(current, setId, values))
    const startsRest = values.isDone && !isEditing
    if (startsRest) prepareChime()
    onChange(startsRest ? { ...next, restEndsAt: Date.now() + restSeconds * 1000 } : next)
  }

  const update = (id: string, change: (exercise: ActiveExercise) => ActiveExercise) =>
    onChange(changeExercise(workout, id, change))

  return (
    <>
      <main className="mx-auto max-w-lg px-4 pt-[env(safe-area-inset-top)] pb-44">
        <header className="sticky top-0 z-10 -mx-4 flex items-center justify-between border-b-2 border-edge bg-page px-4 py-2 text-sm">
          <button type="button" className="min-h-11 pr-3 link" onClick={onMinimize}>
            Minimize
          </button>
          <span className="text-lg font-extrabold">
            {isEditing ? 'Editing' : <Elapsed since={workout.startedAt} />}
          </span>
          <button
            type="button"
            className="button-primary min-h-11"
            disabled={isBusy || done === 0}
            onClick={() => run(() => onFinish(finishWorkout(workout)))}
          >
            {isEditing ? 'Save' : 'Finish'}
          </button>
        </header>

        <input
          className="title mt-2 w-full bg-transparent py-2"
          aria-label="Workout name"
          maxLength={60}
          value={workout.name}
          onChange={(event) => onChange({ ...workout, name: event.target.value })}
        />
        {error && <ErrorNote message={error} />}

        <div className="mt-2 space-y-4">
          {workout.exercises.map((exercise, index) => (
            <ExerciseCard
              key={exercise.id}
              exercise={exercise}
              history={earlier}
              isFirst={index === 0}
              onShowDemo={onShowDemo}
              onUpdateSet={(setId, values) => updateSet(exercise, setId, values)}
              onAddSet={() => update(exercise.id, addSet)}
              onRemoveSet={() => update(exercise.id, removeLastSet)}
              onMoveUp={() => onChange({ ...workout, exercises: moveUp(workout.exercises, index) })}
              onRemove={() =>
                onChange({ ...workout, exercises: workout.exercises.toSpliced(index, 1) })
              }
            />
          ))}
        </div>

        <button type="button" className="button-quiet mt-4 w-full" onClick={() => setIsAdding(true)}>
          Add exercise
        </button>
        <label className="mt-4 block text-sm">
          Note
          <textarea
            className="field mt-1 min-h-20 py-2"
            maxLength={1000}
            value={workout.note}
            onChange={(event) => onChange({ ...workout, note: event.target.value })}
          />
        </label>
        {done > 0 && open > 0 && (
          <p className="mt-3 text-center text-sm text-muted">
            Only ticked sets are saved. {open} {open === 1 ? 'is' : 'are'} still open.
          </p>
        )}
        <ConfirmButton
          label={isEditing ? 'Cancel editing' : 'Discard workout'}
          question={isEditing ? 'Drop these changes?' : 'Discard for good?'}
          className="mt-4 min-h-11 w-full text-sm text-bad"
          onConfirm={onDiscard}
        />
      </main>

      {workout.restEndsAt !== null && (
        <div className="fixed inset-x-0 bottom-0 z-20 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto max-w-lg">
            <RestTimer
              endsAt={workout.restEndsAt}
              onChange={(restEndsAt) => onChange({ ...workout, restEndsAt })}
            />
          </div>
        </div>
      )}

      {isAdding && (
        <Sheet title="Add exercise" onClose={() => setIsAdding(false)}>
          <ExerciseList
            uses={uses}
            onShowDemo={onShowDemo}
            onPick={({ id }) => {
              const exercise = planExercise({ exerciseId: id }, earlier)
              onChange({ ...workout, exercises: [...workout.exercises, exercise] })
              setIsAdding(false)
            }}
          />
        </Sheet>
      )}
    </>
  )
}

type CardProps = {
  exercise: ActiveExercise
  history: Workout[]
  isFirst: boolean
  onShowDemo: (exercise: Exercise) => void
  onUpdateSet: (setId: string, values: Partial<ActiveSet>) => void
  onAddSet: () => void
  onRemoveSet: () => void
  onMoveUp: () => void
  onRemove: () => void
}

function ExerciseCard(props: CardProps) {
  const { exercise, history, isFirst, onShowDemo, onUpdateSet, onAddSet, onRemoveSet } = props
  const { onMoveUp, onRemove } = props
  const { exerciseId, sets } = exercise
  const previous = useMemo(() => lastSets(history, exerciseId), [history, exerciseId])
  const details = findExercise(exerciseId)
  if (!details) return null

  return (
    <section className="card" aria-label={details.name}>
      <button
        type="button"
        className="link -mt-2 mb-1 min-h-11 w-full text-left"
        aria-label={`Show ${details.name}`}
        onClick={() => onShowDemo(details)}
      >
        {details.name}
      </button>
      <SetTable measure={details.measure} sets={sets} previous={previous} onChange={onUpdateSet} />
      <button type="button" className="button-quiet mt-2 w-full text-sm" onClick={onAddSet}>
        Add set
      </button>
      <div className="mt-2 -mb-2 flex justify-between text-sm text-muted">
        <button
          type="button"
          className="min-h-11 disabled:opacity-40"
          disabled={sets.length === 0}
          onClick={onRemoveSet}
        >
          Remove set
        </button>
        <button
          type="button"
          className="min-h-11 disabled:opacity-40"
          disabled={isFirst}
          onClick={onMoveUp}
        >
          Move up
        </button>
        <ConfirmButton
          label="Remove exercise"
          question="Tap again to remove"
          className="min-h-11"
          onConfirm={onRemove}
        />
      </div>
    </section>
  )
}
