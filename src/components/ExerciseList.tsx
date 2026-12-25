import { useDeferredValue, useMemo, useState } from 'react'
import {
  EQUIPMENT,
  mainMuscles,
  MUSCLES,
  searchExercises,
  type ExerciseFilter,
} from '../exercises/catalog.ts'
import type { Exercise } from '../lib/types.ts'

const FIRST_COUNT = 40

type Props = {
  uses: Map<string, number>
  onPick: (exercise: Exercise) => void
  /** Adds a separate button for the demo, for lists where a tap does something else. */
  onShowDemo?: (exercise: Exercise) => void
}

export function ExerciseList({ uses, onPick, onShowDemo }: Props) {
  const [filter, setFilter] = useState<ExerciseFilter>({ query: '', muscle: '', equipment: '' })
  const [isShowingAll, setIsShowingAll] = useState(false)
  const shownFilter = useDeferredValue(filter)
  const matches = useMemo(() => searchExercises(shownFilter, uses), [shownFilter, uses])
  const shown = isShowingAll ? matches : matches.slice(0, FIRST_COUNT)

  function change(values: Partial<ExerciseFilter>) {
    setFilter({ ...filter, ...values })
    setIsShowingAll(false)
  }

  return (
    <div>
      <input
        type="search"
        className="field"
        aria-label="Search exercises"
        placeholder="Search 680 exercises"
        autoComplete="off"
        value={filter.query}
        onChange={(event) => change({ query: event.target.value })}
      />
      <div className="mt-2 grid grid-cols-2 gap-2">
        <Choice
          label="Muscle"
          all="All muscles"
          options={MUSCLES}
          value={filter.muscle}
          onChange={(muscle) => change({ muscle })}
        />
        <Choice
          label="Equipment"
          all="All equipment"
          options={EQUIPMENT}
          value={filter.equipment}
          onChange={(equipment) => change({ equipment })}
        />
      </div>

      <ul className="card mt-3 divide-y divide-line py-1">
        {shown.map((exercise) => (
          <li key={exercise.id} className="flex items-center gap-2">
            <button
              type="button"
              className="min-h-16 min-w-0 flex-1 py-2 text-left"
              onClick={() => onPick(exercise)}
            >
              {exercise.name}
              <span className="block text-sm text-muted">
                {exercise.equipment} · {mainMuscles(exercise).slice(0, 3).join(', ')}
              </span>
            </button>
            {onShowDemo && (
              <button
                type="button"
                className="min-h-11 px-2 text-sm link"
                aria-label={`Show ${exercise.name}`}
                onClick={() => onShowDemo(exercise)}
              >
                Demo
              </button>
            )}
          </li>
        ))}
        {matches.length === 0 && (
          <li className="py-4 text-sm text-muted">Nothing matches. Try fewer words or filters.</li>
        )}
      </ul>
      {shown.length < matches.length && (
        <button
          type="button"
          className="button-quiet mt-3 w-full"
          onClick={() => setIsShowingAll(true)}
        >
          Show all {matches.length}
        </button>
      )}
    </div>
  )
}

type ChoiceProps = {
  label: string
  all: string
  options: string[]
  value: string
  onChange: (value: string) => void
}

function Choice({ label, all, options, value, onChange }: ChoiceProps) {
  return (
    <select
      className="field"
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    >
      <option value="">{all}</option>
      {options.map((option) => (
        <option key={option}>{option}</option>
      ))}
    </select>
  )
}
