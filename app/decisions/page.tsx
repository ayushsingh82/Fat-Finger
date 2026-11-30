"use client";
import { useMemo } from "react";
import { useApi } from "@/components/use-api";
import { Icon, QuorumDots } from "@/components/svg";
import type { Candidate, Decision, MinerAnswer } from "@/lib/types";

const META = {
  BUY_SIMULATED: { cls: "g", icon: "check" as const, label: "Buy (simulated)" },
  NEEDS_REVIEW: { cls: "y", icon: "eye" as const, label: "Needs review" },
  SKIP: { cls: "r", icon: "x" as const, label: "Skip" },
};

/** Plain-English version of a miner failure. */
function why(e?: string): string {
  const t = e ?? "";
  if (/no_compatible_miner/.test(t)) return "can't take this request";
  if (/cannot locate|no product matching|no_matching_record|no record/i.test(t)) return "no record found";
  if (/circuit/i.test(t)) return "miner unavailable";
  if (/escrow/i.test(t)) return "escrow empty";
  if (/timeout|abort/i.test(t)) return "timed out";
  return "no answer";
}
const short = (n: string) => n.split(/ \(| - | — /)[0];

function Rows({ list, kind }: { list: MinerAnswer[]; kind: "price" | "stock" }) {
  if (list.length === 0) return <p className="sub">No miners were asked.</p>;
  return (
    <div>
      {list.map((a, i) => (
        <div key={i} className="dx-row">
          <i className={a.ok ? "ok" : "no"}>{a.ok ? "✓" : "–"}</i>
          <span className="who" title={a.minerName ?? a.minerId}>{short(a.minerName ?? a.minerId)}</span>
          {a.ok
            ? <span className="res">{kind === "price" ? (a.price != null ? a.price.toFixed(2) : "answered") : a.inStock == null ? "answered" : a.inStock ? "in stock" : "out of stock"}</span>
            : <span className="res bad">{why(a.error)}</span>}
          <span className="cost">{a.costUsd > 0 ? `$${a.costUsd.toFixed(2)}` : ""}</span>
        </div>
      ))}
    </div>
  );
}

export default function Decisions() {
  const dec = useApi<{ decisions: Decision[] }>("/api/decisions");
  const cand = useApi<{ candidates: Candidate[] }>("/api/candidates");

  const groups = useMemo(() => {
    const byCand = new Map<string, Decision[]>();
    for (const d of dec.data?.decisions ?? []) byCand.set(d.candidateId, [...(byCand.get(d.candidateId) ?? []), d]);
    const info = new Map((cand.data?.candidates ?? []).map((c) => [c.id, c]));
    return [...byCand.entries()]
      .map(([id, list]) => {
        const sorted = [...list].sort((a, b) => b.decidedAt.localeCompare(a.decidedAt));
        // Prefer the newest attempt that actually got answers, else the newest.
        const best = sorted.find((d) => d.verification.price.valid > 0 || d.verification.stock.yes + d.verification.stock.no > 0) ?? sorted[0];
        return { id, c: info.get(id), best, others: sorted.filter((d) => d !== best), spent: list.reduce((s, d) => s + d.verification.totalCostUsd, 0) };
      })
      .sort((a, b) => b.best.decidedAt.localeCompare(a.best.decidedAt));
  }, [dec.data, cand.data]);

  const all = dec.data?.decisions ?? [];
  const spent = all.reduce((s, d) => s + d.verification.totalCostUsd, 0);
  const paid = all.reduce((s, d) => s + [...d.verification.priceAnswers, ...d.verification.stockAnswers].filter((a) => a.costUsd > 0).length, 0);
  const count = (v: Decision["verdict"]) => groups.filter((g) => g.best.verdict === v).length;

  return (
    <main className="page">
      <div className="head"><span className="eyebrow">Stage 3 / decide</span><h1>Every decision, with its evidence</h1><p>One card per product. It shows the verdict, why, which miners answered, and what it cost.</p></div>
      {dec.error && !dec.loading && <div className="err">{dec.error}</div>}
      {groups.length === 0 ? (
        <div className="empty"><Icon name="list" size={32} color="#8a93a3" /><p>No decisions yet. Verify a candidate and its evidence will appear here.</p></div>
      ) : (
        <>
          <div className="dx-sum">
            <div><b>{groups.length}</b><span>Products checked</span></div>
            <div><b>{count("BUY_SIMULATED")}</b><span>Buy (simulated)</span></div>
            <div><b>{count("NEEDS_REVIEW")}</b><span>Needs review</span></div>
            <div><b>{paid}</b><span>Paid answers</span></div>
            <div><b>${spent.toFixed(2)}</b><span>Spent verifying</span></div>
          </div>
          <div className="dx-list">
            {groups.map(({ id, c, best, others, spent: sp }) => {
              const m = META[best.verdict], v = best.verification;
              return (
                <article key={id} className={`dx ${m.cls}`}>
                  <header className="dx-head">
                    <div>
                      <div className="dx-name">{c?.productName ?? `Candidate ${id}`}</div>
                      <div className="dx-sub">
                        {c?.store && <span>{c.store}</span>}
                        {c && <span>Listed <b className="mono">{c.listedPrice.toFixed(2)}</b> vs usual <b className="mono">{c.refPrice.toFixed(2)}</b> {c.currency}</span>}
                        {c && <span className="tag r">-{c.discountPct.toFixed(0)}%</span>}
                      </div>
                    </div>
                    <div className={`dx-verdict ${m.cls}`}><Icon name={m.icon} size={18} />{m.label}</div>
                  </header>
                  <p className="dx-why">{best.reasons[0] ? best.reasons[0][0].toUpperCase() + best.reasons[0].slice(1) : "No reason recorded"}.</p>
                  <div className="dx-cols">
                    <section className="dx-col">
                      <h4>Price check <QuorumDots asked={v.price.asked} agreeing={v.price.agreeing} /><small>{v.price.agreeing} of {v.price.asked} agree{v.price.agreedValue != null ? ` on ${v.price.agreedValue.toFixed(2)}` : ""}</small></h4>
                      <Rows list={v.priceAnswers} kind="price" />
                    </section>
                    <section className="dx-col">
                      <h4>Stock check<small>{v.stock.yes} in stock / {v.stock.no} out</small></h4>
                      <Rows list={v.stockAnswers} kind="stock" />
                    </section>
                  </div>
                  <div className="dx-foot">
                    <span>This run cost <b>${v.totalCostUsd.toFixed(3)}</b></span>
                    <span>{new Date(best.decidedAt).toLocaleString()}</span>
                    {best.simulatedOrderId && <span>Order <b>{best.simulatedOrderId}</b> (simulated)</span>}
                    {others.length > 0 && <span>Total over {others.length + 1} runs <b>${sp.toFixed(3)}</b></span>}
                  </div>
                  {others.length > 0 && (
                    <details>
                      <summary>{others.length} earlier attempt{others.length > 1 ? "s" : ""}</summary>
                      <div className="dx-prev">
                        {others.map((d, i) => (
                          <div key={i}><span className={`tag ${META[d.verdict].cls}`}>{META[d.verdict].label}</span><span>{d.reasons[0]}</span><span className="mono">${d.verification.totalCostUsd.toFixed(3)}</span><span>{new Date(d.decidedAt).toLocaleString()}</span></div>
                        ))}
                      </div>
                    </details>
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}
    </main>
  );
}
