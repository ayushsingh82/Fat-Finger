"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { post } from "@/components/use-api";
import { Mark } from "@/components/svg";
import { PixelBackground } from "@/components/pixel-background";
import type { Candidate, Decision } from "@/lib/types";

const VERDICT = {
  BUY_SIMULATED: { label: "Buy (simulated)", color: "#34d399" },
  NEEDS_REVIEW: { label: "Needs review", color: "#fbbf24" },
  SKIP: { label: "Skip", color: "#fb7185" },
} as const;

type Result = { verdict: Decision["verdict"]; reasons: string[]; cost: number };

export default function Feed() {
  const [cands, setCands] = useState<Candidate[] | null>(null);
  const [results, setResults] = useState<Record<string, Result>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const scan = useCallback(async () => {
    setErr(null); setCands(null);
    const r = await post<{ candidates: Candidate[] }>("/api/scan", { size: 100, minDiscountPct: 25, maxCandidates: 12 });
    if (!r.ok) { setErr(r.data.error ?? "scan failed"); setCands([]); } else setCands(r.data.candidates);
  }, []);
  useEffect(() => { void scan(); }, [scan]);

  const verify = useCallback(async (id: string) => {
    setBusy(id); setErr(null);
    const r = await post<Decision>("/api/verify", { candidateId: id });
    if (!r.ok) setErr(r.data.error ?? "verify failed");
    else setResults((m) => ({ ...m, [id]: { verdict: r.data.verdict, reasons: r.data.reasons, cost: r.data.verification.totalCostUsd } }));
    setBusy(null);
  }, []);

  // Swipe right (mostly horizontal, 80px+) on a card to start verification.
  const swipe = (id: string) => {
    let x0 = 0, y0 = 0, t0 = 0;
    return {
      onTouchStart: (e: React.TouchEvent) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now(); },
      onTouchEnd: (e: React.TouchEvent) => {
        const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
        if (dx > 80 && Math.abs(dx) > Math.abs(dy) * 1.8 && Date.now() - t0 < 700 && !results[id] && !busy) void verify(id);
      },
    };
  };

  if (cands === null) return <main className="feed"><div className="feed-empty"><p>Scanning shelf prices…</p></div></main>;
  if (cands.length === 0) return (
    <main className="feed"><div className="feed-empty"><div>
      <p>{err ?? "No price looks like a typo right now. Anomalies are rare."}</p>
      <button className="btn" onClick={scan}>Scan again</button>
      <Link href="/" className="reel-hint">← Back</Link>
    </div></div></main>
  );

  return (
    <main className="feed">
      {cands.map((c) => {
        const res = results[c.id];
        return (
          <section key={c.id} className="reel" {...swipe(c.id)}>
            <PixelBackground dark />
            <header className="reel-top">
              <Link href="/" style={{ display: "flex", alignItems: "center", gap: 8 }}><Mark size={20} />Fat-Finger</Link>
              <Link href="/decisions">Decisions →</Link>
              <span>Sepolia testnet</span>
            </header>
            <div className="reel-mid">
              <span className="tag r">Possible fat finger</span>
              <h1>{c.productName ?? c.productCode}</h1>
              <p>{c.store ?? "Unknown store"} · {c.sampleSize} samples</p>
              <p className="reel-price">{c.listedPrice.toFixed(2)} {c.currency}</p>
              <p className="reel-was">usually {c.refPrice.toFixed(2)}</p>
              <p className="reel-drop">▼ {c.discountPct.toFixed(0)}% below normal</p>
              {res && (
                <div style={{ display: "grid", gap: 6, justifyItems: "center" }}>
                  <span className="tag" style={{ color: VERDICT[res.verdict].color }}>{VERDICT[res.verdict].label}</span>
                  <p className="reel-meta">{res.reasons[0]} · spent ${res.cost.toFixed(3)}</p>
                </div>
              )}
              {err && busy === null && !res && <p className="reel-meta" style={{ color: "#fb7185" }}>{err}</p>}
            </div>
            <footer className="reel-foot">
              {res ? <Link href="/decisions" className="btn">See evidence</Link>
                : <button className="btn" disabled={busy !== null} onClick={() => verify(c.id)}>{busy === c.id ? "Paying miners…" : "Verify with miners"}</button>}
              {!res && <p className="reel-hint">Swipe right to verify →</p>}
              <p className="reel-note">Verifying pays a quorum of miners and is capped per item. Checkout is simulated, no real purchase.</p>
            </footer>
          </section>
        );
      })}
    </main>
  );
}
