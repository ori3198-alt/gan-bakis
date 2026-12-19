-- תיעוד הסכמות שנשמר לתמיד, גם אחרי מחיקת חשבון
alter table public.consent_log drop constraint if exists consent_log_user_id_fkey;
alter table public.consent_log drop constraint if exists consent_log_kind_check;
alter table public.consent_log add constraint consent_log_kind_check check (kind in ('terms','marketing','account_deleted'));

-- מחיקת חשבון ע"י המשתמשת עצמה: נרשמת שורת תיעוד, ואז החשבון נמחק
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
declare uid uuid := auth.uid(); em text; h json;
begin
  if uid is null then raise exception 'not signed in'; end if;
  select email into em from auth.users where id = uid;
  begin h := current_setting('request.headers', true)::json; exception when others then h := null; end;
  insert into public.consent_log(user_id,email,kind,granted,doc_version,ip,user_agent)
  values (uid, em, 'account_deleted', false, 'בקשת מחיקה מהאזור האישי',
          coalesce(split_part(h->>'x-forwarded-for',',',1), null), h->>'user-agent');
  delete from auth.users where id = uid;
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- חשבון שנפתח בלי אישור תקנון נמחק אוטומטית אחרי שעתיים
create or replace function public.cleanup_unconsented() returns int
language plpgsql security definer set search_path = public, auth as $$
declare n int;
begin
  delete from auth.users u
   where u.created_at < now() - interval '2 hours'
     and not exists (select 1 from public.profiles p where p.id = u.id and p.terms_at is not null);
  get diagnostics n = row_count; return n;
end $$;
revoke all on function public.cleanup_unconsented() from public, anon, authenticated;
select cron.unschedule('cleanup-unconsented') where exists (select 1 from cron.job where jobname='cleanup-unconsented');
select cron.schedule('cleanup-unconsented', '17 * * * *', 'select public.cleanup_unconsented()');
