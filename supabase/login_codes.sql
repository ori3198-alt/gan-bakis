create table if not exists public.login_code_log(id bigserial primary key, email text not null, at timestamptz not null default now());
alter table public.login_code_log enable row level security;
create index if not exists login_code_log_at on public.login_code_log(at desc);
create or replace function public.login_code_allowed(p_email text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from login_code_log where email = p_email and at > now() - interval '55 seconds') then return false; end if;
  if (select count(*) from login_code_log where email = p_email and at > now() - interval '1 hour') >= 5 then return false; end if;
  if (select count(*) from login_code_log where at > now() - interval '1 hour') >= 60 then return false; end if;
  insert into login_code_log(email) values (p_email);
  delete from login_code_log where at < now() - interval '2 days';
  return true;
end $$;
revoke all on function public.login_code_allowed(text) from public, anon, authenticated;
grant execute on function public.login_code_allowed(text) to service_role;
create or replace function public.email_exists(p_email text) returns boolean language sql security definer set search_path=public,auth as $$ select exists(select 1 from auth.users where lower(email)=lower(p_email)) $$;
revoke all on function public.email_exists(text) from public, anon, authenticated;
grant execute on function public.email_exists(text) to service_role;
