import { randomInt, randomUUID } from "node:crypto";
import { one, rows, run, transaction } from "./db";
import { RuleError } from "./workflow";

export const JOBS = {
  designer: { name: "مصمم", sees: "التصميمات والفيديو النهائي، صور العميل وألوانه، والقوالب" },
  writer: { name: "كاتب محتوى", sees: "ملف النشاط للقراءة، الخطط، والسكريبتات والمحتوى" },
  sales: { name: "مبيعات", sees: "طلبات الموقع، ملفات العملاء وطلباتهم، ومواعيد التصوير" },
} as const;
export type Job = keyof typeof JOBS;

/** Who may do what. The owner may do everything, and anything not listed here is the owner's alone. */
const AREAS = {
  clientInfo: ["writer", "sales"], clientEdit: ["sales"], plan: ["writer"],
  pieces: ["designer", "writer"], pieceEdit: ["writer"], design: ["designer", "writer"],
  brand: ["designer"], library: ["designer"], shoots: ["sales"], leads: ["sales"],
} satisfies Record<string, Job[]>;
export type Area = keyof typeof AREAS;
export type Member = { id: string; name: string; email: string; role: string; jobs: Job[] };
export const can = (m: Pick<Member, "role" | "jobs">, area: Area) =>
  m.role === "admin" || (m.role === "team" && (AREAS[area] as Job[]).some((j) => m.jobs.includes(j)));

/** Read fresh on every request, so a change by the owner works at once. */
export const getMember = (id: string) => one<Member>(`select id, name, email, role, jobs from "user" where id = $1 and role in ('team', 'admin')`, [id]);
export const getTeam = () => rows<Member>(`select id, name, email, role, jobs from "user" where role = 'team' order by "createdAt"`);

export function temporaryPassword() {
  const letters = "abcdefghjkmnpqrstuvwxyz23456789";
  return Array.from({ length: 14 }, () => letters[randomInt(letters.length)]).join("");
}
function checkJobs(jobs: string[]) {
  if (!jobs.length) throw new RuleError("اختار وظيفة واحدة على الأقل.");
  if (jobs.some((j) => !Object.hasOwn(JOBS, j))) throw new RuleError("الوظيفة مش صحيحة.");
  return [...new Set(jobs)];
}
export async function addMember(name: string, email: string, jobs: string[], hash: string) {
  const mail = email.trim().toLowerCase(), list = checkJobs(jobs);
  if (!name.trim()) throw new RuleError("اكتب الاسم.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) throw new RuleError("الإيميل مش صحيح.");
  await transaction(async (tx) => {
    const id = randomUUID();
    if (!await run(`insert into "user" (id, name, email, role, jobs) values ($1, $2, $3, 'team', $4) on conflict (email) do nothing`, [id, name.trim(), mail, list], tx))
      throw new RuleError("فيه حساب بالإيميل ده. استخدم إيميل تاني.");
    await run(`insert into account (id, "accountId", "providerId", "userId", password) values ($1, $2, 'credential', $2, $3)`, [randomUUID(), id, hash], tx);
  });
}
// Each of these touches team members only, never the owner or a client.
export async function setJobs(id: string, jobs: string[]) {
  if (!await run(`update "user" set jobs = $2, "updatedAt" = now() where id = $1 and role = 'team'`, [id, checkJobs(jobs)])) throw new RuleError("الشخص ده مش في الفريق.");
}
export async function setMemberPassword(id: string, hash: string) {
  await transaction(async (tx) => {
    if (!await run(`update account set password = $2, "updatedAt" = now() where "providerId" = 'credential' and "userId" = (select id from "user" where id = $1 and role = 'team')`, [id, hash], tx)) throw new RuleError("الشخص ده مش في الفريق.");
    await run(`delete from session where "userId" = $1`, [id], tx);
  });
}
export async function removeMember(id: string) {
  if (!await run(`delete from "user" where id = $1 and role = 'team'`, [id])) throw new RuleError("الشخص ده مش في الفريق.");
}
