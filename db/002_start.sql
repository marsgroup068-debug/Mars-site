insert into company default values;
insert into users (name, username, role, color) values ('مدير مارس', 'mars', 'owner', 0);
insert into users (name, username, perms, color) values ('كريم', 'karim', '{all_work}', 1), ('نرمين', 'nermin', '{all_work}', 2);
insert into services (name, unit, makes) values
  ('ريلز', 'ريل', 'reel'), ('تصميم بوستات', 'تصميم', 'post'), ('كاروسيل', 'كاروسيل', 'carousel'), ('ستوري', 'ستوري', 'story'),
  ('جلسات تصوير', 'جلسة', 'shoot'), ('خطة المحتوى الشهرية', 'خطة', 'task'), ('إدارة الإعلانات الممولة', 'شهر', 'task'),
  ('الرد على الرسائل والتعليقات', 'شهر', 'task'), ('تقرير الأداء الشهري', 'تقرير', 'task'), ('هوية بصرية', 'هوية', 'task'), ('استشارة تسويقية', 'جلسة', 'task');
insert into accounts (name) values ('الخزنة'), ('الحساب البنكي'), ('إنستاباي'), ('فودافون كاش');
insert into categories (name, kind, counts_as, code) values
  ('اشتراكات العملاء', 'in', 'profit', 'fees'), ('خدمات إضافية', 'in', 'profit', null), ('إيراد آخر', 'in', 'profit', null),
  ('ميزانية إعلانات من عميل', 'in', 'ads', 'ads_in'), ('رأس مال', 'in', 'owner', null),
  ('مرتبات', 'out', 'profit', 'salaries'), ('سلف موظفين', 'out', 'profit', 'advances'), ('إيجار', 'out', 'profit', null),
  ('كهرباء وإنترنت', 'out', 'profit', null), ('برامج واشتراكات', 'out', 'profit', null), ('تصوير ومعدات', 'out', 'profit', null),
  ('فريلانسرز', 'out', 'profit', null), ('مواصلات', 'out', 'profit', null), ('تسويق الشركة', 'out', 'profit', null), ('مصروف آخر', 'out', 'profit', null),
  ('شحن إعلانات لعميل', 'out', 'ads', 'ads_out'), ('مسحوبات المالك', 'out', 'owner', null);
