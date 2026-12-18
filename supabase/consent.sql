-- תיעוד הסכמות (אסמכתא): כל אישור תקנון וכל שינוי בהסכמה לדיוור נרשם אוטומטית בשרת.
-- הרשומות לא ניתנות לעריכה או למחיקה מהאתר, גם לא על ידי המשתמשת.
create table if not exists public.consent_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete set null,
  email text,
  kind text not null check (kind in ('terms','marketing')),
  granted boolean not null,
  doc_version text,
  doc_url text,
  doc_sha256 text,
  ip text,
  user_agent text,
  created_at timestamptz not null default now()
);
alter table public.consent_log alter column user_id drop not null;
alter table public.consent_log enable row level security;
drop policy if exists "own consents read" on public.consent_log;
create policy "own consents read" on public.consent_log for select using (auth.uid() = user_id);
drop policy if exists "admin reads consents" on public.consent_log;
create policy "admin reads consents" on public.consent_log for select using (public.is_admin());
revoke all on public.consent_log from anon, authenticated;
grant select on public.consent_log to authenticated;

-- הגרסה הנוכחית של התקנון (עותק קבוע נשמר באתר בתיקייה legal)
create or replace function public.current_terms() returns table(version text, url text, sha256 text)
language sql immutable as $$
  select 'terms-v2+privacy-v2 (2026-12-18)'::text,
         'https://keshetbagan.online/legal/terms-v2.html | https://keshetbagan.online/legal/privacy-v2.html'::text,
         'terms:55e1177b8d71ca0349d1a81575119f6ce798c52d64099686e65f6021a6521859 privacy:74ea6537edb6f9bd56a32ecb3574348fe25055c403a7dde37faee8761b5b894f'::text
$$;

create or replace function public.log_consent() returns trigger
language plpgsql security definer set search_path = public as $$
declare h json := coalesce(nullif(current_setting('request.headers', true), '')::json, '{}'::json);
        ip text := trim(split_part(coalesce(h->>'x-forwarded-for', h->>'x-real-ip', ''), ',', 1));
        ua text := left(coalesce(h->>'user-agent', ''), 400);
        t record;
begin
  select * into t from public.current_terms();
  if new.terms_at is not null and (tg_op = 'INSERT' or old.terms_at is distinct from new.terms_at) then
    insert into consent_log(user_id,email,kind,granted,doc_version,doc_url,doc_sha256,ip,user_agent)
    values (new.id,new.email,'terms',true,t.version,t.url,t.sha256,nullif(ip,''),nullif(ua,''));
  end if;
  if (tg_op = 'INSERT') or ((old.marketing_at is null) <> (new.marketing_at is null)) then
    insert into consent_log(user_id,email,kind,granted,doc_version,ip,user_agent)
    values (new.id,new.email,'marketing',new.marketing_at is not null,t.version,nullif(ip,''),nullif(ua,''));
  end if;
  return new;
end $$;
drop trigger if exists profiles_consent_log on public.profiles;
create trigger profiles_consent_log after insert or update on public.profiles for each row execute function public.log_consent();

-- השעה שנרשמת נקבעת בשרת, לא בדפדפן
create or replace function public.server_time_consents() returns trigger language plpgsql as $$
begin
  if new.terms_at is not null and (tg_op='INSERT' or old.terms_at is distinct from new.terms_at) then new.terms_at := now(); end if;
  if new.marketing_at is not null and (tg_op='INSERT' or old.marketing_at is null) then new.marketing_at := now(); end if;
  if tg_op='UPDATE' and old.marketing_at is not null and new.marketing_at is not null then new.marketing_at := old.marketing_at; end if;
  return new;
end $$;
drop trigger if exists profiles_server_time on public.profiles;
create trigger profiles_server_time before insert or update on public.profiles for each row execute function public.server_time_consents();

-- רישום רטרואקטיבי למשתמשות שכבר קיימות (מסומן שאין להן IP)
insert into consent_log(user_id,email,kind,granted,doc_version,created_at)
select p.id,p.email,'terms',true,'terms-v1 (לפני תחילת התיעוד)',p.terms_at from profiles p
where p.terms_at is not null and not exists (select 1 from consent_log c where c.user_id=p.id and c.kind='terms');
insert into consent_log(user_id,email,kind,granted,doc_version,created_at)
select p.id,p.email,'marketing',true,'terms-v1 (לפני תחילת התיעוד)',p.marketing_at from profiles p
where p.marketing_at is not null and not exists (select 1 from consent_log c where c.user_id=p.id and c.kind='marketing');
