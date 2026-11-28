"use client";
import { useApi } from "@/components/use-api";
import { CostBars, Icon } from "@/components/svg";
import type { LedgerEntry } from "@/lib/types";

export default function Ledger() {
  const { data, error, loading } = useApi<{ entries: LedgerEntry[]; totalSpentUsd: number; verifiedDeals: number; costPerVerifiedDealUsd: number | null }>("/api/ledger");
  const entries = data?.entries ?? [];
  const rows = [...entries].reverse();
  const stats = [
    { v: `$${(data?.totalSpentUsd ?? 0).toFixed(2)}`, l: "Total spent" },
    { v: String(entries.length), l: "Paid answers" },
    { v: String(data?.verifiedDeals ?? 0), l: "Verified deals" },
    { v: data?.costPerVerifiedDealUsd != null ? `$${data.costPerVerifiedDealUsd.toFixed(3)}` : "-", l: "Per verified deal" },
  ];
  return (
    <main className="page">
      <div className="head"><span className="eyebrow">Cost ledger</span><h1>Every cent spent on verification</h1><p>Each paid miner answer with its receipt.</p></div>
      {error && !loading && <div className="err">{error}</div>}
      <div className="grid g4">
        {stats.map((s) => <div key={s.l} className="card stat"><div><b>{s.v}</b><span>{s.l}</span></div></div>)}
      </div>
      <div className="card" style={{ marginTop: 18 }}>
        <h3>Spend per paid answer</h3><p className="sub">Most recent 24, latest in blue</p>
        <div style={{ marginTop: 14 }}>{entries.length ? <CostBars values={entries.map((e) => e.costUsd)} /> : <p className="sub">No spend yet.</p>}</div>
      </div>
      <div style={{ marginTop: 18 }}>
        {rows.length === 0 ? (
          <div className="empty"><Icon name="coin" size={32} color="#8a93a3" /><p>The ledger is empty. Paid verifications will be listed here.</p></div>
        ) : (
          <div className="tbl-wrap"><table>
            <thead><tr><th>Time</th><th>Candidate</th><th>Miner</th><th>Intent</th><th>Cost</th><th>Receipt</th></tr></thead>
            <tbody>{rows.map((e, i) => (
              <tr key={i}><td className="mono">{new Date(e.ts).toLocaleString()}</td><td className="mono">{e.candidateId}</td><td className="mono">{e.minerId}</td><td>{e.intent}</td><td className="mono">${e.costUsd.toFixed(3)}</td><td className="mono">{e.receiptHash?.slice(0, 14) ?? "-"}</td></tr>
            ))}</tbody>
          </table></div>
        )}
      </div>
    </main>
  );
}
