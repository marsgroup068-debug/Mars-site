-- Writing a full plan takes several steps, so a running job says which one it is on and that it is still alive.
alter table jobs add column beat_at timestamptz not null default now();
alter table jobs add column step text not null default '';
