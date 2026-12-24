-- Snapshot of the schema that already existed on the live project before the ERP work.
-- Kept so a fresh database (or the local test database) can be built from this folder.
-- Do NOT run it on the live project: these objects are already there.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  full_name text not null default '',
  role text not null default 'employee' check (role in ('owner','co_owner','manager','designer','video_editor','sales','accountant','employee')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint profiles_username_normalized_chk check (username = lower(trim(username)) and char_length(username) between 3 and 64)
);
create table public.user_permissions (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  module text not null,
  can_view boolean not null default false,
  can_create boolean not null default false,
  can_edit boolean not null default false,
  can_delete boolean not null default false,
  unique (user_id, module)
);
create table public.clients (
  id uuid primary key default gen_random_uuid(), name text not null, service text, phone text,
  monthly_fee numeric default 0, contract_start date, status text default 'محتمل', notes text,
  created_by uuid references auth.users(id), created_at timestamptz default now()
);
create table public.projects (
  id uuid primary key default gen_random_uuid(), name text not null,
  client_id uuid references public.clients(id) on delete set null,
  owner_id uuid references public.profiles(id), due_date date,
  progress integer default 0 check (progress between 0 and 100),
  status text default 'جديد', created_at timestamptz default now()
);
create table public.tasks (
  id uuid primary key default gen_random_uuid(), title text not null,
  client_id uuid references public.clients(id) on delete set null,
  assignee_id uuid references public.profiles(id), due_date date,
  priority text default 'متوسطة', status text default 'جديدة',
  created_by uuid references auth.users(id), created_at timestamptz default now()
);
create table public.finances (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('إيراد','مصروف')), title text not null,
  amount numeric not null check (amount >= 0), transaction_date date default current_date,
  client_id uuid references public.clients(id) on delete set null,
  status text default 'مستحق', created_by uuid references auth.users(id), created_at timestamptz default now()
);
create table public.content_items (
  id uuid primary key default gen_random_uuid(), title text not null,
  client_id uuid references public.clients(id) on delete set null, kind text, publish_date date,
  owner_id uuid references public.profiles(id), status text default 'فكرة', created_at timestamptz default now()
);
create table public.sales_leads (
  id uuid primary key default gen_random_uuid(), name text not null, source text, service text,
  deal_value numeric default 0, owner_id uuid references public.profiles(id),
  status text default 'جديد', created_at timestamptz default now()
);

create function public.current_user_is_owner() returns boolean
language sql stable security definer set search_path to 'public' as $$
  select exists(select 1 from public.profiles where id = auth.uid() and role = 'owner' and is_active = true);
$$;
create function public.can_access_module(p_module text, p_action text default 'view') returns boolean
language sql stable security definer set search_path to 'public' as $$
  select public.current_user_is_owner() or exists(
    select 1 from public.user_permissions up join public.profiles p on p.id = up.user_id
    where up.user_id = auth.uid() and p.is_active = true and up.module = p_module
      and case p_action when 'create' then up.can_create when 'edit' then up.can_edit
                        when 'delete' then up.can_delete else up.can_view end);
$$;
revoke all on function public.current_user_is_owner(), public.can_access_module(text, text) from public, anon;
grant execute on function public.current_user_is_owner(), public.can_access_module(text, text) to authenticated, service_role;

alter table public.profiles enable row level security;
alter table public.user_permissions enable row level security;
create policy "owner manages profiles" on public.profiles for all to authenticated using (current_user_is_owner()) with check (current_user_is_owner());
create policy "profile self or owner read" on public.profiles for select to authenticated using (id = auth.uid() or current_user_is_owner());
create policy "team profiles view" on public.profiles for select to authenticated using (id = auth.uid() or current_user_is_owner() or can_access_module('team','view'));
create policy "owner manages permissions" on public.user_permissions for all to authenticated using (current_user_is_owner()) with check (current_user_is_owner());
create policy "permissions self or owner read" on public.user_permissions for select to authenticated using (user_id = auth.uid() or current_user_is_owner());
do $$ declare r record; begin
  for r in select * from (values ('clients','clients','clients'),('projects','projects','projects'),('tasks','tasks','tasks'),
    ('finances','finance','finance'),('content_items','content','content'),('sales_leads','sales','sales')) v(t, m, p) loop
    execute format('alter table public.%I enable row level security', r.t);
    execute format('create policy %I on public.%I for select to authenticated using (can_access_module(%L,''view''))', r.p||' view', r.t, r.m);
    execute format('create policy %I on public.%I for insert to authenticated with check (can_access_module(%L,''create''))', r.p||' insert', r.t, r.m);
    execute format('create policy %I on public.%I for update to authenticated using (can_access_module(%L,''edit'')) with check (can_access_module(%L,''edit''))', r.p||' update', r.t, r.m, r.m);
    execute format('create policy %I on public.%I for delete to authenticated using (can_access_module(%L,''delete''))', r.p||' delete', r.t, r.m);
  end loop;
end $$;
