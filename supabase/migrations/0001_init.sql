-- Application data model. This migration does not configure access policies.
-- Configure and review deployment-specific access and storage policies before use.
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create extension if not exists vector with schema extensions;

create table if not exists public.channels (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9][a-z0-9-]{0,31}$'),
  name text not null check (char_length(name) between 1 and 40),
  created_at timestamptz not null default now(),
  unique (user_id, slug)
);
create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  default_channel text not null default 'inbox',
  auto_tag_enabled boolean not null default true,
  preferred_chat_provider text not null default 'gemini' check (preferred_chat_provider in ('gemini', 'groq')),
  theme text not null default 'system' check (theme in ('light', 'dark', 'system')),
  updated_at timestamptz not null default now()
);
create table if not exists public.drops (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  channel_slug text not null default 'inbox',
  type text not null check (type in ('note', 'link', 'image', 'file')),
  title text,
  content text,
  summary text,
  url text,
  domain text,
  storage_path text,
  original_filename text,
  mime_type text,
  file_size bigint check (file_size >= 0),
  tags text[] not null default '{}',
  is_private boolean not null default false,
  is_pinned boolean not null default false,
  remind_at timestamptz,
  reminder_done_at timestamptz,
  embedding_status text not null default 'pending'
    check (embedding_status in ('pending', 'indexed', 'skipped_private', 'failed')),
  fts tsvector generated always as (
    setweight(to_tsvector('english', coalesce(title, '') || ' ' || coalesce(original_filename, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(summary, '') || ' ' || coalesce(domain, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(content, '') || ' ' || coalesce(url, '')), 'C')
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.drop_chunks (
  id uuid primary key default gen_random_uuid(),
  drop_id uuid not null references public.drops(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  chunk_index integer not null check (chunk_index >= 0),
  chunk_text text not null,
  embedding extensions.vector(768),
  fts tsvector generated always as (to_tsvector('english', chunk_text)) stored,
  created_at timestamptz not null default now(),
  unique (drop_id, chunk_index)
);
create index if not exists drops_user_created on public.drops(user_id, is_pinned desc, created_at desc);
create index if not exists drops_fts on public.drops using gin(fts);
create index if not exists chunks_fts on public.drop_chunks using gin(fts);
create index if not exists chunks_embedding on public.drop_chunks using hnsw (embedding extensions.vector_cosine_ops);

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
drop trigger if exists drops_updated_at on public.drops;
create trigger drops_updated_at before update on public.drops for each row execute function public.touch_updated_at();
drop trigger if exists settings_updated_at on public.user_settings;
create trigger settings_updated_at before update on public.user_settings for each row execute function public.touch_updated_at();

-- Rank each drop by its best matching chunk, then combine ranks using RRF.
create or replace function public.hybrid_search_drops(
  search_user uuid, query_text text, query_embedding extensions.vector(768) default null,
  result_limit integer default 6, channel_filter text default null, include_private boolean default false
) returns table(drop_id uuid, score double precision)
language sql stable set search_path = public, extensions as $$
  with eligible as (
    select d.* from public.drops d where d.user_id = search_user
      and (include_private or not d.is_private)
      and (channel_filter is null or d.channel_slug = channel_filter)
  ), keywords as (
    select d.id, row_number() over(order by ts_rank_cd(d.fts, websearch_to_tsquery('english', query_text)) desc, d.id) as rank
    from eligible d where d.fts @@ websearch_to_tsquery('english', query_text)
  ), distances as (
    select c.drop_id, min(c.embedding <=> query_embedding) as distance
    from public.drop_chunks c join eligible d on d.id = c.drop_id
    where query_embedding is not null and c.embedding is not null and not d.is_private
    group by c.drop_id
  ), vectors as (
    select drop_id, row_number() over(order by distance, drop_id) as rank from distances
  ), signals as (
    select id, 1.0 / (60 + rank) as value from keywords
    union all
    select drop_id, 1.0 / (60 + rank) from vectors
  )
  select id, sum(value)::double precision from signals group by id
  order by sum(value) desc, id limit greatest(1, least(result_limit, 100));
$$;

create or replace function public.get_user_storage_bytes(search_user uuid)
returns bigint language sql stable as $$
  select coalesce(sum(file_size), 0)::bigint from public.drops where user_id = search_user;
$$;
