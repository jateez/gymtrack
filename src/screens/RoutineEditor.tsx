import { useState, type SubmitEvent } from 'react'
import { ConfirmButton } from '../components/ConfirmButton.tsx'
import { ErrorNote } from '../components/ErrorNote.tsx'
import { ExerciseList } from '../components/ExerciseList.tsx'
import { Sheet } from '../components/Sheet.tsx'
import { exerciseName } from '../exercises/catalog.ts'
import { useAction } from '../hooks/useAction.ts'
import { moveUp } from '../lib/active-workout.ts'
import type { Routine } from '../lib/types.ts'
import type { Change } from '../sync/changes.ts'

const MAX_SETS = 12

type Props = {
  routine: Routine
  isNew: boolean
  uses: Map<string, number>
  onChange: (...changes: Change[]) => Promise<void>
  onClose: () => void
}

export function RoutineEditor({ routine, isNew, uses, onChange, onClose }: Props) {
  const { isBusy, error, run } = useAction()
  const [name, setName] = useState(routine.name)
  const [exercises, setExercises] = useState(routine.exercises)
  const [isAdding, setIsAdding] = useState(false)

  const setCount = (index: number, count: number) =>
    setExercises(exercises.with(index, { ...exercises[index], setCount: count }))

  function submit(event: SubmitEvent) {
    event.preventDefault()
    return run(async () => {
      if (exercises.length === 0) throw new Error('Add at least one exercise.')
      const record = { id: routine.id, name: name.trim(), exercises }
      await onChange({ type: 'save', table: 'routines', record })
      onClose()
    })
  }

  const remove = () =>
    run(async () => {
      const deletedAt = new Date().toISOString()
      await onChange({ type: 'delete', table: 'routines', id: routine.id, deletedAt })
      onClose()
    })

  return (
    <Sheet title={isNew ? 'New routine' : 'Edit routine'} closeLabel="Cancel" onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <label className="block text-sm">
          Name
          <input
            className="field mt-1"
            required
            maxLength={60}
            pattern=".*\S.*"
            placeholder="Upper body"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>

        <ol className="space-y-2">
          {exercises.map(({ exerciseId, setCount: count }, index) => (
            <li key={`${exerciseId} ${index}`} className="card py-2">
              <p className="pt-1">{exerciseName(exerciseId)}</p>
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center">
                  <button
                    type="button"
                    className="size-11 text-xl disabled:opacity-30"
                    aria-label="One set less"
                    disabled={count <= 1}
                    onClick={() => setCount(index, count - 1)}
                  >
                    −
                  </button>
                  <span className="w-12 text-center">
                    {count} {count === 1 ? 'set' : 'sets'}
                  </span>
                  <button
                    type="button"
                    className="size-11 text-xl disabled:opacity-30"
                    aria-label="One set more"
                    disabled={count >= MAX_SETS}
                    onClick={() => setCount(index, count + 1)}
                  >
                    +
                  </button>
                </span>
                <span>
                  {index > 0 && (
                    <button
                      type="button"
                      className="min-h-11 px-3 link"
                      aria-label={`Move ${exerciseName(exerciseId)} up`}
                      onClick={() => setExercises(moveUp(exercises, index))}
                    >
                      Move up
                    </button>
                  )}
                  <button
                    type="button"
                    className="min-h-11 pl-3 text-bad"
                    aria-label={`Remove ${exerciseName(exerciseId)}`}
                    onClick={() => setExercises(exercises.toSpliced(index, 1))}
                  >
                    Remove
                  </button>
                </span>
              </div>
            </li>
          ))}
        </ol>

        <button type="button" className="button-quiet w-full" onClick={() => setIsAdding(true)}>
          Add exercise
        </button>
        {error && <ErrorNote message={error} />}
        <div className="flex gap-2 pt-3">
          {!isNew && (
            <ConfirmButton
              label="Delete"
              question="Delete for good?"
              className="button-quiet text-bad"
              disabled={isBusy}
              onConfirm={remove}
            />
          )}
          <button type="submit" className="button-primary flex-1" disabled={isBusy}>
            Save
          </button>
        </div>
      </form>

      {isAdding && (
        <Sheet title="Add exercise" onClose={() => setIsAdding(false)}>
          <ExerciseList
            uses={uses}
            onPick={({ id }) => {
              setExercises([...exercises, { exerciseId: id, setCount: 3 }])
              setIsAdding(false)
            }}
          />
        </Sheet>
      )}
    </Sheet>
  )
}
