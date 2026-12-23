"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function Nav({ links }: { links: [href: string, label: string][] }) {
  const path = usePathname();
  return (
    <nav aria-label="الأقسام">
      {links.map(([href, label], i) => {
        const here = i === 0 ? path === href || path.startsWith(`${href}/clients`) : path.startsWith(href);
        return <Link key={href} href={href} aria-current={here ? "page" : undefined}>{label}</Link>;
      })}
    </nav>
  );
}
