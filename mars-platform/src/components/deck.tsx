import "@fontsource-variable/cairo/wght.css";
import type { ReactNode } from "react";
import { money } from "@/lib/count";
import { addDays, showDay } from "@/lib/dates";
import { levelOf } from "@/lib/levels";
import { expected, investment, monthlySales, phaseOf, salesOf, times, weekRange } from "@/lib/plan";
import type { Plan } from "@/lib/schemas";
import { PrintButton } from "./print-button";

/* The plan as a presentation, in the same order and look as the decks Mars makes by hand.
   One <Slide> is one page, on screen and in the PDF. */

const MONTHS = ["الأول", "التاني", "التالت"];
const count = (n: number) => n.toLocaleString("en-US");

function Table({ head, rows, wide }: { head: ReactNode[]; rows: ReactNode[][]; wide?: boolean }) {
  return (
    <div className="scroll" tabIndex={wide ? 0 : undefined} role={wide ? "region" : undefined} aria-label={wide ? "جدول" : undefined}>
      <table className={wide ? "wide" : undefined}><thead><tr>{head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => j ? <td key={j} data-label={typeof head[j] === "string" ? head[j] : undefined}>{c}</td> : <th key={j} scope="row">{c}</th>)}</tr>)}</tbody></table>
    </div>
  );
}
const List = ({ items }: { items: string[] }) => <ul>{items.map((x, i) => <li key={i}>{x}</li>)}</ul>;
const Stat = ({ value, label, tone }: { value: ReactNode; label: ReactNode; tone?: "red" }) => <div className={`box stat ${tone ?? ""}`}><b>{value}</b><span>{label}</span></div>;
const Box = ({ title, tone, children }: { title: ReactNode; tone?: "red" | "ink" | "good" | "bad"; children: ReactNode }) => <div className={`box ${tone ?? ""}`}><h3>{title}</h3>{children}</div>;
/** A share of 100, with its number written on it. */
const Share = ({ percent }: { percent: number }) => <span className="share"><i style={{ width: `${percent}%` }} /><b>{percent}%</b></span>;

export function Deck({ plan: p, name, start }: { plan: Plan; name: string; start: string }) {
  const cash = (n: number) => money(n, p.currency);
  const target = expected(p), sold = target && salesOf(target), cost = investment(p), bars = monthlySales(p);
  const hasBranches = p.sales.scenarios.some((s) => s.visits > 0);
  const top = Math.max(1, ...bars.map((b) => b.online + b.branches));
  const people = p.competitors.rows;
  const last = addDays(start, 89);

  const Slide = ({ label, title, id, children }: { label: string; title: string; id?: string; children: ReactNode }) => (
    <section className="slide" id={id}>
      <p className="label">{label}</p><h2>{title}</h2>
      <div className="body">{children}</div>
      <footer><span><bdi>{name}</bdi> · الخطة التسويقية 90 يوم · إعداد Mars Business Solutions</span><i aria-hidden /><img src="/mars-dark.png" alt="" width={564} height={146} /></footer>
    </section>
  );

  return (
    <article className="deck">
      <PrintButton />
      <section className="slide cover">
        <header><img src="/mars-light.png" alt="Mars Business Solutions" width={564} height={146} /><span dir="ltr">MARKETING PLAN · {start.slice(0, 4)}</span></header>
        <div><p>الخطة التسويقية المتكاملة</p><h1><bdi>{name}</bdi> في 90 يوم</h1>{p.level && <p>مرحلة {levelOf(p.level)!.name}: {levelOf(p.level)!.goal}</p>}<p className="scope">تحليل المنافسين · SWOT · الاستراتيجية · السوشيال ميديا · الموقع · الميزانية والمبيعات</p></div>
        <p>من {showDay(start)} لـ {showDay(last)} {last.slice(0, 4)}<br />إعداد وتنفيذ: <b>Mars Business Solutions</b></p>
      </section>

      <Slide label="المحتوى" title="هنمشي في 3 أسئلة">
        <div className="grid three">
          {[["01", "إحنا فين؟", "السوق · التشخيص · المنافسين · الثغرات · SWOT", "#now"], ["02", "رايحين فين؟", "التموضع · الشخصيات · الفكرة الكبيرة · الأهداف والمبيعات المتوقعة", "#goal"], ["03", "هنوصل إزاي؟", "الموقع · المحتوى · الخطة أسبوع بأسبوع · الإعلانات · القياس", "#how"]].map(([n, q, d, href]) =>
            <a className="box question" key={n} href={href}><b>{n}</b><h3>{q}</h3><p>{d}</p></a>)}
        </div>
        <p className="fine">الهيكل مبني على نموذج SOSTAC: الوضع ← الأهداف ← الاستراتيجية ← التكتيك ← التنفيذ ← الرقابة</p>
      </Slide>

      <Slide id="now" label="01 · الملخص التنفيذي" title={p.headline}>
        <p className="intro">{p.summary}</p>
        <div className="grid four">{p.stats.map((s, i) => <Stat key={i} value={s.value} label={s.label} />)}</div>
        <Box title="القرار الاستراتيجي" tone="ink"><p>{p.decision.avoid}</p><p><b>{p.decision.own}</b></p></Box>
      </Slide>

      <Slide label="01 · الأرقام المستهدفة" title="90 يوم بالأرقام">
        <div className="grid four">
          {target && <Stat value={count(target.orders)} label="طلب أونلاين" />}
          {target && hasBranches && <Stat value={count(target.visits)} label="زيارة فرع مقاسة بكود" />}
          {sold && <Stat tone="red" value={cash(sold.total)} label={hasBranches ? "مبيعات متوقعة (أونلاين + فروع)" : "مبيعات متوقعة"} />}
          <Stat value={cash(cost.total)} label={cost.fee === null ? "استثمار في 90 يوم، من غير اشتراك مارس" : "إجمالي الاستثمار في 90 يوم"} />
        </div>
        <Table head={["المرحلة", "الفترة", "التركيز"]} rows={p.phases.map((x, i) => [`${i}. ${x.name}`, weekRange(start, x.from_week, x.to_week), x.focus])} />
      </Slide>

      <Slide label="02 · السوق" title={p.market.headline}>
        {p.market.numbers.length > 0 && <div className="grid three">{p.market.numbers.map((n, i) => <Stat key={i} value={n.value} label={<>{n.label}<small>{n.source}</small></>} />)}</div>}
        <Table head={["حقيقة السوق", `معناها لـ ${name}`]} rows={p.market.truths.map((t) => [t.fact, t.meaning])} />
      </Slide>
      <Slide label="02 · المواسم" title={p.seasons.headline}>
        <Table head={["التاريخ", "المناسبة", "الفرصة"]} rows={p.seasons.rows.map((s) => [s.date, s.occasion, s.opportunity])} />
        <p className="fine">التواريخ الهجرية محسوبة فلكيا، وبتتأكد برؤية الهلال.</p>
      </Slide>

      <Slide label="03 · التشخيص" title={p.diagnosis.headline}>
        <div className="grid two"><Box title="الموجود" tone="good"><List items={p.diagnosis.have} /></Box><Box title="الناقص" tone="bad"><List items={p.diagnosis.missing} /></Box></div>
      </Slide>

      <Slide label="04 · المنافسين" title={p.competitors.headline}>
        <Table wide head={["", ...people.map((r) => r.name)]} rows={([["المتابعين", "followers"], ["من إمتى", "heritage"], ["الفروع", "branches"], ["الموقع", "website"], ["الأسعار", "prices"], ["خدمة مميزة", "service"], ["التفاعل", "engagement"]] as const).map(([l, k]) => [l, ...people.map((r) => r[k])])} />
        <p className="fine">{p.competitors.note}</p>
      </Slide>
      <Slide label="04 · خريطة التموضع" title={p.map.headline}>
        <div className="grid map">
          <div className="field" aria-hidden>
            <span className="y1">{p.map.y_high}</span><span className="y0">{p.map.y_low}</span><span className="x1">{p.map.x_high}</span><span className="x0">{p.map.x_low}</span>
            {p.map.points.map((x, i) => <b key={i} className={x.kind} style={{ left: `${6 + x.x * .88}%`, bottom: `${6 + x.y * .88}%` }}>{i + 1}</b>)}
          </div>
          <div><ol className="legend">{p.map.points.map((x, i) => <li key={i} className={x.kind}><b>{x.name}</b> {x.note}</li>)}</ol><Box title="المساحة الفاضية" tone="red"><p>{p.map.white_space}</p></Box></div>
        </div>
      </Slide>
      {Array.from({ length: Math.ceil(p.rivals.cards.length / 2) }, (_, i) => p.rivals.cards.slice(i * 2, i * 2 + 2)).map((pair, i) =>
        <Slide key={i} label="04 · المنافسين بالتفصيل" title={i ? pair.map((c) => c.name).join(" و") : p.rivals.headline}>
          <div className="grid two">{pair.map((c, j) => <Box key={j} title={c.name}><h4 className="good">نقط القوة</h4><List items={c.strengths} /><h4 className="bad">الثغرات</h4><List items={c.gaps} /><p className="answer-to"><b>الرد:</b> {c.answer}</p></Box>)}</div>
        </Slide>)}

      <Slide label="05 · الثغرات" title={p.gaps.headline}>
        <Table head={["الثغرة", "هنستغلها إزاي"]} rows={p.gaps.rows.map((g, i) => [`${i + 1}. ${g.gap}`, g.use])} />
      </Slide>
      <Slide label="05 · المحيط الأزرق" title={p.errc.headline}>
        <div className="grid two">{([["نلغي", p.errc.eliminate], ["نقلّل", p.errc.reduce], ["نزوّد", p.errc.raise]] as const).map(([t, x]) => <Box key={t} title={t}><List items={x} /></Box>)}<Box title="نخلق" tone="red"><List items={p.errc.create} /></Box></div>
      </Slide>

      <Slide label="06 · تحليل SWOT" title={p.swot.headline}>
        <div className="grid two"><Box title="نقط القوة" tone="good"><List items={p.swot.strengths} /></Box><Box title="نقط الضعف" tone="bad"><List items={p.swot.weaknesses} /></Box><Box title="الفرص" tone="good"><List items={p.swot.opportunities} /></Box><Box title="التهديدات" tone="bad"><List items={p.swot.threats} /></Box></div>
      </Slide>
      <Slide label="06 · من التحليل للخطوة" title={p.tows.headline}>
        <Table head={["التقاطع", "الخطوة"]} rows={[["قوة × فرصة", p.tows.so], ["ضعف × فرصة", p.tows.wo], ["قوة × تهديد", p.tows.st], ["ضعف × تهديد", p.tows.wt]]} />
      </Slide>
      <Slide label="07 · الأساس العلمي" title={p.science.headline}>
        <Table head={["الإطار", "استخدمناه فين"]} rows={p.science.rows.map((s) => [s.framework, s.use])} />
      </Slide>

      <Slide id="goal" label="08 · التموضع" title={p.positioning.headline}>
        <Box title={<>{name} = {p.positioning.word}</>} tone="ink"><p>{p.positioning.statement}</p></Box>
        <div className="grid three"><Box title="الوعد"><p>{p.positioning.promise}</p></Box><Box title="أسباب التصديق"><List items={p.positioning.proofs} /></Box><Box title="النبرة"><p>{p.positioning.tone}</p></Box></div>
      </Slide>
      <Slide label="08 · الشخصيات" title={p.personas.headline}>
        <div className="grid three">{p.personas.cards.map((c, i) => <Box key={i} title={c.name}><p className="fine">{c.age} · {c.job}</p><dl>{([["المهمة", c.goal], ["الألم", c.pain], ["القناة", c.channel]] as const).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl><p className="answer-to"><b>الرسالة:</b> {c.message}</p></Box>)}</div>
      </Slide>
      <section className="slide cover idea">
        <p>الفكرة الكبيرة</p><div><h2>{p.idea.slogan}</h2><p className="scope">{p.idea.line}</p></div>
        <div className="grid three">{p.idea.chapters.map((c, i) => <div key={i}><small>{p.phases[i + 1] ? weekRange(start, p.phases[i + 1]!.from_week, p.phases[i + 1]!.to_week) : ""}</small><h3>{i + 1}. {c.title}</h3><p>{c.text}</p></div>)}</div>
      </section>

      <Slide label="09 · الأهداف" title={p.goals.headline}>
        <Table head={["الهدف", "المؤشر", "الهدف في 90 يوم"]} rows={[
          ...(target && sold ? [["مبيعات", "طلبات الأونلاين", <b key="o">{count(target.orders)} طلب</b>], ["مبيعات", "العائد على الإعلانات (مبيعات الأونلاين ÷ الإعلانات)", times(sold.online, cost.ads)], ...(hasBranches ? [["زيارات", "زيارات الفرع المقاسة بكود", <b key="v">{count(target.visits)} زيارة</b>]] : [])] : []),
          ...p.goals.rows.map((g) => [g.goal, g.metric, g.target])]} />
      </Slide>
      <Slide label="09 · المبيعات المتوقعة" title={p.sales.headline}>
        <div className="grid three">{p.sales.scenarios.map((s, i) => { const r = salesOf(s); return (
          <div className={`box sum ${i === 1 ? "red" : ""}`} key={i}><h3>{s.name}</h3><b className="total">{cash(r.total)}</b>
            <p>أونلاين: {count(s.orders)} طلب × {count(s.order_value)} = {count(r.online)}</p>
            {s.visits > 0 && <p>فروع: {count(s.visits)} زيارة × {s.visit_rate}% = {count(r.buyers)} مشتري × {count(s.visit_value)} = {count(r.branches)}</p>}
            <p>المبيعات ÷ الاستثمار: {times(r.total, cost.total)}</p><p className="fine">{s.basis}</p></div>); })}</div>
        <p className="fine">الأرقام دي أهداف للمتابعة مبنية على بيانات البراند، مش ضمان بنتيجة. بتتظبط بعد أول 14 يوم.</p>
      </Slide>
      {sold && bars.length > 0 && <Slide label="09 · شهر بشهر" title={`${cash(sold.total)} متوزعة على 3 شهور`}>
        <div className="bars">{bars.map((b, i) => <div key={i}><span>الشهر {MONTHS[b.month - 1] ?? b.month}</span><span className="track" aria-hidden><i style={{ width: `${(b.online / top) * 100}%` }} /><i className="ink" style={{ width: `${(b.branches / top) * 100}%` }} /></span><b>{cash(b.online + b.branches)}</b></div>)}</div>
        <Table head={["", "أونلاين", ...(hasBranches ? ["الفروع"] : []), "الإجمالي"]} rows={bars.map((b) => [`الشهر ${MONTHS[b.month - 1] ?? b.month}`, cash(b.online), ...(hasBranches ? [cash(b.branches)] : []), <b key="t">{cash(b.online + b.branches)}</b>])} />
        {hasBranches && <p className="key"><i /> أونلاين <i className="ink" /> الفروع</p>}
      </Slide>}
      <Slide label="09 · الاستثمار" title={p.investment.headline}>
        <Table head={["البند", ...MONTHS.map((m) => `الشهر ${m}`), "الإجمالي"]} rows={[
          ["الإعلانات", ...MONTHS.map((_, i) => cash(p.investment.ads.find((a) => a.month === i + 1)?.amount ?? 0)), <b key="a">{cash(cost.ads)}</b>],
          ...(p.fee === null ? [] : [["اشتراك مارس", ...MONTHS.map(() => cash(p.fee! / 3)), <b key="f">{cash(p.fee)}</b>]]),
          ...p.investment.one_time.map((o) => [o.item, "مرة واحدة", "", "", <b key="c">{cash(o.cost)}</b>]),
          [<b key="l">الإجمالي</b>, "", "", "", <b key="s">{cash(cost.total)}</b>]]} />
        <div className="grid two"><Box title="داخل في الاشتراك" tone="good"><List items={p.investment.included} /></Box><Box title="مش داخل" tone="bad"><List items={p.investment.excluded} /></Box></div>
      </Slide>

      <Slide id="how" label="10 · الموقع" title={p.website.headline}>
        <div className="grid three">{p.website.groups.map((g, i) => <Box key={i} title={g.title}><List items={g.items} /></Box>)}</div>
        <Table head={["البند", "التفاصيل"]} rows={p.website.rows.map((r) => [r.topic, r.detail])} />
      </Slide>
      <Slide label="11 · المحتوى" title={p.content.headline}>
        <div className="grid four">{p.content.mix.map((m, i) => <Stat key={i} value={m.count} label={`${m.format} في الشهر`} />)}</div>
        <Table head={["المنصة", "دورها"]} rows={p.channels.map((c) => [<bdi key="c">{c.platform}</bdi>, c.role])} />
        <Box title="قاعدة الإنتاج" tone="ink"><p>{p.content.rule}</p></Box>
      </Slide>
      <Slide label="11 · محاور المحتوى" title={`${p.pillars.length} محاور بتخدم كلمة "${p.positioning.word}"`}>
        <Table head={["المحور", "النسبة", "الغرض", "أمثلة"]} rows={p.pillars.map((x) => [x.name, <Share key="s" percent={x.percent} />, x.purpose, x.examples])} />
      </Slide>
      <Slide label="11 · أفكار جاهزة" title={`${p.reels.length} ريلز نبدأ بيهم`}>
        <div className="grid three">{p.reels.map((r, i) => <Box key={i} title={`${i + 1}. ${r.title}`}><p><b>&quot;{r.hook}&quot;</b></p><p>{r.idea}</p></Box>)}</div>
      </Slide>
      {p.phases.map((x, i) => { const weeks = p.weeks.filter((w) => phaseOf(p, w.week) === i); return weeks.length > 0 &&
        <Slide key={i} label={`12 · المرحلة ${i}`} title={`${x.name}: ${x.focus}`}>
          <Table head={["الأسبوع", "المحتوى والأنشطة", "الإعلانات"]} rows={weeks.map((w) => [<span key="w">{w.week === 0 ? "التجهيز" : `الأسبوع ${w.week}`}<small>{weekRange(start, w.week)}</small></span>, w.content, w.ads])} />
        </Slide>; })}
      {p.shoots.length > 0 && <Slide label="12 · التصوير" title="أقل زيارات، وأكبر كمية محتوى">
        <Table head={["الشهر", "الجلسات", "ليه"]} rows={p.shoots.map((s) => [`الشهر ${MONTHS[s.month - 1] ?? s.month}`, s.sessions === 0 ? "من غير تصوير" : s.sessions === 1 ? "جلسة واحدة" : s.sessions === 2 ? "جلستين" : `${s.sessions} جلسات`, s.reason])} />
      </Slide>}

      <Slide label="13 · الإعلانات" title={p.ads.headline}>
        <Table head={["المنصة", "النسبة", ...MONTHS.map((m) => `الشهر ${m}`)]} rows={p.ads.split.map((s) => [<bdi key="p">{s.platform}</bdi>, <Share key="s" percent={s.percent} />, ...MONTHS.map((_, i) => cash(((p.investment.ads.find((a) => a.month === i + 1)?.amount ?? 0) * s.percent) / 100))])} />
        <Table head={["المرحلة", "الجمهور", "الإعلان"]} rows={p.ads.stages.map((s) => [<bdi key="s">{s.stage}</bdi>, s.audience, s.creative])} />
      </Slide>
      <Slide label="13 · توزيع الميزانية" title="من الوعي للبيع، شهر بشهر">
        <Table head={["الشهر", "See: وعي", "Think: تفكير", "Do: شراء"]} rows={p.ads.funnel.map((f) => [`الشهر ${MONTHS[f.month - 1] ?? f.month}`, <Share key="1" percent={f.see} />, <Share key="2" percent={f.think} />, <Share key="3" percent={f.do} />])} />
        <p className="fine">الميديا باير في مارس بيراجع الحملات قبل ما تشتغل، ومفيش صرف من غير موافقتك.</p>
      </Slide>
      <Slide label="14 · المؤثرين" title={p.influencers.headline}>
        <Table head={["مين", "هيعمل إيه", "العرض"]} rows={p.influencers.rows.map((r) => [r.type, r.task, r.offer])} />
        {p.branches.length > 0 && <Box title="جوه الفروع"><List items={p.branches} /></Box>}
      </Slide>
      <Slide label="14 · واتساب بعد الشراء" title="البيعة بتبدأ بعد الدفع">
        <Table head={["اليوم", "الرسالة"]} rows={p.whatsapp.map((w) => [`يوم ${w.day}`, w.message])} />
      </Slide>
      <Slide label="15 · القياس والمخاطر" title="كل طلب لازم نعرف جه منين">
        <Box title="هنقيس إزاي"><List items={p.measurement} /></Box>
        <Table head={["الخطر", "هنتعامل إزاي"]} rows={p.risks.map((r) => [r.risk, r.answer])} />
      </Slide>
      <Slide label="الخطوات الجاية" title="المطلوب عشان نبدأ">
        <ol className="todo">{p.next_steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
        {p.assumptions.length > 0 && <Box title="افترضنا كده، ومحتاجين تأكيدك" tone="bad"><List items={p.assumptions} /></Box>}
        {p.sources.length > 0 && <div className="sources"><h3>المصادر</h3><ul>{p.sources.map((s, i) => <li key={i}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a></li>)}</ul></div>}
      </Slide>
      <section className="slide cover end"><img src="/mars-light.png" alt="" width={564} height={146} /><h2>شكرًا لثقتكم</h2></section>
    </article>
  );
}
