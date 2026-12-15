create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (length(title) between 1 and 160),
  created_at timestamptz not null default now()
);

alter table public.reports enable row level security;
create policy "Users can read their own reports" on public.reports
  for select to authenticated using (user_id = (select auth.uid()));
grant select on public.reports to authenticated;
grant insert on public.reports to authenticated;
create policy "Users can insert their own reports" on public.reports
  for insert to authenticated with check (user_id = (select auth.uid()));

-- Serialize quota checks per user so two simultaneous requests cannot both use the last slot.
create or replace function public.create_report_with_limit(p_title text, p_limit integer)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_count integer;
  v_id uuid;
begin
  if v_user_id is null then raise exception 'authentication_required' using errcode = '28000'; end if;
  if p_limit < 0 then raise exception 'invalid_limit' using errcode = '22023'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_user_id::text, 0));
  select count(*)::integer into v_count from public.reports where user_id = v_user_id;
  if v_count >= p_limit then raise exception 'saved_report_limit_reached' using errcode = 'P0001'; end if;
  insert into public.reports (user_id, title) values (v_user_id, p_title) returning id into v_id;
  return v_id;
end;
$$;
grant execute on function public.create_report_with_limit(text, integer) to authenticated;
