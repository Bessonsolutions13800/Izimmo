"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const path = usePathname();
  const active = path === href || (href.split("/").length > 3 && path.startsWith(href + "/"));
  return (
    <Link href={href} aria-current={active ? "page" : undefined}
      className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-[.95rem] ${active ? "bg-[var(--color-foret)] font-semibold text-[var(--color-papier)]" : "hover:bg-[var(--color-mineral-2)]"}`}>
      {children}
    </Link>
  );
}
