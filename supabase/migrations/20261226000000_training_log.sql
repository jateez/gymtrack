-- The exercises of a workout are always read and saved together, so they are one document.
create table public.workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 60),
  started_at timestamptz not null,
  finished_at timestamptz not null,
  note text not null default '' check (length(note) <= 1000),
  exercises jsonb not null check (jsonb_typeof(exercises) = 'array'),
  created_at timestamptz not null default now(),
  -- Devices sync by asking what changed, so deletions are marked instead of removed.
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check (finished_at >= started_at),
  check (length(exercises::text) <= 200000)
);

create table public.routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 60),
  exercises jsonb not null check (jsonb_typeof(exercises) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check (length(exercises::text) <= 50000)
);

create index workouts_by_change on public.workouts (user_id, updated_at, id);
create index routines_by_change on public.routines (user_id, updated_at, id);

alter table public.workouts enable row level security;
alter table public.routines enable row level security;

create policy "own workouts" on public.workouts for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own routines" on public.routines for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.workouts, public.routines from anon, authenticated;
grant select, insert, update on public.workouts, public.routines to authenticated;

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger set_updated_at before insert or update on public.workouts
  for each row execute function public.set_updated_at();
create trigger set_updated_at before insert or update on public.routines
  for each row execute function public.set_updated_at();

revoke execute on function public.set_updated_at() from public, anon, authenticated;
