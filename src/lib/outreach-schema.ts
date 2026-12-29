export const OUTREACH_SCHEMA_SQL = `
create table if not exists outreach_opens (
  id bigserial primary key,
  slug text not null,
  variant text not null default 'portfolio',
  visitor_hash text not null,
  city text,
  country text,
  device text,
  created_at timestamptz not null default now()
);

alter table outreach_opens add column if not exists channel text;
alter table outreach_opens add column if not exists destination text;

create index if not exists outreach_opens_slug_created_idx
  on outreach_opens (slug, created_at desc);

create index if not exists outreach_opens_slug_city_idx
  on outreach_opens (slug, city);

create table if not exists outreach_dedupe (
  slug text not null,
  visitor_hash text not null,
  last_open_at timestamptz not null default now(),
  primary key (slug, visitor_hash)
);

create table if not exists outreach_alert_windows (
  bucket text primary key,
  hits integer not null default 0,
  window_started_at timestamptz not null default now()
);

create table if not exists outreach_visits (
  id text primary key,
  open_id bigint,
  slug text not null,
  visitor_hash text not null,
  channel text,
  variant text,
  destination text,
  created_at timestamptz not null default now(),
  summarized_at timestamptz,
  sections text,
  clicks text,
  dwell_ms integer
);

create index if not exists outreach_visits_slug_created_idx
  on outreach_visits (slug, created_at desc);

create table if not exists outreach_registered (
  slug text primary key,
  company text,
  registered_at timestamptz not null default now()
);
`;
