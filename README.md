# Gymtrack

A personal workout tracker for iPhone and Android. It logs sets, shows your progress, and explains
680 exercises with animated 3D models. It works offline and installs from the browser without an app
store.

- **App:** React and Vite, saved on the phone in IndexedDB and synced when online
- **Hosting:** static files on Cloudflare
- **Database and login:** Supabase
- **3D exercises:** [TalktoFit 3D Exercises](https://github.com/cihataykas/talktofit-3d-exercises)

Bun installs packages and runs scripts and tests. Vite and `cf` need Node 24, because Cloudflare's
config loader does not support Bun.

## How it works

- **Train:** the routine you have not done for the longest time is next. Each set starts with last
  time's numbers, and ticking it starts the rest timer. A workout in progress survives closing the app.
- **Exercises:** turn the model, highlight a muscle, or watch a common mistake.
- **Progress:** workouts per week, sets per muscle, and the best set of each exercise over time.

Strength is compared by estimated one-rep max: `weight × (1 + reps / 30)`. Warm-ups do not count.
The demos of the exercises in your routines are saved on the phone. Others need a connection the
first time you open them.

## Put it on your phone

1. Create a project at [supabase.com](https://supabase.com) and upload the tables:

   ```sh
   bunx supabase login
   bunx supabase link --project-ref <project ref>
   bunx supabase db push
   ```

2. In **Authentication > Users**, add yourself. In **Authentication > Sign In / Providers**, turn off
   new sign-ups.
3. Copy the project URL and the *publishable* key into `PRODUCTION` in `src/lib/supabase-config.ts`.
   Never put the secret key there.
4. Deploy:

   ```sh
   bunx cf auth login
   bun run deploy
   ```

Open the address it prints on your phone and install it:

- **iPhone:** in Safari, choose **Share > Add to Home Screen**
- **Android:** in Chrome, choose **menu > Install app** or **Add to Home screen**

Sign in from the new icon once while online. After that it opens without a connection.

## Development

```sh
bun install
bun run exercises        # downloads the 3D files, about 300 MB, once
bunx supabase start      # needs Docker; add a user at http://localhost:55323
bun run dev
bun run test
bun run test:database    # needs supabase start
bun run lint
```

The 3D files are not in git. `scripts/exercises.ts` downloads a fixed version of them and writes the
exercise list to `src/exercises/catalog.json`.

## Branches and releases

`main` is always releasable. Work happens on short-lived branches and reaches `main` through a
squash-merged pull request, so each change is one commit.

| Action | What runs |
|---|---|
| Push to `feature/*`, `fix/*` or any other branch | Nothing |
| Open or update a **draft** pull request | Nothing |
| Pull request ready for review | Lint, tests and build, if the app changed |
| The same, touching `supabase/` or `tests/` | The database tests |
| Merge to `main` | Nothing |
| Push a version tag such as `v0.2.0` | Deploys the database changes and the app |

```sh
git switch -c feature/body-weight
git push -u origin HEAD
gh pr create --draft          # stays quiet while you work
gh pr ready                   # runs the checks
gh pr merge --squash
```

To release, raise `version` in `package.json` through a pull request, then tag that commit on `main`:

```sh
git switch main && git pull
git tag v0.2.0 && git push origin v0.2.0
```

Commit messages and pull request titles use `type (domain/sub-domain): description`, for example
`feat (workout/rest-timer): choose the rest per exercise`.

### Turning on automatic deploys

Deploys are skipped until these exist under **Settings > Secrets and variables > Actions**:

| Kind | Name |
|---|---|
| Secret | `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` |
| Secret | `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD` |
| Variable | `SUPABASE_PROJECT_REF` |
| Variable | `DEPLOY_ENABLED` set to `true`, last |

## Credits

The exercise models, animations and the player in `vendor/exercise-player` are from TalktoFit 3D
Exercises by Mustafa Cihat Aykaş, and the gym machines are from gym3d by devteamdrew. Both use the
MIT license, and their license texts are served with the app. The demos show the general movement and
are not medical advice.
