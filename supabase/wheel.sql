-- גלגל ההפתעות: ההגרלה והקופון נוצרים בשרת בלבד
create table if not exists public.site_settings (key text primary key, value jsonb not null, updated_at timestamptz not null default now());
alter table public.site_settings enable row level security;
drop policy if exists "public reads wheel" on public.site_settings;
create policy "public reads wheel" on public.site_settings for select using (key = 'wheel');
drop policy if exists "admin manages settings" on public.site_settings;
create policy "admin manages settings" on public.site_settings for all using (public.is_admin()) with check (public.is_admin());
revoke all on public.site_settings from anon, authenticated;
grant select on public.site_settings to anon, authenticated;
grant insert, update on public.site_settings to authenticated;

insert into public.site_settings(key,value) values ('wheel', '{
 "enabled": false, "every_days": 30, "coupon_days": 14, "min_total": 0,
 "prizes": [
  {"label":"5% הנחה","kind":"percent","value":5,"weight":30},
  {"label":"₪5 הנחה","kind":"amount","value":5,"weight":22},
  {"label":"10% הנחה","kind":"percent","value":10,"weight":22},
  {"label":"₪10 הנחה","kind":"amount","value":10,"weight":12},
  {"label":"15% הנחה","kind":"percent","value":15,"weight":10},
  {"label":"20% הנחה","kind":"percent","value":20,"weight":4}
 ]}'::jsonb) on conflict (key) do nothing;

create table if not exists public.wheel_spins (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  email text, prize text not null, coupon_code text,
  created_at timestamptz not null default now()
);
alter table public.wheel_spins enable row level security;
drop policy if exists "own spins" on public.wheel_spins;
create policy "own spins" on public.wheel_spins for select using (auth.uid() = user_id);
drop policy if exists "admin spins" on public.wheel_spins;
create policy "admin spins" on public.wheel_spins for select using (public.is_admin());
revoke all on public.wheel_spins from anon, authenticated;
grant select on public.wheel_spins to authenticated;

create or replace function public.spin_wheel()
returns table(status text, idx int, prize text, code text, expires_at timestamptz, next_at timestamptz)
language plpgsql volatile security definer set search_path = public as $$
declare sel int := 0; cfg jsonb; p profiles; last timestamptz; tot numeric := 0; r numeric; acc numeric := 0; i int; n int; pr jsonb; c text; ex timestamptz;
begin
  if auth.uid() is null then return query select 'login'::text,null::int,null::text,null::text,null::timestamptz,null::timestamptz; return; end if;
  select value into cfg from site_settings where key='wheel';
  if cfg is null or not coalesce((cfg->>'enabled')::boolean,false) then return query select 'closed'::text,null::int,null::text,null::text,null::timestamptz,null::timestamptz; return; end if;
  select * into p from profiles where id = auth.uid();
  if not found or p.terms_at is null then return query select 'profile'::text,null::int,null::text,null::text,null::timestamptz,null::timestamptz; return; end if;
  if p.marketing_at is null then return query select 'marketing'::text,null::int,null::text,null::text,null::timestamptz,null::timestamptz; return; end if;
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
  select max(created_at) into last from wheel_spins where user_id = auth.uid();
  if last is not null and last > now() - make_interval(days => greatest(1,coalesce((cfg->>'every_days')::int,30))) then
    return query select 'wait'::text,null::int,null::text,null::text,null::timestamptz,last + make_interval(days => greatest(1,coalesce((cfg->>'every_days')::int,30))); return;
  end if;
  n := jsonb_array_length(cfg->'prizes');
  if n is null or n = 0 then return query select 'closed'::text,null::int,null::text,null::text,null::timestamptz,null::timestamptz; return; end if;
  for i in 0..n-1 loop tot := tot + greatest(0,coalesce((cfg->'prizes'->i->>'weight')::numeric,0)); end loop;
  r := random() * tot;
  for i in 0..n-1 loop
    acc := acc + greatest(0,coalesce((cfg->'prizes'->i->>'weight')::numeric,0));
    sel := i;
    if r < acc then exit; end if;
  end loop;
  pr := cfg->'prizes'->sel;
  ex := date_trunc('day', now() + make_interval(days => greatest(1,coalesce((cfg->>'coupon_days')::int,14)))) + interval '23 hours 59 minutes';
  if pr->>'kind' in ('percent','amount') then
    c := 'WIN' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,6));
    insert into coupons(code,kind,value,min_total,max_uses,expires_at,note)
    values (c, pr->>'kind', greatest(1,(pr->>'value')::numeric), coalesce((cfg->>'min_total')::numeric,0), 1, ex, 'גלגל: ' || coalesce(p.email,''));
  end if;
  insert into wheel_spins(user_id,email,prize,coupon_code) values (auth.uid(), p.email, pr->>'label', c);
  return query select 'ok'::text, sel, pr->>'label', c, case when c is null then null else ex end, null::timestamptz;
end $$;
revoke all on function public.spin_wheel() from public, anon;
grant execute on function public.spin_wheel() to authenticated;
