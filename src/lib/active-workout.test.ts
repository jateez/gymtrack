import { describe, expect, test } from 'bun:test'
import {
  addSet,
  changeExercise,
  changeSet,
  countSets,
  finishWorkout,
  moveUp,
  planExercise,
  reopenWorkout,
  startWorkout,
} from './active-workout.ts'
import type { ActiveWorkout, Workout } from './types.ts'

const history: Workout[] = [
  {
    id: 'last',
    name: 'Push',
    started_at: '2026-12-20T10:00:00Z',
    finished_at: '2026-12-20T11:00:00Z',
    note: 'Felt good',
    exercises: [
      {
        id: 'a',
        exerciseId: 'bench',
        sets: [
          { id: '1', isWarmup: true, weight: 40, reps: 10, seconds: null },
          { id: '2', isWarmup: false, weight: 62.5, reps: 8, seconds: null },
        ],
      },
    ],
  },
]

function tick(workout: ActiveWorkout, exerciseIndex: number, setIndex: number): ActiveWorkout {
  const exercise = workout.exercises[exerciseIndex]
  return changeExercise(workout, exercise.id, (current) =>
    changeSet(current, exercise.sets[setIndex].id, { isDone: true }),
  )
}

describe('planning', () => {
  test('sets start with the numbers of last time, and extra ones repeat the last set', () => {
    const { sets } = planExercise({ exerciseId: 'bench', setCount: 3 }, history)
    expect(sets.map(({ weight, isWarmup, isDone }) => [weight, isWarmup, isDone])).toEqual([
      [40, true, false],
      [62.5, false, false],
      [62.5, false, false],
    ])
  })

  test('without a set count it repeats last time, or starts with three empty sets', () => {
    expect(planExercise({ exerciseId: 'bench' }, history).sets).toHaveLength(2)
    expect(planExercise({ exerciseId: 'new' }, history).sets.map(({ weight }) => weight)).toEqual([
      null, null, null,
    ])
  })

  test('an added set is a working set with the same numbers', () => {
    const planned = planExercise({ exerciseId: 'bench', setCount: 1 }, history)
    expect(addSet(planned).sets[1]).toMatchObject({ weight: 40, isWarmup: false, isDone: false })
  })
})

describe('finishing', () => {
  const plan = {
    name: 'Push',
    exercises: [
      { exerciseId: 'bench', setCount: 2 },
      { exerciseId: 'skipped', setCount: 2 },
    ],
  }

  test('only ticked sets are saved, and skipped exercises disappear', () => {
    const active = tick(startWorkout(plan, history), 0, 1)
    expect(countSets(active)).toEqual({ done: 1, open: 3 })

    const saved = finishWorkout(active)
    expect(saved.exercises).toHaveLength(1)
    expect(saved.exercises[0].sets).toEqual([
      { id: expect.any(String), isWarmup: false, weight: 62.5, reps: 8, seconds: null },
    ])
    expect(Date.parse(saved.finished_at)).toBeGreaterThanOrEqual(Date.parse(saved.started_at))
  })

  test('an empty name falls back to a plain one', () => {
    expect(finishWorkout({ ...startWorkout(plan, []), name: '  ' }).name).toBe('Workout')
  })

  test('opening a saved workout and saving it unchanged gives the same workout', () => {
    expect(finishWorkout(reopenWorkout(history[0]))).toEqual(history[0])
  })
})

test('moving up swaps with the item above', () => {
  expect(moveUp(['a', 'b', 'c'], 2)).toEqual(['a', 'c', 'b'])
  expect(moveUp(['a', 'b'], 0)).toEqual(['a', 'b'])
})
