"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ICONS = {
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z", plan: "M6 3h9l4 4v14H6zM9 11h7M9 15h7M9 7h3", posts: "M4 4h16v16H4zM4 16l5-5 4 4 3-3 4 4M15 8h.01",
  scripts: "M4 9h16v11H4zM4 9l2-5h14l-2 5M9 4L7 9M15 4l-2 5", chat: "M4 5h16v11H11l-5 4v-4H4z", account: "M12 4a4 4 0 110 8 4 4 0 010-8zM4 21c0-4 4-6 8-6s8 2 8 6",
  site: "M12 3a9 9 0 110 18 9 9 0 010-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18",
  team: "M9 4a3.5 3.5 0 110 7 3.5 3.5 0 010-7zM2 20c0-4 3-6 7-6s7 2 7 6M16 4a3.5 3.5 0 010 7M18 14c2 .6 4 2.400 4 6",
  price: "M4 4h8l8 8-8 8-8-8zM8 8h.01", library: "M4 5h6v14H4zM14 5h6v6h-6zM14 15h6v4h-6z", settings: "M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6",
};
/** `under` lists other pages that belong to the same section. */
export type NavLink = { href: string; label: string; icon: keyof typeof ICONS; under?: string[] };
const within = (path: string, href: string) => path === href || path.startsWith(`${href}/`);

export function Nav({ links }: { links: NavLink[] }) {
  const path = usePathname();
  return (
    <nav aria-label="الأقسام">
      {links.map(({ href, label, icon, under = [] }, i) => {
        const here = (i === 0 ? path === href : within(path, href)) || under.some((u) => within(path, u));
        return <Link key={href} href={href} aria-current={here ? "page" : undefined}>
          <svg viewBox="0 0 24 24" aria-hidden><path d={ICONS[icon]} /></svg>{label}</Link>;
      })}
    </nav>
  );
}
/** Pages of one section, shown on those pages only. */
export function SectionTabs({ tabs, label }: { tabs: [href: string, label: string][]; label: string }) {
  const path = usePathname();
  if (!tabs.some(([href]) => within(path, href))) return null;
  return <nav className="tabs" aria-label={label}>{tabs.map(([href, text]) => <Link key={href} href={href} aria-current={within(path, href) ? "page" : undefined}>{text}</Link>)}</nav>;
}
