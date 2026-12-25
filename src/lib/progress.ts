import { addDays, weekStart } from './days.ts'
import type { Exercise, Measure, Workout, WorkoutSet } from './types.ts'

export type Session = { workoutId: string; date: string; sets: WorkoutSet[]; best: number | null }
export type PersonalRecord = { exercise: Exercise; score: number; previous: number }
export type FindExercise = (id: string) => Exercise | undefined

const HELPER_SHARE = 0.4
const MAIN_SHARE = 0.8

/** Epley's formula: the most you could probably lift once. */
export function estimatedMax(weight: number, reps: number): number {
  return reps === 1 ? weight : weight * (1 + reps / 30)
}

/** One number per set, so that sets of the same exercise can be compared. */
export function scoreOf(measure: Measure, set: WorkoutSet): number | null {
  const { weight, reps, seconds } = set
  switch (measure) {
    case 'weight-reps':
      return weight && reps ? estimatedMax(weight, reps) : null
    case 'weight-time':
      return weight || null
    case 'reps':
      return reps || null
    case 'time':
      return seconds || null
  }
}

function workingSets(workout: Workout, exerciseId: string): WorkoutSet[] {
  return workout.exercises
    .filter((exercise) => exercise.exerciseId === exerciseId)
    .flatMap(({ sets }) => sets.filter(({ isWarmup }) => !isWarmup))
}

function bestOf(measure: Measure, sets: WorkoutSet[]): number | null {
  return sets.reduce<number | null>((best, set) => {
    const score = scoreOf(measure, set)
    return score !== null && score > (best ?? 0) ? score : best
  }, null)
}

/** Every time this exercise was done, oldest first. `workouts` are newest first. */
export function sessionsOf(workouts: Workout[], { id, measure }: Exercise): Session[] {
  return workouts
    .map((workout) => ({ workout, sets: workingSets(workout, id) }))
    .filter(({ sets }) => sets.length > 0)
    .map(({ workout, sets }) => ({
      workoutId: workout.id,
      date: workout.started_at,
      sets,
      best: bestOf(measure, sets),
    }))
    .toReversed()
}

/** The sets of the latest workout with this exercise, warm-ups included. */
export function lastSets(workouts: Workout[], exerciseId: string): WorkoutSet[] {
  const isMatch = (exercise: { exerciseId: string }) => exercise.exerciseId === exerciseId
  return workouts.find(({ exercises }) => exercises.some(isMatch))?.exercises.find(isMatch)?.sets ?? []
}

/** Bests that beat every earlier workout. A first try has nothing to beat. */
export function recordsIn(workout: Workout, all: Workout[], find: FindExercise): PersonalRecord[] {
  const earlier = all.filter(
    ({ id, started_at }) =>
      id !== workout.id && Date.parse(started_at) < Date.parse(workout.started_at),
  )
  const ids = [...new Set(workout.exercises.map(({ exerciseId }) => exerciseId))]

  return ids.flatMap((id) => {
    const exercise = find(id)
    if (!exercise) return []
    const score = bestOf(exercise.measure, workingSets(workout, id))
    const previous = bestOf(
      exercise.measure,
      earlier.flatMap((other) => workingSets(other, id)),
    )
    return score !== null && previous !== null && score > previous
      ? [{ exercise, score, previous }]
      : []
  })
}

export function totalsOf(workout: Workout): { setCount: number; volume: number } {
  const sets = workout.exercises.flatMap((exercise) => exercise.sets.filter((set) => !set.isWarmup))
  return {
    setCount: sets.length,
    volume: sets.reduce((total, { weight, reps }) => total + (weight ?? 0) * (reps ?? 0), 0),
  }
}

export function inWeek(workouts: Workout[], start: Date): Workout[] {
  const end = addDays(start, 7).getTime()
  return workouts.filter(({ started_at }) => {
    const time = Date.parse(started_at)
    return time >= start.getTime() && time < end
  })
}

export function workoutsPerWeek(workouts: Workout[], now: Date, weekCount: number) {
  const thisWeek = weekStart(now)
  return Array.from({ length: weekCount }, (_, index) => {
    const start = addDays(thisWeek, (index - weekCount + 1) * 7)
    return { start, count: inWeek(workouts, start).length }
  })
}

/** Working sets per muscle. A muscle that only helps counts as half a set. */
export function setsPerMuscle(workouts: Workout[], find: FindExercise) {
  const counts = new Map<string, number>()
  for (const { exerciseId, sets } of workouts.flatMap(({ exercises }) => exercises)) {
    const setCount = sets.filter(({ isWarmup }) => !isWarmup).length
    for (const { name, share } of find(exerciseId)?.muscles ?? []) {
      if (share < HELPER_SHARE) continue
      counts.set(name, (counts.get(name) ?? 0) + setCount * (share >= MAIN_SHARE ? 1 : 0.5))
    }
  }
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .toSorted((a, b) => b.count - a.count || a.name.localeCompare(b.name))
}

/** How many workouts each exercise appears in. */
export function exerciseUse(workouts: Workout[]): Map<string, number> {
  const uses = new Map<string, number>()
  for (const { exercises } of workouts) {
    for (const id of new Set(exercises.map(({ exerciseId }) => exerciseId))) {
      uses.set(id, (uses.get(id) ?? 0) + 1)
    }
  }
  return uses
}
