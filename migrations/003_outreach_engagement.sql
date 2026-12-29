alter table outreach_opens add column if not exists channel text;
alter table outreach_opens add column if not exists destination text;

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
