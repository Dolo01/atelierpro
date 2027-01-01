-- Neka Atelier · 0014 : fiche de mesures et photos (modèle, tissu) sur chaque commande
-- À exécuter une fois dans Supabase → SQL Editor. Peut être relancé sans risque.

-- 1) Nouvelles colonnes de la commande
alter table public.orders add column if not exists measure_fiche text;            -- nom de la fiche (ex. « Boubou »)
alter table public.orders add column if not exists photos jsonb not null default '[]'::jsonb; -- [{ "path": "...", "kind": "modele" | "tissu" }]
-- La table orders n'autorise la modification que colonne par colonne (0002) : on ajoute les deux nouvelles
grant update (measure_fiche, photos) on public.orders to authenticated;

-- 2) Espace de stockage privé des photos : <atelier>/<commande>/<fichier>.jpg
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('order-photos', 'order-photos', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Le client voit les photos de ses propres commandes
create or replace function public.can_see_order_photo(p_workshop text, p_order text) returns boolean
language sql stable security definer set search_path = '' as $$
  select
    p_workshop = (select public.my_readable_workshop_id())::text
    or (select public.is_superadmin())
    or exists (
      select 1 from public.orders o join public.clients c on c.id = o.client_id
      where o.id::text = p_order and o.workshop_id::text = p_workshop and c.user_id = (select auth.uid())
    )
$$;
revoke execute on function public.can_see_order_photo(text, text) from public, anon;
grant execute on function public.can_see_order_photo(text, text) to authenticated;

drop policy if exists order_photos_read on storage.objects;
drop policy if exists order_photos_upload on storage.objects;
drop policy if exists order_photos_delete on storage.objects;

create policy order_photos_read on storage.objects for select to authenticated using (
  bucket_id = 'order-photos'
  and public.can_see_order_photo((storage.foldername(name))[1], (storage.foldername(name))[2])
);
-- Ajout / suppression : les membres de l'atelier (les droits sur la commande elle-même restent ceux de la table orders)
create policy order_photos_upload on storage.objects for insert to authenticated with check (
  bucket_id = 'order-photos'
  and (storage.foldername(name))[1] = (select public.my_writable_workshop_id())::text
);
create policy order_photos_delete on storage.objects for delete to authenticated using (
  bucket_id = 'order-photos'
  and (storage.foldername(name))[1] = (select public.my_writable_workshop_id())::text
);

select 'fiche et photos des commandes installées' as resultat,
  (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'orders' and column_name in ('measure_fiche','photos')) as colonnes_ajoutees;
