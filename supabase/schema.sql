-- קשת בגן: מבנה הנתונים והרשאות (Row Level Security)
-- פרופיל לכל משתמש
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  name text check (char_length(name) <= 40),
  role text check (role in ('גננת','סייעת','הורה','אחר')),
  terms_at timestamptz not null,
  marketing_at timestamptz,            -- null = לא הסכימה לדיוור
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "own profile read" on public.profiles;
create policy "own profile read" on public.profiles for select using (auth.uid() = id);
drop policy if exists "own profile insert" on public.profiles;
create policy "own profile insert" on public.profiles for insert
  with check (auth.uid() = id and is_admin = false and (email is null or email = auth.jwt()->>'email'));
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce((select is_admin from profiles where id = auth.uid()), false) $$;

drop policy if exists "own profile update" on public.profiles;
create policy "own profile update" on public.profiles for update using (auth.uid() = id)
  with check (auth.uid() = id and is_admin = public.is_admin() and (email is null or email = auth.jwt()->>'email'));

drop policy if exists "admin reads all profiles" on public.profiles;
create policy "admin reads all profiles" on public.profiles for select using (public.is_admin());

-- קופונים: רק מנהלת רואה ועורכת. לקוחות בודקים קוד דרך פונקציה בשרת בלבד
create table if not exists public.coupons (
  code text primary key check (code ~ '^[A-Z0-9_-]{3,20}$'),
  kind text not null check (kind in ('percent','amount')),
  value numeric not null check (value > 0),
  min_total numeric not null default 0,
  max_uses int,                         -- null = ללא הגבלה
  uses int not null default 0,
  expires_at timestamptz,
  active boolean not null default true,
  note text,
  created_at timestamptz not null default now()
);
alter table public.coupons enable row level security;
drop policy if exists "admin manages coupons" on public.coupons;
create policy "admin manages coupons" on public.coupons for all using (public.is_admin()) with check (public.is_admin());

create or replace function public.check_coupon(p_code text, p_total numeric)
returns table(ok boolean, discount numeric, message text)
language plpgsql stable security definer set search_path = public as $$
declare c coupons;
begin
  select * into c from coupons where code = upper(trim(p_code));
  if not found or not c.active then return query select false, 0::numeric, 'הקוד לא קיים'; return; end if;
  if c.expires_at is not null and c.expires_at < now() then return query select false, 0::numeric, 'תוקף הקוד פג'; return; end if;
  if c.max_uses is not null and c.uses >= c.max_uses then return query select false, 0::numeric, 'הקוד כבר נוצל'; return; end if;
  if p_total < c.min_total then return query select false, 0::numeric, 'הסכום נמוך מהמינימום לקוד'; return; end if;
  return query select true,
    round(least(p_total, case when c.kind='percent' then p_total*least(c.value,100)/100 else c.value end), 2),
    'הקופון הופעל';
end $$;
revoke all on function public.check_coupon(text,numeric) from public;
grant execute on function public.check_coupon(text,numeric) to anon, authenticated;

-- הרשאות טבלה (מעל זה שומרות מדיניות RLS שכל אחת רואה רק את שלה)
revoke all on public.profiles, public.coupons from anon;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.coupons to authenticated;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- מנהלת יכולה לעדכן קופונים בלבד; פרופילים של אחרים רק לקריאה.
-- כדי להפוך חשבון למנהלת (מריצים פעם אחת, אחרי שנכנסת לאתר בפעם הראשונה):
-- update public.profiles set is_admin = true where email = 'YOUR-EMAIL';
