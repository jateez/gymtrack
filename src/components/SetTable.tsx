import { useState, type MouseEvent } from 'react'
import { formatClock, formatSet, readClock, readNumber } from '../lib/format.ts'
import type { ActiveSet, Measure, WorkoutSet } from '../lib/types.ts'

type Field = 'weight' | 'reps' | 'seconds'

const FIELDS: Record<Measure, Field[]> = {
  'weight-reps': ['weight', 'reps'],
  'weight-time': ['weight', 'seconds'],
  reps: ['reps'],
  time: ['seconds'],
}

const LABELS: Record<Field, string> = { weight: 'kg', reps: 'Reps', seconds: 'Time' }
const LIMITS: Record<Field, number> = { weight: 2000, reps: 10_000, seconds: 86_400 }

type Props = {
  measure: Measure
  sets: ActiveSet[]
  previous: WorkoutSet[]
  onChange: (id: string, values: Partial<ActiveSet>) => void
}

export function SetTable({ measure, sets, previous, onChange }: Props) {
  const fields = FIELDS[measure]
  const columns = `2.75rem minmax(0,1fr) ${fields.map(() => '3.75rem').join(' ')} 2.75rem`

  function toggleDone(event: MouseEvent<HTMLButtonElement>, set: ActiveSet) {
    const missing = fields.findIndex((field) => set[field] === null)
    if (set.isDone || missing === -1) return onChange(set.id, { isDone: !set.isDone })
    // An empty set cannot be done, so go to the number that is missing.
    event.currentTarget.parentElement?.querySelectorAll('input')[missing].focus()
  }

  return (
    <div className="text-sm">
      <div className="grid items-center gap-2 text-center text-xs text-muted" style={{ gridTemplateColumns: columns }}>
        <span>Set</span>
        <span>Last time</span>
        {fields.map((field) => (
          <span key={field}>{LABELS[field]}</span>
        ))}
        <span className="sr-only">Done</span>
      </div>
      {sets.map((set, index) => {
        const number = sets.slice(0, index + 1).filter(({ isWarmup }) => !isWarmup).length
        const name = set.isWarmup ? 'Warm-up' : `Set ${number}`
        return (
          <div
            key={set.id}
            className={`-mx-2 mt-1 grid items-center gap-2 rounded-md px-2 py-1 text-center ${set.isDone ? 'bg-accent/30' : ''}`}
            style={{ gridTemplateColumns: columns }}
          >
            <button
              type="button"
              className={`min-h-11 rounded-md font-bold ${set.isWarmup ? 'text-muted' : ''}`}
              aria-label={`${name}. ${set.isWarmup ? 'Make it a working set' : 'Make it a warm-up'}`}
              onClick={() => onChange(set.id, { isWarmup: !set.isWarmup })}
            >
              {set.isWarmup ? 'W' : number}
            </button>
            <span className="truncate text-muted">
              {previous[index] ? withoutUnits(formatSet(measure, previous[index])) : '–'}
            </span>
            {fields.map((field) => (
              <NumberField
                key={field}
                field={field}
                label={`${name}, ${LABELS[field]}`}
                value={set[field]}
                onChange={(value) =>
                  onChange(set.id, {
                    [field]: value,
                    ...(value === null && set.isDone ? { isDone: false } : {}),
                  })
                }
              />
            ))}
            <button
              type="button"
              aria-pressed={set.isDone}
              aria-label={`${name} done`}
              className="grid size-11 place-items-center rounded-md border-2 border-edge bg-card text-lg font-bold text-axis aria-pressed:bg-accent aria-pressed:text-on-accent"
              onClick={(event) => toggleDone(event, set)}
            >
              ✓
            </button>
          </div>
        )
      })}
    </div>
  )
}

/** The column titles already name the units. */
function withoutUnits(text: string): string {
  return text.replace(/ (kg|reps)/, '')
}

type NumberFieldProps = {
  field: Field
  label: string
  value: number | null
  onChange: (value: number | null) => void
}

function NumberField({ field, label, value, onChange }: NumberFieldProps) {
  // Unfinished text such as "62," is kept while typing.
  const [draft, setDraft] = useState<string | null>(null)

  function change(text: string) {
    setDraft(text)
    const next = field === 'seconds' ? readClock(text) : readNumber(text)
    if (next !== null && (next < 0 || next > LIMITS[field])) return
    onChange(field === 'reps' && next !== null ? Math.round(next) : next)
  }

  return (
    <input
      className="h-11 w-full min-w-0 rounded-md border-2 border-edge bg-card text-center font-bold placeholder:font-normal placeholder:text-axis text-base"
      inputMode={field === 'weight' ? 'decimal' : 'numeric'}
      autoComplete="off"
      aria-label={label}
      placeholder={field === 'seconds' ? '0:00' : '0'}
      value={draft ?? written(field, value)}
      onFocus={(event) => event.target.select()}
      onChange={(event) => change(event.target.value)}
      onBlur={() => setDraft(null)}
    />
  )
}

function written(field: Field, value: number | null): string {
  if (value === null) return ''
  return field === 'seconds' ? formatClock(value) : String(value).replace('.', ',')
}
