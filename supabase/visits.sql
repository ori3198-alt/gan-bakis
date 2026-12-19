-- יומן כניסות אנונימי + התראות שלא מפספסות כניסות
create table if not exists public.visit_log(id bigserial primary key, at timestamptz not null default now(), page text, device text);
alter table public.visit_log enable row level security;
drop policy if exists "admin reads visits" on public.visit_log;
create policy "admin reads visits" on public.visit_log for select using (public.is_admin());
create index if not exists visit_log_at on public.visit_log(at desc);

drop function if exists public.notify_visit(text);
create or replace function public.notify_visit(p_page text default '', p_dev text default '') returns void
language plpgsql security definer set search_path = public as $$
declare r public.owner_notify;
begin
  insert into public.visit_log(page, device) values (left(coalesce(nullif(p_page,''),'דף הבית'),40), left(coalesce(p_dev,''),20));
  update public.owner_notify set visits_pending = visits_pending + 1 where id = 1 returning * into r;
  if r.last_visit is null or r.last_visit < now() - interval '1 minute' then
    update public.owner_notify set last_visit = now(), visits_pending = 0 where id = 1;
    perform public.owner_push('👀 ' || case when r.visits_pending > 1 then r.visits_pending || ' כניסות חדשות לאתר' else 'מישהו נכנס לאתר' end,
      'עמוד: ' || left(coalesce(nullif(p_page,''),'דף הבית'),40) || case when coalesce(p_dev,'') <> '' then ' · ' || left(p_dev,20) else '' end, 'eyes');
  end if;
end $$;
revoke all on function public.notify_visit(text,text) from public;
grant execute on function public.notify_visit(text,text) to anon, authenticated;

-- כל 2 דקות: אם נשארו כניסות שעוד לא דווחו, שולחים עליהן התראה
create or replace function public.flush_visits() returns void
language plpgsql security definer set search_path = public as $$
declare r public.owner_notify;
begin
  select * into r from public.owner_notify where id = 1;
  if r.visits_pending > 0 and r.last_visit < now() - interval '1 minute' then
    update public.owner_notify set last_visit = now(), visits_pending = 0 where id = 1;
    perform public.owner_push('👀 ' || case when r.visits_pending > 1 then r.visits_pending || ' כניסות נוספות לאתר' else 'עוד כניסה לאתר' end, 'בדקות האחרונות', 'eyes');
  end if;
end $$;
revoke all on function public.flush_visits() from public, anon, authenticated;
select cron.unschedule('flush-visits') where exists (select 1 from cron.job where jobname='flush-visits');
select cron.schedule('flush-visits', '*/2 * * * *', 'select public.flush_visits()');
