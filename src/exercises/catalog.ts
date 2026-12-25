import type { Exercise, ExerciseCatalog } from '../lib/types.ts'
import catalog from './catalog.json'

const { version, exercises } = catalog as ExerciseCatalog
const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]))
const searchText = new Map(
  exercises.map((exercise) => [
    exercise.id,
    plain([exercise.name, exercise.equipment, ...mainMuscles(exercise)].join(' ')),
  ]),
)

/** The version is part of the address, so files can be kept on the device for good. */
export const EXERCISE_FILES = `/exercises/${version}`

export const MUSCLES = [...new Set(exercises.flatMap(mainMuscles))].toSorted()
export const EQUIPMENT = [...new Set(exercises.map(({ equipment }) => equipment))].toSorted()

export type ExerciseFilter = { query: string; muscle: string; equipment: string }

export function findExercise(id: string): Exercise | undefined {
  return byId.get(id)
}

export function exerciseName(id: string): string {
  return byId.get(id)?.name ?? 'Unknown exercise'
}

export function mainMuscles({ muscles }: Exercise): string[] {
  return muscles.filter(({ share }) => share >= 0.5).map(({ name }) => name)
}

/** Exercises you use most come first, then matches at the start of the name. */
export function searchExercises(filter: ExerciseFilter, uses: Map<string, number>): Exercise[] {
  const query = plain(filter.query)
  const words = query.split(' ').filter(Boolean)
  const rank = ({ id, name }: Exercise) =>
    (uses.get(id) ?? 0) * 2 + (query && plain(name).startsWith(query) ? 1 : 0)

  return exercises
    .filter(
      (exercise) =>
        (!filter.muscle || mainMuscles(exercise).includes(filter.muscle)) &&
        (!filter.equipment || exercise.equipment === filter.equipment) &&
        words.every((word) => searchText.get(exercise.id)!.includes(word)),
    )
    .toSorted((a, b) => rank(b) - rank(a))
}

/** "Push-Up" and "push up" are the same search. */
function plain(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}
