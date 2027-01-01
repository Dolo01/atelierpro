-- Neka Atelier · 0015 : journal des erreurs de l'appli, suppression d'une prise de mesures, nom du bénéficiaire
-- Peut être relancé sans risque.

-- 1) Journal des erreurs (écrit automatiquement par l'appli, lu seulement par le superadmin)
create table if not exists public.app_errors (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  user_id uuid default auth.uid(),
  message text not null check (length(message) <= 500),
  detail text check (length(detail) <= 4000),
  page text check (length(page) <= 300),
  device text check (length(device) <= 300),
  version text check (length(version) <= 60)
);
create index if not exists app_errors_created_idx on public.app_errors (created_at desc);
alter table public.app_errors enable row level security;
revoke all on public.app_errors from anon, authenticated;
grant insert (message, detail, page, device, version) on public.app_errors to anon, authenticated;
grant select, delete on public.app_errors to authenticated;
grant usage on sequence public.app_errors_id_seq to anon, authenticated;

drop policy if exists err_ins on public.app_errors;
drop policy if exists err_read on public.app_errors;
drop policy if exists err_del on public.app_errors;
create policy err_ins on public.app_errors for insert to anon, authenticated
  with check (user_id is null or user_id = (select auth.uid()));
create policy err_read on public.app_errors for select to authenticated using ((select public.is_superadmin()));
create policy err_del on public.app_errors for delete to authenticated using ((select public.is_superadmin()));

-- Au-delà de 2 000 lignes, on efface les plus anciennes
create or replace function public.app_errors_trim() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.app_errors where id < (select id from public.app_errors order by id desc offset 2000 limit 1);
  return null;
end $$;
drop trigger if exists app_errors_trim on public.app_errors;
create trigger app_errors_trim after insert on public.app_errors for each statement execute function public.app_errors_trim();

-- 2) Supprimer une prise de mesures erronée : le patron, ou l'employé qui suit le client
grant delete on public.measurements to authenticated;
drop policy if exists ms_del on public.measurements;
create policy ms_del on public.measurements for delete to authenticated using (
  workshop_id = (select public.my_writable_workshop_id()) and public.can_manage_client(client_id)
);

-- 3) Nouveau nom sur les reçus d'abonnement, s'il n'a pas été personnalisé
update public.platform_settings set beneficiary_name = 'Neka Atelier' where beneficiary_name = 'AtelierPro';
alter table public.platform_settings alter column beneficiary_name set default 'Neka Atelier';

select 'journal des erreurs et suppression des mesures installés' as resultat,
  (select count(*) from pg_policies where tablename = 'app_errors') as regles_erreurs,
  (select count(*) from pg_policies where tablename = 'measurements' and policyname = 'ms_del') as regle_mesures;
