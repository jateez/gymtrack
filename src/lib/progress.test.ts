import { describe, expect, test } from 'bun:test'
import {
  estimatedMax,
  lastSets,
  recordsIn,
  sessionsOf,
  setsPerMuscle,
  totalsOf,
  workoutsPerWeek,
} from './progress.ts'
import type { Exercise, Workout, WorkoutSet } from './types.ts'

const bench: Exercise = {
  id: 'bench',
  name: 'Bench Press',
  equipment: 'Barbell',
  measure: 'weight-reps',
  muscles: [
    { name: 'Chest', share: 1 },
    { name: 'Triceps', share: 0.5 },
    { name: 'Core', share: 0.2 },
  ],
  mistakes: [],
}
const plank: Exercise = { ...bench, id: 'plank', name: 'Plank', measure: 'time', muscles: [] }
const find = (id: string) => [bench, plank].find((exercise) => exercise.id === id)

function set(values: Partial<WorkoutSet>): WorkoutSet {
  return { id: crypto.randomUUID(), isWarmup: false, weight: null, reps: null, seconds: null, ...values }
}

function workout(day: string, sets: WorkoutSet[], exerciseId = 'bench'): Workout {
  return {
    id: day,
    name: 'Push',
    started_at: `${day}T10:00:00`,
    finished_at: `${day}T11:00:00`,
    note: '',
    exercises: [{ id: `${day}-1`, exerciseId, sets }],
  }
}

describe('comparing workouts', () => {
  const first = workout('2026-12-01', [set({ weight: 60, reps: 10 }), set({ weight: 60, reps: 8 })])
  const second = workout('2026-12-08', [
    set({ weight: 200, reps: 1, isWarmup: true }),
    set({ weight: 65, reps: 8 }),
  ])

  test('one rep needs no estimate, more reps raise it', () => {
    expect(estimatedMax(100, 1)).toBe(100)
    expect(estimatedMax(60, 10)).toBe(80)
  })

  test('sessions run from old to new and leave warm-ups out', () => {
    const sessions = sessionsOf([second, first], bench)
    expect(sessions.map(({ workoutId }) => workoutId)).toEqual(['2026-12-01', '2026-12-08'])
    expect(sessions[0].best).toBe(80)
    expect(sessions[1].best).toBeCloseTo(82.33, 2)
  })

  test('last time includes warm-ups', () => {
    expect(lastSets([second, first], 'bench')).toHaveLength(2)
    expect(lastSets([second, first], 'plank')).toEqual([])
  })

  test('a record beats every earlier workout, and a first try is not a record', () => {
    expect(recordsIn(second, [second, first], find)).toMatchObject([{ previous: 80 }])
    expect(recordsIn(first, [second, first], find)).toEqual([])
    const weaker = workout('2026-12-15', [set({ weight: 50, reps: 5 })])
    expect(recordsIn(weaker, [weaker, second, first], find)).toEqual([])
  })

  test('timed exercises compare the longest set', () => {
    const short = workout('2026-12-01', [set({ seconds: 40 })], 'plank')
    const long = workout('2026-12-02', [set({ seconds: 30 }), set({ seconds: 75 })], 'plank')
    expect(recordsIn(long, [long, short], find)).toMatchObject([{ score: 75, previous: 40 }])
  })

  test('totals count working sets only', () => {
    expect(totalsOf(second)).toEqual({ setCount: 1, volume: 520 })
  })
})

describe('overviews', () => {
  test('muscles that help count half, and barely used ones not at all', () => {
    const sets = [set({}), set({}), set({ isWarmup: true })]
    expect(setsPerMuscle([workout('2026-12-01', sets)], find)).toEqual([
      { name: 'Chest', count: 2 },
      { name: 'Triceps', count: 1 },
    ])
  })

  test('weeks start on Monday and include empty ones', () => {
    // 2026-12-20 is a Sunday, 2026-12-21 a Monday.
    const workouts = ['2026-12-24', '2026-12-21', '2026-12-20'].map((day) => workout(day, []))
    const weeks = workoutsPerWeek(workouts, new Date('2026-12-25T09:00:00'), 3)
    expect(weeks.map(({ count }) => count)).toEqual([0, 1, 2])
  })
})
