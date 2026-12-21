-- התראה כשמישהי מתחילה הרשמה (התחברה עם Google או קוד) עוד לפני שסיימה
create or replace function public.notify_auth_start() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  begin
    perform public.owner_push('🙋 מישהי התחילה הרשמה', 'היא התחברה, אבל עוד לא סיימה (תקנון ופרטים). כשתסיים תגיע התראה "נרשמה משתמשת חדשה".', 'wave');
  exception when others then null;
  end;
  return new;
end $$;
drop trigger if exists auth_users_notify_start on auth.users;
create trigger auth_users_notify_start after insert on auth.users for each row execute function public.notify_auth_start();
