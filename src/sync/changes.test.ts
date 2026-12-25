import { describe, expect, test } from 'bun:test'
import type { Workout } from '../lib/types.ts'
import { applyChange, EMPTY_DATA, mergePulled, type GymData, type Pulled } from './changes.ts'

function workout(id: string, values: Partial<Workout> = {}): Workout {
  return {
    id,
    name: id,
    started_at: '2026-12-10T05:00:00+00:00',
    finished_at: '2026-12-10T06:00:00+00:00',
    note: '',
    exercises: [],
    ...values,
  }
}

function fromServer(record: Workout, deleted_at: string | null = null) {
  return { ...record, updated_at: '2026-12-10T06:00:00+00:00', deleted_at }
}

function pulled(workouts: Partial<Pulled['workouts']>): Pulled {
  const nothing = { records: [], cursor: undefined, isComplete: false }
  return { workouts: { ...nothing, ...workouts }, routines: nothing }
}

const gym = (...workouts: Workout[]): GymData => ({ ...EMPTY_DATA, workouts })
const ids = ({ workouts }: GymData) => workouts.map(({ id }) => id)

describe('changes made on this device', () => {
  test('saving adds or replaces, newest first across time zones', () => {
    const later = workout('later', { started_at: '2026-12-10T12:30:00+07:00' })
    const added = applyChange(gym(workout('noon')), { type: 'save', table: 'workouts', record: later })
    expect(ids(added)).toEqual(['later', 'noon'])

    const record = { ...later, note: 'edited' }
    const edited = applyChange(added, { type: 'save', table: 'workouts', record })
    expect(edited.workouts).toHaveLength(2)
    expect(edited.workouts[0].note).toBe('edited')
  })

  test('deleting removes only that record from only that table', () => {
    const routine = { id: 'a', name: 'Push', exercises: [] }
    const data = { workouts: [workout('a'), workout('b')], routines: [routine] }
    const next = applyChange(data, { type: 'delete', table: 'workouts', id: 'a', deletedAt: '' })
    expect(ids(next)).toEqual(['b'])
    expect(next.routines).toEqual([routine])
  })
})

describe('merging server data', () => {
  test('recent changes update, add and delete without touching the rest', () => {
    const merged = mergePulled(
      gym(workout('kept'), workout('edited'), workout('deleted')),
      pulled({
        records: [
          fromServer(workout('edited', { note: 'new' })),
          fromServer(workout('new')),
          fromServer(workout('deleted'), '2026-12-11T00:00:00Z'),
        ],
      }),
      [],
    )
    expect(ids(merged).toSorted()).toEqual(['edited', 'kept', 'new'])
    expect(merged.workouts.find(({ id }) => id === 'edited')).toEqual(workout('edited', { note: 'new' }))
  })

  test('a complete list drops records the server does not have', () => {
    const merged = mergePulled(
      gym(workout('refused')),
      pulled({ isComplete: true, records: [fromServer(workout('real'))] }),
      [],
    )
    expect(ids(merged)).toEqual(['real'])
  })

  test('changes still waiting to upload are never overwritten', () => {
    const edited = workout('edited', { note: 'mine' })
    const merged = mergePulled(
      gym(edited),
      pulled({
        isComplete: true,
        records: [fromServer(workout('edited', { note: 'old' })), fromServer(workout('deleted-here'))],
      }),
      [
        { type: 'save', table: 'workouts', record: edited },
        { type: 'delete', table: 'workouts', id: 'deleted-here', deletedAt: '' },
      ],
    )
    expect(merged.workouts).toEqual([edited])
  })
})
