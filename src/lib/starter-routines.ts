import type { Routine } from './types.ts'

const PLANS: Record<string, [exerciseId: string, setCount: number][]> = {
  Push: [
    ['barbell-bench-press', 3],
    ['dumbbell-seated-overhead-press', 3],
    ['dumbbell-incline-bench-press', 3],
    ['dumbbell-lateral-raise', 3],
    ['cable-rope-pushdown', 3],
  ],
  Pull: [
    ['lat-pulldown', 3],
    ['machine-seated-cable-row', 3],
    ['dumbbell-single-arm-row', 3],
    ['cable-rope-face-pulls', 3],
    ['barbell-curl', 3],
  ],
  Legs: [
    ['barbell-squat', 3],
    ['barbell-romanian-deadlift', 3],
    ['machine-leg-press', 3],
    ['lying-leg-curl', 3],
    ['standing-calf-raise-machine', 3],
  ],
}

export function starterRoutines(): Routine[] {
  return Object.entries(PLANS).map(([name, exercises]) => ({
    id: crypto.randomUUID(),
    name,
    exercises: exercises.map(([exerciseId, setCount]) => ({ exerciseId, setCount })),
  }))
}
