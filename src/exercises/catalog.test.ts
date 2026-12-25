import { describe, expect, test } from 'bun:test'
import { starterRoutines } from '../lib/starter-routines.ts'
import { findExercise, searchExercises } from './catalog.ts'

const search = (values: { query?: string; muscle?: string; equipment?: string }, uses = new Map()) =>
  searchExercises({ query: '', muscle: '', equipment: '', ...values }, uses)

describe('the exercise list', () => {
  test('asks for the right numbers', () => {
    const measures = {
      'barbell-hack-squat': ['Barbell', 'weight-reps'],
      'pull-ups': ['Bodyweight', 'reps'],
      'weighted-pull-ups': ['Other', 'weight-reps'],
      'machine-assisted-pull-up': ['Machine', 'reps'],
      'front-plank-on-elbows': ['Bodyweight', 'time'],
      'dumbbell-farmer-carry': ['Dumbbell', 'weight-time'],
      'hang-power-clean': ['Barbell', 'weight-reps'],
      'treadmill-run': ['Cardio', 'time'],
      'cable-pallof-press': ['Cable', 'weight-reps'],
    }
    for (const [id, [equipment, measure]] of Object.entries(measures)) {
      expect(findExercise(id)).toMatchObject({ id, equipment, measure } as object)
    }
  })

  test('has every exercise of the starter routines', () => {
    const ids = starterRoutines().flatMap(({ exercises }) => exercises.map((item) => item.exerciseId))
    expect(ids.filter((id) => !findExercise(id))).toEqual([])
  })
})

describe('searching', () => {
  test('ignores hyphens, letter case and word order', () => {
    expect(search({ query: 'push up' }).some(({ name }) => name === 'Wide Push-Up')).toBe(true)
    expect(search({ query: 'PRESS incline barbell' })[0].name).toContain('Incline')
  })

  test('combines filters', () => {
    const matches = search({ muscle: 'Chest', equipment: 'Dumbbell' })
    expect(matches.length).toBeGreaterThan(5)
    expect(matches.every(({ equipment }) => equipment === 'Dumbbell')).toBe(true)
  })

  test('puts the exercises you use first', () => {
    expect(search({}, new Map([['pull-ups', 3]]))[0].id).toBe('pull-ups')
  })
})
