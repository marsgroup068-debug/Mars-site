-- Filming is sold apart from the subscription, by the number of reels. The team edits these in the studio.
create table shoot_packs (
  id uuid primary key default gen_random_uuid(),
  reels int not null check (reels between 1 and 100),
  price int not null check (price > 0),
  currency text not null default 'EGP' check (currency in ('EGP', 'SAR', 'AED', 'USD')),
  active boolean not null default true
);
insert into shoot_packs (reels, price) values (5, 3000), (10, 5000), (15, 7000);
-- What was bought is copied here, so later price changes don't rewrite old bookings.
create table bookings (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  reels int not null,
  price int not null,
  currency text not null,
  reference text not null,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'rejected')),
  created_at timestamptz not null default now()
);
create index on bookings (project_id);
create unique index bookings_one_pending on bookings (project_id) where status = 'pending';
alter table shoot_packs enable row level security;
alter table bookings enable row level security;
-- A reel that a booking pays for
alter table content_items add column booked boolean not null default false;
