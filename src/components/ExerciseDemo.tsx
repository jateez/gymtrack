import { useEffect, useRef, useState } from 'react'
import { ExercisePlayer, type Sex } from '../../vendor/exercise-player/index.ts'
import { EXERCISE_FILES } from '../exercises/catalog.ts'
import type { Exercise } from '../lib/types.ts'

type Props = { exercise: Exercise; body: Sex }

export default function ExerciseDemo({ exercise, body }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const player = useRef<ExercisePlayer | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [isPlaying, setIsPlaying] = useState(true)
  const [isInView, setIsInView] = useState(true)
  const [isTabVisible, setIsTabVisible] = useState(() => !document.hidden)
  const [isSlow, setIsSlow] = useState(false)
  const [muscle, setMuscle] = useState(0)
  const [mistake, setMistake] = useState<string | null>(null)

  useEffect(() => {
    let isCurrent = true
    const finish = (next: 'ready' | 'failed') => isCurrent && setStatus(next)
    try {
      const current = new ExercisePlayer(canvas.current!, { data: EXERCISE_FILES })
      player.current = current
      const shares = exercise.muscles.map(({ share }) => share)
      current.load(exercise.id, body, shares).then(
        () => finish('ready'),
        () => finish('failed'),
      )
    } catch {
      // The device has no 3D graphics.
      finish('failed')
    }
    return () => {
      isCurrent = false
      player.current?.dispose()
      player.current = null
    }
  }, [exercise, body])

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => setIsInView(entries.at(-1)!.isIntersecting))
    observer.observe(canvas.current!)
    const onVisibility = () => setIsTabVisible(!document.hidden)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  // Drawing a demo while scrolled out of view or backgrounded would only drain battery.
  useEffect(() => {
    if (isPlaying && isInView && isTabVisible) player.current?.play()
    else player.current?.pause()
  }, [isPlaying, isInView, isTabVisible])

  function toggleSlow() {
    if (player.current) player.current.speed = isSlow ? 1 : 0.4
    setIsSlow(!isSlow)
  }

  function showMuscle(index: number) {
    const next = muscle === index ? 0 : index
    showMistake(null)
    player.current?.select(next)
    setMuscle(next)
  }

  function showMistake(id: string | null) {
    if (id !== null) {
      player.current?.select(0)
      setMuscle(0)
    }
    player.current?.compare(exercise.mistakes.find((item) => item.id === id) ?? null)
    setMistake(id)
  }

  return (
    <div>
      <div className="relative h-[42dvh] overflow-hidden rounded-md border-2 border-edge bg-card">
        <canvas
          ref={canvas}
          className="size-full"
          role="img"
          aria-label={`3D demo of ${exercise.name}. Drag to turn.`}
        />
        {status !== 'ready' && (
          <p className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-muted">
            {status === 'loading'
              ? 'Loading the demo…'
              : 'This demo could not be loaded. It needs a connection the first time.'}
          </p>
        )}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" className="chip" disabled={status !== 'ready'} onClick={() => setIsPlaying(!isPlaying)}>
          {isPlaying ? 'Pause' : 'Play'}
        </button>
        <button
          type="button"
          className="chip"
          disabled={status !== 'ready'}
          aria-pressed={isSlow}
          onClick={toggleSlow}
        >
          Slow motion
        </button>
      </div>

      <h3 className="mt-5 text-sm font-bold">Muscles</h3>
      <div className="mt-2 flex flex-wrap gap-2">
        {exercise.muscles.map(({ name }, index) => (
          <button
            key={name}
            type="button"
            className="chip"
            disabled={status !== 'ready'}
            aria-pressed={muscle === index + 1}
            onClick={() => showMuscle(index + 1)}
          >
            {name}
          </button>
        ))}
      </div>

      {exercise.mistakes.length > 0 && (
        <>
          <h3 className="mt-5 text-sm font-bold">Common mistakes</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {exercise.mistakes.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                className="chip"
                disabled={status !== 'ready'}
                aria-pressed={mistake === id}
                onClick={() => showMistake(mistake === id ? null : id)}
              >
                {label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
