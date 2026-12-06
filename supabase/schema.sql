-- Sísifo: una copia JSONB del estado de la app por usuario.
-- Ejecuta este archivo una sola vez en Supabase > SQL Editor.
create table if not exists public.user_app_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null,
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.user_app_state enable row level security;

grant select, insert, update on table public.user_app_state to authenticated;

drop policy if exists "Users can read their own Sísifo state" on public.user_app_state;
create policy "Users can read their own Sísifo state"
  on public.user_app_state for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own Sísifo state" on public.user_app_state;
create policy "Users can insert their own Sísifo state"
  on public.user_app_state for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own Sísifo state" on public.user_app_state;
create policy "Users can update their own Sísifo state"
  on public.user_app_state for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

alter table public.user_app_state replica identity full;
