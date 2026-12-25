import { useEffect, useMemo, useState } from 'react'
import { Elapsed } from './components/Elapsed.tsx'
import { ErrorNote } from './components/ErrorNote.tsx'
import { ExerciseList } from './components/ExerciseList.tsx'
import { ExerciseSheet } from './components/ExerciseSheet.tsx'
import { RestTimer } from './components/RestTimer.tsx'
import { SyncNote } from './components/SyncNote.tsx'
import { TabBar, type Tab } from './components/TabBar.tsx'
import { useGymStore, useSnapshot } from './hooks/useGym.ts'
import { useNow } from './hooks/useNow.ts'
import { useOfflineDemos } from './hooks/useOfflineDemos.ts'
import { useSaved } from './hooks/useSaved.ts'
import { useScreenOn } from './hooks/useScreenOn.ts'
import { reopenWorkout, startWorkout } from './lib/active-workout.ts'
import { DEFAULT_PREFERENCES } from './lib/preferences.ts'
import { exerciseUse } from './lib/progress.ts'
import { auth, rememberedUser, watchUser } from './lib/supabase.ts'
import type { ActiveWorkout, Exercise, Routine, Workout } from './lib/types.ts'
import { CurrentWorkout } from './screens/CurrentWorkout.tsx'
import { FinishedSheet } from './screens/FinishedSheet.tsx'
import { History } from './screens/History.tsx'
import { Progress } from './screens/Progress.tsx'
import { Settings } from './screens/Settings.tsx'
import { SignIn } from './screens/SignIn.tsx'
import { Train } from './screens/Train.tsx'
import type { GymStore } from './sync/gym-store.ts'
import { LocalDatabase } from './sync/local-database.ts'

export default function App() {
  const [userId, setUserId] = useState(rememberedUser)
  useEffect(() => watchUser(setUserId), [])

  if (!userId) return <SignIn />
  return <SavedGym key={userId} userId={userId} />
}

function SavedGym({ userId }: { userId: string }) {
  const { store, error } = useGymStore(userId)
  if (store) return <Gym store={store} userId={userId} />
  return <main className="mx-auto max-w-lg p-4">{error && <ErrorNote message={error} />}</main>
}

function Gym({ store, userId }: { store: GymStore; userId: string }) {
  const { workouts, routines, ...sync } = useSnapshot(store)
  const now = useNow()
  const [tab, setTab] = useState<Tab>('train')
  const [preferences, setPreferences] = useSaved('gymtrack-preferences', DEFAULT_PREFERENCES)
  const [active, setActive] = useSaved<ActiveWorkout | null>(`gymtrack-active-${userId}`, null)
  const [isMinimized, setIsMinimized] = useState(false)
  const [finished, setFinished] = useState<Workout | null>(null)
  const [demo, setDemo] = useState<Exercise | null>(null)
  const uses = useMemo(() => exerciseUse(workouts), [workouts])
  useOfflineDemos(routines, preferences.body)
  useScreenOn(active !== null && active.finishedAt === null)

  function open(workout: ActiveWorkout) {
    setActive(workout)
    setIsMinimized(false)
    window.scrollTo(0, 0)
  }

  const start = (plan: Pick<Routine, 'name' | 'exercises'>) => open(startWorkout(plan, workouts))

  async function finish(workout: Workout) {
    await store.change({ type: 'save', table: 'workouts', record: workout })
    if (active?.finishedAt === null) setFinished(workout)
    setActive(null)
  }

  if (!sync.lastSyncedAt) {
    const signOut = async () => {
      store.close()
      await LocalDatabase.delete(userId).catch(() => {})
      await auth.signOut({ scope: 'local' })
    }

    return (
      <main className="mx-auto grid min-h-dvh max-w-lg content-center p-4 pt-[max(1rem,env(safe-area-inset-top))]">
        <div className="card space-y-4">
          <div>
            <h1 className="text-lg font-bold">Syncing your training log</h1>
            <p className="mt-1 text-sm text-muted">
              The first sync needs an internet connection. After that, Gymtrack works offline.
            </p>
          </div>
          <SyncNote {...sync} />
          <div className="flex gap-2">
            <button type="button" className="button-primary flex-1" onClick={() => void store.sync()}>
              Retry sync
            </button>
            <button type="button" className="button-quiet" onClick={() => void signOut()}>
              Sign out
            </button>
          </div>
        </div>
      </main>
    )
  }

  const isTraining = active !== null
  const sheets = (
    <>
      {finished && (
        <FinishedSheet workout={finished} workouts={workouts} onClose={() => setFinished(null)} />
      )}
      {demo && (
        <ExerciseSheet
          exercise={demo}
          body={preferences.body}
          workouts={workouts}
          onClose={() => setDemo(null)}
        />
      )}
    </>
  )

  const restTimer = active && active.restEndsAt !== null && (
    <div
      className={
        isMinimized
          ? 'mx-auto w-full max-w-lg px-4 pb-2'
          : 'fixed inset-x-0 bottom-0 z-20 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]'
      }
    >
      <div className="mx-auto max-w-lg">
        <RestTimer
          endsAt={active.restEndsAt}
          onChange={(restEndsAt) => setActive({ ...active, restEndsAt })}
        />
      </div>
    </div>
  )

  if (active && !isMinimized) {
    return (
      <>
        <CurrentWorkout
          workout={active}
          history={workouts}
          uses={uses}
          restSeconds={preferences.restSeconds}
          onChange={setActive}
          onFinish={finish}
          onDiscard={() => setActive(null)}
          onMinimize={() => setIsMinimized(true)}
          onShowDemo={setDemo}
        />
        {restTimer}
        {sheets}
      </>
    )
  }

  return (
    <>
      <main className="mx-auto max-w-lg px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-40">
        <SyncNote {...sync} />
        {tab === 'train' && (
          <Train
            workouts={workouts}
            routines={routines}
            uses={uses}
            now={now}
            isTraining={isTraining}
            onStart={start}
            onChange={store.change}
          />
        )}
        {tab === 'history' && (
          <History
            workouts={workouts}
            isTraining={isTraining}
            onRepeat={start}
            onEdit={(workout) => open(reopenWorkout(workout))}
            onChange={store.change}
          />
        )}
        {tab === 'exercises' && (
          <>
            <h1 className="mb-3 py-2 title">Exercises</h1>
            <ExerciseList uses={uses} onPick={setDemo} />
          </>
        )}
        {tab === 'progress' && <Progress workouts={workouts} now={now} onOpen={setDemo} />}
        {tab === 'settings' && (
          <Settings
            store={store}
            userId={userId}
            isTraining={isTraining}
            preferences={preferences}
            onChangePreferences={setPreferences}
          />
        )}
      </main>
      <div className="fixed inset-x-0 bottom-0">
        {restTimer}
        {active && (
          <button
            type="button"
            className="mx-auto flex min-h-14 w-full max-w-lg items-center justify-between border-t-2 border-edge bg-accent px-4 text-on-accent"
            onClick={() => setIsMinimized(false)}
          >
            <span className="truncate font-bold">{active.name}</span>
            <span className="shrink-0">
              {active.finishedAt ? 'Editing' : <Elapsed since={active.startedAt} />} · Open
            </span>
          </button>
        )}
        <TabBar tab={tab} onSelect={setTab} />
      </div>
      {sheets}
    </>
  )
}
