create table public.race_results (
  id uuid primary key default gen_random_uuid(),
  circuit text not null check (char_length(btrim(circuit)) between 1 and 200),
  race_date date,
  hours numeric(6,2) not null check (hours > 0 and hours <= 168),
  pilots text not null check (char_length(btrim(pilots)) between 1 and 2000),
  position integer not null check (position between 1 and 100000),
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now()
);
create index race_results_created_by_idx on public.race_results(created_by);
alter table public.race_results enable row level security;
revoke all on public.race_results from anon, authenticated;
grant select, delete on public.race_results to authenticated;
grant insert (circuit,race_date,hours,pilots,position) on public.race_results to authenticated;
grant update (circuit,race_date,hours,pilots,position) on public.race_results to authenticated;
create policy "Registered users read results" on public.race_results for select to authenticated using ((select auth.uid()) is not null);
create policy "Registered users add results" on public.race_results for insert to authenticated with check ((select auth.uid()) = created_by);
create policy "Authors edit their results" on public.race_results for update to authenticated using ((select auth.uid()) = created_by) with check ((select auth.uid()) = created_by);
create policy "Authors delete their results" on public.race_results for delete to authenticated using ((select auth.uid()) = created_by);
alter publication supabase_realtime add table public.race_results;