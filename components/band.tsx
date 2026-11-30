"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mark } from "@/components/svg";

const LINKS = [{ href: "/", label: "Overview" }, { href: "/feed", label: "Feed" }, { href: "/candidates", label: "Candidates" }, { href: "/markets", label: "Markets" }, { href: "/decisions", label: "Decisions" }, { href: "/ledger", label: "Ledger" }];

export function Band() {
  const p = usePathname();
  return (
    <header className="nav">
      <div className="nav-in">
        <Link href="/" className="brand"><Mark /><span>Fat-Finger</span></Link>
        <nav className="links">{LINKS.map((l) => <Link key={l.href} href={l.href} className={(l.href === "/" ? p === "/" : p.startsWith(l.href)) ? "active" : ""}>{l.label}</Link>)}</nav>
        <span className="net"><i />Sepolia testnet</span>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="foot"><div className="foot-in"><span>Fat-Finger. Catch pricing mistakes before they close.</span><span>Checkout is simulated. Testnet only.</span></div></footer>
  );
}
