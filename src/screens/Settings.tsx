import { ErrorNote } from '../components/ErrorNote.tsx'
import { EXERCISE_FILES } from '../exercises/catalog.ts'
import { useAction } from '../hooks/useAction.ts'
import { formatClock } from '../lib/format.ts'
import { REST_CHOICES, type Preferences } from '../lib/preferences.ts'
import { auth } from '../lib/supabase.ts'
import type { GymStore } from '../sync/gym-store.ts'
import { LocalDatabase } from '../sync/local-database.ts'

type AccountProps = { store: GymStore; userId: string; isTraining: boolean }

type Props = AccountProps & {
  preferences: Preferences
  onChangePreferences: (preferences: Preferences) => void
}

export function Settings({ preferences, onChangePreferences, ...account }: Props) {
  return (
    <div className="space-y-4">
      <h1 className="py-2 title">Settings</h1>
      <section className="card space-y-4">
        <label className="block text-sm">
          Rest between sets
          <select
            className="field mt-1"
            value={preferences.restSeconds}
            onChange={(event) =>
              onChangePreferences({ ...preferences, restSeconds: Number(event.target.value) })
            }
          >
            {REST_CHOICES.map((seconds) => (
              <option key={seconds} value={seconds}>
                {formatClock(seconds)}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          Body in the 3D demos
          <select
            className="field mt-1"
            value={preferences.body}
            onChange={(event) =>
              onChangePreferences({
                ...preferences,
                body: event.target.value === 'female' ? 'female' : 'male',
              })
            }
          >
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        </label>
        <p className="text-xs text-muted">
          Routines&apos; 3D demos are cached locally so they work offline at the gym.
        </p>
      </section>
      <section className="card text-sm text-muted">
        <h2 className="font-bold text-ink">Exercise models</h2>
        <p className="mt-1">
          <a
            className="link"
            href="https://github.com/cihataykas/talktofit-3d-exercises"
            target="_blank"
            rel="noopener noreferrer"
          >
            TalktoFit 3D Exercises
          </a>{' '}
          by Mustafa Cihat Aykaş (<License href="LICENSE.txt" />) with gym machines from gym3d by
          devteamdrew (<License href="equipment/gym3d-LICENSE.txt" />
          ). They show the general movement and are not medical advice.
        </p>
      </section>
      <SignOut {...account} />
    </div>
  )
}

function License({ href }: { href: string }) {
  return (
    <a className="link" href={`${EXERCISE_FILES}/${href}`} target="_blank" rel="noopener noreferrer">
      MIT license
    </a>
  )
}

function SignOut({ store, userId, isTraining }: AccountProps) {
  const { isBusy, error, run } = useAction()

  const signOut = () =>
    run(async () => {
      if (isTraining) throw new Error('Finish or discard your current workout first.')
      await store.sync()
      if (store.getSnapshot().waitingCount > 0) {
        throw new Error('Some changes have not uploaded yet. Connect to the internet first.')
      }
      store.close()
      await LocalDatabase.delete(userId)
      const { error: failure } = await auth.signOut({ scope: 'local' })
      if (failure) throw failure
    })

  return (
    <div>
      {error && <ErrorNote message={error} />}
      <button type="button" className="button-quiet w-full" disabled={isBusy} onClick={signOut}>
        {isBusy ? 'Signing out…' : 'Sign out'}
      </button>
      <p className="mt-2 text-center text-xs text-muted">
        Clears the local offline copy from this device.
      </p>
    </div>
  )
}
