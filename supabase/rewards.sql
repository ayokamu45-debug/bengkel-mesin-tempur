-- Bengkel Mesin Tempur v1.4: weekly leaderboard rewards (run once in the Supabase SQL editor, after setup.sql).
-- A player in the TOP 30 of a finished week claims it once; the game turns the rank into diamonds.
-- Weeks up to 4 back can still be claimed, so a player who skips a week doesn't lose the reward.

create table if not exists public.claims (
  user_id uuid not null references public.profiles(id) on delete cascade,
  week text not null,
  rank int not null,
  claimed_at timestamptz not null default now(),
  primary key (user_id, week)
);
alter table public.claims enable row level security;
create policy "claims own" on public.claims for select using (auth.uid() = user_id);
-- no insert/update policy or grant: claims only go in through claim_rewards() below
grant select on public.claims to authenticated;

-- returns the finished weeks this call just claimed for the caller, with the final rank in each
create or replace function public.claim_rewards() returns table (week text, rank int)
language plpgsql security definer set search_path = public as $$
declare
  i int;
  wk text;
  rk int;
begin
  if auth.uid() is null then return; end if;  -- anon callers get nothing
  for i in 1..4 loop
    wk := to_char((now() at time zone 'Asia/Jakarta') - make_interval(days => 7 * i), 'IYYY-"W"IW');
    select x.rk into rk from (
      select s.user_id, row_number() over (order by s.score desc, s.updated_at asc) as rk
      from public.scores s join public.profiles p on p.id = s.user_id
      where s.week = wk and not p.banned
    ) x where x.user_id = auth.uid();
    if rk is not null and rk <= 30 then
      insert into public.claims (user_id, week, rank) values (auth.uid(), wk, rk) on conflict do nothing;
      if found then week := wk; rank := rk; return next; end if;
    end if;
  end loop;
end $$;
grant execute on function public.claim_rewards() to authenticated;

-- admin: who got what
--   select c.week, c.rank, p.name, c.claimed_at from public.claims c join public.profiles p on p.id = c.user_id order by c.week desc, c.rank;
