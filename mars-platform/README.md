# منصة مارس

العميل يعمل حساب، الذكاء الاصطناعي يسأله ويجهز الخطة والمحتوى، فريق مارس يراجع، والعميل يعتمد، وبعدها التصوير والتنفيذ.

## الرحلة

1. **العميل** يخلص جلسة الأسئلة ويعتمد ملف نشاطه.
2. **الفريق** يتفق معاه ويفعّل الاشتراك من الاستوديو، فالخطة تتكتب لوحدها.
3. الفريق يراجع الخطة ويبعتها. العميل يعتمد أو يطلب تعديل.
4. أول ما الخطة تتعتمد، محتوى الشهر الأول يتكتب، وبنفس المراجعة يوصل للعميل.
5. المحتوى المعتمد اللي محتاج تصوير يظهر في "محتاج منك"، والفريق يقترح ميعاد والعميل يأكده.
6. الفريق يضيف لينك التصميم أو الفيديو النهائي، ويعلّم القطعة إنها اتنشرت.

## التشغيل على جهازك

محتاج Node 22 و Postgres.

```bash
npm ci
cp .env.example .env.local     # حط DATABASE_URL و BETTER_AUTH_SECRET
npm run migrate
npm run dev
```

`AI_PROVIDER=demo` بيشغل الرحلة بنصوص ثابتة من غير مفتاح. للذكاء الاصطناعي الحقيقي: حط المفتاح من الاستوديو في صفحة "طريقة الشغل"، أو `AI_PROVIDER=claude` و `ANTHROPIC_API_KEY`
(من [Claude Console](https://platform.claude.com)). الموديل الافتراضي محتاج إعداد احتفاظ بالبيانات 30 يوم في حساب Anthropic.

أول أدمن: اعمل حساب عادي من الموقع، وبعدها `npm run make-admin -- you@example.com`.

## الاختبارات

```bash
TEST_DATABASE_URL=postgres://.../mars_test npm test      # قاعدة بيانات فاضية للاختبار بس، بعد migrate
npm run build && npm start                                # بـ AI_PROVIDER=demo
node --env-file=.env.local tests/e2e.mjs                  # في ترمينال تاني، ومحتاج Playwright
```

## النشر

محتاج سيرفر Node شغال طول الوقت (زي Render Web Service)، مش serverless: كتابة الخطة والمحتوى بتاخد كام دقيقة وبتكمل بعد ما الصفحة ترد.

- الفولدر: `mars-platform`
- Build: `npm ci --include=dev && npm run build`
- Start: `npm run migrate && npm start`
- لو السيرفر 1 جيجا والتنزيل وقف (`Killed` أو `ETIMEDOUT`): خلي أمر التنزيل `rm -rf /tmp/mars-npm && NODE_OPTIONS=--network-family-autoselection-attempt-timeout=5000 npm ci --include=dev --cache /tmp/mars-npm --maxsockets 6 && rm -rf /tmp/mars-npm`.
- المتغيرات: كل اللي في `.env.example`، و `BETTER_AUTH_URL` هو عنوان الموقع بـ https.

على Supabase: استخدم مشروع جديد، مش مشروع السيستم الداخلي الحالي.

## خريطة الكود

- `src/lib/workflow.ts`: كل قواعد الشغل (مين يعتمد إيه وإمتى).
- `src/lib/ai/prompts.ts`: التعليمات اللي بيمشي عليها الذكاء الاصطناعي.
- `src/app/app`: صفحات العميل. `src/app/studio`: صفحات الفريق.
- `src/lib/team.ts`: وظايف الفريق وكل وظيفة تقدر تعمل إيه. أي حاجة مش مكتوبة فيه بتبقى للمدير بس.
- `src/app/(site)`: موقع الشركة. كلامه في `src/lib/services.ts` وصفحاته، والطلبات ونماذج الشغل وبيانات التواصل من الاستوديو في "الموقع".
- `db/`: جداول قاعدة البيانات.
