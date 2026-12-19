-- קשת בגן: נקודות צבירה (קרדיטים)
-- על כל ₪1 ששולם: נקודה אחת. כל 100 נקודות = ₪5 הנחה (5% חזרה). מימוש עד 50% מהקנייה.
create table if not exists public.points_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  delta integer not null check (delta between -100000 and 100000),
  reason text not null default '' check (length(reason) <= 120),
  order_ref text check (length(order_ref) <= 80),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);
create index if not exists points_ledger_user on public.points_ledger(user_id, created_at desc);
-- מניעת צבירה כפולה על אותה הזמנה
create unique index if not exists points_ledger_order on public.points_ledger(user_id, order_ref, sign(delta)) where order_ref is not null;
alter table public.points_ledger enable row level security;
drop policy if exists "own points" on public.points_ledger;
create policy "own points" on public.points_ledger for select using (auth.uid() = user_id);
-- אין הרשאת כתיבה למשתמשים: נקודות נוספות רק מהשרת (אחרי תשלום) או ממנהלת
revoke insert, update, delete on public.points_ledger from anon, authenticated;

create or replace function public.my_points() returns integer
language sql stable security definer set search_path = public as $$
  select coalesce(sum(delta),0)::int from public.points_ledger where user_id = auth.uid();
$$;
revoke all on function public.my_points() from public;
grant execute on function public.my_points() to authenticated;

-- מנהלת מוסיפה או מורידה נקודות לפי מייל
create or replace function public.admin_add_points(p_email text, p_delta integer, p_reason text)
returns integer language plpgsql security definer set search_path = public as $$
declare uid uuid; bal int;
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and is_admin) then raise exception 'not allowed'; end if;
  if p_delta = 0 or abs(p_delta) > 100000 then raise exception 'bad amount'; end if;
  select id into uid from auth.users where lower(email) = lower(trim(p_email)) limit 1;
  if uid is null then raise exception 'no such user'; end if;
  select coalesce(sum(delta),0) into bal from public.points_ledger where user_id = uid;
  if bal + p_delta < 0 then raise exception 'not enough points'; end if;
  insert into public.points_ledger(user_id, delta, reason, created_by) values (uid, p_delta, left(coalesce(p_reason,''),120), auth.uid());
  return bal + p_delta;
end $$;
revoke all on function public.admin_add_points(text,integer,text) from public;
grant execute on function public.admin_add_points(text,integer,text) to authenticated;

-- רשימת יתרות למנהלת
create or replace function public.admin_points_list()
returns table(email text, name text, balance int, last_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and is_admin) then raise exception 'not allowed'; end if;
  return query select u.email::text, p.name, sum(l.delta)::int, max(l.created_at)
    from public.points_ledger l join auth.users u on u.id = l.user_id left join public.profiles p on p.id = l.user_id
    group by u.email, p.name order by max(l.created_at) desc limit 200;
end $$;
revoke all on function public.admin_points_list() from public;
grant execute on function public.admin_points_list() to authenticated;

-- הגלגל כבוי
update public.site_settings set value = jsonb_set(value, '{enabled}', 'false'::jsonb) where key = 'wheel';
