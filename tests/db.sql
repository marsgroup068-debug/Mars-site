-- Permission and money rules. Any failed assert aborts the run. Everything is rolled back.
\set ON_ERROR_STOP on
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002'),('00000000-0000-0000-0000-000000000003');
insert into profiles(id,username,full_name,role) values
 ('00000000-0000-0000-0000-000000000001','own1','المالك','owner'),('00000000-0000-0000-0000-000000000002','emp1','موظف ١','designer'),('00000000-0000-0000-0000-000000000003','acc1','محاسب','accountant');
create function pg_temp.act(n int) returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub','00000000-0000-0000-0000-00000000000'||n)::text, true) $$;
create function pg_temp.fails(q text) returns boolean language plpgsql as $$ begin execute q; return false; exception when others then raise notice 'blocked: %', sqlerrm; return true; end $$;
insert into user_permissions(user_id,module,can_view,can_create) values ('00000000-0000-0000-0000-000000000003','finance',true,true);
set local role authenticated;

select pg_temp.act(1);
insert into clients(id,name,status) values ('10000000-0000-0000-0000-000000000001','عميل','نشط'),('10000000-0000-0000-0000-000000000002','محتمل','محتمل');
insert into client_contracts(client_id,monthly_fee,start_date,due_day) values ('10000000-0000-0000-0000-000000000001',5000,'2026-01-10',5),('10000000-0000-0000-0000-000000000002',900,null,5);
insert into client_services(client_id,service_id,monthly_qty,assignee_id) select '10000000-0000-0000-0000-000000000001',id,case name when 'ريلز' then 8 when 'تصميم بوست' then 31 else 1 end,'00000000-0000-0000-0000-000000000002' from services where name in ('ريلز','تصميم بوست','خطة محتوى شهرية');
do $$ declare r record; v uuid; begin
  -- plan: right count, inside the month, idempotent, fills gaps only
  assert generate_month_plan('10000000-0000-0000-0000-000000000001','2027-02-14') = 40, 'plan count';
  assert generate_month_plan('10000000-0000-0000-0000-000000000001','2027-02-01') = 0, 'plan twice';
  select min(publish_date) a, max(publish_date) b into r from content_items;
  assert r.a >= '2027-02-01' and r.b = '2027-02-28', 'plan dates';
  perform generate_month_plan('10000000-0000-0000-0000-000000000001', cairo_today());
  assert not exists (select 1 from content_items where publish_date < cairo_today()), 'current month is never planned into the past';
  -- invoices: active clients only, once per month, right due date
  assert generate_invoices('2099-12-20') = 1, 'invoice count';
  assert generate_invoices('2099-12-01') = 0, 'invoice twice';
  assert generate_invoices('2025-12-01') = 0, 'before contract start';
  select * into r from invoices; assert r.amount = 5000 and r.due_date = '2099-12-05', 'invoice row';
  insert into finances(kind,title,amount,status,invoice_id) values ('إيراد','دفعة',3000,'مدفوع',r.id);
  assert pg_temp.fails(format('insert into finances(kind,title,amount,status,invoice_id) values (''إيراد'',''x'',2000.01,''مدفوع'',%L)', r.id)), 'overpay';
  assert (select remaining from invoice_balances) = 2000, 'remaining';
  assert (select client_id from finances) = r.client_id, 'payment client';
  assert pg_temp.fails('update invoices set amount = 2999'), 'below paid';
  assert pg_temp.fails('update invoices set status = ''ملغاة'''), 'cancel paid';
  -- payroll
  assert pg_temp.fails('select pay_salary(''00000000-0000-0000-0000-000000000002'',''2026-12-01'',''كاش'')'), 'no salary set';
  insert into employee_records(user_id,base_salary) values ('00000000-0000-0000-0000-000000000002',8000);
  insert into payroll_adjustments(user_id,month,kind,amount) values ('00000000-0000-0000-0000-000000000002','2026-12-01','سلفة',1000),('00000000-0000-0000-0000-000000000002','2026-12-01','مكافأة',500),('00000000-0000-0000-0000-000000000002','2026-12-01','خصم',200);
  assert (select sum(amount) from finances where category='مرتبات') = 1000, 'advance posted';
  v := pay_salary('00000000-0000-0000-0000-000000000002','2026-12-15','إنستاباي');
  assert (select net from payroll) = 7300, 'net';
  assert (select sum(amount) from finances where category='مرتبات') = 8300, 'salary cost = base + bonus - deduction';
  assert pg_temp.fails('select pay_salary(''00000000-0000-0000-0000-000000000002'',''2026-12-01'',''كاش'')'), 'pay twice';
  assert pg_temp.fails('delete from finances where payroll_id is not null'), 'delete salary row';
  assert pg_temp.fails('delete from payroll_adjustments'), 'adjust paid month';
  assert pg_temp.fails(format('insert into finances(kind,title,amount,payroll_id) values (''مصروف'',''x'',1,%L)', v)), 'forge payroll link';
  delete from payroll where id = v;
  assert (select sum(amount) from finances where category='مرتبات') = 1000, 'undo salary';
  delete from payroll_adjustments where kind = 'سلفة';
  assert not exists (select 1 from finances where category='مرتبات'), 'undo advance';
  assert pg_temp.fails('update profiles set is_active = false where username = ''own1'''), 'last owner';
  insert into sales_leads(id,name,phone) values ('20000000-0000-0000-0000-000000000001','ليد','010');
  assert convert_lead('20000000-0000-0000-0000-000000000001') = convert_lead('20000000-0000-0000-0000-000000000001'), 'convert once';
  assert (select count(*) from activity_log) > 5, 'log';
  insert into tasks(title,assignee_id) values ('بتاعته','00000000-0000-0000-0000-000000000002');
  insert into tasks(title) values ('مش بتاعته');
end $$;

select pg_temp.act(2);   -- employee with no module permissions
do $$ declare n int; begin
  assert (select count(*) from tasks where title = 'مش بتاعته') = 0, 'other task hidden';
  update tasks set status = 'مكتملة' where title = 'بتاعته';
  assert (select completed_at from tasks where title = 'بتاعته') is not null, 'done stamp';
  assert pg_temp.fails('update tasks set title = ''x'' where title = ''بتاعته'''), 'rename task';
  assert pg_temp.fails('update tasks set assignee_id = null where title = ''بتاعته'''), 'reassign task';
  insert into task_comments(task_id,body) select id,'تم' from tasks where title = 'بتاعته';
  assert (select count(*) from clients)+(select count(*) from finances)+(select count(*) from invoices)+(select count(*) from client_contracts)+(select count(*) from activity_log) = 0, 'money hidden';
  assert (select count(*) from client_directory()) = 3, 'names visible';
  assert (select count(*) from employee_records) = 1, 'own salary';
  assert pg_temp.fails('select generate_invoices(''2026-12-01'')'), 'gen invoices';
  assert pg_temp.fails('select pay_salary(''00000000-0000-0000-0000-000000000002'',''2026-12-01'',''كاش'')'), 'self pay';
  update employee_records set base_salary = 99999; get diagnostics n = row_count; assert n = 0, 'raise own salary';
  update profiles set role = 'owner' where username = 'emp1'; get diagnostics n = row_count; assert n = 0, 'self promote';
  assert pg_temp.fails('insert into user_permissions(user_id,module,can_view) values (auth.uid(),''finance'',true)'), 'self grant';
  assert (punch()).check_out is null and (punch()).check_out is not null, 'punch';
  insert into messages(channel,body) values ('general','اهلا'),('designer','x');
  assert (select sender_name from messages limit 1) = 'موظف ١', 'sender';
  assert pg_temp.fails('insert into messages(channel,body) values (''accountant'',''x'')'), 'other channel';
  insert into leave_requests(start_date,end_date) values ('2026-12-30','2026-12-31');
  assert pg_temp.fails('insert into leave_requests(start_date,end_date,status) values (''2026-12-30'',''2026-12-31'',''مقبولة'')'), 'self approve';
end $$;

select pg_temp.act(3);   -- accountant: finance view+create, no edit
do $$ declare n int; begin
  insert into finances(kind,title,amount,status,invoice_id) select 'إيراد','باقي',2000,'مدفوع',id from invoices;
  assert (select remaining from invoice_balances) = 0, 'accountant can take payment';
  delete from finances; get diagnostics n = row_count; assert n = 0, 'accountant cannot delete';
  assert (select count(*) from payroll) = 0 and (select count(*) from employee_records) = 0, 'payroll hidden';
end $$;
reset role;
update profiles set is_active = false where username = 'emp1';
set local role authenticated; select pg_temp.act(2);
do $$ begin assert (select count(*) from tasks)+(select count(*) from messages)+(select count(*) from team_directory())+(select count(*) from services) = 0, 'deactivated user sees nothing'; end $$;
reset role; set local role anon;
do $$ begin assert pg_temp.fails('select * from clients'), 'anon'; exception when insufficient_privilege then null; end $$;
rollback;
\echo ALL DB TESTS PASSED
