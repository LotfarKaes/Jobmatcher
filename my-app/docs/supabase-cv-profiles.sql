-- Run in Supabase SQL Editor (production CV profiles; required on Vercel)
create table if not exists public.cv_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  profile jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.cv_profiles enable row level security;

drop policy if exists "cv_profiles_select_own" on public.cv_profiles;
create policy "cv_profiles_select_own"
  on public.cv_profiles for select
  using (auth.uid() = user_id);

drop policy if exists "cv_profiles_insert_own" on public.cv_profiles;
create policy "cv_profiles_insert_own"
  on public.cv_profiles for insert
  with check (auth.uid() = user_id);

drop policy if exists "cv_profiles_update_own" on public.cv_profiles;
create policy "cv_profiles_update_own"
  on public.cv_profiles for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "cv_profiles_delete_own" on public.cv_profiles;
create policy "cv_profiles_delete_own"
  on public.cv_profiles for delete
  using (auth.uid() = user_id);