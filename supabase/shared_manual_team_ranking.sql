create table public.sws_ranking_manual (
  id smallint primary key default 1 check (id = 1),
  position integer check (position between 1 and 10000000),
  points numeric(12,2) check (points >= 0),
  updated_at timestamptz,
  check ((position is null and points is null) or (position is not null and points is not null))
);
alter table public.sws_ranking_manual enable row level security;
revoke all on public.sws_ranking_manual from public, anon, authenticated;
grant select on public.sws_ranking_manual to authenticated;
grant update (position, points) on public.sws_ranking_manual to authenticated;
create policy "Registered members read team ranking" on public.sws_ranking_manual
for select to authenticated using (id = 1 and (select auth.uid()) is not null and not coalesce(((select auth.jwt())->>'is_anonymous')::boolean,false));
create policy "Registered members update team ranking" on public.sws_ranking_manual
for update to authenticated using (id = 1 and (select auth.uid()) is not null and not coalesce(((select auth.jwt())->>'is_anonymous')::boolean,false))
with check (id = 1 and (select auth.uid()) is not null and not coalesce(((select auth.jwt())->>'is_anonymous')::boolean,false));
create function public.stamp_sws_ranking_manual() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end; $$;
revoke execute on function public.stamp_sws_ranking_manual() from public, anon, authenticated;
create trigger stamp_sws_ranking_manual before update on public.sws_ranking_manual
for each row execute function public.stamp_sws_ranking_manual();
insert into public.sws_ranking_manual (id) values (1);
alter publication supabase_realtime add table public.sws_ranking_manual;
