export type Equipment =
  | 'Barbell'
  | 'Dumbbell'
  | 'Kettlebell'
  | 'Cable'
  | 'Machine'
  | 'Band'
  | 'Suspension'
  | 'Bodyweight'
  | 'Cardio'
  | 'Other'

/** What is written down for each set of an exercise. */
export type Measure = 'weight-reps' | 'weight-time' | 'reps' | 'time'

export type Exercise = {
  id: string
  name: string
  equipment: Equipment
  measure: Measure
  /** The hardest working muscle has a share of 1. */
  muscles: { name: string; share: number }[]
  mistakes: { id: string; region: string; label: string }[]
}

export type ExerciseCatalog = { version: string; exercises: Exercise[] }

export type WorkoutSet = {
  id: string
  isWarmup: boolean
  weight: number | null
  reps: number | null
  seconds: number | null
}

export type WorkoutExercise = { id: string; exerciseId: string; sets: WorkoutSet[] }

export type Workout = {
  id: string
  name: string
  started_at: string
  finished_at: string
  note: string
  exercises: WorkoutExercise[]
}

export type RoutineExercise = { exerciseId: string; setCount: number }

export type Routine = { id: string; name: string; exercises: RoutineExercise[] }

export type ActiveSet = WorkoutSet & { isDone: boolean }

export type ActiveExercise = Omit<WorkoutExercise, 'sets'> & { sets: ActiveSet[] }

/** The workout on screen. It lives on this device until it is finished. */
export type ActiveWorkout = {
  id: string
  name: string
  startedAt: string
  /** Set while correcting a workout that was already saved. */
  finishedAt: string | null
  note: string
  exercises: ActiveExercise[]
  restEndsAt: number | null
}
