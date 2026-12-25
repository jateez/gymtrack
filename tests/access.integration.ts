import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { beforeAll, describe, expect, test } from 'bun:test'
import { supabaseConfig } from '../src/lib/supabase-config.ts'

if (
  !supabaseConfig.url.startsWith('http://127.0.0.1') &&
  !supabaseConfig.url.startsWith('http://localhost')
) {
  throw new Error(`Refusing to run database tests against non-local Supabase: ${supabaseConfig.url}`)
}

const connect = () =>
  createClient(supabaseConfig.url, supabaseConfig.publishableKey, {
    auth: { persistSession: false },
  })

async function createUser(): Promise<SupabaseClient> {
  const client = connect()
  const { error } = await client.auth.signUp({
    email: `${crypto.randomUUID()}@example.com`,
    password: crypto.randomUUID(),
  })
  if (error) throw error
  return client
}

const newWorkout = (values = {}) => ({
  id: crypto.randomUUID(),
  name: 'Push',
  started_at: '2026-12-24T10:00:00Z',
  finished_at: '2026-12-24T11:00:00Z',
  note: '',
  exercises: [{ id: 'a', exerciseId: 'barbell-bench-press', sets: [] }],
  ...values,
})

let owner: SupabaseClient
let stranger: SupabaseClient

beforeAll(async () => {
  ;[owner, stranger] = await Promise.all([createUser(), createUser()])
})

describe('saving', () => {
  test('saving the same workout twice keeps one, with the latest values', async () => {
    const workout = newWorkout()
    await owner.from('workouts').upsert(workout).throwOnError()
    await owner.from('workouts').upsert({ ...workout, note: 'Heavy' }).throwOnError()
    const { data } = await owner.from('workouts').select('note, exercises').eq('id', workout.id)
    expect(data).toEqual([{ note: 'Heavy', exercises: workout.exercises }])
  })

  test('a deleted workout stays visible to other devices as deleted', async () => {
    const workout = newWorkout()
    const { data: before } = await owner.from('workouts').upsert(workout).select('updated_at').single()
    await owner.from('workouts').update({ deleted_at: new Date().toISOString() }).eq('id', workout.id)
    const { data: after } = await owner
      .from('workouts').select('updated_at, deleted_at').eq('id', workout.id).single()
    expect(after!.deleted_at).not.toBeNull()
    expect(Date.parse(after!.updated_at)).toBeGreaterThan(Date.parse(before!.updated_at))
  })

  test('impossible workouts are refused in a way the app does not retry', async () => {
    const refused = [
      newWorkout({ finished_at: '2026-12-24T09:00:00Z' }),
      newWorkout({ name: '  ' }),
      newWorkout({ exercises: { not: 'a list' } }),
    ]
    for (const workout of refused) {
      const { error } = await owner.from('workouts').upsert(workout)
      expect(error?.code).toMatch(/^2[23]/)
    }
  })
})

describe('access', () => {
  test('other people cannot see, change or take over your records', async () => {
    const workout = newWorkout({ note: 'mine' })
    const routine = { id: crypto.randomUUID(), name: 'Push', exercises: [] }
    await owner.from('workouts').upsert(workout).throwOnError()
    await owner.from('routines').upsert(routine).throwOnError()

    expect((await stranger.from('workouts').select()).data).toEqual([])
    expect((await stranger.from('routines').select()).data).toEqual([])
    await stranger.from('workouts').update({ note: 'changed' }).eq('id', workout.id)
    expect((await stranger.from('workouts').upsert(workout)).error).not.toBeNull()

    const { data } = await owner.from('workouts').select('note').eq('id', workout.id).single()
    expect(data).toEqual({ note: 'mine' })
  })

  test('records cannot be created for someone else', async () => {
    const { data } = await owner.auth.getUser()
    const { error } = await stranger.from('workouts').insert(newWorkout({ user_id: data.user!.id }))
    expect(error?.code).toBe('42501')
  })

  test('nothing is readable without signing in, and nothing can be erased', async () => {
    expect((await connect().from('workouts').select()).error?.code).toBe('42501')
    expect((await connect().from('routines').select()).error?.code).toBe('42501')
    expect((await owner.from('workouts').delete().eq('name', 'Push')).error?.code).toBe('42501')
  })
})
