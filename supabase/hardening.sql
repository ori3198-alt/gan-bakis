-- הקשחה: פונקציות פנימיות לא נגישות מבחוץ, והגבלת הצפה של רישום כניסות
revoke execute on function public.log_consent() from anon, authenticated, public;
revoke execute on function public.notify_signup() from anon, authenticated, public;
revoke execute on function public.notify_auth_start() from anon, authenticated, public;
revoke execute on function public.server_time_consents() from anon, authenticated, public;
do $$ begin
  if exists (select 1 from pg_proc where proname='rls_auto_enable' and pronamespace='public'::regnamespace) then
    execute 'revoke execute on function public.rls_auto_enable() from anon, authenticated, public';
  end if;
end $$;
-- מי שמנסה להציף את רישום הכניסות: מעל 60 כניסות בדקה פשוט לא נרשמות
create or replace function public.visit_flood() returns boolean language sql stable security definer set search_path = public as
$$ select count(*) > 60 from public.visit_log where at > now() - interval '1 minute' $$;
revoke execute on function public.visit_flood() from anon, authenticated, public;

CREATE OR REPLACE FUNCTION public.notify_visit(p_page text DEFAULT ''::text, p_dev text DEFAULT ''::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r public.owner_notify;
begin
  if public.visit_flood() then return; end if;
  insert into public.visit_log(page, device) values (left(coalesce(nullif(p_page,''),'דף הבית'),40), left(coalesce(p_dev,''),20));
  update public.owner_notify set visits_pending = visits_pending + 1 where id = 1 returning * into r;
  if r.last_visit is null or r.last_visit < now() - interval '1 minute' then
    update public.owner_notify set last_visit = now(), visits_pending = 0 where id = 1;
    perform public.owner_push('👀 ' || case when r.visits_pending > 1 then r.visits_pending || ' כניסות חדשות לאתר' else 'מישהו נכנס לאתר' end,
      'עמוד: ' || left(coalesce(nullif(p_page,''),'דף הבית'),40) || case when coalesce(p_dev,'') <> '' then ' · ' || left(p_dev,20) else '' end, 'eyes');
  end if;
end $function$
;
