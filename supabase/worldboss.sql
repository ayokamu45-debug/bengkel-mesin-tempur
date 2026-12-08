-- Bengkel Mesin Tempur v2.0: WORLD BOSS (run once in Supabase > SQL Editor, after setup.sql). Safe to run again.
-- One boss per week (Jakarta time, same week ids as the leaderboard). Every attack adds damage to a
-- shared HP pool. 3 attacks per player per day (checked here, not only in the game).
-- The TOP 10 damage dealers of a finished week claim a bonus once (boss_claim).

-- weekly HP pool: change this number to tune the boss
create or replace function public.boss_max() returns bigint language sql immutable as $$ select 20000000::bigint $$;

create table if not exists public.boss_hits (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  week text not null,
  dmg bigint not null check (dmg >= 0),
  power int not null,
  created_at timestamptz not null default now()
);
create index if not exists boss_hits_week on public.boss_hits (week, user_id);
alter table public.boss_hits enable row level security;
-- no policies: rows only go in through boss_hit() and are only read through boss_state()
revoke all on public.boss_hits from anon, authenticated;

create table if not exists public.boss_claims (
  user_id uuid not null references public.profiles(id) on delete cascade,
  week text not null,
  rank int not null,
  claimed_at timestamptz not null default now(),
  primary key (user_id, week)
);
alter table public.boss_claims enable row level security;
revoke all on public.boss_claims from anon, authenticated;

-- This week's boss: pool size, total damage, the caller's damage and the top 10.
create or replace function public.boss_state() returns json
language sql stable security definer set search_path = public as $$
  with wk as (select week_now() as w),
  per as (
    select h.user_id, sum(h.dmg) as dmg from boss_hits h join profiles p on p.id = h.user_id
    where h.week = (select w from wk) and not p.banned group by h.user_id
  )
  select json_build_object(
    'week', (select w from wk),
    'max', boss_max(),
    'dmg', coalesce((select sum(dmg) from per), 0),
    'mine', coalesce((select dmg from per where user_id = auth.uid()), 0),
    'players', (select count(*) from per),
    'rank', (select count(*) + 1 from per where dmg > (select dmg from per where user_id = auth.uid())),
    'top', coalesce((select json_agg(t) from (
      select per.user_id, p.name, p.avatar, per.dmg from per join profiles p on p.id = per.user_id
      order by per.dmg desc limit 10) t), '[]'::json)
  )
$$;
grant execute on function public.boss_state() to anon, authenticated;

-- One attack. Rejects numbers the game cannot produce (about 160 damage per squad power per fight;
-- the cap leaves room for cards and lucky crits) and a 4th attack on the same day.
create or replace function public.boss_hit(p_dmg bigint, p_power int) returns json
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  wk text := week_now();
  today_n int;
begin
  if uid is null then raise exception 'not signed in'; end if;
  if not exists (select 1 from profiles where id = uid and not banned) then raise exception 'no profile or banned'; end if;
  if p_power < 1 or p_power > 200000 or p_dmg < 0 then raise exception 'bad numbers'; end if;
  if p_dmg > p_power::bigint * 400 + 50000 then raise exception 'damage rejected'; end if;
  select count(*) into today_n from boss_hits
    where user_id = uid and (created_at at time zone 'Asia/Jakarta')::date = (now() at time zone 'Asia/Jakarta')::date;
  if today_n >= 3 then raise exception 'tiket habis'; end if;
  insert into boss_hits (user_id, week, dmg, power) values (uid, wk, p_dmg, p_power);
  return boss_state();
end $$;
revoke all on function public.boss_hit(bigint, int) from public, anon;
grant execute on function public.boss_hit(bigint, int) to authenticated;

-- TOP 10 of finished weeks (up to 4 back), each returned once: [{ week, rank }]
create or replace function public.boss_claim() returns table (week text, rank int)
language plpgsql security definer set search_path = public as $$
declare
  i int;
  wk text;
  rk int;
begin
  if auth.uid() is null then return; end if;
  for i in 1..4 loop
    wk := to_char((now() at time zone 'Asia/Jakarta') - make_interval(days => 7 * i), 'IYYY-"W"IW');
    select x.rk into rk from (
      select h.user_id, row_number() over (order by sum(h.dmg) desc, min(h.created_at) asc) as rk
      from boss_hits h join profiles p on p.id = h.user_id
      where h.week = wk and not p.banned group by h.user_id
    ) x where x.user_id = auth.uid();
    if rk is not null and rk <= 10 then
      insert into boss_claims (user_id, week, rank) values (auth.uid(), wk, rk) on conflict do nothing;
      if found then week := wk; rank := rk; return next; end if;
    end if;
  end loop;
end $$;
revoke all on function public.boss_claim() from public, anon;
grant execute on function public.boss_claim() to authenticated;
