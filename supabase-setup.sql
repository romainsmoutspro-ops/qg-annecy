-- QG Annecy : à coller une seule fois dans Supabase > SQL Editor > New query > Run.
-- Crée la table partagée, active le temps réel et le bucket des photos.

-- 1. Table unique : une ligne par élément (personne, dépense, photo, punchline, idée, spot, son…)
create table if not exists public.qg_items (
  kind       text        not null,
  id         text        not null,
  data       jsonb       not null,
  sort       bigint      not null default 0,
  updated_at timestamptz not null default now(),
  primary key (kind, id)
);

-- Les suppressions doivent transmettre kind + id au temps réel.
alter table public.qg_items replica identity full;

-- 2. Accès : le site n'a pas de comptes, la clé publique lit et écrit.
--    Quiconque a l'URL du site peut donc modifier les données : ne la diffuse qu'à la bande.
-- Les projets Supabase récents ne donnent plus ces droits d'office sur une nouvelle table :
-- sans cette ligne, la clé publique reçoit « permission denied for table qg_items ».
grant select, insert, update, delete on table public.qg_items to anon;
alter table public.qg_items enable row level security;
drop policy if exists "qg lecture"     on public.qg_items;
drop policy if exists "qg ajout"       on public.qg_items;
drop policy if exists "qg modif"       on public.qg_items;
drop policy if exists "qg suppression" on public.qg_items;
create policy "qg lecture"     on public.qg_items for select to anon using (true);
create policy "qg ajout"       on public.qg_items for insert to anon with check (true);
create policy "qg modif"       on public.qg_items for update to anon using (true) with check (true);
create policy "qg suppression" on public.qg_items for delete to anon using (true);

-- 3. Temps réel : chaque modif arrive instantanément sur les autres téléphones.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'qg_items'
  ) then
    alter publication supabase_realtime add table public.qg_items;
  end if;
end $$;

-- 4. Photos et vidéos : bucket public, 50 Mo max par fichier (maximum de l'offre gratuite).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('qg-photos', 'qg-photos', true, 52428800, array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm'])
on conflict (id) do update set file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "qg photos lecture"     on storage.objects;
drop policy if exists "qg photos envoi"       on storage.objects;
drop policy if exists "qg photos suppression" on storage.objects;
create policy "qg photos lecture"     on storage.objects for select to anon using (bucket_id = 'qg-photos');
create policy "qg photos envoi"       on storage.objects for insert to anon with check (bucket_id = 'qg-photos');
create policy "qg photos suppression" on storage.objects for delete to anon using (bucket_id = 'qg-photos');
