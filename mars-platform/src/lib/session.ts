import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "./auth";
import { projectFor } from "./workflow";

export const getUser = cache(async () => (await auth.api.getSession({ headers: await headers() }))?.user);

/** The signed-in client and their own project. Every client page and action starts here. */
export const requireClient = cache(async () => {
  const user = await getUser();
  if (!user) redirect("/login");
  if (user.role === "admin") redirect("/studio");
  return { user, project: await projectFor(user.id) };
});
/** Team only. Clients get the same answer as for a page that doesn't exist. */
export const requireAdmin = cache(async () => {
  const user = await getUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") notFound();
  return user;
});
