-- Neka Atelier · 0016 : tarifs lisibles par la page d'accueil (visiteurs non connectés)
-- Ne donne que les forfaits actifs et la durée de l'essai : rien d'autre des réglages (numéros de paiement, etc.).
create or replace function public.public_pricing() returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'trial_days', (select trial_days from public.platform_settings where id = 1),
    'plans', coalesce((
      select json_agg(json_build_object('name', name, 'price', price_monthly, 'max_staff', max_staff, 'max_clients', max_clients, 'perks', perks) order by sort_order)
      from public.plans where is_active
    ), '[]'::json)
  )
$$;
revoke execute on function public.public_pricing() from public;
grant execute on function public.public_pricing() to anon, authenticated;

select public.public_pricing() as tarifs_publics;
