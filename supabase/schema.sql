-- SWS Calendario 2027: ejecutar una vez en Supabase > SQL Editor.
create extension if not exists pgcrypto;
create table if not exists public.races (
  id uuid primary key default gen_random_uuid(),
  circuit text not null,
  province text not null,
  date date not null check (date >= date '2027-01-01' and date <= date '2027-12-31'),
  hours integer not null check (hours between 1 and 48),
  pilots integer not null check (pilots between 1 and 20),
  notes text not null default '',
  event_url text,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.races enable row level security;
drop policy if exists "Authenticated users can read races" on public.races;
create policy "Authenticated users can read races" on public.races for select to authenticated using (true);
drop policy if exists "Authenticated users can add races" on public.races;
create policy "Authenticated users can add races" on public.races for insert to authenticated with check (created_by = auth.uid());
drop policy if exists "Authenticated users can edit any race" on public.races;
create policy "Authenticated users can edit any race" on public.races for update to authenticated using (true) with check (true);
drop policy if exists "Authenticated users can delete any race" on public.races;
create policy "Authenticated users can delete any race" on public.races for delete to authenticated using (true);
grant select, insert, update, delete on public.races to authenticated;
do $$ begin
  alter publication supabase_realtime add table public.races;
exception when duplicate_object then null;
when undefined_object then null;
end $$;