"use client";
import { useState } from "react";
import { post } from "@/components/use-api";
import { Icon } from "@/components/svg";
import type { MarketReport, WatchDiff } from "@/lib/catalog";
import type { Candidate } from "@/lib/types";

type Watch = { at: string; scanned: number; candidates: Candidate[]; diff: WatchDiff | null };

export default function Markets() {
  const [code, setCode] = useState("0049000040869");
  const [rep, setRep] = useState<MarketReport | null>(null);
  const [watch, setWatch] = useState<Watch | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function lookup() {
    setBusy("lookup"); setErr(null);
    try {
      const r = await fetch(`/api/catalog?code=${encodeURIComponent(code)}`, { cache: "no-store" });
      const j = await r.json();
      if (!r.ok) setErr(j.error ?? "lookup failed"); else setRep(j);
    } catch (e) { setErr((e as Error).message); }
    setBusy(null);
  }
  async function rewatch() {
    setBusy("watch"); setErr(null);
    const r = await post<Watch & { error?: string }>("/api/watch", { size: 100, minDiscountPct: 15, maxCandidates: 10 });
    if (!r.ok) setErr(r.data.error ?? "watch failed"); else setWatch(r.data);
    setBusy(null);
  }

  return (
    <main className="page">
      <div className="head"><span className="eyebrow">Merchants / free</span><h1>Markets and catalogue watch</h1><p>For merchants selling in several countries: see one product&apos;s shelf prices per market, and re-scan a catalogue to see what changed. Nothing here pays a miner.</p></div>

      <div className="form">
        <label className="field"><span>Barcode</span><input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" /></label>
        <button className="btn" disabled={busy === "lookup"} onClick={lookup}><Icon name="scan" size={16} />{busy === "lookup" ? "Looking up..." : "Compare markets"}</button>
      </div>
      {err && <div className="err">{err}</div>}
      {rep && (
        <div className="tbl-wrap" style={{ marginBottom: 32 }}><table>
          <thead><tr><th>Market</th><th>Prices</th><th>Stores</th><th>Low</th><th>Median</th><th>High</th><th>Spread</th><th>Cheapest at</th></tr></thead>
          <tbody>{rep.markets.map((m) => (
            <tr key={m.country + m.currency}>
              <td className="mono">{m.country} / {m.currency}</td><td className="mono">{m.n}</td><td className="mono">{m.stores}</td>
              <td className="mono">{m.min.toFixed(2)}</td><td className="mono">{m.median.toFixed(2)}</td><td className="mono">{m.max.toFixed(2)}</td>
              <td><span className={`tag ${m.spreadPct >= 30 ? "r" : "b"}`}>+{m.spreadPct.toFixed(0)}%</span></td>
              <td>{m.cheapestStore ?? "-"}</td>
            </tr>
          ))}</tbody>
        </table><p className="sub" style={{ padding: "12px 16px" }}>{rep.productName ?? rep.productCode}. {rep.records} prices. Currencies are never converted.</p></div>
      )}

      <div className="form">
        <button className="btn ghost" disabled={busy === "watch"} onClick={rewatch}><Icon name="scan" size={16} />{busy === "watch" ? "Scanning..." : "Re-scan catalogue"}</button>
        {watch && <span className="tag b">{watch.scanned} scanned / {watch.candidates.length} flagged</span>}
      </div>
      {watch && (watch.diff ? (
        <div className="tbl-wrap"><table>
          <thead><tr><th>Change</th><th>Product</th><th>Detail</th></tr></thead>
          <tbody>
            {watch.diff.appeared.map((c) => <tr key={"a" + c.id}><td><span className="tag r">new flag</span></td><td>{c.productName ?? c.productCode}</td><td className="mono">{c.listedPrice.toFixed(2)} {c.currency} (-{c.discountPct.toFixed(0)}%)</td></tr>)}
            {watch.diff.resolved.map((c) => <tr key={"r" + c.id}><td><span className="tag g">resolved</span></td><td>{c.productName ?? c.productCode}</td><td className="mono">no longer flagged</td></tr>)}
            {watch.diff.changed.map((c) => <tr key={"c" + c.id}><td><span className="tag y">price moved</span></td><td>{c.productName ?? c.id}</td><td className="mono">{c.from.toFixed(2)} to {c.to.toFixed(2)}</td></tr>)}
            {!watch.diff.appeared.length && !watch.diff.resolved.length && !watch.diff.changed.length && <tr><td colSpan={3} className="sub">No change since the previous scan.</td></tr>}
          </tbody>
        </table></div>
      ) : <div className="empty"><p>First scan saved. Scan again later to see what changed.</p></div>)}
    </main>
  );
}
