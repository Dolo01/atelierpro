-- =====================================================================
-- AtelierPro — le superadmin est alerté de chaque inscription
--  - Nouvel atelier créé : « Nouvel atelier inscrit : Nom · Ville · téléphone »
--  - Client qui active son espace : « Nouveau client inscrit : Nom chez Atelier »
-- Chaque alerte est une notification in-app ET part en notification sur le téléphone
-- (même appli fermée) grâce au déclencheur notification_push déjà en place.
-- Peut être relancé sans risque.
-- =====================================================================

create or replace function public.tg_workshop_signup_notify() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform public.notify_admins(
    'Nouvel atelier inscrit : ' || new.name
      || coalesce(' · ' || nullif(new.city, ''), '')
      || coalesce(' · ' || nullif(new.phone, ''), ''),
    '/admin/ateliers/' || new.id);
  return new;
exception when others then
  return new; -- une alerte ne doit jamais empêcher une inscription
end $$;
revoke execute on function public.tg_workshop_signup_notify() from public, anon, authenticated;
drop trigger if exists workshop_signup_notify on public.workshops;
create trigger workshop_signup_notify after insert on public.workshops
  for each row execute function public.tg_workshop_signup_notify();

create or replace function public.tg_client_signup_notify() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.user_id is not null and old.user_id is null then
    perform public.notify_admins(
      'Nouveau client inscrit : ' || new.full_name || ' chez ' || (select name from public.workshops where id = new.workshop_id),
      '/admin/ateliers/' || new.workshop_id);
  end if;
  return new;
exception when others then
  return new;
end $$;
revoke execute on function public.tg_client_signup_notify() from public, anon, authenticated;
drop trigger if exists client_signup_notify on public.clients;
create trigger client_signup_notify after update of user_id on public.clients
  for each row execute function public.tg_client_signup_notify();
