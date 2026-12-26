create table if not exists inquiries (
  id text primary key,
  created_at timestamptz not null default now(),
  name text not null,
  email text not null,
  company text not null,
  inquiry_type text not null,
  message text not null
);

create index if not exists inquiries_created_at_idx on inquiries (created_at desc);
