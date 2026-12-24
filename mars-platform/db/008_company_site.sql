-- The public company site: enquiries from visitors, work samples, and how to reach the company.
create table leads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  business text not null default '',
  need text not null default '',
  message text not null default '',
  status text not null default 'new' check (status in ('new', 'contacted', 'closed')),
  created_at timestamptz not null default now()
);
create index on leads (created_at desc);
create index on leads (phone, created_at);
-- Shown on the public site as soon as they are added
create table works (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  brand text not null default '',
  service text not null,
  url text not null default '',
  mime text not null,
  data bytea not null,
  created_at timestamptz not null default now()
);
create index on works (service, created_at desc);
alter table leads enable row level security;
alter table works enable row level security;
-- Phone, WhatsApp and social links. Empty ones are left off the site.
alter table settings add column contact jsonb not null default '{}';
