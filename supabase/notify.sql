-- התראות לטלפון של בעלת האתר (אפליקציית ntfy): הרשמה חדשה וכניסה לאתר
create extension if not exists pg_net with schema extensions;
create table if not exists public.owner_notify(id int primary key default 1, topic text not null, last_visit timestamptz, visits_pending int not null default 0);
alter table public.owner_notify enable row level security; -- אין גישה לאף משתמש, רק לפונקציות
insert into public.owner_notify(id,topic) values (1,'keshetbagan-391c58966dfa765f') on conflict (id) do update set topic=excluded.topic;

create or replace function public.owner_push(p_title text, p_msg text, p_tags text default 'tada')
returns void language plpgsql security definer set search_path=public,extensions as $$
declare t text;
begin
  select topic into t from public.owner_notify where id=1;
  if t is null then return; end if;
  perform net.http_post(url:='https://ntfy.sh/', body:=jsonb_build_object('topic',t,'title',p_title,'message',p_msg,'tags',jsonb_build_array(p_tags),'click','https://keshetbagan.online/admin.html'), headers:='{"Content-Type":"application/json"}'::jsonb);
end $$;
revoke all on function public.owner_push(text,text,text) from public, anon, authenticated;

-- הרשמה חדשה: כשמשתמשת מאשרת את התקנון בפעם הראשונה (בלי פרטים מזהים בהתראה)
create or replace function public.notify_signup() returns trigger language plpgsql security definer set search_path=public as $$
declare n int;
begin
  if new.terms_at is not null and (tg_op='INSERT' or old.terms_at is null) then
    select count(*) into n from public.profiles where terms_at is not null;
    perform public.owner_push('🎉 נרשמה משתמשת חדשה',
      'תפקיד: '||coalesce(case new.role when 'teacher' then 'גננת' when 'parent' then 'הורה' else new.role end,'לא צוין')||
      case when new.marketing_at is not null then ' · אישרה דיוור' else '' end||chr(10)||'סה״כ רשומות: '||n,'tada');
  end if;
  return new;
end $$;
drop trigger if exists profiles_notify_signup on public.profiles;
create trigger profiles_notify_signup after insert or update of terms_at on public.profiles for each row execute function public.notify_signup();

-- כניסה לאתר: נקרא מהדפדפן פעם אחת בביקור. לכל היותר התראה אחת בדקה, עם ספירה של מה שהצטבר
create or replace function public.notify_visit(p_page text default '') returns void language plpgsql security definer set search_path=public as $$
declare r public.owner_notify;
begin
  update public.owner_notify set visits_pending=visits_pending+1 where id=1 returning * into r;
  if r.last_visit is null or r.last_visit < now()-interval '1 minute' then
    update public.owner_notify set last_visit=now(), visits_pending=0 where id=1;
    perform public.owner_push('👀 '||case when r.visits_pending>1 then r.visits_pending||' כניסות חדשות לאתר' else 'מישהו נכנס לאתר' end,
      case when coalesce(p_page,'')<>'' then 'עמוד: '||left(p_page,40) else 'דף הבית' end,'eyes');
  end if;
end $$;
revoke all on function public.notify_visit(text) from public;
grant execute on function public.notify_visit(text) to anon, authenticated;
