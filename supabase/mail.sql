-- דיוור: יומן שליחות + הסרה מרשימת התפוצה
alter table public.profiles add column if not exists unsub_token uuid not null default gen_random_uuid();
create unique index if not exists profiles_unsub_token on public.profiles(unsub_token);

create table if not exists public.campaigns (
  id bigint generated always as identity primary key,
  subject text not null,
  body text not null,
  coupon_mode text not null default 'none',
  coupon_info text,
  recipients uuid[] not null default '{}',
  sent int not null default 0,
  failed int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.campaigns enable row level security;
drop policy if exists "admin reads campaigns" on public.campaigns;
create policy "admin reads campaigns" on public.campaigns for select using (public.is_admin());
revoke all on public.campaigns from anon;
grant select on public.campaigns to authenticated;

-- הסרה בלחיצה מהמייל (בלי להתחבר): מקבלת רק את הקוד הסודי של המשתמשת
create or replace function public.unsubscribe(p_token uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update profiles set marketing_at = null where unsub_token = p_token;
  return found;
end $$;
revoke all on function public.unsubscribe(uuid) from public;
grant execute on function public.unsubscribe(uuid) to anon, authenticated;
