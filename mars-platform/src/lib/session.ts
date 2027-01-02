import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "./auth";
import { can, getMember, type Area } from "./team";
import { projectFor } from "./workflow";

export const getUser = cache(async () => (await auth.api.getSession({ headers: await headers() }))?.user);

/** The signed-in client and their own project. Every client page and action starts here. */
export const requireClient = cache(async () => {
  const user = await getUser();
  if (!user) redirect("/login");
  if (user.role !== "client") redirect("/studio");
  return { user, project: await projectFor(user.id) };
});
/** Anyone on the team. Clients get the same answer as for a page that doesn't exist. */
export const requireTeam = cache(async () => {
  const user = await getUser();
  if (!user) redirect("/login");
  return (await getMember(user.id)) ?? notFound();
});
/** Team members whose job covers this area, and the owner. */
export async function requireArea(area: Area) {
  const member = await requireTeam();
  return can(member, area) ? member : notFound();
}
/** The owner only: money, prices, keys, passwords, the public site and the team. */
export const requireAdmin = cache(async () => {
  const member = await requireTeam();
  return member.role === "admin" ? member : notFound();
});
