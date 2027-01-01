-- Tables for the route planner. Paste all of it into the Supabase SQL Editor and
-- press Run. It is safe to run more than once, and it changes no other table.

-- 1. Loads that people save: to compare them, keep a history and see weekly profit.
create table if not exists public.saved_loads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  -- Empty until the person says they took the load.
  taken_on date,
  pickup text not null check (char_length(pickup) between 1 and 200),
  delivery text not null check (char_length(delivery) between 1 and 200),
  truck_id text not null check (char_length(truck_id) between 1 and 40),
  truck_name text not null default '' check (char_length(truck_name) <= 40),
  truck_type text not null default '' check (char_length(truck_type) <= 40),
  rate numeric not null check (rate between 0 and 1000000),
  loaded_miles numeric not null check (loaded_miles between 0 and 20000),
  empty_miles numeric not null default 0 check (empty_miles between 0 and 20000),
  tolls numeric not null default 0 check (tolls between 0 and 100000),
  mpg numeric not null check (mpg > 0 and mpg <= 200),
  fuel_price numeric not null check (fuel_price between 0 and 100),
  other_per_mile numeric not null check (other_per_mile between 0 and 1000)
);
-- The country a load was saved in, which also says what money its numbers are in. Loads saved
-- before this are from the United States. Miles and gallons are used for every country.
alter table public.saved_loads add column if not exists country text not null default 'US' check (country ~ '^[A-Z]{2}$');
create index if not exists saved_loads_user on public.saved_loads (user_id, created_at desc);

-- Each person can see and change only their own loads.
alter table public.saved_loads enable row level security;
drop policy if exists "Own loads only" on public.saved_loads;
create policy "Own loads only" on public.saved_loads for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.saved_loads from anon, authenticated;
grant select, insert, update, delete on public.saved_loads to authenticated;

-- One account cannot fill up the database. This is far more than anyone needs.
create or replace function public.limit_saved_loads()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (select count(*) from public.saved_loads l where l.user_id = new.user_id) >= 5000 then
    raise exception 'You have saved 5,000 loads. Delete some old ones to save more.';
  end if;
  return new;
end $$;
revoke all on function public.limit_saved_loads() from public, anon, authenticated;
drop trigger if exists limit_saved_loads on public.saved_loads;
create trigger limit_saved_loads before insert on public.saved_loads
  for each row execute function public.limit_saved_loads();

-- 2. A count of planned trips, so the free trial and daily limits work.
-- Only the website's server can read or change it.
create table if not exists public.planned_trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- The same for every spelling of one mailbox, such as a.b+c@gmail.com and ab@gmail.com.
  person text not null,
  trial boolean not null,
  -- No route was found, so it does not count as a planned trip.
  failed boolean not null default false,
  created_at timestamptz not null default now(),
  -- The paid lookups already made for this trip.
  used text[] not null default '{}'
);
create index if not exists planned_trips_person on public.planned_trips (person, created_at desc);
create index if not exists planned_trips_trial on public.planned_trips (created_at desc) where trial;
alter table public.planned_trips enable row level security;
revoke all on public.planned_trips from anon, authenticated;
grant select, insert, update, delete on public.planned_trips to service_role;

-- Counts one more trip, or gives back no trip_id and the limit that was reached:
--   person: a trial has used its p_max trips, or a paid plan its p_max for one day
--   site:   all trials together have used p_site_max trips in one day
create or replace function public.start_trip(p_user uuid, p_person text, p_trial boolean, p_max integer, p_site_max integer)
returns table (trip_id uuid, trips_left integer, reached text)
language plpgsql set search_path = '' as $$
declare
  planned integer;
  tried integer;
  new_id uuid;
begin
  -- One at a time, so requests sent together cannot pass a limit. Trials share one
  -- limit, so they share one line. A paid plan only waits for itself.
  perform pg_advisory_xact_lock(hashtextextended(case when p_trial then 'every trial' else p_person end, 0));

  select count(*) filter (where not t.failed), count(*) into planned, tried
  from public.planned_trips t
  where t.person = p_person and t.trial = p_trial and (p_trial or t.created_at > now() - interval '1 day');
  -- A wrong address does not use up a trip, but nobody can keep trying forever.
  if planned >= p_max or tried >= p_max * 5 then
    return query select null::uuid, 0, 'person';
    return;
  end if;

  -- Failed tries also call Google, so all trials together get a limit on those too.
  if p_trial and exists (
    select 1 from public.planned_trips t where t.trial and t.created_at > now() - interval '1 day'
    having count(*) filter (where not t.failed) >= p_site_max or count(*) >= p_site_max * 5
  ) then
    return query select null::uuid, p_max - planned, 'site';
    return;
  end if;

  insert into public.planned_trips (user_id, person, trial) values (p_user, p_person, p_trial) returning id into new_id;
  return query select new_id, p_max - planned - 1, null::text;
end $$;

-- Allows a paid lookup for a trip at most p_max times, within one day of planning it.
create or replace function public.use_trip_part(p_trip uuid, p_user uuid, p_part text, p_max integer)
returns boolean
language sql set search_path = '' as $$
  with done as (
    update public.planned_trips
    set used = array_append(used, p_part)
    where id = p_trip and user_id = p_user and not failed and created_at > now() - interval '1 day'
      and coalesce(cardinality(array_positions(used, p_part)), 0) < p_max
    returning 1
  )
  select exists (select 1 from done);
$$;

revoke all on function public.start_trip(uuid, text, boolean, integer, integer) from public, anon, authenticated;
revoke all on function public.use_trip_part(uuid, uuid, text, integer) from public, anon, authenticated;
grant execute on function public.start_trip(uuid, text, boolean, integer, integer) to service_role;
grant execute on function public.use_trip_part(uuid, uuid, text, integer) to service_role;

-- 3. A count of every call to Google, so the whole site stays inside Google's free
-- monthly amount. Only the website's server can read or change it.
create table if not exists public.google_calls (
  day date not null,
  kind text not null,
  used integer not null,
  primary key (day, kind)
);
alter table public.google_calls enable row level security;
revoke all on public.google_calls from anon, authenticated;
grant select, insert, update, delete on public.google_calls to service_role;

-- Counts calls before they are made. Gives back false, and counts nothing, when they
-- would go over p_max for the day. Google's own day also ends at midnight Pacific time.
create or replace function public.take_google_calls(p_kind text, p_count integer, p_max integer)
returns boolean
language sql set search_path = '' as $$
  with taken as (
    insert into public.google_calls as g (day, kind, used)
    select (now() at time zone 'America/Los_Angeles')::date, p_kind, p_count
    where p_count between 1 and p_max
    on conflict (day, kind) do update set used = g.used + excluded.used
      where g.used + excluded.used <= p_max
    returning 1
  )
  select exists (select 1 from taken);
$$;
revoke all on function public.take_google_calls(text, integer, integer) from public, anon, authenticated;
grant execute on function public.take_google_calls(text, integer, integer) to service_role;

-- Lets the website see the new tables and functions right away.
notify pgrst, 'reload schema';
