-- A reel's script in parts: circle, hook, scenes and call to action. item.hook stays the opening line in use.
alter table content_items add column reel jsonb;
-- What reels in the client's field do well now. Looked up again when it gets old.
alter table projects add column trends text not null default '', add column trends_at timestamptz;

create table script_versions (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references content_items(id) on delete cascade,
  hook text not null,
  reel jsonb,
  script text not null default '',
  created_at timestamptz not null default clock_timestamp()
);
create index on script_versions (item_id, created_at desc);
alter table script_versions enable row level security;
