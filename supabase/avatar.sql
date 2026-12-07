-- Bengkel Mesin Tempur v1.5: profile pictures. Run once after setup.sql. Additive only.
-- The game shrinks a photo to a 32x32 pixel-art PNG, so it fits in the profiles row (no storage bucket).
-- Only small PNG data URLs are accepted; players may change their own avatar, nothing else.

alter table public.profiles add column if not exists avatar text
  check (avatar is null or (char_length(avatar) <= 8000 and avatar ~ '^data:image/png;base64,[A-Za-z0-9+/=]+$'));
grant update (avatar) on public.profiles to authenticated;

-- same weekly board, now with the avatar (new column added at the end)
create or replace view public.leaderboard with (security_invoker = true) as
  select s.user_id, p.name, s.score, s.wave, s.kills, s.power, s.updated_at, p.avatar
  from public.scores s join public.profiles p on p.id = s.user_id
  where s.week = public.week_now() and not p.banned
  order by s.score desc, s.updated_at asc;

-- admin: clear someone's picture
--   update public.profiles set avatar = null where name = 'NAMA';
