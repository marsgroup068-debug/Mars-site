-- People on the team, each limited to the parts their jobs need. 'admin' stays the owner and sees everything.
alter table "user" drop constraint user_role_check;
alter table "user" add constraint user_role_check check (role in ('client', 'team', 'admin'));
alter table "user" add column jobs text[] not null default '{}' check (jobs <@ array['designer', 'writer', 'sales']);
