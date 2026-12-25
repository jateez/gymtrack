import { lastSets } from './progress.ts'
import type {
  ActiveExercise,
  ActiveSet,
  ActiveWorkout,
  Routine,
  RoutineExercise,
  Workout,
} from './types.ts'

const DEFAULT_SET_COUNT = 3

export function startWorkout(
  { name, exercises }: Pick<Routine, 'name' | 'exercises'>,
  history: Workout[],
): ActiveWorkout {
  return {
    id: crypto.randomUUID(),
    name,
    startedAt: new Date().toISOString(),
    finishedAt: null,
    note: '',
    exercises: exercises.map((exercise) => planExercise(exercise, history)),
    restEndsAt: null,
  }
}

/** Fills in the numbers of last time, so an unchanged set only needs a tick. */
export function planExercise(
  { exerciseId, setCount }: Partial<RoutineExercise> & { exerciseId: string },
  history: Workout[],
): ActiveExercise {
  const previous = lastSets(history, exerciseId)
  const count = setCount ?? (previous.length || DEFAULT_SET_COUNT)
  const sets = Array.from({ length: count }, (_, index) =>
    newSet(previous[index] ?? previous.at(-1)),
  )
  return { id: crypto.randomUUID(), exerciseId, sets }
}

function newSet(like?: Omit<ActiveSet, 'id' | 'isDone'>): ActiveSet {
  return {
    id: crypto.randomUUID(),
    isWarmup: like?.isWarmup ?? false,
    weight: like?.weight ?? null,
    reps: like?.reps ?? null,
    seconds: like?.seconds ?? null,
    isDone: false,
  }
}

export function reopenWorkout(workout: Workout): ActiveWorkout {
  return {
    id: workout.id,
    name: workout.name,
    startedAt: workout.started_at,
    finishedAt: workout.finished_at,
    note: workout.note,
    exercises: workout.exercises.map((exercise) => ({
      ...exercise,
      sets: exercise.sets.map((set) => ({ ...set, isDone: true })),
    })),
    restEndsAt: null,
  }
}

export function changeExercise(
  workout: ActiveWorkout,
  id: string,
  change: (exercise: ActiveExercise) => ActiveExercise,
): ActiveWorkout {
  return {
    ...workout,
    exercises: workout.exercises.map((exercise) =>
      exercise.id === id ? change(exercise) : exercise,
    ),
  }
}

export function changeSet(
  exercise: ActiveExercise,
  id: string,
  values: Partial<ActiveSet>,
): ActiveExercise {
  return {
    ...exercise,
    sets: exercise.sets.map((set) => (set.id === id ? { ...set, ...values } : set)),
  }
}

export function addSet(exercise: ActiveExercise): ActiveExercise {
  const last = exercise.sets.at(-1)
  return { ...exercise, sets: [...exercise.sets, newSet(last && { ...last, isWarmup: false })] }
}

export function removeLastSet(exercise: ActiveExercise): ActiveExercise {
  return { ...exercise, sets: exercise.sets.slice(0, -1) }
}

export function moveUp<T>(items: T[], index: number): T[] {
  if (index <= 0) return items
  return items.with(index - 1, items[index]).with(index, items[index - 1])
}

export function countSets(workout: ActiveWorkout): { done: number; open: number } {
  const sets = workout.exercises.flatMap((exercise) => exercise.sets)
  const done = sets.filter(({ isDone }) => isDone).length
  return { done, open: sets.length - done }
}

/** Keeps the ticked sets only. */
export function finishWorkout(workout: ActiveWorkout): Workout {
  return {
    id: workout.id,
    name: workout.name.trim() || 'Workout',
    started_at: workout.startedAt,
    finished_at: workout.finishedAt ?? new Date().toISOString(),
    note: workout.note.trim(),
    exercises: workout.exercises
      .map(({ sets, ...exercise }) => ({
        ...exercise,
        sets: sets
          .filter(({ isDone }) => isDone)
          .map(({ id, isWarmup, weight, reps, seconds }) => ({ id, isWarmup, weight, reps, seconds })),
      }))
      .filter(({ sets }) => sets.length > 0),
  }
}
