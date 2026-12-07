-- Bengkel Mesin Tempur v1.4: DISKUSI (players post questions, others answer). Run once after setup.sql.
-- Additive only. Same rules as chat: post as yourself, not banned, rate limited; reports go to forum_reports.

create table if not exists public.posts (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 4 and 80),
  body text not null default '' check (char_length(body) <= 600),
  answers int not null default 0,
  created_at timestamptz not null default now(),
  last_at timestamptz not null default now()
);
create index if not exists posts_active on public.posts (last_at desc);
alter table public.posts enable row level security;
create policy "posts readable" on public.posts for select using (true);
-- one new question per minute
create policy "posts own" on public.posts for insert to authenticated with check (
  user_id = auth.uid()
  and exists (select 1 from public.profiles where id = auth.uid() and not banned)
  and not exists (select 1 from public.posts q where q.user_id = auth.uid() and q.created_at > now() - interval '60 seconds')
);
grant select on public.posts to anon, authenticated;
grant insert (title, body) on public.posts to authenticated;

create table if not exists public.answers (
  id bigint generated always as identity primary key,
  post_id bigint not null references public.posts(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 400),
  created_at timestamptz not null default now()
);
create index if not exists answers_of_post on public.answers (post_id, id);
alter table public.answers enable row level security;
create policy "answers readable" on public.answers for select using (true);
-- one answer every 10 seconds
create policy "answers own" on public.answers for insert to authenticated with check (
  user_id = auth.uid()
  and exists (select 1 from public.profiles where id = auth.uid() and not banned)
  and not exists (select 1 from public.answers a where a.user_id = auth.uid() and a.created_at > now() - interval '10 seconds')
);
grant select on public.answers to anon, authenticated;
grant insert (post_id, body) on public.answers to authenticated;

-- keep the answer count and the "last active" time on the question
create or replace function public.answer_added() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.posts set answers = answers + 1, last_at = now() where id = new.post_id;
  return new;
end $$;
create or replace trigger answers_count after insert on public.answers for each row execute function public.answer_added();

-- reports: kind is 'post' or 'answer'; review in Table Editor > forum_reports
create table if not exists public.forum_reports (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('post', 'answer')),
  ref_id bigint not null,
  reporter uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (kind, ref_id, reporter)
);
alter table public.forum_reports enable row level security;
create policy "forum report as yourself" on public.forum_reports for insert to authenticated with check (reporter = auth.uid());
grant insert (kind, ref_id) on public.forum_reports to authenticated;

-- admin:
--   delete from public.posts where id = 123;      (its answers go with it)
--   delete from public.answers where id = 456;
--   select r.kind, r.ref_id, r.created_at from public.forum_reports r order by r.created_at desc;
