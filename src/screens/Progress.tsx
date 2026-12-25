import { useMemo } from 'react'
import { MuscleBars } from '../charts/MuscleBars.tsx'
import { WeekBars } from '../charts/WeekBars.tsx'
import { findExercise } from '../exercises/catalog.ts'
import { addDays } from '../lib/days.ts'
import { formatScore } from '../lib/format.ts'
import { exerciseUse, sessionsOf, setsPerMuscle, workoutsPerWeek } from '../lib/progress.ts'
import type { Exercise, Workout } from '../lib/types.ts'

const WEEK_COUNT = 8
const MUSCLE_DAYS = 7
const EXERCISE_COUNT = 8

type Props = { workouts: Workout[]; now: Date; onOpen: (exercise: Exercise) => void }

export function Progress({ workouts, now, onOpen }: Props) {
  const { weeks, muscles, trends } = useMemo(() => summarize(workouts, now), [workouts, now])

  if (workouts.length === 0) {
    return (
      <>
        <h1 className="py-2 title">Progress</h1>
        <p className="card mt-3 text-sm text-muted">
          Your charts start after your first finished workout.
        </p>
      </>
    )
  }

  return (
    <div className="space-y-4">
      <h1 className="py-2 title">Progress</h1>
      <section className="card">
        <h2 className="mb-4 text-xs font-bold tracking-wider text-muted uppercase">
          Workouts per week
        </h2>
        <WeekBars weeks={weeks} />
      </section>

      <section className="card">
        <h2 className="text-xs font-bold tracking-wider text-muted uppercase">
          Sets per muscle · last {MUSCLE_DAYS} days
        </h2>
        <p className="mt-1 mb-4 text-xs text-muted">Secondary muscles count as half a set.</p>
        {muscles.length > 0 ? (
          <MuscleBars muscles={muscles} />
        ) : (
          <p className="text-sm text-muted">No workouts in the last {MUSCLE_DAYS} days.</p>
        )}
      </section>

      <section className="card">
        <h2 className="text-xs font-bold tracking-wider text-muted uppercase">Your exercises</h2>
        <p className="mt-1 text-xs text-muted">Latest best set compared with your first session.</p>
        <ul className="mt-1 divide-y divide-line">
          {trends.map(({ exercise, first, latest, sessions }) => (
            <li key={exercise.id}>
              <button
                type="button"
                className="flex min-h-16 w-full items-center justify-between gap-3 py-2 text-left"
                onClick={() => onOpen(exercise)}
              >
                <span className="min-w-0">{exercise.name}</span>
                <span className="shrink-0 text-right text-sm">
                  <span className="font-bold">{formatScore(exercise.measure, latest)}</span>
                  <Change from={first} to={latest} sessions={sessions} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function Change({ from, to, sessions }: { from: number; to: number; sessions: number }) {
  if (sessions < 2) return <span className="block text-xs text-muted">First session</span>
  const percent = Math.round((to / from - 1) * 100)
  if (percent === 0) return <span className="block text-xs text-muted">No change</span>
  return (
    <span className={`block text-xs font-semibold ${percent > 0 ? 'text-good' : 'text-bad'}`}>
      {percent > 0 ? '↑' : '↓'} {Math.abs(percent)}%
    </span>
  )
}

function summarize(workouts: Workout[], now: Date) {
  const from = addDays(now, 1 - MUSCLE_DAYS).getTime()
  const recent = workouts.filter(({ started_at }) => Date.parse(started_at) >= from)
  const mostUsed = [...exerciseUse(workouts)].toSorted((a, b) => b[1] - a[1]).slice(0, EXERCISE_COUNT)

  return {
    weeks: workoutsPerWeek(workouts, now, WEEK_COUNT),
    muscles: setsPerMuscle(recent, findExercise),
    trends: mostUsed.flatMap(([id]) => {
      const exercise = findExercise(id)
      const scores = exercise ? sessionsOf(workouts, exercise).flatMap(({ best }) => best ?? []) : []
      return exercise && scores.length > 0
        ? [{ exercise, first: scores[0], latest: scores.at(-1)!, sessions: scores.length }]
        : []
    }),
  }
}
