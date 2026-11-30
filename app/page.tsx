"use client";
import Link from "next/link";
import { useApi } from "@/components/use-api";
import { Donut, Icon } from "@/components/svg";
import { Reveal } from "@/components/reveal";
import type { Decision } from "@/lib/types";

export default function Overview() {
  const dec = useApi<{ count: number; decisions: Decision[] }>("/api/decisions");
  const led = useApi<{ totalSpentUsd: number; verifiedDeals: number; costPerVerifiedDealUsd: number | null }>("/api/ledger");
  const health = useApi<{ mode: string; maxSpendUsd: number }>("/api/health");
  const d = dec.data?.decisions ?? [];
  const n = (v: Decision["verdict"]) => d.filter((x) => x.verdict === v).length;
  const stats = [
    { v: dec.data ? String(d.length) : "-", l: "Decisions", icon: "list" as const, bg: "var(--blue-l)", c: "var(--blue)" },
    { v: dec.data ? String(n("BUY_SIMULATED")) : "-", l: "Verified deals", icon: "check" as const, bg: "var(--green-l)", c: "var(--green)" },
    { v: led.data ? `$${led.data.totalSpentUsd.toFixed(2)}` : "-", l: "Spent verifying", icon: "coin" as const, bg: "var(--amber-l)", c: "#8a6200" },
    { v: led.data?.costPerVerifiedDealUsd != null ? `$${led.data.costPerVerifiedDealUsd.toFixed(3)}` : "-", l: "Per verified deal", icon: "eye" as const, bg: "var(--red-l)", c: "var(--red)" },
  ];
  return (
    <main className="page">
      <div className="hero-wrap"><section className="hero">
        <div>
          <span className="eyebrow">Telegraph Season II / Consumer Automation</span>
          <h1>Catch the <em>typo</em> price. Prove it&apos;s real.</h1>
          <p className="lead">Fat-Finger scans shelf prices for mistakes, pays a quorum of independent miners to verify price and stock, and only then decides. Every cent is on the ledger.</p>
          <div className="cta">
            <Link href="/feed" className="btn">Open the feed <Icon name="arrow" size={16} /></Link>
            <Link href="/candidates" className="btn ghost">Table view</Link>
          </div>
        </div>
        <div className="mock" aria-hidden>
          <span className="tag r">Possible fat finger</span>
          <p className="big">0.99</p>
          <p className="was">usually 99.00</p>
          <span className="pill">▼ 99% BELOW NORMAL</span>
        </div>
      </section></div>
      

      <div className="grid g4">
        {stats.map((s) => (
          <div key={s.l} className="card stat">
            <div className="ic" style={{ background: s.bg, color: s.c }}><Icon name={s.icon} /></div>
            <div><b>{s.v}</b><span>{s.l}</span></div>
          </div>
        ))}
      </div>

      <section className="section">
        <div className="head"><span className="eyebrow">How it works</span><h1>Free to look. Paid to be sure.</h1><p>Only items that survive the free scan are worth paying to verify.</p></div>
        <Reveal><div className="steps">
          <div className="step"><div className="n">01</div><h3>Scan</h3><p>Fresh shelf prices are compared with each product&apos;s history. Big drops get flagged. Free.</p></div>
          <div className="step"><div className="n">02</div><h3>Verify</h3><p>A quorum of ranked Telegraph miners is paid to confirm live price and stock. Every answer has a receipt.</p></div>
          <div className="step"><div className="n">03</div><h3>Decide</h3><p>Buy (simulated), needs review, or skip, with the evidence and cost kept on the ledger.</p></div>
        </div></Reveal>
      </section>

      <section className="section grid g2">
        <div className="card">
          <h3>Verdicts</h3><p className="sub">Outcome of every verified candidate</p>
          <div style={{ display: "flex", alignItems: "center", gap: 28, marginTop: 18, flexWrap: "wrap" }}>
            <Donut slices={[{ label: "Buy", value: n("BUY_SIMULATED"), color: "#0f9d63" }, { label: "Review", value: n("NEEDS_REVIEW"), color: "#f5b301" }, { label: "Skip", value: n("SKIP"), color: "#e5484d" }]} />
            <div className="legend" style={{ flex: 1, minWidth: 160 }}>
              <div><i style={{ background: "#0f9d63" }} />BUY_SIMULATED<b>{n("BUY_SIMULATED")}</b></div>
              <div><i style={{ background: "#f5b301" }} />NEEDS_REVIEW<b>{n("NEEDS_REVIEW")}</b></div>
              <div><i style={{ background: "#e5484d" }} />SKIP<b>{n("SKIP")}</b></div>
            </div>
          </div>
        </div>
        <div className="card">
          <h3>Guardrails</h3><p className="sub">The agent refuses before it pays if a cap would be exceeded</p>
          <div className="legend" style={{ marginTop: 18 }}>
            <div><i style={{ background: "#2447f5" }} />Payment mode<b>{health.data?.mode ?? "-"}</b></div>
            <div><i style={{ background: "#f5b301" }} />Cap per candidate<b>${health.data?.maxSpendUsd ?? "-"}</b></div>
            <div><i style={{ background: "#0f9d63" }} />Quorum<b>2 of 3 miners</b></div>
            <div><i style={{ background: "#e5484d" }} />Checkout<b>simulated</b></div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="head"><span className="eyebrow">For merchants</span><h1>Watch a catalogue across markets</h1><p>Season II commercial use case #35. Free, and it never pays a miner.</p></div>
        <Reveal><div className="steps">
          <div className="step"><div className="n">01</div><h3>Compare markets</h3><p>See one product&apos;s shelf prices per country: low, median, high, spread and the cheapest store. Currencies are never converted.</p></div>
          <div className="step"><div className="n">02</div><h3>Watch for changes</h3><p>Re-scan and see what is newly flagged, no longer flagged, or moved in price since the last scan.</p></div>
          <div className="step"><div className="n">03</div><h3>Verify before acting</h3><p>Send a flagged price to the paid miner quorum, with receipts, before anything acts on it.</p></div>
        </div><p className="sub" style={{ marginTop: 16 }}>Pricing intelligence only. No listing or image generation, and no ByteDance integration yet.</p><Link href="/markets" className="btn" style={{ marginTop: 16 }}>Open markets <Icon name="arrow" size={16} /></Link></Reveal>
      </section>

      <section className="section">
        <div className="head"><span className="eyebrow">FAQ</span><h1>Honest answers</h1></div>
        <Reveal><div className="faq">
          <div><b>Is anything really bought?</b><p>No. Checkout is simulated. Only the miner calls cost (testnet) money.</p></div>
          <div><b>Why is NEEDS_REVIEW common?</b><p>Many live miners read barcode databases, not live retail stock, so they often disagree. We show that instead of hiding it.</p></div>
          <div><b>What stops runaway spend?</b><p>A cap per candidate and a daily limit. The agent refuses before paying if a cap would be exceeded.</p></div>
        </div></Reveal>
      </section>
    </main>
  );
}
