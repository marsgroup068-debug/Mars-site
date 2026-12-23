-- Accounts (column names are the ones better-auth expects)
create table "user" (
  id text primary key,
  name text not null,
  email text not null unique,
  "emailVerified" boolean not null default false,
  image text,
  role text not null default 'client' check (role in ('client', 'admin')),
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);
create table session (
  id text primary key,
  "expiresAt" timestamptz not null,
  token text not null unique,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now(),
  "ipAddress" text,
  "userAgent" text,
  "userId" text not null references "user"(id) on delete cascade
);
create index on session ("userId");
create table account (
  id text primary key,
  "accountId" text not null,
  "providerId" text not null,
  "userId" text not null references "user"(id) on delete cascade,
  "accessToken" text,
  "refreshToken" text,
  "idToken" text,
  "accessTokenExpiresAt" timestamptz,
  "refreshTokenExpiresAt" timestamptz,
  scope text,
  password text,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);
create index on account ("userId");
create table verification (
  id text primary key,
  identifier text not null,
  value text not null,
  "expiresAt" timestamptz not null,
  "createdAt" timestamptz not null default now(),
  "updatedAt" timestamptz not null default now()
);
create index on verification (identifier);

-- One project per client account
create table projects (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null unique references "user"(id) on delete cascade,
  status text not null default 'lead' check (status in ('lead', 'active', 'paused')),
  package_name text not null default '',
  posts_per_month int not null default 12 check (posts_per_month between 1 and 60),
  shoots_per_month int not null default 1 check (shoots_per_month between 0 and 12),
  starts_on date,
  brief jsonb not null default '{}',
  brief_completed_at timestamptz,
  created_at timestamptz not null default now()
);

create table messages (
  id bigint generated always as identity primary key,
  project_id uuid not null references projects(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);
create index on messages (project_id, id);

create table channels (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  platform text not null,
  url text not null,
  access text not null default 'none' check (access in ('none', 'granted', 'verified')),
  created_at timestamptz not null default now()
);
create index on channels (project_id);

create table strategies (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  version int not null,
  status text not null default 'draft' check (status in ('draft', 'client_review', 'changes_requested', 'approved')),
  data jsonb not null,
  client_note text not null default '',
  created_at timestamptz not null default now(),
  unique (project_id, version)
);

create table shoots (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  starts_at timestamptz not null,
  location text not null,
  notes text not null default '',
  status text not null default 'proposed' check (status in ('proposed', 'confirmed', 'change_requested', 'done')),
  client_note text not null default '',
  created_at timestamptz not null default now()
);
create index on shoots (project_id);

create table content_items (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  shoot_id uuid references shoots(id) on delete set null,
  month int not null check (month between 1 and 3),
  scheduled_on date not null,
  platform text not null,
  format text not null,
  pillar text not null,
  title text not null,
  hook text not null,
  script text not null,
  caption text not null,
  hashtags text[] not null default '{}',
  design_brief text not null,
  needs_shoot boolean not null default false,
  shot_list text[] not null default '{}',
  asset_url text not null default '',
  status text not null default 'draft' check (status in ('draft', 'client_review', 'changes_requested', 'approved', 'published')),
  client_note text not null default '',
  created_at timestamptz not null default now()
);
create index on content_items (project_id, month, scheduled_on);

-- Templates and editing resources supplied by the agency. project_id null = for every client.
create table resources (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  kind text not null check (kind in ('design', 'editing')),
  title text not null,
  url text not null,
  notes text not null default '',
  created_at timestamptz not null default now()
);

-- Agency-wide settings, always exactly one row
create table settings (
  id boolean primary key default true check (id),
  playbook text not null default '',
  meta_business_id text not null default ''
);
insert into settings default values;

-- AI work. The partial unique index stops the same work running (and being billed) twice.
create table jobs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  kind text not null check (kind in ('interview', 'strategy', 'content', 'rewrite')),
  lock_key text not null,
  params jsonb not null default '{}',
  status text not null default 'running' check (status in ('running', 'done', 'failed')),
  error text not null default '',
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create unique index jobs_one_running on jobs (project_id, lock_key) where status = 'running';
create index on jobs (project_id, created_at desc);

create table ai_usage (
  id bigint generated always as identity primary key,
  project_id uuid not null references projects(id) on delete cascade,
  kind text not null,
  model text not null,
  input_tokens int not null,
  output_tokens int not null,
  created_at timestamptz not null default now()
);
create index on ai_usage (project_id);

-- The app connects as the table owner, which bypasses RLS. Turning it on with no policies
-- closes the tables to Supabase's public API if the database is hosted there.
do $$
declare t text;
begin
  foreach t in array array['user','session','account','verification','projects','messages','channels',
    'strategies','shoots','content_items','resources','settings','jobs','ai_usage'] loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;
