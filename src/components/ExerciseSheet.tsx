import { lazy, Suspense, useMemo } from 'react'
import type { Sex } from '../../vendor/exercise-player/asset.ts'
import { ScoreChart } from '../charts/ScoreChart.tsx'
import { dayLabel } from '../lib/days.ts'
import { formatScore, formatSet } from '../lib/format.ts'
import { sessionsOf } from '../lib/progress.ts'
import type { Exercise, Measure, Workout } from '../lib/types.ts'
import { Sheet } from './Sheet.tsx'

// The 3D engine is larger than the rest of the app, so it only loads when a demo opens.
const ExerciseDemo = lazy(() => import('./ExerciseDemo.tsx'))

const RECENT_COUNT = 5
const SCORE_TITLES: Record<Measure, string> = {
  'weight-reps': 'Estimated one-rep max',
  'weight-time': 'Heaviest weight',
  reps: 'Most reps in a set',
  time: 'Longest set',
}

type Props = { exercise: Exercise; body: Sex; workouts: Workout[]; onClose: () => void }

export function ExerciseSheet({ exercise, body, workouts, onClose }: Props) {
  const { measure } = exercise
  const sessions = useMemo(() => sessionsOf(workouts, exercise), [workouts, exercise])
  const points = sessions.flatMap(({ date, best }) => (best === null ? [] : [{ date, score: best }]))

  return (
    <Sheet title={exercise.name} onClose={onClose}>
      <Suspense fallback={<div className="h-[42dvh] rounded-md border-2 border-edge bg-card" />}>
        <ExerciseDemo key={`${exercise.id} ${body}`} exercise={exercise} body={body} />
      </Suspense>

      {points.length > 0 && (
        <section className="card mt-5">
          <h3 className="font-bold">{SCORE_TITLES[measure]}</h3>
          <p className="mb-3 text-sm text-muted">
            Best {formatScore(measure, Math.max(...points.map(({ score }) => score)))}
          </p>
          <ScoreChart points={points} measure={measure} />
        </section>
      )}

      <section className="card mt-3">
        <h3 className="font-bold">Recent sets</h3>
        {sessions.length === 0 && (
          <p className="mt-1 text-sm text-muted">You have not logged this exercise yet.</p>
        )}
        <ul className="mt-1 divide-y divide-line">
          {sessions
            .slice(-RECENT_COUNT)
            .toReversed()
            .map(({ workoutId, date, sets }) => (
              <li key={workoutId} className="py-3 text-sm">
                <span className="text-muted">{dayLabel(date)}</span>
                <span className="block">{sets.map((set) => formatSet(measure, set)).join(', ')}</span>
              </li>
            ))}
        </ul>
      </section>
    </Sheet>
  )
}
