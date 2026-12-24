-- Packages follow the stage a business is at, and count reels and designs apart. posts_per_month stays the total.
alter table projects add column level int not null default 1 check (level between 1 and 3), add column reels_per_month int,
  add column suggested_level int check (suggested_level between 1 and 3), add column colors text[] not null default '{}';
alter table packages add column level int not null default 1 check (level between 1 and 3), add column reels_per_month int;
alter table payments add column level int not null default 1 check (level between 1 and 3), add column reels_per_month int;
update projects set reels_per_month = ceil(posts_per_month / 2.0);
update packages set reels_per_month = ceil(posts_per_month / 2.0);
update payments set reels_per_month = ceil(posts_per_month / 2.0);
alter table projects alter column reels_per_month set default 6, alter column reels_per_month set not null, add check (reels_per_month between 0 and posts_per_month);
alter table packages alter column reels_per_month set not null, add check (reels_per_month between 0 and posts_per_month);
alter table payments alter column reels_per_month set not null, add check (reels_per_month between 0 and posts_per_month);

-- What is written on the design. The picture itself is drawn from this, the brand colors, logo and photos.
alter table content_items add column design jsonb;

create table media (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  kind text not null check (kind in ('logo', 'photo')),
  mime text not null check (mime in ('image/png', 'image/jpeg', 'image/webp')),
  data bytea not null check (length(data) <= 1000000),
  note text not null default '',
  created_at timestamptz not null default now()
);
create index on media (project_id, created_at);
create unique index media_one_logo on media (project_id) where kind = 'logo';
alter table media enable row level security;
