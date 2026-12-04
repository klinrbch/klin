"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/compose", label: "Plan a job" },
  { href: "/market", label: "Market" },
  { href: "/radar", label: "Price radar" },
  { href: "/open-calls", label: "Open calls" },
  { href: "/providers", label: "Providers" },
  { href: "/token", label: "Token" },
  { href: "/docs", label: "Docs" },
];

export function Nav() {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="Main">
      {links.map((l) => (
        <Link key={l.href} href={l.href} aria-current={path.startsWith(l.href) ? "page" : undefined}>
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
