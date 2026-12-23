-- The AI runs the journey by itself unless the team asks to see everything first.
alter table settings add column team_review boolean not null default false, add column payment_info text not null default '';

create table packages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  price int not null check (price > 0),
  currency text not null default 'EGP' check (currency in ('EGP', 'SAR', 'AED', 'USD')),
  period text not null check (period in ('month', 'quarter')),
  posts_per_month int not null check (posts_per_month between 1 and 60),
  shoots_per_month int not null check (shoots_per_month between 0 and 12),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
-- What was bought is copied here, so later price changes don't rewrite old payments.
create table payments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  package_name text not null,
  amount int not null,
  currency text not null,
  period text not null,
  posts_per_month int not null,
  shoots_per_month int not null,
  phone text not null,
  reference text not null,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'rejected')),
  created_at timestamptz not null default now()
);
create unique index payments_one_pending on payments (project_id) where status = 'pending';

-- Things the account-manager AI hands to a person
create table team_requests (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  note text not null,
  done boolean not null default false,
  created_at timestamptz not null default now()
);
create index on team_requests (project_id) where not done;

alter table messages add column thread text not null default 'interview' check (thread in ('interview', 'support'));
alter table jobs drop constraint jobs_kind_check, add constraint jobs_kind_check check (kind in ('interview', 'support', 'strategy', 'content', 'rewrite'));
update strategies set data = data || '{"shoots": []}' where not data ? 'shoots';

alter table packages enable row level security;
alter table payments enable row level security;
alter table team_requests enable row level security;
