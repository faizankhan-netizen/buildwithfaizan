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
`;
