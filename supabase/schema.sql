-- Schéma Supabase pour Kavet (prototype partagé multi-utilisateurs)
-- À copier-coller dans : Supabase Dashboard -> SQL Editor -> New Query -> Run

create table if not exists public.kavet_items (
  id text primary key,
  title text not null,
  category text not null,
  place_id text not null,
  description text not null,
  spot text default '',
  finder_name text default '',
  deposit_mode text not null default 'desk',
  status text not null default 'available',
  claimed_by text default '',
  claimed_at timestamptz,
  image_data text,
  created_at timestamptz not null default now()
);

create table if not exists public.kavet_messages (
  id text primary key,
  item_id text not null references public.kavet_items(id) on delete cascade,
  target text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_kavet_items_created_at on public.kavet_items (created_at desc);
create index if not exists idx_kavet_messages_item_id on public.kavet_messages (item_id, created_at asc);

-- Active Row Level Security avec politiques ouvertes pour le prototype de démonstration.
-- (Pour la mise en production, restreignez UPDATE/DELETE aux comptes authentifiés ENT/lieu de dépôt.)
alter table public.kavet_items enable row level security;
alter table public.kavet_messages enable row level security;

drop policy if exists "Lecture publique des objets" on public.kavet_items;
create policy "Lecture publique des objets"
  on public.kavet_items for select
  using (true);

drop policy if exists "Publication publique d'objets" on public.kavet_items;
create policy "Publication publique d'objets"
  on public.kavet_items for insert
  with check (true);

drop policy if exists "Mise a jour publique du statut" on public.kavet_items;
create policy "Mise a jour publique du statut"
  on public.kavet_items for update
  using (true)
  with check (true);

drop policy if exists "Suppression publique apres validation" on public.kavet_items;
create policy "Suppression publique apres validation"
  on public.kavet_items for delete
  using (true);

drop policy if exists "Lecture publique des messages" on public.kavet_messages;
create policy "Lecture publique des messages"
  on public.kavet_messages for select
  using (true);

drop policy if exists "Envoi public de messages" on public.kavet_messages;
create policy "Envoi public de messages"
  on public.kavet_messages for insert
  with check (true);
