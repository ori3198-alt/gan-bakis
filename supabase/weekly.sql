-- מייל שבועי אוטומטי: יומן שליחה (כל נמענת פעם אחת בשבוע) ותזמון
create table if not exists public.weekly_tip_log(week int not null, profile_id uuid not null references public.profiles(id) on delete cascade, sent_at timestamptz not null default now(), primary key(week, profile_id));
alter table public.weekly_tip_log enable row level security; -- רק השרת ניגש

create or replace function public.owner_push_service(p_title text, p_msg text, p_tags text default 'email')
returns void language sql security definer set search_path=public as $$ select public.owner_push(p_title,p_msg,p_tags) $$;
revoke all on function public.owner_push_service(text,text,text) from public, anon, authenticated;
grant execute on function public.owner_push_service(text,text,text) to service_role;

create extension if not exists pg_cron;

-- התזמון (רץ ב-Supabase): ראשון, שני ושלישי ב-05:00 UTC (7:00 או 8:00 בבוקר בישראל).
-- ראשון שולח לכולן; שני ושלישי משלימים למי שלא קיבלה בגלל מגבלת 100 מיילים ליום.
-- select cron.schedule('weekly-tip-email','0 5 * * 0,1,2', $$select net.http_post(url:='https://yizwleizntgjhbuuhuyl.supabase.co/functions/v1/weekly-tip', body:='{}'::jsonb, headers:=jsonb_build_object('Content-Type','application/json','x-cron-key','<CRON_KEY>'), timeout_milliseconds:=30000)$$);
