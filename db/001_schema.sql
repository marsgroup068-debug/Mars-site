-- People and access
create table users (
  id int generated always as identity primary key,
  name text not null,
  username text not null unique check (username ~ '^[a-z0-9._-]{3,30}$'),
  password_hash text,
  role text not null default 'staff' check (role in ('owner','staff')),
  title text not null default '',
  phone text not null default '',
  perms text[] not null default '{}',
  base_salary numeric(14,2) not null default 0 check (base_salary >= 0),
  color int not null default 0,
  joined_on date,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
-- Only hashes of session and invite tokens are kept, so a copy of the database lets nobody in.
create table sessions (
  token_hash text primary key,
  user_id int not null references users on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index on sessions (user_id);
create table invites (
  token_hash text primary key,
  user_id int not null references users on delete cascade,
  expires_at timestamptz not null
);
create table login_fails (who text not null, at timestamptz not null default now());
create index on login_fails (who, at);

-- What we sell, and to whom
create table services (
  id int generated always as identity primary key,
  name text not null,
  unit text not null default '',
  price numeric(14,2) not null default 0 check (price >= 0),
  makes text not null default 'task' check (makes in ('reel','post','carousel','story','shoot','task')),
  active boolean not null default true
);
create table clients (
  id int generated always as identity primary key,
  name text not null,
  contact text not null default '',
  industry text not null default '',
  phone text not null default '',
  status text not null default 'active' check (status in ('active','paused','ended')),
  starts_on date,
  ends_on date,
  billing_day int not null default 1 check (billing_day between 1 and 28),
  monthly_fee numeric(14,2) not null default 0 check (monthly_fee >= 0),
  manager_id int references users,
  about text not null default '',
  links jsonb not null default '[]',
  share_token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  created_at timestamptz not null default now()
);
-- The monthly contract: how many of each service, and who does it
create table contract_items (
  id int generated always as identity primary key,
  client_id int not null references clients on delete cascade,
  service_id int not null references services,
  qty int not null default 1 check (qty between 1 and 100),
  writer_id int references users,
  maker_id int references users,
  notes text not null default '',
  unique (client_id, service_id)
);

-- Work
create table shoots (
  id int generated always as identity primary key,
  client_id int not null references clients,
  contract_id int references contract_items on delete set null,
  month date,
  title text not null,
  on_date date,
  at_time time,
  location text not null default '',
  notes text not null default '',
  crew int[] not null default '{}',
  status text not null default 'planned' check (status in ('planned','done','cancelled')),
  created_at timestamptz not null default now()
);
create index on shoots (on_date);
create table content (
  id int generated always as identity primary key,
  client_id int not null references clients,
  contract_id int references contract_items on delete set null,
  shoot_id int references shoots on delete set null,
  month date not null,
  title text not null,
  format text not null check (format in ('reel','post','carousel','story')),
  platforms text[] not null default '{}',
  stage text not null default 'idea' check (stage in ('idea','script','shoot','make','review','client','ready','published')),
  publish_on date,
  publish_at time,
  writer_id int references users,
  maker_id int references users,
  idea text not null default '',
  script text not null default '',
  caption text not null default '',
  file_url text not null default '',
  post_url text not null default '',
  client_note text not null default '',
  published_on date,
  stage_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index on content (client_id, month);
create index on content (publish_on);
create table tasks (
  id int generated always as identity primary key,
  title text not null,
  details text not null default '',
  client_id int references clients,
  contract_id int references contract_items on delete set null,
  month date,
  assignee_id int references users,
  created_by int references users,
  status text not null default 'todo' check (status in ('todo','doing','review','done')),
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  needs_review boolean not null default false,
  due_on date,
  checklist jsonb not null default '[]',
  link text not null default '',
  done_at timestamptz,
  created_at timestamptz not null default now()
);
create index on tasks (assignee_id, status);
create index on tasks (client_id);
create table comments (
  id int generated always as identity primary key,
  about text not null check (about in ('task','content','lead')),
  ref_id int not null,
  user_id int references users,
  author text not null,
  body text not null,
  created_at timestamptz not null default now()
);
create index on comments (about, ref_id);

-- Ads and sales
create table campaigns (
  id int generated always as identity primary key,
  client_id int not null references clients,
  name text not null,
  platform text not null,
  goal text not null default 'messages',
  budget numeric(14,2) not null default 0 check (budget >= 0),
  starts_on date not null,
  ends_on date,
  status text not null default 'active' check (status in ('active','paused','ended')),
  manager_id int references users,
  notes text not null default '',
  created_at timestamptz not null default now()
);
create table campaign_stats (
  id int generated always as identity primary key,
  campaign_id int not null references campaigns on delete cascade,
  on_date date not null,
  spend numeric(14,2) not null default 0 check (spend >= 0),
  results int not null default 0 check (results >= 0),
  reach int not null default 0 check (reach >= 0),
  unique (campaign_id, on_date)
);
create table leads (
  id int generated always as identity primary key,
  name text not null,
  business text not null default '',
  phone text not null default '',
  source text not null default '',
  wants text not null default '',
  value numeric(14,2) not null default 0 check (value >= 0),
  stage text not null default 'new' check (stage in ('new','talking','meeting','offer','won','lost')),
  owner_id int references users,
  next_on date,
  lost_reason text not null default '',
  client_id int references clients,
  stage_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Money. entries is the single book: every pound in or out is one row, and rows are cancelled, never deleted.
create table accounts (
  id int generated always as identity primary key,
  name text not null,
  opening numeric(14,2) not null default 0,
  active boolean not null default true
);
create table categories (
  id int generated always as identity primary key,
  name text not null,
  kind text not null check (kind in ('in','out')),
  -- profit: counts in profit. ads: clients' ad money passing through. owner: capital and drawings.
  counts_as text not null default 'profit' check (counts_as in ('profit','ads','owner')),
  code text unique,
  active boolean not null default true
);
create table recurring (
  id int generated always as identity primary key,
  name text not null,
  category_id int not null references categories,
  amount numeric(14,2) not null check (amount > 0),
  day int not null default 1 check (day between 1 and 28),
  active boolean not null default true
);
create table invoices (
  id int generated always as identity primary key,
  number text not null unique,
  token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  client_id int not null references clients,
  period date,
  issue_on date not null,
  due_on date not null,
  items jsonb not null,
  discount numeric(14,2) not null default 0 check (discount >= 0),
  tax_rate numeric(5,2) not null default 0 check (tax_rate between 0 and 100),
  total numeric(14,2) not null check (total > 0),
  notes text not null default '',
  void_at timestamptz,
  created_at timestamptz not null default now(),
  check (due_on >= issue_on)
);
create unique index invoices_one_per_month on invoices (client_id, period) where void_at is null and period is not null;
create table entries (
  id int generated always as identity primary key,
  kind text not null check (kind in ('in','out','transfer')),
  on_date date not null,
  amount numeric(14,2) not null check (amount > 0),
  account_id int not null references accounts,
  to_account_id int references accounts,
  category_id int references categories,
  client_id int references clients,
  user_id int references users,
  invoice_id int references invoices,
  recurring_id int references recurring,
  period date,
  note text not null default '',
  void_at timestamptz,
  void_reason text not null default '',
  created_by int references users,
  created_at timestamptz not null default now(),
  check ((kind = 'transfer') = (to_account_id is not null) and (kind = 'transfer') = (category_id is null)),
  check (to_account_id is distinct from account_id)
);
create index on entries (on_date);
create index on entries (invoice_id);
create unique index entries_recurring_once on entries (recurring_id, period) where void_at is null and recurring_id is not null;

-- Salaries
create table payslips (
  id int generated always as identity primary key,
  user_id int not null references users,
  month date not null,
  base numeric(14,2) not null,
  bonus numeric(14,2) not null,
  deduction numeric(14,2) not null,
  advance numeric(14,2) not null,
  net numeric(14,2) not null check (net >= 0),
  entry_id int references entries,
  paid_on date not null,
  unique (user_id, month)
);
create table salary_items (
  id int generated always as identity primary key,
  user_id int not null references users,
  month date not null,
  kind text not null check (kind in ('bonus','deduction')),
  amount numeric(14,2) not null check (amount > 0),
  reason text not null,
  created_at timestamptz not null default now()
);
create table advances (
  id int generated always as identity primary key,
  user_id int not null references users,
  amount numeric(14,2) not null check (amount > 0),
  on_date date not null,
  entry_id int not null unique references entries
);
create table leaves (
  id int generated always as identity primary key,
  user_id int not null references users,
  from_on date not null,
  to_on date not null,
  kind text not null check (kind in ('annual','casual','sick','unpaid')),
  reason text not null default '',
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  check (to_on >= from_on)
);

create table notices (
  id int generated always as identity primary key,
  user_id int not null references users on delete cascade,
  title text not null,
  href text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index on notices (user_id, read_at);
create table activity (
  id int generated always as identity primary key,
  user_id int references users,
  author text not null,
  what text not null,
  href text not null default '',
  money boolean not null default false,
  created_at timestamptz not null default now()
);
create index on activity (created_at desc);
create table company (
  id boolean primary key default true check (id),
  name text not null default 'Mars Business Solutions',
  phone text not null default '',
  address text not null default '',
  tax_no text not null default '',
  pay_to text not null default '',
  invoice_note text not null default '',
  due_days int not null default 7 check (due_days between 0 and 90)
);
