-- Le email dei clienti vivono solo in auth.users,
-- che non è leggibile dal client. Questa funzione
-- le espone esclusivamente agli utenti azienda,
-- limitandole ai profili con ruolo "customer".

create or replace function public.get_company_customer_emails()
returns table (
  customer_id uuid,
  email text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    profiles.id as customer_id,
    users.email::text as email
  from public.profiles
  join auth.users as users
    on users.id = profiles.id
  where profiles.role::text = 'customer'
    and exists (
      select 1
      from public.profiles as me
      where me.id = (select auth.uid())
        and me.role::text = 'company'
    );
$$;

revoke all
  on function public.get_company_customer_emails()
  from public, anon;

grant execute
  on function public.get_company_customer_emails()
  to authenticated;
