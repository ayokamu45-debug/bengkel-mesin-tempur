-- Bengkel Mesin Tempur v2.8: REDEEM CODE (run once in the Supabase SQL editor, after setup.sql).
-- Codes live only on the server: players can't list them, they can only try one through redeem_code().
-- Each account can use a code once; max_uses caps how many accounts can use it in total (null = no cap).
-- reward is JSON the game understands: { "tickets": { "GOD": 1, "EX+": 1 }, "diamond": 0, "coin": 0 }

create table if not exists public.redeem_codes (
  code text primary key,
  reward jsonb not null,
  max_uses int,
  uses int not null default 0,
  active boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.redeem_codes enable row level security;
-- no policy and no grant: nobody reads this table over the API

create table if not exists public.redeem_claims (
  code text not null references public.redeem_codes(code) on delete cascade,
  user_id uuid not null,
  claimed_at timestamptz not null default now(),
  primary key (code, user_id)
);
alter table public.redeem_claims enable row level security;

-- returns the reward JSON, or raises an error with a message the game shows as is
create or replace function public.redeem_code(p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  c public.redeem_codes%rowtype;
  k text := upper(trim(coalesce(p_code, '')));
begin
  if auth.uid() is null then raise exception 'BELUM ONLINE'; end if;
  select * into c from public.redeem_codes where code = k for update;
  if not found or not c.active or (c.expires_at is not null and c.expires_at < now()) then
    raise exception 'KODE TIDAK VALID / UDAH KADALUARSA';
  end if;
  if c.max_uses is not null and c.uses >= c.max_uses then raise exception 'KODE UDAH HABIS DIPAKAI'; end if;
  insert into public.redeem_claims (code, user_id) values (k, auth.uid()) on conflict do nothing;
  if not found then raise exception 'KODE INI UDAH LU PAKAI'; end if;
  update public.redeem_codes set uses = uses + 1 where code = k;
  return c.reward;
end $$;
revoke all on function public.redeem_code(text) from public;
grant execute on function public.redeem_code(text) to authenticated;

-- admin (SQL editor only). Make a code (letters/numbers, stored in CAPITALS):
--   insert into public.redeem_codes (code, reward, max_uses) values ('KODEMU', '{"tickets":{"GOD":1,"EX+":1}}', 1);
-- turn one off:       update public.redeem_codes set active = false where code = 'KODEMU';
-- who used what:      select * from public.redeem_claims order by claimed_at desc;
