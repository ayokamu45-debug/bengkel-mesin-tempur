-- Bengkel Mesin Tempur: online backend (weekly leaderboard + player chat).
-- Paste this whole file into Supabase > SQL Editor > New query > Run. Safe to run again.
--
-- Players sign in anonymously (one account per device, no email). Every table has row level
-- security: the public key in the game can only do what the policies below allow.
-- Weeks follow Jakarta time (WIB), Monday to Sunday, ids like '2026-W50'.

-- the API roles need the schema (new projects may not grant table access automatically)
grant usage on schema public to anon, authenticated;

-- ---------------------------------------------------------------- profiles (nickname)
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null check (char_length(name) between 3 and 16 and name ~ '^[A-Za-z0-9_ .-]+$'),
  banned boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index if not exists profiles_name_lower on public.profiles (lower(name));
alter table public.profiles enable row level security;
drop policy if exists "profiles readable" on public.profiles;
create policy "profiles readable" on public.profiles for select using (true);
drop policy if exists "own profile insert" on public.profiles;
create policy "own profile insert" on public.profiles for insert to authenticated with check (auth.uid() = id);
drop policy if exists "own profile update" on public.profiles;
create policy "own profile update" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
-- players may only write their id and name, never the banned flag
revoke insert, update on public.profiles from anon, authenticated;
grant insert (id, name) on public.profiles to authenticated;
grant update (name) on public.profiles to authenticated;

-- ---------------------------------------------------------------- weekly scores (MODE INFINITE)
create or replace function public.week_now() returns text language sql stable as $$
  select to_char(now() at time zone 'Asia/Jakarta', 'IYYY-"W"IW')
$$;

create table if not exists public.scores (
  user_id uuid not null references public.profiles(id) on delete cascade,
  week text not null,
  score int not null,
  wave int not null,
  kills int not null,
  power int not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, week)
);
alter table public.scores enable row level security;
drop policy if exists "scores readable" on public.scores;
create policy "scores readable" on public.scores for select using (true);
-- no insert/update policy: scores only go in through submit_score() below
revoke insert, update, delete on public.scores from anon, authenticated;

-- Keeps the best score of the week. Rejects numbers the game cannot produce:
--  wave bonus = 50 x wave number (sum 25*w*(w+1)), a kill is worth at most 42 x (1 + 0.1 x wave).
create or replace function public.submit_score(p_score int, p_wave int, p_kills int, p_power int)
returns int language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  wk text := week_now();
  rnk int;
begin
  if uid is null then raise exception 'not signed in'; end if;
  if not exists (select 1 from profiles where id = uid and not banned) then raise exception 'no profile or banned'; end if;
  if p_wave < 0 or p_wave > 400 or p_kills < 0 or p_score < 0 or p_power < 0 then raise exception 'bad numbers'; end if;
  if p_kills > (p_wave + 1) * 8 then raise exception 'kills rejected'; end if;
  if p_score > 25 * p_wave * (p_wave + 1) + p_kills * 45 * (1 + 0.1 * (p_wave + 1)) + 100 then raise exception 'score rejected'; end if;
  insert into scores as s (user_id, week, score, wave, kills, power) values (uid, wk, p_score, p_wave, p_kills, p_power)
  on conflict (user_id, week) do update set score = excluded.score, wave = excluded.wave, kills = excluded.kills, power = excluded.power, updated_at = now()
  where excluded.score > s.score;
  select count(*) + 1 into rnk from scores s join profiles p on p.id = s.user_id
    where s.week = wk and not p.banned and s.score > (select score from scores where user_id = uid and week = wk);
  return rnk;
end $$;
revoke all on function public.submit_score(int, int, int, int) from public, anon;
grant execute on function public.submit_score(int, int, int, int) to authenticated;

-- This week's board (banned players hidden). Past weeks: query public.scores by week.
create or replace view public.leaderboard with (security_invoker = true) as
  select s.user_id, p.name, s.score, s.wave, s.kills, s.power, s.updated_at
  from public.scores s join public.profiles p on p.id = s.user_id
  where s.week = public.week_now() and not p.banned
  order by s.score desc, s.updated_at asc;
grant select on public.leaderboard to anon, authenticated;

-- ---------------------------------------------------------------- chat
create table if not exists public.messages (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 200),
  created_at timestamptz not null default now()
);
create index if not exists messages_recent on public.messages (id desc);
alter table public.messages enable row level security;
drop policy if exists "messages readable" on public.messages;
create policy "messages readable" on public.messages for select using (true);
-- post as yourself, not banned, at most one message every 3 seconds
drop policy if exists "post own" on public.messages;
create policy "post own" on public.messages for insert to authenticated with check (
  user_id = auth.uid()
  and exists (select 1 from public.profiles where id = auth.uid() and not banned)
  and not exists (select 1 from public.messages m where m.user_id = auth.uid() and m.created_at > now() - interval '3 seconds')
);
revoke insert, update, delete on public.messages from anon, authenticated;
grant insert (body) on public.messages to authenticated;

-- reports: players flag a message, you review them in Table Editor > reports
create table if not exists public.reports (
  id bigint generated always as identity primary key,
  message_id bigint not null references public.messages(id) on delete cascade,
  reporter uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (message_id, reporter)
);
alter table public.reports enable row level security;
drop policy if exists "report as yourself" on public.reports;
create policy "report as yourself" on public.reports for insert to authenticated with check (reporter = auth.uid());
revoke insert, update, delete, select on public.reports from anon, authenticated;
grant insert (message_id) on public.reports to authenticated;

-- read access for the game (rows are still filtered by the policies above)
grant select on public.profiles, public.scores, public.messages to anon, authenticated;
grant execute on function public.week_now() to anon, authenticated;

-- ---------------------------------------------------------------- admin cheat sheet (run by hand)
-- Ban a player:        update public.profiles set banned = true where name = 'NAMA';
-- Delete a message:    delete from public.messages where id = 123;
-- Top 3 of a week:     select p.name, s.score, s.wave from public.scores s join public.profiles p on p.id = s.user_id
--                      where s.week = '2026-W50' and not p.banned order by s.score desc limit 3;
-- Open reports:        select r.created_at, m.id, m.body, p.name from public.reports r join public.messages m on m.id = r.message_id
--                      join public.profiles p on p.id = m.user_id order by r.created_at desc;
