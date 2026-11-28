"use client";
import { useApi } from "@/components/use-api";
import { Icon, QuorumDots } from "@/components/svg";
import type { Decision, MinerAnswer } from "@/lib/types";

const META = {
  BUY_SIMULATED: { cls: "g", bg: "var(--green-l)", c: "var(--green)", icon: "check" as const, label: "Buy (simulated)" },
  NEEDS_REVIEW: { cls: "y", bg: "var(--amber-l)", c: "#8a6200", icon: "eye" as const, label: "Needs review" },
  SKIP: { cls: "r", bg: "var(--red-l)", c: "var(--red)", icon: "x" as const, label: "Skip" },
};

function Answers({ list }: { list: MinerAnswer[] }) {
  return (
    <div className="chips">
      {list.map((a, i) => <span key={i} className={`tag ${a.ok ? "b" : "r"}`}>{a.minerName ?? a.minerId}: {a.ok ? (a.price ?? (a.inStock ? "in stock" : "out")) : "error"}</span>)}
    </div>
  );
}

export default function Decisions() {
  const { data, error, loading } = useApi<{ decisions: Decision[] }>("/api/decisions");
  const list = [...(data?.decisions ?? [])].reverse();
  return (
    <main className="page">
      <div className="head"><span className="eyebrow">Stage 3 / decide</span><h1>Every decision, with its evidence</h1><p>Verdict, reasons, the miners that answered and what it cost.</p></div>
      {error && !loading && <div className="err">{error}</div>}
      {list.length === 0 ? (
        <div className="empty"><Icon name="list" size={32} color="#8a93a3" /><p>No decisions yet. Verify a candidate and its evidence will appear here.</p></div>
      ) : (
        <div className="grid g3">
          {list.map((d, i) => {
            const m = META[d.verdict];
            return (
              <article key={i} className={`card dec ${m.cls}`}>
                <div className="verdict">
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <div className="verdict-ic" style={{ background: m.bg, color: m.c }}><Icon name={m.icon} /></div>
                    <div><h3>{m.label}</h3><p className="sub mono" style={{ marginTop: 2 }}>{d.candidateId}</p></div>
                  </div>
                  <span className={`tag ${m.cls}`}>${d.verification.totalCostUsd.toFixed(3)}</span>
                </div>
                <ul className="reasons">{d.reasons.map((r, j) => <li key={j}>{r}</li>)}</ul>
                <div className="row-kv"><span className="k">Price quorum</span><QuorumDots asked={d.verification.price.asked} agreeing={d.verification.price.agreeing} /></div>
                <Answers list={d.verification.priceAnswers} />
                <div className="row-kv"><span className="k">Stock {d.verification.stock.yes} yes / {d.verification.stock.no} no</span></div>
                <Answers list={d.verification.stockAnswers} />
                <p className="sub" style={{ marginTop: 14 }}>{new Date(d.decidedAt).toLocaleString()}{d.simulatedOrderId ? ` / order ${d.simulatedOrderId}` : ""}</p>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
