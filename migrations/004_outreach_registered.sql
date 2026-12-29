create table if not exists outreach_registered (
  slug text primary key,
  company text,
  registered_at timestamptz not null default now()
);
