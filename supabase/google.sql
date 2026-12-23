-- Bengkel Mesin Tempur v13: cloud save per account + the weekly champion's video request.
-- Paste into Supabase > SQL Editor > Run, after setup.sql and rewards.sql. Safe to run again.
-- Google itself is switched on in Authentication > Sign In / Providers, not here.

-- ---------------------------------------------------------------- the save of each account
create table if not exists public.saves (
  user_id uuid primary key references auth.users on delete cascade,
  data jsonb not null check (octet_length(data::text) < 400000),
  updated_at timestamptz not null default now()
);
alter table public.saves enable row level security;
drop policy if exists "own save" on public.saves;
create policy "own save" on public.saves for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
revoke all on public.saves from anon, authenticated;
grant select, insert, update on public.saves to authenticated;

create or replace function public.touch_save() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
create or replace trigger saves_touch before update on public.saves for each row execute function public.touch_save();

-- ---------------------------------------------------------------- TOP 1 picks the machine for the video
create table if not exists public.video_requests (
  week text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  machine text not null check (char_length(machine) between 1 and 400),
  note text not null default '' check (char_length(note) <= 200),
  created_at timestamptz not null default now()
);
alter table public.video_requests enable row level security;
drop policy if exists "own video request" on public.video_requests;
create policy "own video request" on public.video_requests for select to authenticated using (auth.uid() = user_id);
revoke all on public.video_requests from anon, authenticated;
grant select on public.video_requests to authenticated;

-- only the player whose claim says rank 1 for that week may send one, and only once
create or replace function public.request_video(p_week text, p_machine text, p_note text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from claims c where c.user_id = auth.uid() and c.week = p_week and c.rank = 1) then
    raise exception 'Cuma TOP 1 minggu itu yang bisa milih.';
  end if;
  insert into video_requests (week, user_id, machine, note)
  values (p_week, auth.uid(), left(p_machine, 400), left(coalesce(p_note, ''), 200))
  on conflict (week) do nothing;
end $$;
revoke all on function public.request_video(text, text, text) from public, anon;
grant execute on function public.request_video(text, text, text) to authenticated;

-- admin: videos to make
--   select v.week, p.name, v.machine, v.note, v.created_at from public.video_requests v join public.profiles p on p.id = v.user_id order by v.week desc;
