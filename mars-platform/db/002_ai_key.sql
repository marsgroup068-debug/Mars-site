-- The agency's Claude API key, encrypted by the app. Empty = not set.
alter table settings add column ai_key text not null default '';
