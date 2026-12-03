-- Schéma Supabase pour Retrouvé (prototype partagé multi-utilisateurs)
-- À copier-coller dans : Supabase Dashboard -> SQL Editor -> New Query -> Run

create table if not exists public.retrouve_items (
  id text primary key,
  title text not null,
  category text not null,
  place_id text not null,
  description text not null,
  spot text default '',
  finder_name text default '',
  deposit_mode text not null default 'desk',
  status text not null default 'pending',
  storage_note text default '',
  image_data text,
  created_at timestamptz not null default now()
);

create table if not exists public.retrouve_messages (
  id text primary key,
  item_id text not null references public.retrouve_items(id) on delete cascade,
  target text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_retrouve_items_created_at on public.retrouve_items (created_at desc);
create index if not exists idx_retrouve_messages_item_id on public.retrouve_messages (item_id, created_at asc);

-- Active Row Level Security avec politiques ouvertes pour le prototype de démonstration.
-- (Pour la mise en production commerciale, restreignez UPDATE/DELETE aux comptes authentifiés.)
alter table public.retrouve_items enable row level security;
alter table public.retrouve_messages enable row level security;

drop policy if exists "Lecture publique des objets" on public.retrouve_items;
create policy "Lecture publique des objets"
  on public.retrouve_items for select
  using (true);

drop policy if exists "Publication publique d'objets" on public.retrouve_items;
create policy "Publication publique d'objets"
  on public.retrouve_items for insert
  with check (true);

drop policy if exists "Mise a jour publique du statut" on public.retrouve_items;
create policy "Mise a jour publique du statut"
  on public.retrouve_items for update
  using (true)
  with check (true);

drop policy if exists "Lecture publique des messages" on public.retrouve_messages;
create policy "Lecture publique des messages"
  on public.retrouve_messages for select
  using (true);

drop policy if exists "Envoi public de messages" on public.retrouve_messages;
create policy "Envoi public de messages"
  on public.retrouve_messages for insert
  with check (true);
