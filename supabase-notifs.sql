-- QG Annecy : notifications. À coller une seule fois dans Supabase > SQL Editor > New query > Run.
-- Deux tables privées (la clé publique ne peut ni les lire ni les modifier directement)
-- et deux fonctions pour que chaque téléphone s'abonne ou se désabonne.
-- La fonction d'envoi (Netlify) y accède avec la clé secrète du projet.

-- 1. Un téléphone abonné = une ligne. sent_day / sent_count : plafond de 5 notifications par jour.
create table if not exists public.qg_push (
  endpoint   text        primary key,
  person     text        not null,
  sub        jsonb       not null,
  sent_day   date,
  sent_count int         not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Événements déjà notifiés : une photo ou une dépense ne part qu'une fois, même si on rappelle la fonction.
create table if not exists public.qg_push_sent (
  event text        primary key,
  at    timestamptz not null default now()
);

alter table public.qg_push      enable row level security;
alter table public.qg_push_sent enable row level security;
revoke all on table public.qg_push, public.qg_push_sent from anon, authenticated;
grant select, insert, update, delete on table public.qg_push, public.qg_push_sent to service_role;
-- La fonction d'envoi relit les publications (photos, dingueries, dépenses, infos du QG).
grant select on table public.qg_items to service_role;

-- 3. S'abonner (ou changer de prénom) depuis l'appli.
create or replace function public.qg_push_register(p_endpoint text, p_person text, p_sub jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_endpoint is null or p_endpoint !~ '^https://' or length(p_endpoint) > 1000 then
    raise exception 'abonnement invalide';
  end if;
  if p_person is null or length(trim(p_person)) = 0 or length(p_person) > 60 then
    raise exception 'prénom invalide';
  end if;
  if p_sub is null or length(p_sub::text) > 4000 then
    raise exception 'abonnement invalide';
  end if;
  insert into qg_push (endpoint, person, sub) values (p_endpoint, trim(p_person), p_sub)
  on conflict (endpoint) do update set person = excluded.person, sub = excluded.sub, updated_at = now();
end;
$$;

-- 4. Se désabonner (notifications coupées ou déconnexion).
create or replace function public.qg_push_unregister(p_endpoint text)
returns void
language sql
security definer
set search_path = public
as $$
  delete from qg_push where endpoint = p_endpoint;
$$;

revoke all on function public.qg_push_register(text, text, jsonb) from public;
revoke all on function public.qg_push_unregister(text) from public;
grant execute on function public.qg_push_register(text, text, jsonb) to anon, authenticated;
grant execute on function public.qg_push_unregister(text) to anon, authenticated;
