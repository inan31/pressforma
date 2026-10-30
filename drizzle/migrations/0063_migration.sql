create or replace function public.login_emails_for_phone(p_key text)
returns setof text language sql stable security definer set search_path = public as $$
  select p.email from public.profiles p
  where length(p_key) >= 7 and p.email <> '' and (
    right(regexp_replace(p.phone, '\D', '', 'g'), 10) = p_key
    or exists (select 1 from jsonb_array_elements_text(case when jsonb_typeof(p.phones)='array' then p.phones else '[]'::jsonb end) x
               where right(regexp_replace(x, '\D', '', 'g'), 10) = p_key))
  limit 5
$$;
revoke all on function public.login_emails_for_phone(text) from public, anon, authenticated;
grant execute on function public.login_emails_for_phone(text) to service_role;