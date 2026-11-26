"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function Mark({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} role="img" aria-label="Fat-Finger">
      <rect width="40" height="40" rx="9" fill="#2563eb" />
      <g fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M13 30 V11 H27" /><path d="M13 20 H24" />
      </g>
      <circle cx="29" cy="29" r="4" fill="#ffd23f" />
    </svg>
  );
}

const LINKS = [{ href: "/", label: "Overview" }, { href: "/candidates", label: "Candidates" }, { href: "/decisions", label: "Decisions" }, { href: "/ledger", label: "Ledger" }];

export function Band() {
  const p = usePathname();
  return (
    <header className="band">
      <div className="band-in">
        <Link href="/" className="mk"><Mark />Fat-Finger</Link>
        <nav>{LINKS.map((l) => <Link key={l.href} href={l.href} className={(l.href === "/" ? p === "/" : p.startsWith(l.href)) ? "active" : ""}>{l.label}</Link>)}</nav>
      </div>
      <div id="bar" />
    </header>
  );
}
