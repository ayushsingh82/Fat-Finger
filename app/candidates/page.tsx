"use client";
import { useState } from "react";
import { post } from "@/components/use-api";
import { DropBars, Icon } from "@/components/svg";
import type { Candidate, Decision } from "@/lib/types";

const TONE = { BUY_SIMULATED: "g", NEEDS_REVIEW: "y", SKIP: "r" } as const;

export default function Candidates() {
  const [cands, setCands] = useState<Candidate[]>([]);
  const [decided, setDecided] = useState<Record<string, Decision["verdict"]>>({});
  const [size, setSize] = useState(100);
  const [minDiscountPct, setMin] = useState(50);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [scanned, setScanned] = useState<number | null>(null);

  async function scan() {
    setBusy("scan"); setErr(null);
    const r = await post<{ scanned: number; candidates: Candidate[] }>("/api/scan", { size, minDiscountPct, maxCandidates: 10 });
    if (!r.ok) setErr(r.data.error ?? "scan failed"); else { setCands(r.data.candidates); setScanned(r.data.scanned); }
    setBusy(null);
  }
  async function verify(id: string) {
    setBusy(id); setErr(null);
    const r = await post<Decision>("/api/verify", { candidateId: id });
    if (!r.ok) setErr(r.data.error ?? "verify failed"); else setDecided((m) => ({ ...m, [id]: r.data.verdict }));
    setBusy(null);
  }

  return (
    <main className="page">
      <div className="head"><span className="eyebrow">Stage 1 / free</span><h1>Candidates that look like typos</h1><p>Fresh shelf prices compared with each product&apos;s history. Verifying a candidate pays miners, so it is capped per item.</p></div>
      <div className="form">
        <label className="field"><span>Records</span><input type="number" min={10} max={200} value={size} onChange={(e) => setSize(+e.target.value)} /></label>
        <label className="field"><span>Min drop %</span><input type="number" min={1} max={99} value={minDiscountPct} onChange={(e) => setMin(+e.target.value)} /></label>
        <button className="btn" disabled={busy === "scan"} onClick={scan}><Icon name="scan" size={16} />{busy === "scan" ? "Scanning..." : "Scan prices"}</button>
        {scanned != null && <span className="tag b">{scanned} scanned / {cands.length} flagged</span>}
      </div>
      {err && <div className="err">{err}</div>}
      {cands.length === 0 ? (
        <div className="empty"><Icon name="scan" size={32} color="#8a93a3" /><p>No candidates yet. Run a scan to look for prices that are far below their reference.</p></div>
      ) : (
        <div className="tbl-wrap"><table>
          <thead><tr><th>Product</th><th>Store</th><th>Listed</th><th>Reference</th><th>Price vs reference</th><th>Drop</th><th /></tr></thead>
          <tbody>{cands.map((c) => (
            <tr key={c.id}>
              <td className="sku">{c.productName ?? c.productCode}<small>{c.productCode} / {c.sampleSize} samples</small></td>
              <td>{c.store ?? "-"}</td>
              <td className="mono">{c.listedPrice.toFixed(2)} {c.currency}</td>
              <td className="mono">{c.refPrice.toFixed(2)}</td>
              <td><DropBars listed={c.listedPrice} ref={c.refPrice} /></td>
              <td><span className="tag r">-{c.discountPct.toFixed(0)}%</span></td>
              <td style={{ textAlign: "right" }}>{decided[c.id] ? <span className={`tag ${TONE[decided[c.id]]}`}>{decided[c.id].replace("_", " ")}</span> : <button className="btn sm" disabled={busy === c.id} onClick={() => verify(c.id)}>{busy === c.id ? "Paying..." : "Verify"}</button>}</td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
    </main>
  );
}
