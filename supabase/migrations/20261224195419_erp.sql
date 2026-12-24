-- Mars ERP: services, client deliverables, content, ads, invoicing, ledger, payroll, HR, chat.
-- Additive only: nothing that already existed is dropped.

-- ───────────── helpers ─────────────
create function public.is_active_user() returns boolean
language sql stable security definer set search_path to 'public' as $$
  select exists(select 1 from profiles where id = auth.uid() and is_active);
$$;
create function public.cairo_today() returns date
language sql stable set search_path to 'public' as $$ select (now() at time zone 'Africa/Cairo')::date; $$;

-- ───────────── existing tables: new columns ─────────────
alter table public.profiles
  add column job_title text, add column responsibilities text;

comment on column public.clients.monthly_fee is 'Unused. Fees live in client_contracts, which only finance can read.';
comment on column public.clients.contract_start is 'Unused. See client_contracts.start_date.';
comment on column public.clients.service is 'Unused. See client_services.';
alter table public.clients
  add column contact_name text, add column email text, add column industry text,
  add column account_manager_id uuid references public.profiles(id),
  add column links text, add column brief text,
  alter column created_by set default auth.uid(),
  add constraint clients_status_chk check (status in ('محتمل','نشط','متوقف','منتهي'));

create table public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  category text not null default 'أخرى',
  unit text not null default 'قطعة',
  -- which table the monthly deliverables of this service are counted in
  tracked_in text not null default 'tasks' check (tracked_in in ('content','tasks')),
  content_kind text,
  list_price numeric not null default 0 check (list_price >= 0),
  description text, is_active boolean not null default true,
  sort integer not null default 100, created_at timestamptz not null default now()
);

alter table public.projects add column description text,
  add constraint projects_status_chk check (status in ('جديد','جاري','متوقف','مكتمل'));
alter table public.tasks
  add column description text, add column link text,
  add column service_id uuid references public.services(id) on delete set null,
  add column project_id uuid references public.projects(id) on delete set null,
  add column completed_at timestamptz,
  alter column created_by set default auth.uid(),
  add constraint tasks_status_chk check (status in ('جديدة','جاري التنفيذ','مراجعة','تعديلات','مكتملة')),
  add constraint tasks_priority_chk check (priority in ('منخفضة','متوسطة','عالية','عاجلة'));
alter table public.content_items
  add column service_id uuid references public.services(id) on delete set null,
  add column platforms text[] not null default '{}', add column publish_time time,
  add column script text, add column caption text, add column link text, add column notes text,
  add constraint content_status_chk check (status in ('فكرة','كتابة','تصوير','تصميم/مونتاج','مراجعة','جاهز للنشر','تم النشر'));
alter table public.sales_leads
  add column phone text, add column next_follow_up date, add column notes text,
  add column client_id uuid references public.clients(id) on delete set null,
  add constraint leads_status_chk check (status in ('جديد','تم التواصل','عرض سعر','تفاوض','تم التعاقد','خسارة'));

-- ───────────── clients: what we owe each one ─────────────
create table public.client_services (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  service_id uuid not null references public.services(id),
  monthly_qty integer not null default 0 check (monthly_qty between 0 and 200),
  assignee_id uuid references public.profiles(id),
  scope text, is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (client_id, service_id)
);
create table public.client_contracts (
  client_id uuid primary key references public.clients(id) on delete cascade,
  monthly_fee numeric not null default 0 check (monthly_fee >= 0),
  start_date date, renewal_date date,
  due_day integer not null default 5 check (due_day between 1 and 28),
  notes text
);

-- ───────────── production & ads ─────────────
create table public.shoots (
  id uuid primary key default gen_random_uuid(),
  title text not null, client_id uuid references public.clients(id) on delete set null,
  shoot_date date not null, start_time time, location text,
  owner_id uuid references public.profiles(id),
  status text not null default 'مجدول' check (status in ('مجدول','تم','مؤجل','ملغي')),
  notes text, created_at timestamptz not null default now()
);
create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null, client_id uuid references public.clients(id) on delete set null,
  platform text not null default 'فيسبوك وإنستجرام', objective text,
  start_date date, end_date date,
  budget numeric not null default 0 check (budget >= 0), spend numeric not null default 0 check (spend >= 0),
  impressions bigint not null default 0 check (impressions >= 0), clicks bigint not null default 0 check (clicks >= 0),
  results bigint not null default 0 check (results >= 0), revenue numeric not null default 0 check (revenue >= 0),
  status text not null default 'تجهيز' check (status in ('تجهيز','شغالة','متوقفة','منتهية')),
  owner_id uuid references public.profiles(id), notes text,
  created_at timestamptz not null default now(),
  check (end_date is null or start_date is null or end_date >= start_date)
);
create table public.task_comments (
  id bigint generated always as identity primary key,
  task_id uuid not null references public.tasks(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

-- ───────────── money ─────────────
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity unique,
  client_id uuid not null references public.clients(id),
  period date check (period = date_trunc('month', period)::date),   -- set only on the monthly retainer invoice
  issue_date date not null default public.cairo_today(), due_date date,
  amount numeric not null check (amount > 0),
  description text not null, status text not null default 'سارية' check (status in ('سارية','ملغاة')),
  created_by uuid default auth.uid() references auth.users(id), created_at timestamptz not null default now()
);
create unique index invoices_one_per_month on public.invoices (client_id, period) where period is not null and status = 'سارية';

create table public.employee_records (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  base_salary numeric not null default 0 check (base_salary >= 0),
  hire_date date, phone text, notes text
);
create table public.payroll (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id),
  month date not null check (month = date_trunc('month', month)::date),
  base numeric not null, bonuses numeric not null, deductions numeric not null, advances numeric not null,
  net numeric not null check (net >= 0), paid_on date not null,
  created_by uuid default auth.uid() references auth.users(id), created_at timestamptz not null default now(),
  unique (user_id, month)
);
create table public.payroll_adjustments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id),
  month date not null check (month = date_trunc('month', month)::date),
  kind text not null check (kind in ('مكافأة','خصم','سلفة')),
  amount numeric not null check (amount > 0), reason text,
  created_by uuid default auth.uid() references auth.users(id), created_at timestamptz not null default now()
);

-- finances is the single cash ledger: invoice payments, salaries and advances all land here.
alter table public.finances
  add column category text not null default 'أخرى',
  add column payment_method text not null default 'كاش' check (payment_method in ('كاش','تحويل بنكي','إنستاباي','محفظة إلكترونية','بطاقة')),
  add column notes text,
  add column invoice_id uuid references public.invoices(id),
  add column payroll_id uuid references public.payroll(id) on delete cascade,
  add column adjustment_id uuid references public.payroll_adjustments(id) on delete cascade,
  alter column transaction_date set default public.cairo_today(),
  alter column transaction_date set not null, alter column status set not null,
  alter column created_by set default auth.uid(),
  add constraint finances_status_chk check (status in ('مدفوع','مستحق')),
  add constraint finances_invoice_chk check (invoice_id is null or (kind = 'إيراد' and status = 'مدفوع' and amount > 0));

-- ───────────── HR ─────────────
create table public.attendance (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  day date not null, check_in timestamptz not null default now(), check_out timestamptz,
  unique (user_id, day)
);
create table public.leave_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  kind text not null default 'اعتيادية' check (kind in ('اعتيادية','عارضة','مرضية','بدون مرتب')),
  start_date date not null, end_date date not null, reason text,
  status text not null default 'قيد المراجعة' check (status in ('قيد المراجعة','مقبولة','مرفوضة')),
  created_at timestamptz not null default now(), check (end_date >= start_date)
);

-- ───────────── chat (index.html already expected this table) ─────────────
create table public.messages (
  id bigint generated always as identity primary key,
  channel text not null check (channel in ('general','owner','co_owner','manager','designer','video_editor','sales','accountant','employee')),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  sender_name text not null default '',
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index messages_channel_idx on public.messages (channel, id desc);

create table public.activity_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(), user_id uuid, action text not null,
  table_name text not null, label text, old_row jsonb, new_row jsonb
);

create index on public.tasks (assignee_id, status);
create index on public.tasks (client_id, due_date);
create index on public.content_items (publish_date);
create index on public.content_items (client_id, publish_date);
create index on public.finances (transaction_date);
create index on public.finances (invoice_id);
create index on public.finances (client_id);
create index on public.finances (payroll_id);
create index on public.finances (adjustment_id);
create index on public.invoices (client_id);
create index on public.task_comments (task_id);
create index on public.payroll_adjustments (user_id, month);

-- What is left on every invoice. Runs with the caller's own permissions.
create view public.invoice_balances with (security_invoker = true) as
  select i.*, coalesce(p.paid, 0) as paid,
         case when i.status = 'ملغاة' then 0 else i.amount - coalesce(p.paid, 0) end as remaining
  from public.invoices i
  left join (select invoice_id, sum(amount) paid from public.finances where invoice_id is not null group by 1) p on p.invoice_id = i.id;

-- Settled ledger rows, rolled up. in_profit is false for money that is not Mars's own
-- income or cost: client ad budgets held in trust, owner withdrawals and capital.
create view public.ledger_summary with (security_invoker = true) as
  select date_trunc('month', transaction_date)::date as month, kind, category, payment_method, client_id,
         category not in ('ميزانية إعلانات عميل','مسحوبات المالك','رأس مال') as in_profit,
         sum(amount) as total
  from public.finances where status = 'مدفوع' group by 1, 2, 3, 4, 5;

-- ───────────── rules enforced by the database ─────────────
-- Someone without edit rights may move their own work forward, not reassign or rewrite it.
create function public.guard_own_work() returns trigger
language plpgsql security definer set search_path to 'public' as $$
declare
  v_module text := tg_argv[0];
  v_allowed text[] := string_to_array(tg_argv[1], ',');
begin
  if auth.uid() is not null and not can_access_module(v_module, 'edit')
     and (to_jsonb(new) - v_allowed) is distinct from (to_jsonb(old) - v_allowed) then
    raise exception 'مسموح لك بتحديث الحالة والتسليم فقط' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger tasks_guard before update on public.tasks for each row execute function public.guard_own_work('tasks', 'status,link');
create trigger content_guard before update on public.content_items for each row execute function public.guard_own_work('content', 'status,link,script,caption,notes');

create function public.stamp_task_done() returns trigger language plpgsql set search_path to 'public' as $$
begin
  if new.status = 'مكتملة' then new.completed_at := coalesce(new.completed_at, now()); else new.completed_at := null; end if;
  return new;
end $$;
-- named to run after tasks_guard, which must compare the row the user sent
create trigger tasks_stamp before insert or update on public.tasks for each row execute function public.stamp_task_done();

create function public.guard_finance() returns trigger
language plpgsql security definer set search_path to 'public' as $$
declare inv invoices; v_paid numeric;
begin
  if tg_op in ('UPDATE','DELETE') then
    if exists (select 1 from payroll where id = old.payroll_id) or exists (select 1 from payroll_adjustments where id = old.adjustment_id) then
      raise exception 'الحركة دي مرتبطة بالمرتبات. عدّلها من صفحة المرتبات';
    end if;
    if tg_op = 'DELETE' then return old; end if;
    if new.payroll_id is distinct from old.payroll_id or new.adjustment_id is distinct from old.adjustment_id then
      raise exception 'لا يمكن ربط الحركة بالمرتبات يدويًا';
    end if;
  elsif (new.payroll_id is not null or new.adjustment_id is not null) and current_setting('mars.payroll', true) is distinct from 'on' then
    raise exception 'لا يمكن ربط الحركة بالمرتبات يدويًا';
  end if;
  if new.invoice_id is not null then
    select * into inv from invoices where id = new.invoice_id for update;   -- serialises concurrent payments
    if inv.status <> 'سارية' then raise exception 'الفاتورة ملغاة'; end if;
    select coalesce(sum(amount), 0) into v_paid from finances where invoice_id = inv.id and id <> new.id;
    if v_paid + new.amount > inv.amount then
      raise exception 'المبلغ أكبر من المتبقي على الفاتورة (%)', inv.amount - v_paid;
    end if;
    new.client_id := inv.client_id;
  end if;
  return new;
end $$;
create trigger finances_guard before insert or update or delete on public.finances for each row execute function public.guard_finance();

create function public.guard_invoice() returns trigger
language plpgsql security definer set search_path to 'public' as $$
declare v_paid numeric;
begin
  select coalesce(sum(amount), 0) into v_paid from finances where invoice_id = new.id;
  if new.amount < v_paid then raise exception 'قيمة الفاتورة أقل من المدفوع عليها (%)', v_paid; end if;
  if new.status = 'ملغاة' and v_paid > 0 then raise exception 'الفاتورة عليها مدفوعات. احذف الدفعات الأول'; end if;
  if new.client_id <> old.client_id and v_paid > 0 then raise exception 'لا يمكن تغيير عميل فاتورة عليها مدفوعات'; end if;
  return new;
end $$;
create trigger invoices_guard before update on public.invoices for each row execute function public.guard_invoice();

create function public.guard_adjustment() returns trigger
language plpgsql security definer set search_path to 'public' as $$
declare r payroll_adjustments := coalesce(new, old);
begin
  perform 1 from employee_records where user_id = r.user_id for update;   -- same lock pay_salary() takes
  if exists (select 1 from payroll where user_id = r.user_id and month = r.month) then
    raise exception 'مرتب الشهر ده اتصرف. الغِ الصرف الأول';
  end if;
  return r;
end $$;
create trigger adjustments_guard before insert or delete on public.payroll_adjustments for each row execute function public.guard_adjustment();

-- Handing out an advance is cash leaving today; payroll later pays only the remainder.
create function public.post_advance() returns trigger
language plpgsql security definer set search_path to 'public' as $$
begin
  if new.kind = 'سلفة' then
    perform set_config('mars.payroll', 'on', true);
    insert into finances (kind, title, amount, status, category, adjustment_id)
    select 'مصروف', 'سلفة: ' || p.full_name, new.amount, 'مدفوع', 'مرتبات', new.id from profiles p where p.id = new.user_id;
    perform set_config('mars.payroll', 'off', true);
  end if;
  return new;
end $$;
create trigger adjustments_post after insert on public.payroll_adjustments for each row execute function public.post_advance();

create function public.guard_last_owner() returns trigger
language plpgsql security definer set search_path to 'public' as $$
begin
  if old.role = 'owner' and old.is_active and (tg_op = 'DELETE' or new.role <> 'owner' or not new.is_active)
     and not exists (select 1 from profiles where role = 'owner' and is_active and id <> old.id) then
    raise exception 'لازم يفضل مالك واحد مفعّل على الأقل';
  end if;
  return coalesce(new, old);
end $$;
create trigger profiles_last_owner before update or delete on public.profiles for each row execute function public.guard_last_owner();

create function public.stamp_message() returns trigger
language plpgsql security definer set search_path to 'public' as $$
begin
  new.user_id := auth.uid(); new.created_at := now();
  select coalesce(nullif(full_name, ''), username) into new.sender_name from profiles where id = auth.uid();
  return new;
end $$;
create trigger messages_stamp before insert on public.messages for each row execute function public.stamp_message();

create function public.log_activity() returns trigger
language plpgsql security definer set search_path to 'public' as $$
declare o jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end; n jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end; r jsonb := coalesce(n, o);
begin
  if tg_op = 'UPDATE' and o = n then return null; end if;
  insert into activity_log (user_id, action, table_name, label, old_row, new_row)
  values (auth.uid(), tg_op, tg_table_name,
          coalesce(r->>'title', r->>'full_name', r->>'name', r->>'description', r->>'module', r->>'kind'), o, n);
  return null;
end $$;
do $$ declare t text; begin
  foreach t in array array['clients','client_contracts','invoices','finances','payroll','payroll_adjustments','employee_records','profiles','user_permissions'] loop
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function public.log_activity()', t||'_log', t);
  end loop;
end $$;

-- ───────────── actions ─────────────
-- Names only, for dropdowns and labels; full rows stay behind module permissions.
create function public.team_directory() returns table (id uuid, full_name text, role text, job_title text, is_active boolean)
language sql stable security definer set search_path to 'public' as $$
  select p.id, coalesce(nullif(p.full_name, ''), p.username), p.role, p.job_title, p.is_active from profiles p where is_active_user() order by p.created_at;
$$;
create function public.client_directory() returns table (id uuid, name text, status text)
language sql stable security definer set search_path to 'public' as $$
  select c.id, c.name, c.status from clients c where is_active_user() order by c.name;
$$;

create function public.generate_invoices(p_month date) returns integer
language plpgsql security definer set search_path to 'public' as $$
declare m date := date_trunc('month', p_month)::date; n integer;
begin
  if not can_access_module('finance', 'create') then raise exception 'غير مسموح' using errcode = '42501'; end if;
  insert into invoices (client_id, period, due_date, amount, description)
  select c.id, m, greatest(m + (k.due_day - 1), cairo_today()), k.monthly_fee, 'اشتراك شهر ' || to_char(m, 'YYYY-MM')
  from clients c join client_contracts k on k.client_id = c.id
  where c.status = 'نشط' and k.monthly_fee > 0
    and (k.start_date is null or k.start_date < (m + interval '1 month')::date)
    -- filtered here as well as below: a conflict would burn an invoice number
    and not exists (select 1 from invoices i where i.client_id = c.id and i.period = m and i.status = 'سارية')
  on conflict (client_id, period) where period is not null and status = 'سارية' do nothing;
  get diagnostics n = row_count;
  return n;
end $$;

-- Creates whatever is still missing from the client's agreed monthly quantities, spread over the
-- month, or over what is left of it when the month has already started.
create function public.generate_month_plan(p_client uuid, p_month date) returns integer
language plpgsql security definer set search_path to 'public' as $$
declare m date := date_trunc('month', p_month)::date; v_from date; days integer; cs record; have integer; i integer; d date; total integer := 0;
begin
  if not (can_access_module('content', 'create') and can_access_module('tasks', 'create')) then
    raise exception 'غير مسموح' using errcode = '42501';
  end if;
  perform 1 from clients where id = p_client for update;   -- a double click must not create the plan twice
  v_from := case when date_trunc('month', cairo_today())::date = m then cairo_today() else m end;
  days := (m + interval '1 month')::date - v_from;
  for cs in select x.*, s.name, s.tracked_in, s.content_kind from client_services x join services s on s.id = x.service_id
            where x.client_id = p_client and x.is_active and x.monthly_qty > 0 order by s.sort loop
    if cs.tracked_in = 'content' then
      select count(*) into have from content_items where client_id = p_client and service_id = cs.service_id
        and publish_date >= m and publish_date < (m + interval '1 month')::date;
    else
      select count(*) into have from tasks where client_id = p_client and service_id = cs.service_id
        and due_date >= m and due_date < (m + interval '1 month')::date;
    end if;
    for i in have + 1 .. cs.monthly_qty loop
      d := v_from + (ceil((i - have) * days::numeric / (cs.monthly_qty - have))::integer - 1);
      if cs.tracked_in = 'content' then
        insert into content_items (title, client_id, kind, publish_date, owner_id, service_id)
        values (cs.name || ' ' || i, p_client, cs.content_kind, d, cs.assignee_id, cs.service_id);
      else
        insert into tasks (title, client_id, due_date, assignee_id, service_id, description)
        values (cs.name || case when cs.monthly_qty > 1 then ' ' || i else '' end, p_client, d, cs.assignee_id, cs.service_id, cs.scope);
      end if;
      total := total + 1;
    end loop;
  end loop;
  return total;
end $$;

create function public.pay_salary(p_user uuid, p_month date, p_method text, p_date date default null) returns uuid
language plpgsql security definer set search_path to 'public' as $$
declare m date := date_trunc('month', p_month)::date; v_base numeric; b numeric; d numeric; a numeric; v_net numeric; v_id uuid; v_day date := coalesce(p_date, cairo_today()); v_name text;
begin
  if not can_access_module('payroll', 'create') then raise exception 'غير مسموح' using errcode = '42501'; end if;
  select base_salary into v_base from employee_records where user_id = p_user for update;
  if v_base is null then raise exception 'حدد المرتب الأساسي الأول'; end if;
  if exists (select 1 from payroll where user_id = p_user and month = m) then raise exception 'مرتب الشهر ده اتصرف بالفعل'; end if;
  select coalesce(sum(amount) filter (where kind = 'مكافأة'), 0), coalesce(sum(amount) filter (where kind = 'خصم'), 0), coalesce(sum(amount) filter (where kind = 'سلفة'), 0)
    into b, d, a from payroll_adjustments where user_id = p_user and month = m;
  v_net := v_base + b - d - a;
  if v_net < 0 then raise exception 'الخصومات والسلف أكبر من المرتب'; end if;
  insert into payroll (user_id, month, base, bonuses, deductions, advances, net, paid_on)
  values (p_user, m, v_base, b, d, a, v_net, v_day) returning id into v_id;
  select full_name into v_name from profiles where id = p_user;
  perform set_config('mars.payroll', 'on', true);
  insert into finances (kind, title, amount, transaction_date, status, category, payment_method, payroll_id)
  values ('مصروف', 'مرتب ' || v_name || ' ' || to_char(m, 'YYYY-MM'), v_net, v_day, 'مدفوع', 'مرتبات', p_method, v_id);
  perform set_config('mars.payroll', 'off', true);
  return v_id;
end $$;

create function public.convert_lead(p_lead uuid) returns uuid
language plpgsql security definer set search_path to 'public' as $$
declare l sales_leads; v_id uuid;
begin
  if not (can_access_module('sales', 'edit') and can_access_module('clients', 'create')) then raise exception 'غير مسموح' using errcode = '42501'; end if;
  select * into l from sales_leads where id = p_lead for update;
  if l.id is null then raise exception 'العميل المحتمل غير موجود'; end if;
  if l.client_id is not null then return l.client_id; end if;
  insert into clients (name, phone, status, notes) values (l.name, l.phone, 'نشط', l.notes) returning id into v_id;
  update sales_leads set status = 'تم التعاقد', client_id = v_id where id = p_lead;
  return v_id;
end $$;

-- First press of the day checks in, later presses move the check-out time. The clock is the server's.
create function public.punch() returns public.attendance
language plpgsql security definer set search_path to 'public' as $$
declare r attendance;
begin
  if not is_active_user() then raise exception 'غير مسموح' using errcode = '42501'; end if;
  insert into attendance (user_id, day) values (auth.uid(), cairo_today())
  on conflict (user_id, day) do update set check_out = now() returning * into r;
  return r;
end $$;

-- ───────────── row level security ─────────────
create function public.can_use_channel(p_channel text) returns boolean
language sql stable security definer set search_path to 'public' as $$
  select exists(select 1 from profiles where id = auth.uid() and is_active
    and (p_channel = 'general' or role = p_channel or role in ('owner','co_owner','manager')));
$$;

do $$ declare r record; begin
  for r in select * from (values ('client_services','clients'),('client_contracts','finance'),('shoots','content'),('campaigns','ads'),
    ('invoices','finance'),('employee_records','payroll'),('payroll_adjustments','payroll')) v(t, m) loop
    execute format('alter table public.%I enable row level security', r.t);
    execute format('create policy "module view" on public.%I for select to authenticated using (can_access_module(%L,''view''))', r.t, r.m);
    execute format('create policy "module insert" on public.%I for insert to authenticated with check (can_access_module(%L,''create''))', r.t, r.m);
    execute format('create policy "module update" on public.%I for update to authenticated using (can_access_module(%L,''edit'')) with check (can_access_module(%L,''edit''))', r.t, r.m, r.m);
    execute format('create policy "module delete" on public.%I for delete to authenticated using (can_access_module(%L,''delete''))', r.t, r.m);
  end loop;
end $$;

alter table public.services enable row level security;
create policy "active users read" on public.services for select to authenticated using (is_active_user());
create policy "module insert" on public.services for insert to authenticated with check (can_access_module('services','create'));
create policy "module update" on public.services for update to authenticated using (can_access_module('services','edit')) with check (can_access_module('services','edit'));
create policy "module delete" on public.services for delete to authenticated using (can_access_module('services','delete'));

-- Everyone sees and moves the work that is assigned to them, whatever their module permissions.
create policy "own tasks view" on public.tasks for select to authenticated using (is_active_user() and assignee_id = auth.uid());
create policy "own tasks update" on public.tasks for update to authenticated using (is_active_user() and assignee_id = auth.uid()) with check (assignee_id = auth.uid());
create policy "own content view" on public.content_items for select to authenticated using (is_active_user() and owner_id = auth.uid());
create policy "own content update" on public.content_items for update to authenticated using (is_active_user() and owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "own shoots view" on public.shoots for select to authenticated using (is_active_user() and owner_id = auth.uid());
create policy "own campaigns view" on public.campaigns for select to authenticated using (is_active_user() and owner_id = auth.uid());
create policy "own responsibilities view" on public.client_services for select to authenticated using (is_active_user() and assignee_id = auth.uid());
create policy "own record view" on public.employee_records for select to authenticated using (is_active_user() and user_id = auth.uid());
create policy "own adjustments view" on public.payroll_adjustments for select to authenticated using (is_active_user() and user_id = auth.uid());

alter table public.payroll enable row level security;   -- rows are written only by pay_salary()
create policy "payroll view" on public.payroll for select to authenticated using (can_access_module('payroll','view') or (is_active_user() and user_id = auth.uid()));
create policy "payroll undo" on public.payroll for delete to authenticated using (can_access_module('payroll','delete'));

alter table public.task_comments enable row level security;
create policy "comments follow task" on public.task_comments for select to authenticated using (exists (select 1 from public.tasks t where t.id = task_id));
create policy "comment as self" on public.task_comments for insert to authenticated with check (user_id = auth.uid() and exists (select 1 from public.tasks t where t.id = task_id));
create policy "delete own comment" on public.task_comments for delete to authenticated using (user_id = auth.uid() or current_user_is_owner());

alter table public.attendance enable row level security;  -- rows are written only by punch()
create policy "attendance view" on public.attendance for select to authenticated using (can_access_module('team','view') or (is_active_user() and user_id = auth.uid()));

alter table public.leave_requests enable row level security;
create policy "leave view" on public.leave_requests for select to authenticated using (can_access_module('team','view') or (is_active_user() and user_id = auth.uid()));
create policy "leave request" on public.leave_requests for insert to authenticated with check (is_active_user() and user_id = auth.uid() and status = 'قيد المراجعة');
create policy "leave decide" on public.leave_requests for update to authenticated using (can_access_module('team','edit')) with check (can_access_module('team','edit'));
create policy "leave withdraw" on public.leave_requests for delete to authenticated using (is_active_user() and user_id = auth.uid() and status = 'قيد المراجعة');

alter table public.messages enable row level security;
create policy "channel read" on public.messages for select to authenticated using (can_use_channel(channel));
create policy "channel write" on public.messages for insert to authenticated with check (can_use_channel(channel) and user_id = auth.uid());

alter table public.activity_log enable row level security;
create policy "owner reads log" on public.activity_log for select to authenticated using (current_user_is_owner());

-- ───────────── grants ─────────────
-- The project does not auto-expose tables, so nothing (including the login function,
-- which runs as service_role) could read any of them until now.
grant select, insert, update, delete on
  public.profiles, public.user_permissions, public.clients, public.projects, public.tasks, public.finances, public.content_items, public.sales_leads,
  public.services, public.client_services, public.client_contracts, public.shoots, public.campaigns, public.invoices,
  public.employee_records, public.payroll_adjustments, public.task_comments, public.leave_requests
  to authenticated, service_role;
grant select, insert on public.messages to authenticated;
grant select, delete on public.payroll to authenticated;
grant select on public.attendance, public.activity_log, public.invoice_balances, public.ledger_summary to authenticated;
revoke all on all tables in schema public from anon;
revoke truncate, references, trigger on all tables in schema public from authenticated;

do $$ declare f record; begin
  for f in select p.oid::regprocedure sig, p.prorettype = 'trigger'::regtype is_trigger, p.proname from pg_proc p
           where p.pronamespace = 'public'::regnamespace and p.prorettype <> 'event_trigger'::regtype loop
    execute format('revoke all on function %s from public, anon', f.sig);
    if not f.is_trigger then execute format('grant execute on function %s to authenticated, service_role', f.sig);
    else execute format('revoke all on function %s from authenticated', f.sig); end if;
  end loop;
end $$;

do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.messages;
  end if;
end $$;

-- ───────────── the services Mars sells ─────────────
insert into public.services (name, category, unit, tracked_in, content_kind, sort) values
  ('إدارة صفحات السوشيال ميديا','سوشيال ميديا','شهر','tasks',null,10),
  ('خطة محتوى شهرية','استراتيجية','خطة','tasks',null,20),
  ('خطة تسويقية','استراتيجية','خطة','tasks',null,30),
  ('جدولة ونشر','سوشيال ميديا','شهر','tasks',null,40),
  ('تصميم بوست','تصميم','بوست','content','بوست',50),
  ('تصميم ستوري','تصميم','ستوري','content','ستوري',60),
  ('ريلز','فيديو','ريل','content','ريل',70),
  ('كتابة سكريبت','محتوى','سكريبت','tasks',null,80),
  ('جلسة تصوير','تصوير','جلسة','tasks',null,90),
  ('مونتاج فيديو','فيديو','فيديو','tasks',null,100),
  ('إدارة إعلانات ممولة (Performance)','إعلانات','شهر','tasks',null,110),
  ('تقرير أداء شهري','إعلانات','تقرير','tasks',null,120);
