import { scan } from '@/lib/scan';
import { append } from '@/lib/store';
import { SpendCap, verify } from '@/lib/verify';

/** scan -> verify top N candidates -> decisions, under a daily/total cap. */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { maxCandidates?: number; budgetUsd?: number; minDiscountPct?: number };
  const budget = Math.min(b.budgetUsd ?? 0.5, Number(process.env.DAILY_LIMIT_USD ?? 2));
  const perCand = Number(process.env.MAX_SPEND_USD ?? 0.1);
  try {
    const { scanned, candidates } = await scan({ maxCandidates: b.maxCandidates ?? 3, minDiscountPct: b.minDiscountPct });
    await append('candidates.json', candidates);
    const decisions = []; let spent = 0;
    for (const c of candidates) {
      if (spent + perCand > budget) break;
      try {
        const { decision, ledger } = await verify(c, { k: Number(process.env.QUORUM_K ?? 3), tolBps: Number(process.env.TOL_BPS ?? 100), maxSpendUsd: perCand });
        spent += decision.verification.totalCostUsd; decisions.push(decision);
        await append('decisions.json', [decision]); await append('ledger.json', ledger);
      } catch (e) { if (!(e instanceof SpendCap)) throw e; }
    }
    const buys = decisions.filter((d) => d.verdict === 'BUY_SIMULATED').length;
    return Response.json({ scanned, flagged: candidates.length, verified: decisions.length, buys, spentUsd: spent, costPerVerifiedDealUsd: buys ? spent / buys : null, decisions });
  } catch (e) { return Response.json({ error: String((e as Error).message) }, { status: 502 }); }
}
