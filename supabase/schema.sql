-- GardeClic tables for Supabase (isolated from nicehub-platform & adverdict).
-- Run once in Supabase SQL Editor. RLS is enabled with no anon policies so only
-- server-side SUPABASE_SERVICE_ROLE_KEY / sb_secret_ keys can read or write.

create table if not exists public.gardeclic_hits (
  id uuid primary key,
  site_id text not null,
  at bigint not null,
  ip text not null,
  host text not null default '',
  gclid text not null default '',
  href text not null default '',
  referrer text not null default '',
  ua text not null default ''
);

create index if not exists idx_gardeclic_hits_site_ip_at
  on public.gardeclic_hits (site_id, ip, at desc);

create index if not exists idx_gardeclic_hits_site_gclid
  on public.gardeclic_hits (site_id, gclid)
  where gclid <> '';

create table if not exists public.gardeclic_blocks (
  site_id text not null,
  ip text not null,
  customer_id text not null default '',
  campaign_ids jsonb not null default '[]'::jsonb,
  reasons jsonb not null default '[]'::jsonb,
  sites jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  synced boolean not null default false,
  primary key (site_id, ip, customer_id)
);

create table if not exists public.gardeclic_sites (
  id text primary key,
  host text not null default '',
  customer_id text not null default '',
  campaign_ids jsonb not null default '[]'::jsonb
);

create table if not exists public.gardeclic_page_views (
  id uuid primary key,
  day text not null,
  at bigint not null,
  path text not null default '/',
  lang text not null default '',
  referrer_host text not null default '',
  visitor_hash text not null
);

create index if not exists idx_gardeclic_pv_day
  on public.gardeclic_page_views (day, at desc);

alter table public.gardeclic_hits enable row level security;
alter table public.gardeclic_blocks enable row level security;
alter table public.gardeclic_sites enable row level security;
alter table public.gardeclic_page_views enable row level security;
